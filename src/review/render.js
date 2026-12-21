import { MARGIN, PARTS, anchoredSize, basicLines, isLocked, partOf, pickedSize, sizeOf } from '../budget.js';
import { ICON, esc, fmt, plural } from '../text.js';
import { helpButton } from './layout.js';

/**
 * Draw the entire review from one budget calculation. Text from chats and
 * extensions is escaped or assigned via textContent. No handlers live on rows,
 * so replacing them during a search or after a budget change is safe.
 * @param {(id: string) => HTMLElement} $ Find an element in the shadow root.
 * @param {import('./state.js').ReviewState} state
 */
export function renderReview($, state) {
    const p = state.budget(), items = state.visible();
    const bars = PARTS.map(section => {
        const mine = items.filter(item => item.part === section.id);
        const sent = mine.reduce((n, item) => n + p.sent[item.id], 0);
        const solid = mine.reduce((n, item) => n + anchoredSize(item), 0);
        return { ...section, mine, sent, solid };
    });
    renderHead($, state, p);
    renderMap($, state.view, bars, p);
    renderTree($, state, bars, p);
    // Do not destroy an in-progress rewrite when the user filters the tree.
    if (!state.editing) renderEntry($, state);
}

function statusText(state, p) {
    const { view } = state, missed = p.missed.length;
    let fit = missed ? `${plural(missed, 'item does', 'items do')} not fully fit.` : 'Everything fits.';
    if (p.over > 0) {
        const mine = state.visible().some(i => !isLocked(i) && (i.all || i.picked.length));
        fit = mine
            ? `Your anchors are ${fmt(p.over)} tokens too big. Remove some, or anchor only the lines that matter.`
            : `The required parts are ${fmt(p.over)} tokens too big for this context size.`;
    }
    if (view.preview) {
        return [view.memoryStatus, 'Anchors are a preview only.', fit].filter(Boolean).join(' ');
    }
    if (p.over > 0) return fit;
    return view.status ?? `${view.held ? 'Nothing has been sent yet. ' : ''}${fit}${missed ? ' Anchor what matters to fill the space first.' : ''}`;
}

function renderHead($, state, p) {
    const { view, undo } = state;
    $('compact-open').hidden = typeof view.onCompact !== 'function';
    const missed = p.missed.length, over = p.over > 0;
    $('title').textContent = view.title;
    $('status').className = over ? 'bad' : 'dim';
    $('status').textContent = statusText(state, p);
    $('send').hidden = !view.held; $('send').disabled = over;
    $('send').textContent = missed && !over ? `Send without ${missed === 1 ? 'it' : `those ${missed}`}` : 'Send';
    $('cancel').textContent = view.held ? 'Cancel' : view.preview ? 'Close' : 'Done';
    $('undo').disabled = !undo.length;
}
function renderMap($, view, bars, p) {
    const reserve = view.reply + MARGIN, total = p.used + reserve, scale = Math.max(view.window, total), free = scale - total;
    const width = (n) => `width:${(n / scale) * 100}%`;
    $('bar').innerHTML = bars.map((b) => `<button style="--c:var(--${b.id});${width(b.sent)}" ${b.sent ? '' : 'hidden'} data-jump="${b.id}" title="${b.name}: ${fmt(b.sent)} tokens" aria-label="${b.name}, ${fmt(b.sent)} tokens"><b style="width:${b.sent ? (b.solid / b.sent) * 100 : 0}%"></b></button>`).join('')
        + `<button style="--c:var(--reserve);${width(reserve)}" title="Reply ${fmt(view.reply)}, safety margin ${fmt(MARGIN)}" aria-label="Kept free"></button>${free ? `<span style="${width(free)}" title="Unused: ${fmt(free)}"></span>` : ''}`;
    $('names').innerHTML = bars.map((b) => `<button style="--c:var(--${b.id})" data-jump="${b.id}">${b.name}<span class="num">${fmt(b.sent)}</span></button>`).join('')
        + `<span class="dim" style="--c:var(--reserve)">Kept free for the reply<span class="num">${fmt(reserve)}</span></span>`;
    $('total').textContent = `${view.preview ? 'about ' : ''}${fmt(total)} of ${fmt(view.window)} tokens`;
}

function renderTree($, state, bars, p) {
    const tree = $('tree'), top = tree.scrollTop, find = state.query.toLowerCase();
    tree.innerHTML = bars.map(section => {
        const rows = section.mine.filter(i => !find || `${i.name} ${i.lines.join(' ')}`.toLowerCase().includes(find));
        if (find && !rows.length) return '';
        return sectionHtml(section, rows, p, state.expanded.has(section.id) || !!find, state.current);
    }).join('') || '<p class="dim" style="padding:20px 16px">Nothing found.</p>';
    tree.scrollTop = top;
}

function stateLabel(item, state) {
    const lines = plural(item.picked.length, 'line', 'lines');
    return {
        locked: item.lockedAs ?? item.idle ?? 'always sent', all: 'anchored', lines: `${lines} anchored`, 'whole+lines': `${lines} anchored, rest fits too`,
        whole: `sent: ${item.auto}`, miss: 'does not fit', part: 'only the newest part fits', idle: item.idle ?? 'not needed right now', off: 'left out by you',
    }[state];
}

function sectionHtml(s, mine, p, isOpen, current) {
    const count = mine.filter((i) => i.all || i.picked.length).length, out = mine.filter((i) => p.missed.includes(i)).length;
    const info = s.locked ? 'always sent' : [mine.length ? count ? `${count} anchored` : 'no anchors' : 'empty', out ? `<span class="bad">${out} ${out === 1 ? 'does' : 'do'} not fit</span>` : ''].filter(Boolean).join(', ');
    const actions = s.locked || !mine.some((i) => !isLocked(i)) ? '' : `<br>${s.basics && mine.some((i) => !isLocked(i) && basicLines(i).length) ? '<button class="btn" data-all="basics">Anchor the basics</button>' : ''}<button class="btn" data-all="clear">Clear anchors</button>${helpButton(s.basics ? 'basics' : 'anchor')}`;
    const body = isOpen ? `<div class="how">${mine.length ? s.how : s.id === 'memory' ? 'Nothing saved yet. Facts and shortened scenes will appear here.' : 'Nothing here for this chat.'}${actions}</div>${mine.map((i) => rowHtml(i, p, current)).join('')}` : '';
    return `<section class="sec ${isOpen ? 'open' : ''}" style="--c:var(--${s.id})"><button class="sechead" data-sec="${s.id}" aria-expanded="${isOpen}">${ICON.chevron}<span class="name">${s.name}</span><span class="info">${info}</span><span class="num">${fmt(s.sent)}</span></button>${body}</section>`;
}
function rowHtml(i, p, current) {
    const s = p.state[i.id], locked = s === 'locked', anchored = i.all || i.picked.length;
    const cls = { miss: 'miss', part: 'miss', off: 'off', idle: 'idle' }[s] ?? 'on';
    const partly = p.sent[i.id] && p.sent[i.id] !== sizeOf(i);
    return `<div class="row ${cls} ${i.id === current ? 'current' : ''}" data-id="${i.id}" tabindex="${i.id === current ? 0 : -1}" ${locked ? '' : 'draggable="true"'}>
        <button class="icon pin" ${locked ? 'disabled' : ''} aria-pressed="${i.all ? 'true' : i.picked.length ? 'mixed' : 'false'}" title="${locked ? i.part === 'memory' ? 'Edit this summary in Compact chat.' : 'Sent by SillyTavern' : 'Anchor the whole entry (A)'}" aria-label="Anchor">${locked ? ICON.lock : ICON.anchor}</button>
        <div style="min-width:0"><div class="title">${esc(i.name)}</div><span class="state ${anchored ? 'anch' : ''}">${esc(stateLabel(i, s))}${i.from ? ` <span class="from">${esc(i.from)}</span>` : ''}</span></div>
        <span class="num">${partly ? `${fmt(p.sent[i.id])} <span class="dim">of ${fmt(sizeOf(i))}</span>` : fmt(sizeOf(i))}</span>
        ${locked ? '' : `<button class="icon out" title="${i.off ? 'Put back' : 'Leave out of this message'} (X)" aria-label="${i.off ? 'Put back' : 'Leave out'}">${i.off ? ICON.back : ICON.x}</button>`}</div>`;
}

function entryNote(i) {
    if (i.part === 'memory' && isLocked(i)) return 'Edit this summary in Compact chat.';
    if (isLocked(i)) return 'Sent by SillyTavern. Edit it there.';
    if (i.off) return 'Left out of this message.';
    if (i.all) return `Whole entry anchored: ${fmt(sizeOf(i))} tokens.`;
    return i.picked.length ? `${plural(i.picked.length, 'line', 'lines')} anchored: ${fmt(pickedSize(i))} tokens instead of ${fmt(sizeOf(i))}.` : 'Click a line to anchor just that line.';
}
function lineHtml(i, text, n, paint) {
    const pickable = !isLocked(i) && !i.off, on = i.all || i.picked.includes(n), flagged = i.flag?.[n];
    const body = `<span class="mark">${pickable ? ICON.anchor : ''}</span><span class="no">${n + 1}</span><span><span class="${flagged ? 'wavy' : ''}">${paint(text)}</span>${flagged ? ` <span class="hint bad">${esc(flagged)}</span>` : ''}</span>`;
    return pickable ? `<button class="ln ${on ? 'sel' : ''}" data-line="${n}" aria-pressed="${on}">${body}</button>` : `<div class="ln">${body}</div>`;
}
function renderEntry($, state) {
    const i = state.byId(state.current);
    if (!i) { $('right').innerHTML = ''; return; }
    const s = partOf(i), locked = isLocked(i), scroll = $('right').dataset.id === String(i.id) ? $('right').querySelector('.code')?.scrollTop : 0;
    const canBasics = s.basics && !locked && !i.all && basicLines(i).length;
    $('right').dataset.id = i.id;
    $('right').style.setProperty('--c', `var(--${s.id})`);
    $('right').innerHTML = `<div class="tab"><div class="file"><span>${s.name}</span> / ${esc(i.name)}</div>${state.canRewrite(i) ? '<button class="btn plain" id="edit" title="E">Rewrite</button>' : ''}<button class="icon close" aria-label="Close entry">${ICON.x}</button></div>
        <div class="code">${i.lines.map((text, n) => lineHtml(i, text, n, state.paint)).join('')}${i.folded ? `<div class="ln"><span></span><span class="no"></span><span class="hint">${fmt(i.folded)} more ${esc(i.foldedAs ?? 'lines')}</span></div>` : ''}</div>
        ${i.fact ? `<dl class="facts">${Object.entries(i.fact).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>` : ''}
        <div class="foot"><span class="grow">${entryNote(i)}</span>${canBasics ? '<button class="btn" id="basics">Anchor the basics</button>' : ''}${locked ? '' : `<button class="btn" id="whole">${i.all ? 'Remove anchor' : 'Anchor all of it'}</button>`}</div>`;
    $('right').querySelector('.code').scrollTop = scroll ?? 0;
}
