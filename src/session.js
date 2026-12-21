import { sizeOf } from './budget.js';
import { readMemory, recall, visibleMessages } from './memory.js';

const RECENT = 24, BLOCK = 20, LINES_SHOWN = 1500, SAMPLE = 20000;

/** Exact for normal texts. Very long ones are estimated from their first part, or counting would take minutes. */
async function countTokens(ctx, text) {
    if (!text) return 0;
    if (text.length <= SAMPLE * 3) return ctx.getTokenCountAsync(text);
    return Math.round((await ctx.getTokenCountAsync(text.slice(0, SAMPLE))) * (text.length / SAMPLE));
}

async function toItem(ctx, part, name, text, more = {}) {
    const lines = text.split('\n').filter((line) => line.trim());
    const folded = Math.max(0, lines.length - LINES_SHOWN);
    return { part, name, lines: lines.slice(0, LINES_SHOWN), folded, foldedAs: 'lines', total: await countTokens(ctx, text), ...more };
}

/** Text is taken as written. Filling in macros here could run ones that change chat variables. */
function readPreset(ctx) {
    if (ctx.mainApi !== 'openai') return [];
    const { prompts = [], prompt_order: orders = [] } = ctx.chatCompletionSettings;
    const order = orders.find((o) => String(o.character_id) === '100001')?.order ?? [];
    return order.filter((o) => o.enabled).map((o) => prompts.find((p) => p.identifier === o.identifier)).filter((p) => p && !p.marker && p.content?.trim())
        .map((p) => toItem(ctx, 'preset', p.name || p.identifier, p.content));
}

function cardFields(ctx, character) {
    const { description, personality, scenario, mes_example: examples } = character.data ?? character;
    return { Description: description, Personality: personality, Scenario: scenario, 'Example messages': examples, 'Your persona': ctx.powerUserSettings.persona_description };
}

/** SillyTavern's scan fills in macros, and those can change chat or global variables. This puts them back afterwards. */
function keepVariables(ctx) {
    const places = [[ctx.chatMetadata, 'variables'], [ctx.chatMetadata, 'timedWorldInfo'], [ctx.extensionSettings.variables ?? {}, 'global']];
    const saved = places.map(([place, key]) => structuredClone(place[key]));
    return () => places.forEach(([place, key], n) => { if (saved[n] === undefined) delete place[key]; else place[key] = saved[n]; });
}

/** Asks SillyTavern itself which entries belong to this chat and which would be sent, as a dry run. */
async function readLorebook(ctx, character, messages, room) {
    let scan = null;
    const listen = (result) => { scan = result; };
    const includeNames = document.getElementById('world_info_include_names')?.checked;
    const fields = cardFields(ctx, character);
    const putBack = keepVariables(ctx);
    ctx.eventSource.on(ctx.eventTypes.WORLDINFO_SCAN_DONE, listen);
    try {
        await ctx.getWorldInfoPrompt(messages.map((m) => (includeNames ? `${m.name}: ${m.mes}` : m.mes)).reverse(), room, true, {
            personaDescription: fields['Your persona'] ?? '', characterDescription: fields.Description ?? '', characterPersonality: fields.Personality ?? '',
            characterDepthPrompt: '', scenario: fields.Scenario ?? '', creatorNotes: '', trigger: 'normal',
        });
    } finally {
        ctx.eventSource.removeListener(ctx.eventTypes.WORLDINFO_SCAN_DONE, listen);
        putBack();
    }
    if (!scan) return [];
    const active = new Set([...scan.activated.entries.values()].map((e) => `${e.world}.${e.uid}`));
    return scan.sortedEntries.filter((e) => !e.disable && e.content?.trim()).map((e) => {
        const on = active.has(`${e.world}.${e.uid}`);
        return toItem(ctx, 'lore', e.comment || e.key?.[0] || `Entry ${e.uid}`, e.content, { auto: on && (e.constant ? 'always on' : 'keyword found'), idle: 'keyword not mentioned', from: e.world });
    });
}

async function readDataBank(ctx, character) {
    const { attachments = [], character_attachments: perCharacter = {}, disabled_attachments: disabled = [] } = ctx.extensionSettings;
    const files = [...attachments, ...(ctx.chatMetadata.attachments ?? []), ...(perCharacter[character.avatar] ?? [])].filter((f) => !disabled.includes(f.url));
    const items = files.map(async (file) => {
        const response = await fetch(file.url);
        if (!response.ok) return toItem(ctx, 'bank', file.name, 'This file could not be read.', { idle: 'missing', locked: true, total: 0 });
        return toItem(ctx, 'bank', file.name, await response.text(), { idle: 'searched when you send' });
    });
    const found = ctx.extensionPrompts['4_vectors_data_bank']?.value;
    if (found) items.unshift(toItem(ctx, 'bank', 'Pieces found for the last message', found, { locked: true, lockedAs: 'sent last time' }));
    return items;
}

function readChat(ctx, messages, offset = 0) {
    const text = (from, to) => messages.slice(from, to).map((m) => `${m.name}: ${m.mes}`).join('\n');
    const block = (from, to, name) => toItem(ctx, 'chat', name, text(from, to), { auto: 'recent', wordForWord: true });
    const items = [];
    let to = messages.length;
    if (!to) return items;
    const first = Math.max(0, to - RECENT);
    items.push(block(first, to, `The last ${to - first} messages`));
    to = first;
    // Small steps near the end, where the cut falls; one estimated row for everything before that.
    for (let n = 0; to > 0 && n < 30; n++) {
        const from = Math.max(0, to - BLOCK);
        items.push(block(from, to, `Messages ${offset + from + 1} to ${offset + to}`));
        to = from;
    }
    if (to > 0) items.push(block(0, to, `Messages ${offset + 1} to ${offset + to}`));
    return items;
}

/** Everything the AI could get for the open chat. Only reads; returns null when no character chat is open. */
export async function readSession(ctx, hash) {
    const character = ctx.characters[ctx.characterId];
    const chatId = ctx.getCurrentChatId();
    if (!character || !chatId || ctx.groupId) return null;
    const isChatApi = ctx.mainApi === 'openai';
    const window = isChatApi ? ctx.chatCompletionSettings.openai_max_context : ctx.maxContext;
    const reply = isChatApi ? ctx.chatCompletionSettings.openai_max_tokens : Number(document.getElementById('amount_gen')?.value) || 0;
    const original = visibleMessages(ctx);
    const memory = readMemory(ctx, original, hash);
    const { selected, overflow } = recall(memory, original.slice(-6), window - reply);
    const recalled = new Set(selected);
    const offset = recalled.size ? memory.end : 0;
    const messages = original.slice(offset);
    const summaries = memory.saved.map((scene, i) => ({
        part: 'memory', name: `Messages ${scene.start + 1} to ${scene.end}`,
        lines: scene.text.split('\n'), locked: true,
        total: recalled.has(scene) ? scene.tokens : 0,
        lockedAs: i >= memory.validCount ? 'out of date' : !recalled.has(scene) ? 'archived' : scene.pinned ? 'pinned' : 'in this preview',
    }));
    const memoryStatus = !memory.key ? 'Compaction needs Chat Completion.' :
        overflow ? 'Pinned scenes and the latest summary exceed the memory budget. Using original chat.' :
        memory.validCount < memory.saved.length ? 'A source changed. Open Compact chat to review paused summaries.' :
        offset ? `Using ${selected.length} of ${summaries.length} summaries for the first ${offset} messages.` : '';
    const card = Object.entries(cardFields(ctx, character)).filter(([, text]) => text?.trim()).map(([name, text]) => toItem(ctx, 'card', name, text));
    const items = await Promise.all([
        ...readPreset(ctx), ...card,
        ...await readLorebook(ctx, character, messages, window - reply),
        ...await readDataBank(ctx, character),
        ...summaries, ...readChat(ctx, messages, offset),
    ]);
    return {
        items: items.filter((i) => sizeOf(i) > 0 || i.lockedAs || i.idle === 'missing'),
        window, reply, preview: true, canCompact: !!memory.key, memoryStatus,
        title: `${character.name}: ${chatId}`,
        names: [character.name, ctx.name1],
    };
}
