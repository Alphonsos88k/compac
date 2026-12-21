/** Kept free because token counts for some models are an estimate. */
export const MARGIN = 2000;

export const PARTS = [
    { id: 'preset', name: 'Preset', how: 'Your instructions to the AI. SillyTavern always sends these; change them there.', locked: true },
    { id: 'card', name: 'Character card', how: 'Description, personality, scenario and your persona. SillyTavern always sends these too.', locked: true },
    { id: 'lore', name: 'Lorebook', how: 'SillyTavern only sends an entry when one of its keywords comes up. Anchor the lines that should be there regardless.', basics: true },
    { id: 'bank', name: 'Data Bank', how: 'SillyTavern searches your files for pieces that resemble the recent chat. Anchor lines so they do not depend on the search.', basics: true },
    { id: 'memory', name: 'Story memory', how: 'Your saved facts, and earlier scenes that matter now. Kept by compac.' },
    { id: 'chat', name: 'Chat history', how: 'The newest messages, word for word. Older ones go in while there is room.' },
];
const FILL_ORDER = ['lore', 'bank', 'chat', 'memory'];
const BASICS = /^\W*(full name|name|age|appearance|looks?|bio|background)\b/i;

/** Fills in the choices the user has not made yet. */
export const withChoices = (item, id) => ({ id, picked: [], all: false, off: false, ...structuredClone(item) });
export const partOf = (item) => PARTS.find((p) => p.id === item.part);
export const isLocked = (item) => !!(item.locked || partOf(item).locked);
const lineTokens = (text) => Math.max(1, Math.ceil(text.length / 4));
export const sizeOf = (item) => item.total ?? item.lines.reduce((n, line) => n + lineTokens(line), 0);
export const pickedSize = (item) => item.picked.reduce((n, line) => n + lineTokens(item.lines[line]), 0);
export const basicLines = (item) => item.lines.flatMap((line, n) => (BASICS.test(line) && !item.flag?.[n] ? [n] : []));

export function anchoredSize(item) {
    if (item.off) return 0;
    return isLocked(item) || item.all ? sizeOf(item) : pickedSize(item);
}

function startState(item) {
    if (isLocked(item)) return 'locked';
    if (item.off) return 'off';
    if (item.all) return 'all';
    return item.picked.length ? 'lines' : 'idle';
}

/** Always-sent parts first, then anchors, then whatever came up by itself for as long as it fits. */
export function plan(items, { window, reply }) {
    const state = {}, sent = {};
    let used = 0;
    for (const item of items) {
        state[item.id] = startState(item);
        sent[item.id] = anchoredSize(item);
        used += sent[item.id];
    }
    const room = window - reply - MARGIN;
    const over = used - room;
    for (const part of FILL_ORDER) {
        for (const item of items.filter((i) => i.part === part && i.auto && ['idle', 'lines'].includes(state[i.id]))) {
            const extra = sizeOf(item) - sent[item.id];
            const left = room - used, fits = extra <= left;
            if (fits) {
                used += extra;
                sent[item.id] = sizeOf(item);
                state[item.id] = state[item.id] === 'lines' ? 'whole+lines' : 'whole';
            } else if (state[item.id] === 'idle') state[item.id] = 'miss';
            // SillyTavern adds messages from new to old and stops at the first that does not fit, so nothing older gets in.
            if (!fits && part === 'chat') {
                if (left > 0 && state[item.id] === 'miss') { used += left; sent[item.id] = left; state[item.id] = 'part'; }
                items.filter((i) => i.part === 'chat' && state[i.id] === 'idle' && i.auto).forEach((i) => { state[i.id] = 'miss'; });
                break;
            }
        }
    }
    return { state, sent, used, over, missed: items.filter((i) => ['miss', 'part'].includes(state[i.id])) };
}
