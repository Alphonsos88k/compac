import { fingerprint, memoryKey, readMemory, sceneText, visibleMessages } from './memory.js';

/**
 * An editor session is bound to a specific character, chat and revision.
 * All ranges use visible messages with a zero-based start and exclusive end.
 * Only approved summaries and source fingerprints enter account storage.
 */
export class SceneArchive {
    constructor(context, hash) {
        this.context = context;
        this.hash = hash;
        const ctx = context();
        this.messages = visibleMessages(ctx).map(({ name, mes, is_user, send_date, swipe_id }) =>
            ({ name, mes, is_user, send_date, swipe_id }));
        this.memory = readMemory(ctx, this.messages, hash);
        this.maxEnd = Math.min(this.memory.end + 200, Math.max(0, this.messages.length - 4));
    }

    /** Check again after asynchronous token counting or a provider call. */
    check(end = 0) {
        const ctx = this.context();
        const { key, raw } = this.memory;
        if (!key || key !== memoryKey(ctx) || raw !== ctx.accountStorage.getItem(key) ||
            (end && fingerprint(this.messages, 0, end, this.hash) !== fingerprint(visibleMessages(ctx), 0, end, this.hash))) {
            throw new Error('This chat or its memory changed. Reopen Compact chat to review the current messages.');
        }
        return ctx;
    }

    /** Allow a new block, a valid scene, or the first paused scene in order. */
    originals(start, end) {
        const { saved, validCount, end: next } = this.memory;
        const existing = saved.slice(0, validCount).some(s => s.start === start && s.end === end);
        const repair = saved[validCount];
        if (repair && start === next && end === repair.end && end <= this.maxEnd) {
            this.check(end);
            return this.messages.slice(start, end);
        }
        if (!existing && (validCount !== saved.length || start !== next || !Number.isInteger(end) ||
            end <= start || end > this.maxEnd)) throw new Error('Choose an available message range.');
        this.check(end);
        return this.messages.slice(start, end);
    }

    /** Replace a scene in place or append one. Never overwrite a newer revision. */
    async approve(start, end, text, pinned) {
        const rows = this.originals(start, end);
        text = text.trim();
        if (!text) throw new Error('Enter a summary first.');
        const scene = { start, end, text, pinned, source: fingerprint(this.messages, start, end, this.hash) };
        const ctx = this.context();
        const [tokens, before] = await Promise.all([
            ctx.getTokenCountAsync(sceneText(scene)),
            ctx.getTokenCountAsync(rows.map(m => `${m.name}: ${m.mes}`).join('\n')),
        ]);
        if (!(tokens > 0 && tokens < before)) throw new Error('Shorten the summary to leave room for its source label.');
        scene.tokens = tokens;
        const saved = this.memory.saved.slice();
        const index = saved.findIndex(s => s.start === start);
        if (index === this.memory.validCount) {
            // Keep the user's work but ask them to confirm downstream consequences.
            for (let i = index + 1; i < saved.length; i++) saved[i] = { ...saved[i], needsReview: true };
        }
        saved[index < 0 ? saved.length : index] = scene;
        this.check(end).accountStorage.setItem(this.memory.key, JSON.stringify(saved));
    }

    /** Undo the last block, or clear everything from the first changed source. */
    remove(index) {
        const { key, saved, validCount } = this.memory;
        if (index !== Math.min(validCount, saved.length - 1) || index < 0) throw new Error('Remove the newest summary first.');
        const storage = this.check().accountStorage;
        if (index) storage.setItem(key, JSON.stringify(saved.slice(0, index)));
        else storage.removeItem(key);
    }
}
