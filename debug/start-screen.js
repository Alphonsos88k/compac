// The planned start screen. It stays in the debug build until clock, facts and anchors can really be saved.
import { helpButton } from '../src/screen.js';
import { esc, plural } from '../src/text.js';
import { plan, withChoices } from '../src/budget.js';

const help = {
    clock: 'compac uses this to leave out things that have not happened yet. You set it; the AI never changes it.',
    travel: 'Then compac keeps two orders: the calendar, and the order each traveller lived it in. Tomas can get orange eyes in 1881 and still have them in 1944.',
    mode: 'This is the pause between pressing Send and the AI getting your message.',
};
const ASK = [['cuts', 'When something will not fit (recommended)'], ['always', 'Before every message'], ['never', 'Never. Send anchors plus whatever fits']];
const TOUCHES = [
    ['Lorebook and Data Bank', 'Only read.', 'Anchored lines are copied into the message. If you edit the original, the anchor follows.'],
    ['Chat messages', 'Never changed.', 'The chat only remembers which facts and anchors belong to it.'],
    ['Preset, character card', 'Only measured,', 'to see how much room they take.'],
    ['The message you send', 'Anchors and memory are added', 'to that one message.'],
    ['compac\'s own files', 'Saved automatically', 'in your SillyTavern user folder.'],
];

export function showStartScreen(screen, story, isSetUp) {
    const setup = { clock: isSetUp ? { date: 'September 1944', who: 'Tomas', travel: true } : null, editClock: false, ask: 'cuts', facts: 0 };
    let { items } = story;

    const clockStep = (c) => (c && !setup.editClock
        ? `<div><h2>Where the story is now${helpButton('clock')}</h2><p class="dim">${esc(c.date)}, following ${esc(c.who)}${c.travel ? ', with time travel' : ''}</p></div><button class="btn" id="change-clock">Change</button>`
        : `<div><h2>Where is your story now?${helpButton('clock')}</h2><form class="form" id="clock"><label>Date in the story<input name="date" required placeholder="September 1944" value="${esc(c?.date ?? '')}"></label><label>Who does it follow?<input name="who" required placeholder="Tomas" value="${esc(c?.who ?? '')}"></label><label class="check"><input type="checkbox" name="travel" ${c?.travel ? 'checked' : ''}> My story has time travel${helpButton('travel')}</label><button class="btn primary">Continue</button></form></div>`);
    const anchorStep = (c, own, facts) => (!c ? '<div><h2>What must the AI never forget?</h2></div>'
        : `<div><h2>What must the AI never forget?${helpButton('anchor')}</h2><p class="dim">${own + facts ? `${plural(own, 'entry', 'entries')} anchored, ${plural(facts, 'fact', 'facts')} saved.` : 'Start with what you already have. compac found:'}</p>
            <ul class="sources"><li style="--c:var(--lore)"><b>Lorebook</b> Lake Bay, 5 entries</li><li style="--c:var(--bank)"><b>Data Bank</b> 4 files. Add more in the Data Bank and they show up here.</li></ul>
            <div class="next" style="margin-top:12px"><button class="btn ${own + facts ? '' : 'primary'}" id="choose">Choose anchors</button></div>
            <form class="form or" id="fact"><label class="wide">Or write down one thing yourself<input name="text" required placeholder="Tomas has orange eyes."></label><label>When did it happen?<input name="date" placeholder="April 1881"></label><button class="btn">Save fact</button></form></div>`);

    function render() {
        const c = setup.clock, live = items.filter((i) => !i.gone), missed = plan(live, story).missed.length;
        const own = live.filter((i) => ['lore', 'bank'].includes(i.part) && (i.all || i.picked.length)).length;
        const facts = live.filter((i) => i.fact && !i.name.startsWith('Scene')).length;
        const ready = !!c && own + facts > 0;
        const page = screen.openPage(`<div class="inner"><header><div><h1>compac</h1><p class="dim">Test story: Lake Bay</p></div><button class="btn plain" id="shut">Close</button></header>
            <p class="lead">${ready ? 'All set. You can close this and keep writing. compac speaks up when your story no longer fits.' : 'The AI can only read part of a long story. You anchor what it must always know, and compac fills the rest.'}</p>
            <ol class="steps"><li><span class="n">1</span>${clockStep(c)}</li><li class="${c ? '' : 'locked'}"><span class="n">2</span>${anchorStep(c, own, facts)}</li><li class="${ready ? '' : 'locked'}"><span class="n">3</span><div><h2>When should compac stop and ask you?${ready ? helpButton('mode') : ''}</h2>${ready ? `<div class="choices" style="margin-top:6px">${ASK.map(([v, l]) => `<label><input type="radio" name="ask" value="${v}" ${setup.ask === v ? 'checked' : ''}> ${l}</label>`).join('')}</div>` : ''}</div></li></ol>
            ${ready ? `<div class="next"><button class="btn primary" id="preview">See what the AI will get</button><span class="dim">${missed ? `${plural(missed, 'item does', 'items do')} not fit right now.` : 'Everything fits right now.'}</span></div>` : ''}
            <details><summary>compac never changes your chat, lorebooks, Data Bank or character card. See what it does.</summary><table class="touch">${TOUCHES.map(([what, bold, rest]) => `<tr><th>${what}</th><td><b>${bold}</b> ${rest}</td></tr>`).join('')}</table></details></div>`, { help, onCancel: null });
        const on = (id, event, fn) => page.querySelector(`#${id}`)?.addEventListener(event, (ev) => { ev.preventDefault(); fn(ev); });
        on('shut', 'click', screen.close);
        on('change-clock', 'click', () => { setup.editClock = true; render(); });
        on('clock', 'submit', (ev) => { const d = Object.fromEntries(new FormData(ev.target)); setup.clock = { ...d, travel: !!d.travel }; setup.editClock = false; render(); });
        on('fact', 'submit', (ev) => {
            const d = Object.fromEntries(new FormData(ev.target));
            items = [withChoices({ part: 'memory', name: d.text, lines: [d.text], all: true, auto: 'true now', fact: { Date: d.date || 'Not set', Source: 'Written by you' } }, 1000 + setup.facts++), ...items];
            render();
        });
        on('choose', 'click', () => review('Choose your anchors', 'Anchors are always sent. Open an entry and click the lines the AI must always know.'));
        on('preview', 'click', () => review('What the AI will get next'));
        page.querySelectorAll('[name=ask]').forEach((b) => { b.onchange = () => { setup.ask = b.value; }; });
    }
    function review(title, status) {
        screen.open({ ...story, items, title, status, help, onCancel: () => { items = screen.items(); render(); } });
    }
    render();
}
