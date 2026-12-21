import { DEBUG } from './src/build.js';
import { createScreen } from './src/screen.js';
import { readSession } from './src/session.js';
import { Compaction } from './src/compaction.js';
import { PromptBridge } from './src/prompt-bridge.js';
import { getStringHash } from '../../../utils.js';

const ctx = () => SillyTavern.getContext();
const settings = () => (ctx().extensionSettings.compac ??= { theme: 'dark' });

const screen = createScreen({
    theme: () => settings().theme,
    onTheme: (theme) => { settings().theme = theme; ctx().saveSettingsDebounced(); },
});
const debug = DEBUG ? (await import('./debug/debug.js')).attachDebug(screen, openSession) : null;
const compaction = new Compaction(screen, ctx, getStringHash, openSession);
new PromptBridge(ctx, getStringHash).install();

let latest = 0;
/** Shows the chat and character that are open right now. */
async function openSession() {
    const run = ++latest;
    debug?.reset();
    screen.openMessage('Reading this chat', '<p>Counting tokens. A long chat can take a few seconds the first time.</p>');
    try {
        const session = await readSession(ctx(), getStringHash);
        if (run !== latest || !screen.isOpen() || debug?.isFake()) return;
        if (session?.canCompact) session.onCompact = () => compaction.open();
        if (session) screen.open(session);
        else screen.openMessage('No chat is open', '<p>Open a chat with a character first. compac shows what belongs to that chat.</p>');
    } catch (error) {
        console.error('[compac]', error);
        if (run === latest) screen.openMessage('compac could not read this chat', '<p>Nothing was changed. The details are in the browser console (F12).</p>');
    }
}

const button = document.createElement('div');
button.id = 'compac_open';
button.className = 'list-group-item flex-container flexGap5 interactable';
button.tabIndex = 0;
button.innerHTML = `<div class="fa-solid fa-anchor extensionsMenuExtensionButton"></div><span>compac${DEBUG ? ' (debug)' : ''}</span>`;
button.addEventListener('click', openSession);
document.getElementById('extensionsMenu').append(button);

const panel = document.createElement('div');
panel.id = 'compac_settings';
panel.innerHTML = `<div class="inline-drawer">
    <div class="inline-drawer-toggle inline-drawer-header"><b>compac${DEBUG ? ' (debug)' : ''}</b><div class="inline-drawer-icon fa-solid fa-circle-chevron-down down"></div></div>
    <div class="inline-drawer-content"><p>See what fits. Compact older messages into summaries you approve. Your original chat stays intact.</p><input id="compac_open_panel" class="menu_button" type="button" value="Open compac"></div>
</div>`;
panel.querySelector('#compac_open_panel').addEventListener('click', openSession);
document.getElementById('extensions_settings2').append(panel);

const { eventSource, eventTypes } = ctx();
// A different chat means different facts, files and lorebooks, so never keep showing the old one.
eventSource.on(eventTypes.CHAT_CHANGED, () => { if (screen.isOpen() && !debug?.isFake()) openSession(); });
