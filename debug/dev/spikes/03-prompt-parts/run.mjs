// Usage: node debug/dev/spikes/03-prompt-parts/run.mjs <SillyTavern folder> <work folder> <playwright-core folder> [st port] [ai port]
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { startFakeAi } from '../01-hold-prompt/fake-ai-server.mjs';

const [stDir, workDir, pwDir, stPort = '8143', aiPort = '8144'] = process.argv.slice(2);
const { chromium } = createRequire(path.join(pwDir, 'x.js'))('playwright-core');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let failed = 0;
const check = (name, ok, detail = '') => { failed += ok ? 0 : 1; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  [${detail}]` : ''}`); };

const dataRoot = path.join(workDir, 'data');
fs.rmSync(workDir, { recursive: true, force: true });
const extDir = path.join(dataRoot, 'default-user', 'extensions', 'compac-parts');
fs.mkdirSync(extDir, { recursive: true });
fs.cpSync(new URL('./probe-extension/', import.meta.url), extDir, { recursive: true });
const ai = await startFakeAi(Number(aiPort));
const st = spawn(process.execPath, ['server.js', '--dataRoot', dataRoot, '--configPath', path.join(workDir, 'config.yaml'), '--port', stPort, '--browserLaunchEnabled', 'false', '--listen', 'false'], { cwd: stDir, stdio: 'ignore' });
const url = `http://127.0.0.1:${stPort}/`;
for (let i = 0; ; i++) {
    try { if ((await fetch(url)).ok) break; } catch { /* not up yet */ }
    if (i > 120) throw new Error('SillyTavern did not start');
    await sleep(1000);
}
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const page = await browser.newPage();
const send = async (text) => {
    const n = ai.requests.length;
    await page.fill('#send_textarea', text);
    await page.click('#send_but');
    await page.waitForFunction((x) => SillyTavern.getContext().chat.at(-1)?.mes === `Fake reply ${x}.`, n + 1, { timeout: 30000 });
    await sleep(800);
    return { sent: ai.requests.at(-1).messages.map((m) => String(m.content)).join('\n'), last: await page.evaluate(() => compacParts.last) };
};

const TOMAS = ['Name: Tomas', 'Age: 45 by his own count', 'Appearance: tall, wiry, grease under his nails', 'Eyes: brown', 'Bio: a boat mechanic from Lake Bay who found a clock that moves people through time', 'Habits: hums while he works', 'Rumour: some say he once stole a rowing boat'].join('\n');
const ILSE = ['# Ilse', 'Appearance: short, freckled, always in a grey coat', 'Bio: grew up in the lighthouse', 'Shopping list: rope, tar, candles'].join('\n');
try {
    await page.goto(url);
    await page.waitForFunction(() => globalThis.compacParts?.ready, null, { timeout: 90000 });
    await sleep(3000);
    for (let i = 0; i < 3 && await page.locator('dialog[open] .popup-button-ok').count(); i++) { await page.locator('dialog[open] .popup-button-ok').first().click(); await sleep(800); }
    await page.evaluate((aiUrl) => {
        const set = (sel, value, ev) => $(sel).val(value).trigger(ev);
        set('#main_api', 'openai', 'change'); set('#chat_completion_source', 'custom', 'change');
        set('#custom_api_url_text', aiUrl, 'input'); set('#custom_model_id', 'fake-model', 'input');
        $('#api_button_openai').trigger('click');
    }, `http://127.0.0.1:${aiPort}/v1`);
    await page.waitForFunction(() => SillyTavern.getContext().onlineStatus !== 'no_connection', null, { timeout: 20000 });
    await page.evaluate(() => SillyTavern.getContext().selectCharacterById(0));
    await page.waitForFunction(() => SillyTavern.getContext().chat.length > 0);
    const file = await page.evaluate(async ({ TOMAS, ILSE }) => {
        const c = SillyTavern.getContext();
        Object.assign(c.chatCompletionSettings, { stream_openai: false, squash_system_messages: true, openai_max_context: 3500, openai_max_tokens: 300 });
        await c.saveWorldInfo('lakebay', { entries: { 0: { uid: 0, key: ['Tomas'], keysecondary: [], comment: 'Tomas', content: TOMAS, constant: false, selective: false, order: 100, position: 0, disable: false, probability: 100, useProbability: true, depth: 4 } } }, true);
        await c.updateWorldInfoList();
        await c.executeSlashCommandsWithOptions('/world silent=true state=on lakebay');
        const data = btoa(ILSE);
        const response = await fetch('/api/files/upload', { method: 'POST', headers: c.getRequestHeaders(), body: JSON.stringify({ name: 'compac-test-ilse.txt', data }) });
        compacParts.fakeDataBank = 'Related information:\nThe pump house stands north of the harbour.';
        for (let i = 0; i < 40; i++) c.chat.push({ name: i % 2 ? c.name2 : c.name1, is_user: !(i % 2), is_system: false, send_date: new Date().toISOString(), mes: `Scene ${i}. ` + `Rain fell on the harbour (${i}). `.repeat(12), extra: {} });
        await c.saveChat();
        return (await response.json()).path;
    }, { TOMAS, ILSE });
    await sleep(1000);

    const triggered = await send('Where is Tomas?');
    const t = triggered.last.tokens;
    console.log('INFO  lorebook entries triggered:', await page.evaluate(() => compacParts.activated.map((e) => e.name).join(', ') || 'none'));
    console.log('INFO  parts:', JSON.stringify(t), 'whole prompt:', triggered.last.total);
    check('every part is recognised in one merged prompt', ['chat', 'lorebook', 'databank', 'card', 'preset'].every((p) => t[p] > 0));
    const sum = Object.values(t).reduce((a, b) => a + b, 0);
    check('the parts add up to the whole, within 5%', Math.abs(sum - triggered.last.total) / triggered.last.total < 0.05, `${sum} against ${triggered.last.total}`);
    check('what is left over is really the preset', !/Tomas|Rain fell|pump house/.test(triggered.last.presetText.join('\n')), triggered.last.presetText.join(' | ').slice(0, 160));

    await page.evaluate(() => { for (const m of SillyTavern.getContext().chat) m.mes = m.mes.replace('Tomas', 'he'); });
    const without = await send('What a quiet evening.');
    check('problem shown: without the keyword, the lorebook entry is not sent at all', !without.sent.includes('wiry'));

    await page.evaluate((path) => { compacParts.anchors = [{ book: 'lakebay', uid: 0, lines: ['Name', 'Age', 'Appearance', 'Bio'] }, { file: path, lines: ['Appearance', 'Bio'] }]; }, file);
    const anchored = await send('Still quiet.');
    check('anchors: chosen lorebook lines arrive without any keyword', anchored.sent.includes('Appearance: tall, wiry') && anchored.sent.includes('Bio: a boat mechanic'));
    check('anchors: chosen Data Bank lines arrive too', anchored.sent.includes('freckled') && anchored.sent.includes('lighthouse'));
    check('anchors: lines you did not choose stay out', !/Rumour|Shopping list|Habits/.test(anchored.sent));
    check('anchors: ST makes room by dropping old chat, not by overflowing', anchored.last.total <= 3200 && anchored.last.tokens.chat < without.last.tokens.chat, `${anchored.last.total} of 3200 tokens, chat ${without.last.tokens.chat} -> ${anchored.last.tokens.chat}`);

    const both = await send('Tell me about Tomas.');
    check('finding: if the full entry also triggers, the lines are sent twice unless compac removes one', both.sent.split('Appearance: tall, wiry').length - 1 === 2);
    const unchanged = await page.evaluate(async (path) => ({ book: (await SillyTavern.getContext().loadWorldInfo('lakebay')).entries[0].content, file: await (await fetch(path)).text() }), file);
    check('lorebook and file are unchanged afterwards', unchanged.book === TOMAS && unchanged.file === ILSE);
} catch (error) {
    check('harness finished', false, error.message.slice(0, 600));
} finally {
    await browser.close(); st.kill(); ai.close();
}
process.exit(failed ? 1 : 0);
