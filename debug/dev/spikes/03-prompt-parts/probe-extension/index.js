// Throwaway probe. Can compac tell which part of the final prompt came from where, and add anchors that always arrive?
const ctx = () => SillyTavern.getContext();
const ANCHOR_KEY = 'compac_anchors';
const probe = (globalThis.compacParts = { anchors: [], fakeDataBank: '', activated: [], last: null });

/** Reads only the chosen lines of a lorebook entry or a Data Bank file. The source is never written to. */
async function readAnchor({ book, uid, file, lines }) {
    const text = book ? (await ctx().loadWorldInfo(book)).entries[uid].content : await (await fetch(file)).text();
    return text.split('\n').filter((line) => lines.some((start) => line.startsWith(start))).join('\n');
}

// Runs before ST decides how much chat fits, so ST makes room for the anchors itself.
globalThis.compacPartsInterceptor = async () => {
    probe.activated = [];
    const text = (await Promise.all(probe.anchors.map(readAnchor))).join('\n');
    ctx().setExtensionPrompt(ANCHOR_KEY, text, 0, 0, false, 0);
    // Stands in for Vector Storage, which needs an embedding model. Same slot, same kind of text.
    ctx().setExtensionPrompt('4_vectors_data_bank', probe.fakeDataBank, 2, 4, false, 0);
};

const { eventSource, eventTypes } = ctx();
eventSource.on(eventTypes.WORLD_INFO_ACTIVATED, (entries) => { probe.activated = entries.map((e) => ({ name: e.comment, content: e.content })); });

/** Takes each known text out of the final prompt and counts it. Whatever is left over is the preset. */
eventSource.on(eventTypes.CHAT_COMPLETION_PROMPT_READY, async ({ chat, dryRun }) => {
    if (dryRun) return;
    const card = ctx().getCharacterCardFields();
    const known = [
        ...ctx().chat.map((m) => ['chat', m.mes]),
        ...probe.activated.map((e) => ['lorebook', ctx().substituteParams(e.content)]),
        ['databank', ctx().extensionPrompts['4_vectors_data_bank']?.value],
        ['anchors', ctx().extensionPrompts[ANCHOR_KEY]?.value],
        ...[card.description, card.personality, card.scenario, card.persona, ...String(card.mesExamples ?? '').split('\n')].map((t) => ['card', t]),
    ].filter(([, text]) => text?.trim()).sort((a, b) => b[1].length - a[1].length);

    const rest = chat.map((m) => String(m.content));
    const parts = {};
    for (const [part, text] of known) {
        const at = rest.findIndex((r) => r.includes(text.trim()));
        if (at < 0) continue;
        rest[at] = rest[at].replace(text.trim(), () => '');
        (parts[part] ??= []).push(text.trim());
    }
    const count = async (texts) => (await Promise.all(texts.map((t) => ctx().getTokenCountAsync(t)))).reduce((a, b) => a + b, 0);
    const tokens = {};
    for (const [part, texts] of Object.entries(parts)) tokens[part] = await count(texts);
    tokens.preset = await count(rest.map((r) => r.trim()).filter(Boolean));
    probe.last = { tokens, total: await count(chat.map((m) => String(m.content))), presetText: rest.map((r) => r.trim()).filter(Boolean), chatSent: parts.chat?.length ?? 0, messages: chat.length };
});
probe.ready = true;
