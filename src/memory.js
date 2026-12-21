import { literal } from './draft.js';

/**
 * @typedef {Object} Scene
 * @property {number} start First covered visible message, zero-based.
 * @property {number} end First message outside the scene.
 * @property {string} text User-approved wording.
 * @property {number} tokens Cost including the message range label.
 * @property {number} source Fingerprint of original messages and selected swipes.
 * @property {boolean} pinned Reserve space before ranking optional scenes.
 * @property {boolean} [needsReview] An earlier event has been revised.
 */

/** Separate branches even when SillyTavern copies the chat integrity identifier. */
export function memoryKey(ctx) {
    const avatar = ctx.characters[ctx.characterId]?.avatar, id = ctx.getCurrentChatId();
    if (!avatar || !id || ctx.groupId || ctx.mainApi !== 'openai') return null;
    return 'compac.v1.' + JSON.stringify([avatar, id, ctx.chatMetadata.integrity]);
}

export const visibleMessages = ctx => ctx.chat.filter(m => !m.is_system);

// Check the actual selected swipe as well as the text. Do not store a copy of the log.
export function fingerprint(messages, start, end, hash) {
    return hash(JSON.stringify(messages.slice(start, end).map(m =>
        [m.name, m.is_user, m.send_date, m.swipe_id, m.mes])));
}

/** Load saved scenes and find the longest continuous, verified prefix. */
export function readMemory(ctx, messages, hash) {
    const key = memoryKey(ctx);
    const raw = key && ctx.accountStorage.getItem(key);
    const saved = raw ? JSON.parse(raw) : [];
    // A change to an earlier cause can affect every later scene.
    let validCount = 0, end = 0;
    for (const scene of saved) {
        if (scene.needsReview || scene.start !== end || !Number.isInteger(scene.end) || scene.end <= end ||
            scene.end > messages.length || !scene.text?.trim() || !(scene.tokens > 0) ||
            scene.source !== fingerprint(messages, end, scene.end, hash)) break;
        end = scene.end;
        validCount++;
    }
    return { key, raw, saved, validCount, end };
}

const terms = text => new Set(text.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) ?? []);
export const sceneText = scene => `[Messages ${scene.start + 1}–${scene.end}]\n${literal(scene.text)}`;
const rule = 'Story memory in personal order. Dates may go backwards. Respect who knows each fact.';

/**
 * Bound memory as the archive grows. Rare shared terms (names, places, dates)
 * outweigh repeated words. Return the chosen notes in experience order.
 * @param {{saved: Scene[], validCount: number}} memory
 * @param {{mes: string}[]} recent Latest visible dialogue
 * @param {number} room Prompt tokens after reserving the response
 */
export function recall(memory, recent, room) {
    const scenes = memory.saved.slice(0, memory.validCount);
    const budget = Math.floor(room / 5);
    if (!scenes.length) return { selected: [], text: '', budget };
    const query = terms(recent.map(m => m.mes).join('\n'));
    const freq = new Map();
    const ranked = scenes.map((scene, i) => {
        const matches = [...terms(scene.text)].filter(t => query.has(t));
        for (const term of matches) freq.set(term, (freq.get(term) ?? 0) + 1);
        return { scene, matches, required: !!scene.pinned || i === scenes.length - 1 };
    });
    for (const row of ranked) row.score = row.matches.reduce((n, t) => n + 1 / freq.get(t), 0);
    ranked.sort((a, b) => b.required - a.required || b.score - a.score || b.scene.end - a.scene.end);
    let left = budget - 32;
    const selected = [];
    for (const { scene, required } of ranked) {
        if (scene.tokens > left) {
            if (required) return { selected: [], text: '', budget, overflow: true };
            continue;
        }
        selected.push(scene);
        left -= scene.tokens;
    }
    selected.sort((a, b) => a.start - b.start);
    return { selected, text: [rule, ...selected.map(sceneText)].join('\n\n'), budget };
}
