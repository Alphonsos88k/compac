// Dispatches compac into a test copy of SillyTavern and clicks through it. Never point this at the SillyTavern you use.
// Usage: node debug/dev/tests/extension.mjs <test SillyTavern folder> <empty work folder> <playwright-core folder> [port] [aiPort]
import { execFileSync, spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startFakeAi } from '../spikes/01-hold-prompt/fake-ai-server.mjs';

const [stDir, workDir, pwDir, port = '8163', aiPort = Number(port) + 100] = process.argv.slice(2);
const { chromium } = createRequire(path.join(pwDir, 'x.js'))('playwright-core');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let failed = 0;
const check = (name, ok, detail = '') => { failed += ok ? 0 : 1; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  [${detail}]` : ''}`); };

// The test uses its own copy of the project, so it cannot change your saved SillyTavern location.
const project = path.join(workDir, 'project'), dataRoot = path.join(workDir, 'data');
fs.rmSync(workDir, { recursive: true, force: true });
const root = fileURLToPath(new URL('../../../', import.meta.url));
// Keep the runtime practice stories, but never copy the development tools or their work folders.
for (const item of ['manifest.json', 'index.js', 'src', 'debug', 'scripts']) {
    fs.cpSync(path.join(root, item), path.join(project, item), {
        recursive: true,
        filter: source => source !== path.join(root, 'debug', 'dev'),
    });
}
// A stand-in catches dispatch scripts that would ship the whole debug folder.
fs.mkdirSync(path.join(project, 'debug', 'dev'));
fs.writeFileSync(path.join(project, 'debug', 'dev', 'test-only.js'), '// Development only');
const target = path.join(stDir, 'public/scripts/extensions/third-party/compac');
const dispatch = (...flags) => (process.platform === 'win32'
    ? execFileSync('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(project, 'scripts/dispatch.ps1'), ...flags], { encoding: 'utf8' })
    : execFileSync('bash', [path.join(project, 'scripts/dispatch.sh'), ...flags.map((f) => ({ '-Path': '--path', '-Release': '--release', '-Remove': '--remove' })[f] ?? f)], { encoding: 'utf8' }));

console.log(dispatch('-Path', stDir).trim());
check('debug dispatch excludes developer tools', !fs.existsSync(path.join(target, 'debug', 'dev')));
const ai = await startFakeAi(Number(aiPort));
const st = spawn(process.execPath, ['server.js', '--dataRoot', dataRoot, '--configPath', path.join(workDir, 'config.yaml'), '--port', port, '--browserLaunchEnabled', 'false', '--listen', 'false'], { cwd: stDir, stdio: 'ignore' });
const url = `http://127.0.0.1:${port}/`;
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 860 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error' && /compac/i.test(m.text() + m.location().url)) errors.push(m.text()); });
const shot = (name) => page.screenshot({ path: path.join(workDir, `${name}.png`) });
const text = (sel) => page.locator(`#compac ${sel}`).innerText();
const openCompac = async () => {
    await page.click('#extensionsMenuButton');
    await page.click('#compac_open');
    await page.waitForFunction(() => { const r = document.querySelector('#compac').shadowRoot; return !r.getElementById('review').hidden || /No chat|could not/.test(r.getElementById('overlay').textContent); }, null, { timeout: 60000 });
};
const start = async () => {
    await page.goto(url);
    await page.waitForSelector('#compac_open', { state: 'attached', timeout: 90000 });
    await sleep(3000);
    for (let i = 0; i < 3 && await page.locator('dialog[open] .popup-button-ok').count(); i++) { await page.locator('dialog[open] .popup-button-ok').first().click(); await sleep(800); }
};
const row = (name) => page.locator('#compac .row', { has: page.locator('.title', { hasText: new RegExp(`^${name}$`) }) });
const compact = (id) => page.locator(`#compac #compact-${id}`);
const chatText = () => page.evaluate(() => SillyTavern.getContext().chat.map((m) => m.mes));
const lastPrompt = () => JSON.stringify(ai.requests.at(-1)?.messages ?? []);
async function connectFakeAi() {
    await page.evaluate((aiUrl) => {
        $('#main_api').val('openai').trigger('change');
        $('#chat_completion_source').val('custom').trigger('change');
        $('#custom_api_url_text').val(aiUrl).trigger('input');
        $('#custom_model_id').val('fake-model').trigger('input');
        $('#api_button_openai').trigger('click');
    }, `http://127.0.0.1:${aiPort}/v1`);
    await page.waitForFunction(() => SillyTavern.getContext().onlineStatus !== 'no_connection', null, { timeout: 20000 });
    // Make the full chat fit. Otherwise SillyTavern could trim the originals on its own.
    await page.evaluate(() => {
        Object.assign(SillyTavern.getContext().chatCompletionSettings, {
            openai_max_context: 32000, openai_max_tokens: 500, stream_openai: false,
        });
    });
}
async function send(message) {
    const n = ai.requests.length + 1;
    await page.fill('#send_textarea', message);
    await page.click('#send_but');
    await page.waitForFunction((i) => !document.body.dataset.generating && SillyTavern.getContext().chat.at(-1)?.mes === `Fake reply ${i}.`, n, { timeout: 30000 });
    return lastPrompt();
}

try {
    for (let i = 0; ; i++) {
        try { if ((await fetch(url)).ok) break; } catch { /* not up yet */ }
        if (i > 120) throw new Error('SillyTavern did not start');
        await sleep(1000);
    }
    await start();
    await openCompac();
    check('listed in the Extensions panel too', await page.locator('#extensions_settings2 #compac_open_panel').count() === 1);
    check('without a chat it says so', (await text('#overlay')).includes('No chat is open'));
    await page.locator('#compac #ok').click();

    await page.evaluate(() => { $('#main_api').val('openai').trigger('change'); });
    await page.evaluate(() => SillyTavern.getContext().selectCharacterById(0));
    await page.waitForFunction(() => SillyTavern.getContext().chat.length > 0);
    await page.evaluate(async () => {
        const c = SillyTavern.getContext();
        Object.assign(c.chatCompletionSettings, { openai_max_context: 9000, openai_max_tokens: 500 });
        c.chatCompletionSettings.prompts.find((p) => p.identifier === 'main').content += '{{incvar::presetRuns}}';
        const entry = (uid, name, key, content, more) => ({ uid, key, keysecondary: [], comment: name, content, constant: false, selective: false, order: 100, position: 0, disable: false, probability: 100, useProbability: true, depth: 4, ...more });
        await c.saveWorldInfo('harbour', { entries: { 0: entry(0, 'Marta', ['Marta'], 'Name: Marta\nAppearance: one glass eye\nHabits: whistles'), 1: entry(1, 'Old ferry', ['ferry'], 'The ferry sank in 1902.'), 2: entry(2, 'World rules', [], 'Magic is rare.{{incvar::loreRuns}}{{incglobalvar::loreRuns}}', { constant: true }), 3: entry(3, 'Switched off', ['Marta'], 'Never shown.', { disable: true }) } }, true);
        await c.updateWorldInfoList();
        await c.executeSlashCommandsWithOptions('/world silent=true state=on harbour');
        const reply = await fetch('/api/files/upload', { method: 'POST', headers: c.getRequestHeaders(), body: JSON.stringify({ name: 'marta-notes.txt', data: btoa('Bio: born on a boat\nShopping list: rope') }) });
        (c.extensionSettings.attachments ??= []).push({ url: (await reply.json()).path, name: 'marta-notes.txt', size: 40, created: Date.now() });
        for (let i = 0; i < 90; i++) c.chat.push({ name: i % 2 ? c.name2 : c.name1, is_user: !(i % 2), is_system: false, send_date: new Date().toISOString(), mes: `Scene ${i}. ${'Rain fell on the harbour. '.repeat(18)}`, extra: {} });
        c.chat.push({ name: c.name1, is_user: true, is_system: false, send_date: new Date().toISOString(), mes: 'Where is Marta? <b>x</b>', extra: {} });
        await c.saveChat();
    });
    // SillyTavern counts the prompt in the background, which runs these counters too. Wait for that to finish.
    const everything = () => page.evaluate(() => { const c = SillyTavern.getContext(); return JSON.stringify([c.chat, c.chatMetadata, c.extensionSettings.variables]); });
    await sleep(6000);
    const before = await everything();
    console.log('INFO  counters before opening compac:', before.slice(before.indexOf('{"integrity"')));

    await openCompac();
    const name = await page.evaluate(() => SillyTavern.getContext().name2);
    check('opens on your chat and character', (await text('#title')).startsWith(name), await text('#title'));
    console.log(`INFO  ${(await text('#names')).replace(/\s+/g, ' ')} | ${await text('#status')} | ${await text('#total')}`);
    check('triggered lorebook entry is marked as sent', (await row('Marta').innerText()).includes('keyword found'));
    check('constant entry is marked as always on', (await row('World rules').innerText()).includes('always on'));
    check('other entry is listed but not sent', (await row('Old ferry').innerText()).includes('keyword not mentioned'));
    check('switched-off entry is not listed', await row('Switched off').count() === 0);
    await row('Old ferry').locator('.pin').click();
    check('anchoring works', (await row('Old ferry').innerText()).includes('anchored'));
    await shot('live');
    await page.locator('#compac #names [data-jump=bank]').click();
    check('Data Bank file is listed with its text', (await text('.code')).includes('born on a boat'));
    await page.locator('#compac #names [data-jump=chat]').click();
    check('older messages that do not fit are marked', await page.locator('#compac .row.miss').count() > 0);
    check('message text is shown as text, not run as HTML', (await text('.code')).includes('<b>x</b>'));
    await page.locator('#compac #names [data-jump=preset]').click();
    check('preset is listed', await page.locator('#compac .row').count() > 0);
    const after = await everything();
    const at = [...before].findIndex((ch, i) => ch !== after[i]);
    check('reading changed nothing in the chat', after === before, after === before ? '' : `${before.slice(at - 80, at + 80)} >>> ${after.slice(at - 80, at + 80)}`);
    await page.keyboard.press('Escape');
    check('Escape closes it', !(await page.evaluate(() => document.querySelector('#compac').shadowRoot.querySelector('dialog').open)));

    await page.evaluate(() => document.querySelector('#compac_open_panel').click());
    await page.waitForFunction(() => !document.querySelector('#compac').shadowRoot.getElementById('review').hidden && document.querySelector('#compac').shadowRoot.querySelector('dialog').open, null, { timeout: 60000 });
    check('the Extensions panel button opens it', (await text('#title')).startsWith(name));
    await page.keyboard.press('Escape');
    const situations = await page.locator('#compac #debug-case option').evaluateAll(options => options.map(option => option.value));
    check('debug copy has all eight situations', situations.length === 8 && situations.includes('orbit') && situations.includes('custom'));
    await openCompac();
    await page.locator('#compac #debug-case').selectOption('over');
    check('test story opens', (await text('#title')) === 'Your message is on hold' && await row('Tomas').count() === 1, await text('#status'));
    await shot('debug-over');
    await page.keyboard.press('Control+Enter');
    check('sending a test story sends nothing', (await text('#overlay')).includes('nothing was sent') && await page.evaluate(() => SillyTavern.getContext().chat.length) === JSON.parse(before)[0].length);
    await page.locator('#compac #ok').click();
    await page.locator('#compac #debug-case').selectOption('big');
    check('too many anchors blocks Send', await page.locator('#compac #send').isDisabled(), await text('#status'));
    await page.locator('#compac #debug-case').selectOption('first');
    await page.locator('#compac [name=date]').fill('September 1944'); await page.locator('#compac [name=who]').fill('Tomas'); await page.locator('#compac #clock .primary').click();
    await page.locator('#compac #choose').click(); await page.locator('#compac [data-all=basics]').first().click(); await page.locator('#compac #cancel').click();
    check('start screen unlocks step 3 after choosing anchors', await page.locator('#compac [name=ask]').count() === 3);
    await shot('debug-start');
    const demoChat = await chatText();
    let demoCalls = 0;
    const recordGeneration = (req) => { if (req.url().endsWith('/generate')) demoCalls++; };
    page.on('request', recordGeneration);
    await page.locator('#compac #debug-case').selectOption('compact');
    await compact('draft').click();
    await page.waitForFunction(() => document.querySelector('#compac').shadowRoot.getElementById('compact-text')?.value.trim());
    await page.locator('#compac #compact-log article').nth(2).locator('p').evaluate(p => {
        const range = document.createRange();
        range.selectNodeContents(p);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        p.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
    });
    await compact('quote').click();
    check('a highlighted passage can be kept verbatim', (await compact('text').inputValue()).includes('The ferry was late again.'));
    await compact('approve').waitFor();
    await page.waitForFunction(() => !document.querySelector('#compac').shadowRoot.getElementById('compact-approve').disabled);
    await shot('debug-compact');
    await compact('approve').click();
    await compact('saved').locator('option[value="0"]').waitFor({ state: 'attached' });
    await page.locator('#compac #debug-case').selectOption('orbit');
    await compact('draft').click();
    await page.waitForFunction(() => document.querySelector('#compac').shadowRoot.getElementById('compact-text')?.value.includes('Mira'));
    check('the orbit draft uses its own story offline', !demoCalls && !(await compact('text').inputValue()).includes('Tomas'));
    await compact('discard').click();
    await page.locator('#compac #debug-case').selectOption('custom');
    const notes = 'Ada left at 09:40.\nRin hid the map.';
    await page.locator('#compac #custom-transcript').fill('Ada: I left the harbour at 09:40, before the ferry crossed the bay. A flock of geese followed the ship.\nRin: I hid the map inside the old grandfather clock, where Ada would never think to look for it.');
    await page.locator('#compac #custom-draft').fill(notes);
    await page.locator('#compac #custom-start').click();
    await compact('draft').click();
    await page.waitForFunction(() => document.querySelector('#compac').shadowRoot.getElementById('compact-text')?.value.trim());
    check('custom practice uses the supplied notes offline', !demoCalls && await compact('text').inputValue() === notes && (await text('#compact-log')).includes('09:40'));
    await compact('discard').click();
    page.off('request', recordGeneration);
    check('demo drafts offline without changing the real chat', !demoCalls && JSON.stringify(await chatText()) === JSON.stringify(demoChat));
    await page.locator('#compac #debug-case').selectOption('live');
    await page.waitForFunction((n) => document.querySelector('#compac').shadowRoot.getElementById('title').textContent.startsWith(n), name);
    check('back to your own chat', await row('Tomas').count() === 0 && await compact('text').isHidden() && JSON.stringify(await chatText()) === JSON.stringify(demoChat));
    await page.locator('#compac #theme').selectOption('st'); await shot('live-st-theme');
    await page.setViewportSize({ width: 390, height: 844 }); await shot('live-phone');
    check('no sideways scroll on a phone', await page.evaluate(() => { const d = document.querySelector('#compac').shadowRoot.querySelector('dialog'); return d.scrollWidth <= innerWidth && d.getBoundingClientRect().width <= innerWidth; }));
    await page.setViewportSize({ width: 1280, height: 860 });
    await page.locator('#compac #cancel').click();
    await page.evaluate(() => SillyTavern.getContext().saveSettingsDebounced()); await sleep(2500);

    dispatch('-Release');
    check('normal copy has no test files', !fs.existsSync(path.join(target, 'debug')) && fs.readFileSync(path.join(target, 'src/build.js'), 'utf8').includes('false'));
    await start();
    await page.evaluate(() => SillyTavern.getContext().selectCharacterById(0));
    await page.waitForFunction(() => SillyTavern.getContext().chat.length > 0);
    await openCompac();
    check('normal copy shows your chat and no debug bar', (await text('#title')).startsWith(name) && await page.locator('#compac #debug-case').count() === 0 && (await page.locator('#compac_open').textContent()).trim() === 'compac');
    check('theme choice is remembered', await page.locator('#compac #theme').inputValue() === 'st');
    await page.locator('#compac #cancel').click();

    await connectFakeAi();
    const baseline = await send('Before compaction.');
    check('baseline reaches the provider with both old and recent scenes', baseline.includes('Scene 0.') && baseline.includes('Scene 89.'));
    const source = await chatText();
    const approved = 'Marta remembers the lost GREEN-FERRY-1902.';
    await openCompac();
    await compact('open').click();
    await compact('count').fill('10');
    await compact('count').blur();
    const draftId = ai.requests.length + 1;
    await compact('draft').click();
    await page.waitForFunction((i) => document.querySelector('#compac').shadowRoot.getElementById('compact-text')?.value.includes(`Fake reply ${i}.`), draftId);
    const draft = lastPrompt();
    check('only the selected originals go into the draft request', draft.includes('Scene 0.') && draft.includes('Scene 7.') && !draft.includes('Scene 10.') && !draft.includes('Scene 89.') && !draft.includes('Where is Marta?'));
    await compact('text').fill(approved);
    await page.setViewportSize({ width: 390, height: 844 });
    await shot('compact-phone');
    check('editor fits a phone', await page.evaluate(() => {
        const el = document.querySelector('#compac').shadowRoot.getElementById('home');
        return el.scrollWidth <= el.clientWidth;
    }));
    await page.setViewportSize({ width: 1280, height: 860 });
    await shot('compact-edit');
    await compact('approve').click();
    await compact('saved').locator('option[value="0"]').waitFor({ state: 'attached' });
    await compact('back').click();
    await page.locator('#compac #names [data-jump=memory]').click();
    check('Story memory shows the edited version', (await text('.code')).includes(approved));
    await page.locator('#compac #cancel').click();
    check('approval sends no reply and leaves every original intact', ai.requests.length === draftId && JSON.stringify(await chatText()) === JSON.stringify(source));
    // Reload the entire page to prove the approval survives a new extension instance.
    await sleep(2500);
    await start();
    await page.evaluate(() => SillyTavern.getContext().selectCharacterById(0));
    await page.waitForFunction(() => SillyTavern.getContext().chat.length > 90);
    await connectFakeAi();
    const prompt = await send('After compaction.');
    check('provider gets the approved memory exactly once after reload', prompt.split(approved).length === 2 && !prompt.includes(`Fake reply ${draftId}.`));
    check('provider gets recent chat instead of a duplicate of the compacted scene', !prompt.includes('Scene 0.') && !prompt.includes('Scene 7.') && prompt.includes('Scene 10.') && prompt.includes('Scene 89.') && prompt.includes('After compaction.'));
    check('the original chat survives compaction and generation', JSON.stringify((await chatText()).slice(0, source.length)) === JSON.stringify(source));
    await page.evaluate(() => { SillyTavern.getContext().chat.find((m) => m.mes.startsWith('Scene 0.')).mes = 'The ferry never sank.'; });
    const changed = await send('After editing an original.');
    check('changing a source restores the originals and drops stale memory', changed.includes('The ferry never sank.') && changed.includes('Scene 7.') && !changed.includes(approved));
    await openCompac();
    await compact('open').click();
    check('paused summary retains its wording for repair', await compact('text').inputValue() === approved && await compact('approve').innerText() === 'Reapprove');
    await compact('text').fill('The ferry stayed afloat.');
    await compact('approve').click();
    await page.waitForFunction(() => document.querySelector('#compac').shadowRoot.getElementById('compact-saved').value === 'new');
    await compact('back').click();
    await page.locator('#compac #cancel').click();
    const repaired = await send('After confirming the change.');
    check('only the reapproved version returns', repaired.includes('The ferry stayed afloat.') && !repaired.includes(approved) && !repaired.includes('Scene 7.'));
    check('no errors from compac', !errors.length, errors.join(' | '));

    dispatch('-Remove');
    check('-Remove takes it out', !fs.existsSync(target));
    fs.mkdirSync(target); fs.writeFileSync(path.join(target, 'mine.txt'), 'x');
    let refused = false;
    try { dispatch(); } catch { refused = true; }
    check('a folder that is not compac is left alone', refused && fs.existsSync(path.join(target, 'mine.txt')));
    fs.rmSync(target, { recursive: true });
} catch (error) {
    check('test finished', false, `${error.message.slice(0, 700)} ${errors.join(' | ')}`);
    await shot('failed');
} finally {
    await browser.close(); st.kill(); ai.close();
}
process.exit(failed ? 1 : 0);
