import { MARGIN, PARTS, anchoredSize, basicLines, isLocked, partOf, pickedSize, plan, sizeOf, withChoices } from './budget.js';
import { ICON, esc, fmt, makePainter, plural } from './text.js';

const HELP = {
    anchor: 'An anchor always goes into the message. You can anchor a whole entry, or open it and pick only the lines that matter. Everything without an anchor fills the space that is left.',
    basics: 'Picks lines that start with words like Name, Age, Appearance or Bio. You can change the choice line by line.',
};
export const helpButton = (key) => `<button class="q" type="button" data-q="${key}" aria-label="What is this?" aria-expanded="false">?</button>`;
const SHORTCUTS = [['Up, Down', 'Move through entries'], ['Alt+Up, Alt+Down', 'Move the entry in its section'], ['A', 'Anchor or remove anchor'], ['X', 'Leave out or put back'], ['E', 'Rewrite'], ['/', 'Search'], ['Ctrl+Z', 'Undo'], ['Ctrl+Enter', 'Send'], ['Esc', 'Cancel or go back']];

const LAYOUT = `<link rel="stylesheet" href="${new URL('./screen.css', import.meta.url)}">
<dialog aria-label="compac"><div id="debug"></div><div class="st" id="st"><div class="app" id="app">
    <main class="page home" id="home" hidden></main>
    <div class="page review" id="review" hidden>
        <header class="head">
            <div class="grow"><h1 id="title"></h1><p id="status" aria-live="polite"></p></div>
            <select id="theme" class="desktop" aria-label="Theme"><option value="dark">One Dark Pro</option><option value="st">SillyTavern theme</option><option value="light">One Light</option></select>
            <button class="btn plain desktop" id="help" title="Keyboard shortcuts (?)">Shortcuts</button>
            <div class="actions"><button class="btn" id="cancel" title="Esc">Cancel</button><button class="btn primary" id="send" title="Ctrl+Enter">Send</button></div>
        </header>
        <section class="map" aria-label="What the AI will read">
            <div class="bar" id="bar"></div>
            <div class="names" id="names"></div>
            <div class="key num"><span><i></i>Anchored, always sent</span><span><i class="light"></i>The rest, fills what is left</span><span class="total" id="total"></span></div>
        </section>
        <div class="work">
            <div class="left">
                <div class="search"><input type="search" id="search" placeholder="Search all sections" aria-label="Search all sections"><button class="btn" id="undo" title="Ctrl+Z">Undo</button></div>
                <div class="tree" id="tree"></div>
            </div>
            <aside class="right" id="right" aria-label="Open entry"></aside>
        </div>
    </div>
    <div class="tip" id="tip" role="note" hidden></div>
    <div class="overlay" id="overlay" role="alertdialog" hidden></div>
</div></div></dialog>`;

/**
 * The review screen. It lives in a shadow root, so SillyTavern's styles and compac's cannot affect each other.
 * `view` for open(): items, window, reply, title, names; `held` when a message waits; `preview` when nothing can be saved or sent.
 */
export function createScreen({ theme, onTheme }) {
    const host = document.createElement('div');
    host.id = 'compac';
    const root = host.attachShadow({ mode: 'open' });
    root.innerHTML = LAYOUT;
    document.body.append(host);
    const $ = (id) => root.getElementById(id);
    const dialog = root.querySelector('dialog');

    let view = { items: [], window: 1, reply: 0 }, paint = makePainter([]);
    let open = new Set(), current = null, query = '', undo = [], editing = false;

    const byId = (id) => view.items.find((i) => i.id === id);
    const visible = () => view.items.filter((i) => !i.gone);
    const canChange = (id) => byId(id) && !isLocked(byId(id));

    function showDialog() {
        $('st').dataset.theme = $('theme').value = theme();
        if (!dialog.open) dialog.showModal();
        $('overlay').hidden = $('tip').hidden = true;
        $('right').classList.remove('open');
    }
    function openView(next) {
        view = { ...next, items: next.items.map(withChoices) };
        paint = makePainter(view.names ?? []);
        query = $('search').value = ''; undo = []; editing = false;
        open = new Set([view.openPart ?? 'lore']);
        current = (visible().find((i) => i.name === view.openItem) ?? visible().find((i) => open.has(i.part)) ?? visible()[0])?.id ?? null;
        showDialog();
        $('home').hidden = true; $('review').hidden = false;
        render();
        $('search').focus();
    }
    const close = () => dialog.close();
    // Escape is handled below; this stops the browser from closing the dialog on its own.
    dialog.addEventListener('cancel', (ev) => ev.preventDefault());

    function change(fn) { undo.push(JSON.stringify(view.items)); fn(); render(); }
    function undoLast() { if (undo.length) { view.items = JSON.parse(undo.pop()); editing = false; render(); } }

    function stateLabel(item, state) {
        const lines = plural(item.picked.length, 'line', 'lines');
        return {
            locked: item.lockedAs ?? item.idle ?? 'always sent', all: 'anchored', lines: `${lines} anchored`, 'whole+lines': `${lines} anchored, rest fits too`,
            whole: `sent: ${item.auto}`, miss: 'does not fit', part: 'only the newest part fits', idle: item.idle ?? 'not needed right now', off: 'left out by you',
        }[state];
    }
    function statusText(p) {
        const missed = p.missed.length;
        if (p.over > 0) {
            const mine = visible().some((i) => !isLocked(i) && (i.all || i.picked.length));
            return mine ? `Your anchors are ${fmt(p.over)} tokens too big. Remove some, or anchor only the lines that matter.` : `The parts SillyTavern always sends are ${fmt(p.over)} tokens too big for this context size.`;
        }
        const fit = missed ? `${plural(missed, 'item does', 'items do')} not fully fit.` : 'Everything fits.';
        if (view.preview) return `Try-out: anchors are not saved or sent yet. ${fit}`;
        return view.status ?? `${view.held ? 'Nothing has been sent yet. ' : ''}${fit}${missed ? ' Anchor what matters; the rest fills itself.' : ''}`;
    }

    function render() {
        const p = plan(visible(), view);
        const bars = PARTS.map((s) => {
            const mine = visible().filter((i) => i.part === s.id);
            return { ...s, sent: mine.reduce((n, i) => n + p.sent[i.id], 0), solid: mine.reduce((n, i) => n + anchoredSize(i), 0) };
        });
        renderHead(p);
        renderMap(bars, p);
        renderTree(bars, p);
        if (!editing) renderEntry();
    }
    function renderHead(p) {
        const missed = p.missed.length, over = p.over > 0;
        $('title').textContent = view.title;
        $('status').className = over ? 'bad' : 'dim';
        $('status').textContent = statusText(p);
        $('send').hidden = !view.held; $('send').disabled = over;
        $('send').textContent = missed && !over ? `Send without ${missed === 1 ? 'it' : `those ${missed}`}` : 'Send';
        $('cancel').textContent = view.held ? 'Cancel' : view.preview ? 'Close' : 'Done';
        $('undo').disabled = !undo.length;
    }
    function renderMap(bars, p) {
        const reserve = view.reply + MARGIN, total = p.used + reserve, scale = Math.max(view.window, total), free = scale - total;
        const width = (n) => `width:${(n / scale) * 100}%`;
        $('bar').innerHTML = bars.map((b) => `<button style="--c:var(--${b.id});${width(b.sent)}" ${b.sent ? '' : 'hidden'} data-jump="${b.id}" title="${b.name}: ${fmt(b.sent)} tokens" aria-label="${b.name}, ${fmt(b.sent)} tokens"><b style="width:${b.sent ? (b.solid / b.sent) * 100 : 0}%"></b></button>`).join('')
            + `<button style="--c:var(--reserve);${width(reserve)}" title="Reply ${fmt(view.reply)}, safety margin ${fmt(MARGIN)}" aria-label="Kept free"></button>${free ? `<span style="${width(free)}" title="Unused: ${fmt(free)}"></span>` : ''}`;
        $('names').innerHTML = bars.map((b) => `<button style="--c:var(--${b.id})" data-jump="${b.id}">${b.name}<span class="num">${fmt(b.sent)}</span></button>`).join('')
            + `<span class="dim" style="--c:var(--reserve)">Kept free for the reply<span class="num">${fmt(reserve)}</span></span>`;
        $('total').textContent = `${view.preview ? 'about ' : ''}${fmt(total)} of ${fmt(view.window)} tokens`;
    }
    function renderTree(bars, p) {
        const top = $('tree').scrollTop, find = query.toLowerCase();
        $('tree').innerHTML = bars.map((s) => {
            const mine = visible().filter((i) => i.part === s.id && (!find || `${i.name} ${i.lines.join(' ')}`.toLowerCase().includes(find)));
            return find && !mine.length ? '' : sectionHtml(s, mine, p, open.has(s.id) || !!find);
        }).join('') || '<p class="dim" style="padding:20px 16px">Nothing found.</p>';
        $('tree').scrollTop = top;
    }
    function sectionHtml(s, mine, p, isOpen) {
        const count = mine.filter((i) => i.all || i.picked.length).length, out = mine.filter((i) => p.missed.includes(i)).length;
        const info = s.locked ? 'always sent' : [mine.length ? count ? `${count} anchored` : 'no anchors' : 'empty', out ? `<span class="bad">${out} ${out === 1 ? 'does' : 'do'} not fit</span>` : ''].filter(Boolean).join(', ');
        const actions = s.locked || !mine.some((i) => !isLocked(i)) ? '' : `<br>${s.basics && mine.some((i) => !isLocked(i) && basicLines(i).length) ? '<button class="btn" data-all="basics">Anchor the basics</button>' : ''}<button class="btn" data-all="clear">Clear anchors</button>${helpButton(s.basics ? 'basics' : 'anchor')}`;
        const body = isOpen ? `<div class="how">${mine.length ? s.how : s.id === 'memory' ? 'Nothing saved yet. Facts and shortened scenes will appear here.' : 'Nothing here for this chat.'}${actions}</div>${mine.map((i) => rowHtml(i, p)).join('')}` : '';
        return `<section class="sec ${isOpen ? 'open' : ''}" style="--c:var(--${s.id})"><button class="sechead" data-sec="${s.id}" aria-expanded="${isOpen}">${ICON.chevron}<span class="name">${s.name}</span><span class="info">${info}</span><span class="num">${fmt(s.sent)}</span></button>${body}</section>`;
    }
    function rowHtml(i, p) {
        const s = p.state[i.id], locked = s === 'locked', anchored = i.all || i.picked.length;
        const cls = { miss: 'miss', part: 'miss', off: 'off', idle: 'idle' }[s] ?? 'on';
        const partly = p.sent[i.id] && p.sent[i.id] !== sizeOf(i);
        return `<div class="row ${cls} ${i.id === current ? 'current' : ''}" data-id="${i.id}" tabindex="${i.id === current ? 0 : -1}" ${locked ? '' : 'draggable="true"'}>
            <button class="icon pin" ${locked ? 'disabled' : ''} aria-pressed="${i.all ? 'true' : i.picked.length ? 'mixed' : 'false'}" title="${locked ? 'Sent by SillyTavern' : 'Anchor the whole entry (A)'}" aria-label="Anchor">${locked ? ICON.lock : ICON.anchor}</button>
            <div style="min-width:0"><div class="title">${esc(i.name)}</div><span class="state ${anchored ? 'anch' : ''}">${esc(stateLabel(i, s))}${i.from ? ` <span class="from">${esc(i.from)}</span>` : ''}</span></div>
            <span class="num">${partly ? `${fmt(p.sent[i.id])} <span class="dim">of ${fmt(sizeOf(i))}</span>` : fmt(sizeOf(i))}</span>
            ${locked ? '' : `<button class="icon out" title="${i.off ? 'Put back' : 'Leave out of this message'} (X)" aria-label="${i.off ? 'Put back' : 'Leave out'}">${i.off ? ICON.back : ICON.x}</button>`}</div>`;
    }

    function entryNote(i) {
        if (isLocked(i)) return 'Sent by SillyTavern. Edit it there.';
        if (i.off) return 'Left out of this message.';
        if (i.all) return `Whole entry anchored: ${fmt(sizeOf(i))} tokens.`;
        return i.picked.length ? `${plural(i.picked.length, 'line', 'lines')} anchored: ${fmt(pickedSize(i))} tokens instead of ${fmt(sizeOf(i))}.` : 'Click a line to anchor just that line.';
    }
    function lineHtml(i, text, n) {
        const pickable = !isLocked(i) && !i.off, on = i.all || i.picked.includes(n), flagged = i.flag?.[n];
        const body = `<span class="mark">${pickable ? ICON.anchor : ''}</span><span class="no">${n + 1}</span><span><span class="${flagged ? 'wavy' : ''}">${paint(text)}</span>${flagged ? ` <span class="hint bad">${esc(flagged)}</span>` : ''}</span>`;
        return pickable ? `<button class="ln ${on ? 'sel' : ''}" data-line="${n}" aria-pressed="${on}">${body}</button>` : `<div class="ln">${body}</div>`;
    }
    function renderEntry() {
        const i = byId(current);
        if (!i) { $('right').innerHTML = ''; return; }
        const s = partOf(i), locked = isLocked(i), scroll = $('right').dataset.id === String(i.id) ? $('right').querySelector('.code')?.scrollTop : 0;
        const canBasics = s.basics && !locked && !i.all && basicLines(i).length;
        $('right').dataset.id = i.id;
        $('right').style.setProperty('--c', `var(--${s.id})`);
        $('right').innerHTML = `<div class="tab"><div class="file"><span>${s.name}</span> / ${esc(i.name)}</div>${canRewrite(i) ? '<button class="btn plain" id="edit" title="E">Rewrite</button>' : ''}<button class="icon close" aria-label="Close entry">${ICON.x}</button></div>
            <div class="code">${i.lines.map((text, n) => lineHtml(i, text, n)).join('')}${i.folded ? `<div class="ln"><span></span><span class="no"></span><span class="hint">${fmt(i.folded)} more ${i.foldedAs ?? 'lines, shortened in this test story'}</span></div>` : ''}</div>
            ${i.fact ? `<dl class="facts">${Object.entries(i.fact).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>` : ''}
            <div class="foot"><span class="grow">${entryNote(i)}</span>${canBasics ? '<button class="btn" id="basics">Anchor the basics</button>' : ''}${locked ? '' : `<button class="btn" id="whole">${i.all ? 'Remove anchor' : 'Anchor all of it'}</button>`}</div>`;
        $('right').querySelector('.code').scrollTop = scroll ?? 0;
    }
    const canRewrite = (i) => !!i && !view.preview && !isLocked(i) && !i.wordForWord;
    const pickBasics = (i) => { i.picked = basicLines(i); i.off = false; };

    $('right').addEventListener('click', (ev) => {
        const line = ev.target.closest('[data-line]')?.dataset.line;
        if (line !== undefined) { toggleLine(Number(line)); $('right').querySelector(`[data-line="${line}"]`)?.focus(); } else if (ev.target.closest('.close')) $('right').classList.remove('open');
        else if (ev.target.id === 'edit') startEdit();
        else if (ev.target.id === 'basics') change(() => pickBasics(byId(current)));
        else if (ev.target.id === 'whole') toggleAnchor(current);
    });
    function toggleLine(n) {
        change(() => {
            const i = byId(current);
            if (i.all) { i.all = false; i.picked = i.lines.map((_, x) => x).filter((x) => x !== n); } else i.picked = i.picked.includes(n) ? i.picked.filter((x) => x !== n) : [...i.picked, n].sort((a, b) => a - b);
        });
    }
    function toggleAnchor(id) { if (canChange(id)) change(() => { const i = byId(id); i.all = !i.all; i.off = false; if (!i.all) i.picked = []; }); }
    function toggleOut(id) { if (canChange(id)) change(() => { const i = byId(id); i.off = !i.off; if (i.off) { i.all = false; i.picked = []; } }); }

    function startEdit() {
        const i = byId(current);
        if (!canRewrite(i)) return;
        editing = true;
        const before = i.lines.join('\n'), own = i.part === 'memory' && !i.folded;
        $('right').querySelectorAll('.code, .facts').forEach((n) => n.remove());
        $('right').querySelector('.tab').insertAdjacentHTML('afterend', '<textarea id="editor" aria-label="New wording"></textarea>');
        $('right').querySelector('.foot').innerHTML = `<span class="grow">${own ? 'Once, or keep it for good?' : 'Only for this message. The original stays as it is.'}</span><button class="btn plain" id="stop">Cancel</button>${own ? '<button class="btn" id="keep">Keep for good</button>' : ''}<button class="btn primary" id="once">Use once</button>`;
        $('editor').value = before; $('editor').focus();
        const done = (save) => {
            const text = $('editor').value;
            editing = false;
            if (!save || text === before) return render();
            change(() => {
                const x = byId(current), chosen = new Set(x.picked.map((n) => x.lines[n]));
                if (x.total) x.total += Math.round((text.length - before.length) / 4);
                x.lines = text.split('\n').filter(Boolean); x.flag = null;
                x.picked = x.lines.flatMap((l, n) => (chosen.has(l) ? [n] : []));
            });
        };
        $('stop').onclick = () => done(false); $('once').onclick = () => done(true);
        if ($('keep')) $('keep').onclick = () => done(true);
    }

    function select(id) {
        current = id; editing = false; render();
        const row = $('tree').querySelector(`[data-id="${id}"]`);
        row?.focus({ preventScroll: true }); row?.scrollIntoView({ block: 'nearest' });
    }
    $('tree').addEventListener('click', (ev) => {
        const sec = ev.target.closest('.sechead'), all = ev.target.closest('[data-all]'), row = ev.target.closest('.row');
        if (sec) {
            const id = sec.dataset.sec;
            if (open.has(id)) open.delete(id); else open.add(id);
            render(); $('tree').querySelector(`[data-sec="${id}"]`).focus();
        } else if (all) {
            const id = all.closest('.sec').querySelector('.sechead').dataset.sec;
            change(() => visible().filter((i) => i.part === id && !isLocked(i)).forEach((i) => { if (all.dataset.all === 'clear') { i.all = false; i.picked = []; } else if (!i.all) pickBasics(i); }));
        } else if (row) {
            const id = Number(row.dataset.id);
            if (ev.target.closest('.pin')) toggleAnchor(id);
            else if (ev.target.closest('.out')) toggleOut(id);
            else { select(id); $('right').classList.add('open'); }
        }
    });
    root.querySelector('.map').addEventListener('click', (ev) => {
        const id = ev.target.closest('[data-jump]')?.dataset.jump;
        if (!id) return;
        open = new Set([id]); query = $('search').value = ''; editing = false;
        current = visible().find((i) => i.part === id)?.id ?? current;
        render();
        $('tree').querySelector(`[data-sec="${id}"]`).scrollIntoView({ block: 'start' });
    });

    /** Order inside a section decides what goes in first when space runs out. */
    function moveTo(id, targetId, after) {
        if (id === targetId || byId(id)?.part !== byId(targetId)?.part) return;
        change(() => { const { items } = view, i = byId(id); items.splice(items.indexOf(i), 1); items.splice(items.indexOf(byId(targetId)) + (after ? 1 : 0), 0, i); });
    }
    let dragged = null;
    const clearDrop = () => $('tree').querySelectorAll('.over-top, .over-bottom').forEach((r) => r.classList.remove('over-top', 'over-bottom'));
    const below = (ev, row) => { const r = row.getBoundingClientRect(); return ev.clientY > r.top + r.height / 2; };
    $('tree').addEventListener('dragstart', (ev) => { dragged = Number(ev.target.closest('.row').dataset.id); ev.dataTransfer.effectAllowed = 'move'; });
    $('tree').addEventListener('dragover', (ev) => {
        clearDrop();
        const row = ev.target.closest('.row');
        if (!row || byId(Number(row.dataset.id)).part !== byId(dragged)?.part) return;
        ev.preventDefault(); row.classList.add(below(ev, row) ? 'over-bottom' : 'over-top');
    });
    $('tree').addEventListener('drop', (ev) => { const row = ev.target.closest('.row'); clearDrop(); if (row) { ev.preventDefault(); moveTo(dragged, Number(row.dataset.id), below(ev, row)); } });
    $('tree').addEventListener('dragend', () => { dragged = null; clearDrop(); });
    $('search').oninput = (ev) => { query = ev.target.value; render(); };
    $('undo').onclick = undoLast;
    $('theme').onchange = (ev) => { $('st').dataset.theme = ev.target.value; onTheme(ev.target.value); };

    function message(title, body, button = 'Close', onOk = null) {
        $('overlay').innerHTML = `<h1>${title}</h1>${body}<button class="btn" id="ok">${button}</button>`;
        $('overlay').hidden = false;
        $('ok').onclick = () => { $('overlay').hidden = true; onOk?.(); };
        $('ok').focus();
    }
    const send = () => { const p = plan(visible(), view); if (view.held && p.over <= 0) view.onSend?.(p); };
    const cancel = () => (view.onCancel ? view.onCancel() : close());
    const shortcuts = () => message('Keyboard shortcuts', `<div class="keys">${SHORTCUTS.map(([k, v]) => `<span><kbd>${k}</kbd></span><span>${v}</span>`).join('')}</div>`);
    $('send').onclick = send; $('cancel').onclick = cancel; $('help').onclick = shortcuts;

    root.addEventListener('click', (ev) => {
        const b = ev.target.closest('.q'), was = b?.getAttribute('aria-expanded') === 'true';
        root.querySelectorAll('.q[aria-expanded=true]').forEach((x) => x.setAttribute('aria-expanded', 'false'));
        $('tip').hidden = true;
        if (!b) return;
        ev.preventDefault(); ev.stopPropagation();
        if (was) return;
        b.setAttribute('aria-expanded', 'true');
        $('tip').textContent = { ...HELP, ...view.help }[b.dataset.q]; $('tip').hidden = false;
        const app = $('app').getBoundingClientRect(), at = b.getBoundingClientRect(), tip = $('tip').getBoundingClientRect(), under = at.bottom - app.top + 6;
        $('tip').style.left = `${Math.max(12, Math.min(at.left - app.left - 20, app.width - tip.width - 12))}px`;
        $('tip').style.top = `${under + tip.height > app.height - 8 ? at.top - app.top - tip.height - 6 : under}px`;
    }, true);

    function step(delta, moving) {
        const ids = [...$('tree').querySelectorAll('.row')].map((r) => Number(r.dataset.id)), next = ids[ids.indexOf(current) + delta];
        if (next === undefined) return;
        if (!moving) return select(next);
        if (canChange(current) && canChange(next)) moveTo(current, next, delta > 0);
        select(current);
    }
    function escape(typing) {
        if (!$('overlay').hidden) return $('ok')?.click();
        if (!$('tip').hidden) { $('tip').hidden = true; return; }
        if ($('review').hidden) return cancel();
        if (editing) return $('stop').click();
        if (typing && query) { query = $('search').value = ''; return select(current); }
        if ($('right').classList.contains('open') && getComputedStyle($('right')).position === 'absolute') return $('right').classList.remove('open');
        cancel();
    }
    // Runs before SillyTavern's own shortcuts, which would otherwise swipe or regenerate behind the screen.
    window.addEventListener('keydown', (ev) => {
        if (!dialog.open) return;
        ev.stopImmediatePropagation();
        const target = ev.composedPath()[0], typing = target.matches?.('textarea, input, select'), mod = ev.ctrlKey || ev.metaKey, key = ev.key.toLowerCase();
        const stop = (fn) => { ev.preventDefault(); fn(); };
        if (ev.key === 'Escape') return stop(() => escape(typing));
        if (!$('overlay').hidden || $('review').hidden) return;
        if (mod && ev.key === 'Enter') return stop(send);
        if (typing) return;
        if (mod) { if (key === 'z') stop(undoLast); return; }
        const act = { arrowdown: () => step(1, ev.altKey), arrowup: () => step(-1, ev.altKey), a: () => { toggleAnchor(current); select(current); }, x: () => { toggleOut(current); select(current); }, e: () => { if (canRewrite(byId(current))) { $('right').classList.add('open'); startEdit(); } }, '/': () => $('search').focus(), '?': shortcuts }[key];
        if (act) stop(act);
    }, true);

    return {
        root, close, message,
        isOpen: () => dialog.open,
        items: () => structuredClone(view.items),
        open: openView,
        /** A plain notice in place of the review, for loading and for problems. */
        openMessage(title, body) { showDialog(); $('home').hidden = $('review').hidden = true; message(title, body, 'Close', close); },
        /** Shows a page of its own in the same window. */
        openPage(html, more = {}) { view = { ...view, ...more }; showDialog(); $('review').hidden = true; $('home').hidden = false; $('home').innerHTML = html; return $('home'); },
    };
}
