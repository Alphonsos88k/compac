import { basicLines, withChoices } from '../src/budget.js';
import { STORY } from './story.js';
import { showStartScreen } from './start-screen.js';
import { practice } from './practice.js';
import { scenarios } from './scene.js';
import { customPractice } from './custom.js';
import { esc } from '../src/text.js';

const STYLE = `<style>
#debug .bar-debug { display: flex; flex-wrap: wrap; gap: 6px 16px; align-items: center; padding: 6px 12px; margin-bottom: 6px; border-radius: 6px; background: #21252b; color: #abb2bf; font: 13px/1.4 system-ui, sans-serif; }
#debug label { display: inline-flex; gap: 6px; align-items: center; }
#debug select { font: inherit; padding: 3px 6px; border: 1px solid #181a1f; border-radius: 4px; background: #2c313c; color: #d7dae0; }
.st[data-width=phone] { width: 375px; max-width: 100%; }
</style>`;
const SITUATIONS = [
    ['live', 'Your open chat'],
    ['custom', 'Practice with your own scene'],
    ...Object.entries(scenarios).map(([key, scene]) => [key, scene.title]),
    ['over', 'Test: story no longer fits'],
    ['big', 'Test: too many anchors'],
    ['first', 'Test: first time opening compac'],
    ['ready', 'Test: already set up'],
];
export const NAMES = ['Tomas', 'Ilse', 'Ren', 'Pip', 'Bramble'];

function storyFor(kind) {
    const items = STORY.map(withChoices);
    if (kind === 'first') items.forEach((i) => { if (i.part === 'memory' && !i.name.startsWith('Scene')) i.gone = true; });
    else items.filter((i) => i.part === 'lore' && ['Tomas', 'Ilse'].includes(i.name)).forEach((i) => { i.picked = basicLines(i); });
    if (kind === 'big') items.forEach((i) => { if (i.name.startsWith('Scene') || i.part === 'chat' || i.name === 'Lake Bay history') i.all = true; });
    return { items, window: 75000, reply: 1600, names: NAMES, openItem: 'Tomas' };
}

/** Adds a bar above the screen with invented situations. Real chats are never touched by them. */
export function attachDebug(screen, openLive) {
    const slot = screen.root.getElementById('debug');
    const options = (list) => list.map(([value, label]) => `<option value="${esc(value)}">${esc(label)}</option>`).join('');
    slot.innerHTML = `${STYLE}<div class="bar-debug"><b>Debug</b><label>Situation <select id="debug-case">${options(SITUATIONS)}</select></label><label>Width <select id="debug-width">${options([['desktop', 'Full'], ['phone', 'Phone']])}</select></label></div>`;
    const situation = slot.querySelector('#debug-case');
    const back = (title, text) => screen.message(title, `<p>${text}</p>`, 'Back');

    function show(kind) {
        if (kind === 'live') return openLive();
        if (kind === 'custom') return customPractice(screen, openLive);
        if (Object.hasOwn(scenarios, kind)) return practice(screen, openLive, scenarios[kind]);
        const story = storyFor(kind);
        if (kind === 'first' || kind === 'ready') return showStartScreen(screen, story, kind === 'ready');
        screen.open({
            ...story, held: true, title: 'Your message is on hold',
            onSend: (p) => back('Test finished', `In a real chat the message would go out now, with ${p.missed.length} left out. This was a test: nothing was sent.`),
            onCancel: () => back('Test finished', 'In a real chat your message would stay unsent. This was a test: nothing was changed.'),
        });
    }
    situation.onchange = () => show(situation.value);
    slot.querySelector('#debug-width').onchange = (ev) => { screen.root.getElementById('st').dataset.width = ev.target.value; };
    return { reset: () => { situation.value = 'live'; }, isFake: () => situation.value !== 'live' };
}
