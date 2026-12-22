import { memoryKey, readMemory, recall, visibleMessages } from './memory.js';

const SLOT = 'compac_memory';
const IN_PROMPT = 0;
const supported = new Set(['normal', 'continue', 'regenerate', 'swipe']);
const warn = message => globalThis.toastr?.warning(message, 'compac');

// ST numbers the filtered prompt copies before applying interceptors. Their text
// may already include regex substitutions, reasoning or attached files.
function matchesPrefix(chat, originals, end) {
    if (chat.length <= end) return false;
    for (let i = 0; i < end; i++) {
        const copy = chat[i], source = originals[i];
        if (copy.index !== i || copy.is_system || copy.name !== source.name ||
            copy.is_user !== source.is_user || copy.send_date !== source.send_date ||
            copy.swipe_id !== source.swipe_id) return false;
    }
    return true;
}

/** Temporarily replace a verified prefix of ST's outgoing chat, never the log. */
export class PromptBridge {
    constructor(context, hash) {
        this.context = context;
        this.hash = hash;
    }

    install() {
        const { eventSource, eventTypes } = this.context();
        globalThis.compacIntercept = (chat, size, _abort, type) => this.intercept(chat, size, type);
        eventSource.on(eventTypes.GENERATION_STARTED, (type, _options, dryRun) => {
            // Interceptors do not run for dry runs, even after an earlier
            // extension aborted generation before ST could emit ENDED.
            if (dryRun) {
                delete this.context().extensionPrompts[SLOT];
                return;
            }
            this.clear();
            const ctx = this.context();
            // ST removes this reply before the interceptor runs. Keep it only
            // for the case where compac must stop a broken regeneration.
            const key = memoryKey(ctx);
            if (type === 'regenerate' && key && ctx.accountStorage.getItem(key) && ctx.chat.length && !ctx.chat.at(-1).is_user) {
                this.tail = {
                    key, length: ctx.chat.length,
                    previous: ctx.chat.at(-2), message: structuredClone(ctx.chat.at(-1)),
                };
            }
        });
        // Unlike CHAT_COMPLETION_PROMPT_READY this event excludes generateRaw
        // requests, including drafts made from the original messages.
        eventSource.on(eventTypes.GENERATE_AFTER_DATA, (data, dryRun) => {
            if (!dryRun && this.pending) return this.verify(data.prompt);
        });
        for (const event of [eventTypes.GENERATION_ENDED, eventTypes.GENERATION_STOPPED, eventTypes.CHAT_CHANGED]) {
            eventSource.on(event, () => this.clear());
        }
    }

    clear() {
        delete this.context().extensionPrompts[SLOT];
        this.pending = null;
        this.tail = null;
    }

    intercept(chat, size, type) {
        const ctx = this.context();
        if (!supported.has(type) || !memoryKey(ctx) || chat === ctx.chat) return;
        try {
            const originals = visibleMessages(ctx);
            const memory = readMemory(ctx, originals, this.hash);
            if (memory.validCount < memory.saved.length) {
                warn('Some messages changed. Open compac to review the affected memories. Only earlier, verified notes can be used.');
            }
            if (!memory.end) return;
            if (!matchesPrefix(chat, originals, memory.end)) {
                return warn('The outgoing messages no longer match the saved range. Using standard chat history.');
            }
            const { text, overflow } = recall(memory, chat.slice(-6), size);
            if (overflow || !text) {
                return warn('Pinned notes and the latest scene exceed the memory budget. Using standard chat history. Shorten a note or unpin one.');
            }
            // ST budgets relative prompts before filling history newest-first.
            // Leave the remaining copies and their original indices intact.
            ctx.setExtensionPrompt(SLOT, text, IN_PROMPT, 0, false);
            this.pending = { key: memory.key, raw: memory.raw, end: memory.end, text };
            chat.splice(0, memory.end);
        } catch (error) {
            this.clear();
            console.error('[compac] Memory unavailable', error);
            warn('Could not load story memory. Using standard chat history.');
        }
    }

    async verify(prompt) {
        const { pending, tail } = this;
        const ctx = this.context();
        this.clear();
        try {
            // A disabled main prompt or an oversized preset can silently omit
            // the extension prompt. Also recheck edits made during assembly.
            const memory = readMemory(ctx, visibleMessages(ctx), this.hash);
            const present = Array.isArray(prompt) && prompt.some(m =>
                typeof m.content === 'string' && m.content.includes(pending.text));
            if (present && memory.key === pending.key && memory.raw === pending.raw && memory.end === pending.end) return;
        } catch (error) {
            console.error('[compac] Could not verify story memory', error);
        }
        ctx.stopGeneration();
        warn('Stopped sending because the approved memory changed or did not reach the prompt. Check the saved notes, preset and available space.');
        if (tail && tail.key === memoryKey(ctx) && ctx.chat.length === tail.length - 1 && ctx.chat.at(-1) === tail.previous) {
            ctx.chat.push(tail.message);
            ctx.addOneMessage(tail.message);
            await ctx.saveChat();
        }
    }
}
