// Throwaway feasibility probe. Not the extension.
// Question: can an extension read the final prompt, count it, hold sending, edit it, and cancel?

const ctx = () => SillyTavern.getContext();
const probe = (globalThis.compacProbe = {
    enabled: false,
    log: [],
    lastGeneration: null,
    pending: null, // resolves with 'send' or 'cancel'
    edit: null, // optional function (chat) => void, run when approved
    restoreOnCancel: false,
});

const note = (kind, data = {}) => probe.log.push({ kind, at: Date.now(), ...data });

function tailSnapshot() {
    const last = ctx().chat.at(-1);
    return last ? { length: ctx().chat.length, message: structuredClone(last) } : null;
}

async function measure(messages) {
    let total = 0;
    for (const message of messages) total += await ctx().getTokenCountAsync(String(message.content ?? ''));
    return total;
}

/** Messages in the chat log that did not make it into the assembled prompt. */
function findTrimmed(messages) {
    const sent = messages.map((m) => String(m.content ?? ''));
    return ctx()
        .chat.map((m, index) => ({ index, mes: m.mes, hidden: m.is_system }))
        .filter((m) => !m.hidden && !sent.some((text) => text.includes(m.mes)))
        .map((m) => m.index);
}

function waitForDecision(summary) {
    return new Promise((resolve) => {
        const dialog = document.createElement('dialog');
        dialog.id = 'compac-probe';
        const text = document.createElement('p');
        text.textContent = summary;
        const finish = (choice) => {
            dialog.remove();
            probe.pending = null;
            resolve(choice);
        };
        const buttons = ['send', 'cancel'].map((choice) => {
            const button = document.createElement('button');
            button.textContent = choice;
            button.dataset.choice = choice;
            button.addEventListener('click', () => finish(choice));
            return button;
        });
        dialog.append(text, ...buttons);
        document.body.append(dialog);
        dialog.showModal();
        probe.pending = finish;
    });
}

globalThis.compacProbeInterceptor = async (chat, contextSize, abort, type) => {
    note('interceptor', { type, contextSize, messages: chat.length });
};

const { eventSource, eventTypes } = ctx();

eventSource.on(eventTypes.GENERATION_STARTED, (type, _options, dryRun) => {
    if (dryRun) return;
    // Emitted before Regenerate removes the old reply, so this is the only chance to keep a copy.
    probe.lastGeneration = { type: type ?? 'normal', tail: tailSnapshot() };
    note('generation_started', { type: type ?? 'normal', chatLength: ctx().chat.length });
});

eventSource.on(eventTypes.CHAT_COMPLETION_PROMPT_READY, async (data) => {
    note('prompt_ready', { dryRun: data.dryRun, type: probe.lastGeneration?.type, messages: data.chat.length });
    if (data.dryRun || !probe.enabled || probe.lastGeneration?.type === 'quiet') return;

    const tokens = await measure(data.chat);
    const trimmed = findTrimmed(data.chat);
    note('held', { tokens, trimmed, roles: data.chat.map((m) => m.role), chatLength: ctx().chat.length });

    const choice = await waitForDecision(`${data.chat.length} messages, about ${tokens} tokens, ${trimmed.length} left out`);
    note('decision', { choice });

    if (choice === 'cancel') {
        ctx().stopGeneration();
        const tail = probe.lastGeneration.tail;
        if (probe.restoreOnCancel && probe.lastGeneration.type === 'regenerate' && tail && ctx().chat.length < tail.length) {
            ctx().chat.push(tail.message);
            ctx().addOneMessage(tail.message);
            await ctx().saveChat();
            note('restored', { chatLength: ctx().chat.length });
        }
        return;
    }
    probe.edit?.(data.chat);
});

for (const name of ['MESSAGE_EDITED', 'MESSAGE_UPDATED', 'MESSAGE_DELETED', 'MESSAGE_SWIPED', 'MESSAGE_SWIPE_DELETED', 'CHAT_CHANGED']) {
    eventSource.on(eventTypes[name], (payload) => note('event', { name, payload: structuredClone(payload ?? null) }));
}

probe.ready = true;
