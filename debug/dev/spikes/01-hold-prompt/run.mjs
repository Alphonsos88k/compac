// Usage: node debug/dev/spikes/01-hold-prompt/run.mjs <SillyTavern folder> <work folder> <playwright-core folder> [st port] [ai port]
// Runs a throwaway SillyTavern profile against a fake AI and checks what really reaches the AI.
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { startFakeAi } from './fake-ai-server.mjs';

const [stDir, workDir, pwDir, stPort = '8123', aiPort = '8124'] = process.argv.slice(2);
const { chromium } = createRequire(path.join(pwDir, 'x.js'))('playwright-core');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const check = (name, ok, detail = '') => {
    results.push({ name, ok, detail });
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  [${detail}]` : ''}`);
};

const dataRoot = path.join(workDir, 'data');
fs.rmSync(workDir, { recursive: true, force: true });
const extDir = path.join(dataRoot, 'default-user', 'extensions', 'compac-probe');
fs.mkdirSync(extDir, { recursive: true });
fs.cpSync(new URL('./probe-extension/', import.meta.url), extDir, { recursive: true });

const ai = await startFakeAi(Number(aiPort));
const serverLog = fs.createWriteStream(path.join(workDir, 'server.log'));
const st = spawn(process.execPath, ['server.js', '--dataRoot', dataRoot, '--configPath', path.join(workDir, 'config.yaml'), '--port', stPort, '--browserLaunchEnabled', 'false', '--listen', 'false'], { cwd: stDir });
st.stdout.pipe(serverLog);
st.stderr.pipe(serverLog);

const url = `http://127.0.0.1:${stPort}/`;
for (let i = 0; ; i++) {
    try { if ((await fetch(url)).ok) break; } catch { /* not up yet */ }
    if (i > 120) throw new Error('SillyTavern did not start; see server.log');
    await sleep(1000);
}

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const pageErrors = [];
page.on('pageerror', (e) => pageErrors.push(e.message));

const decide = (choice) => page.locator(`#compac-probe [data-choice=${choice}]`).click();
const held = () => page.waitForSelector('#compac-probe', { timeout: 20000 });
const idle = () => page.waitForFunction(() => !document.body.dataset.generating && !document.querySelector('#compac-probe'), null, { timeout: 20000 }).then(() => sleep(700));
const chat = () => page.evaluate(() => SillyTavern.getContext().chat.map((m) => ({ mes: m.mes, user: m.is_user, swipes: m.swipes?.length ?? 0, swipe: m.swipe_id })));
const lastLog = (kind) => page.evaluate((k) => compacProbe.log.filter((x) => x.kind === k).at(-1), kind);
const send = async (text) => { await page.fill('#send_textarea', text); await page.click('#send_but'); };

try {
    await page.goto(url);
    await page.waitForFunction(() => globalThis.compacProbe?.ready, null, { timeout: 90000 });
    await sleep(3000);
    // First-run welcome popup
    for (let i = 0; i < 3 && await page.locator('dialog[open] .popup-button-ok').count(); i++) {
        await page.locator('dialog[open] .popup-button-ok').first().click();
        await sleep(800);
    }

    await page.evaluate(async (aiUrl) => {
        const set = (sel, value, ev) => $(sel).val(value).trigger(ev);
        set('#main_api', 'openai', 'change');
        set('#chat_completion_source', 'custom', 'change');
        set('#custom_api_url_text', aiUrl, 'input');
        set('#custom_model_id', 'fake-model', 'input');
        $('#api_button_openai').trigger('click');
    }, `http://127.0.0.1:${aiPort}/v1`);
    await page.waitForFunction(() => SillyTavern.getContext().onlineStatus !== 'no_connection', null, { timeout: 20000 });
    await page.evaluate(async () => {
        const c = SillyTavern.getContext();
        await c.selectCharacterById(0);
    });
    await page.waitForFunction(() => SillyTavern.getContext().chat.length > 0, null, { timeout: 20000 });
    await page.evaluate(() => { SillyTavern.getContext().chatCompletionSettings.stream_openai = false; });
    await sleep(1000);

    // 1. Baseline: probe off, message goes straight through
    await send('Baseline message.');
    await page.waitForFunction(() => SillyTavern.getContext().chat.at(-1)?.mes.startsWith('Fake reply'), null, { timeout: 20000 });
    await idle();
    check('baseline: message is sent when inspection is off', ai.requests.length === 1);

    // 2. Hold
    await page.evaluate(() => { compacProbe.enabled = true; });
    let before = ai.requests.length;
    await send('Hold this one.');
    await held();
    await sleep(5000);
    check('hold: nothing reaches the AI while the screen is open for 5 s', ai.requests.length === before);
    const h = await lastLog('held');
    check('read: final prompt is readable and has a token count', h.tokens > 0 && h.roles.length > 0, `${h.roles.length} messages, ${h.tokens} tokens`);

    // 3. Edit, then send
    await page.evaluate(() => { compacProbe.edit = (messages) => messages.splice(1, 0, { role: 'system', content: 'COMPAC-MEMORY-BLOCK' }); });
    await decide('send');
    await page.waitForFunction(() => SillyTavern.getContext().chat.at(-1)?.mes === 'Fake reply 2.', null, { timeout: 20000 });
    await idle();
    check('edit: approved prompt arrives with our inserted block', ai.requests.at(-1).messages.some((m) => m.content === 'COMPAC-MEMORY-BLOCK'));
    check('edit: the block does not leak into the chat log', !(await chat()).some((m) => m.mes.includes('COMPAC')));
    await page.evaluate(() => { compacProbe.edit = null; });

    // 4. Cancel, without and with streaming
    for (const stream of [false, true]) {
        const label = stream ? 'streaming' : 'not streaming';
        await page.evaluate((s) => { SillyTavern.getContext().chatCompletionSettings.stream_openai = s; }, stream);
        before = ai.requests.length;
        const lengthBefore = (await chat()).length;
        await send(`Cancel me (${label}).`);
        await held();
        await decide('cancel');
        await idle();
        await sleep(1500);
        const now = await chat();
        check(`cancel (${label}): nothing reaches the AI`, ai.requests.length === before);
        check(`cancel (${label}): your message stays in the chat, no empty reply added`, now.length === lengthBefore + 1 && now.at(-1).user, `last: "${now.at(-1).mes}"`);
        check(`cancel (${label}): send button usable again`, await page.locator('#send_but').isVisible());
        await send('Retry after cancel.');
        await held();
        await decide('send');
        await page.waitForFunction((n) => SillyTavern.getContext().chat.at(-1)?.mes === `Fake reply ${n}.`, before + 1, { timeout: 20000 });
        await idle();
        check(`cancel (${label}): the next message works normally`, ai.requests.length === before + 1);
    }
    await page.evaluate(() => { SillyTavern.getContext().chatCompletionSettings.stream_openai = false; });

    // 5. Regenerate + cancel
    for (const restore of [false, true]) {
        await page.evaluate((r) => { compacProbe.restoreOnCancel = r; }, restore);
        const start = await chat();
        await page.evaluate(() => $('#option_regenerate').trigger('click'));
        await held();
        await decide('cancel');
        await idle();
        const end = await chat();
        if (restore) check('regenerate + cancel, with our restore step: old reply is back', end.length === start.length && end.at(-1).mes === start.at(-1).mes);
        else {
            console.log(`INFO  regenerate + cancel, no safeguard: ${start.length} -> ${end.length} messages; old reply ${end.length < start.length ? 'LOST' : 'kept'}`);
            results.push({ name: 'finding: regenerate+cancel loses the old reply without a safeguard', ok: null, detail: String(end.length < start.length) });
            await send('Another turn.');
            await held();
            await decide('send');
            await idle();
            await sleep(800);
        }
    }

    // 6. Swipe + cancel
    const preSwipe = await chat();
    before = ai.requests.length;
    await page.evaluate(() => { SillyTavern.getContext().swipe.right(); });
    await held();
    await decide('cancel');
    await idle();
    await sleep(1000);
    const postSwipe = await chat();
    check('swipe + cancel: nothing sent, old reply still shown', ai.requests.length === before && postSwipe.at(-1).mes === preSwipe.at(-1).mes, `swipes ${preSwipe.at(-1).swipes} -> ${postSwipe.at(-1).swipes}, showing "${postSwipe.at(-1).mes}"`);

    // 7. Background call from another extension
    before = ai.requests.length;
    const quiet = await page.evaluate(() => SillyTavern.getContext().generateQuietPrompt({ quietPrompt: 'Background task' }));
    check('background AI calls are recognised and not held', ai.requests.length === before + 1 && quiet.startsWith('Fake reply'), `type "${(await lastLog('prompt_ready')).type}"`);

    // 8. Trimming: small window, long chat
    await page.evaluate(async () => {
        const c = SillyTavern.getContext();
        c.chatCompletionSettings.openai_max_context = 3000;
        c.chatCompletionSettings.openai_max_tokens = 300;
        for (let i = 0; i < 40; i++) {
            c.chat.push({ name: i % 2 ? c.name2 : c.name1, is_user: !(i % 2), is_system: false, send_date: new Date().toISOString(), mes: `Filler scene ${i}. ` + `The rain kept falling on Lake Bay (${i}). `.repeat(14), extra: {} });
        }
        await c.saveChat();
        await c.reloadCurrentChat();
    });
    await sleep(1500);
    await send('What happened first?');
    await held();
    const t = await lastLog('held');
    const inter = await lastLog('interceptor');
    check('trim: ST has already dropped old messages before we see the prompt', t.trimmed.length > 0, `${t.trimmed.length} of ${t.chatLength} left out`);
    check('trim: the early hook still sees every message', inter.messages >= t.chatLength - 1, `${inter.messages} messages, limit ${inter.contextSize}`);
    check('trim: left-out messages are one block, the oldest ones', t.trimmed.every((v, i, a) => i === 0 || v === a[i - 1] + 1), `#${t.trimmed[0]} to #${t.trimmed.at(-1)}`);
    await decide('cancel');
    await idle();

    // 9. What the edit/delete events tell us
    await page.evaluate(async () => {
        const c = SillyTavern.getContext();
        compacProbe.enabled = false;
        compacProbe.log.length = 0;
        await c.deleteMessage(5);
    });
    await sleep(500);
    const del = await lastLog('event');
    console.log(`INFO  deleting message #5 fires ${del.name} with payload ${JSON.stringify(del.payload)} (chat length now ${(await chat()).length})`);
    results.push({ name: 'finding: delete event payload', ok: null, detail: JSON.stringify(del.payload) });
    // ST itself throws these two whenever a generation is stopped, including by its own Stop button.
    const expected = ['Clicked stop button', 'Generation was aborted.'];
    const unexpected = pageErrors.filter((e) => !expected.includes(e));
    check('no page errors beyond the ones ST throws on any Stop', unexpected.length === 0, unexpected.join(' | ').slice(0, 300));
} catch (error) {
    check('harness finished', false, error.message.slice(0, 500));
    await page.screenshot({ path: path.join(workDir, 'failure.png') });
} finally {
    fs.writeFileSync(path.join(workDir, 'results.json'), JSON.stringify(results, null, 2));
    await browser.close();
    st.kill();
    ai.close();
}
const failed = results.filter((r) => r.ok === false).length;
console.log(`\n${results.filter((r) => r.ok).length} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
