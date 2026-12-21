import test from 'node:test';
import assert from 'node:assert/strict';
import { SceneArchive } from '../../../src/archive.js';
import { draftScene } from '../../../src/draft.js';
import { recall, memoryKey } from '../../../src/memory.js';
import { PromptBridge } from '../../../src/prompt-bridge.js';

/** In-memory ST account. Use a transparent fingerprint for reproducible fixtures. */
function fixture() {
    const store = new Map();
    const ctx = {
        mainApi: 'openai', characterId: 0, characters: [{ avatar: 'Tomas.png' }],
        getCurrentChatId: () => 'Harbour', chatMetadata: { integrity: 'one' },
        chatCompletionSettings: { openai_max_context: 8192, openai_max_tokens: 800 },
        chat: Array.from({ length: 15 }, (_, i) => ({
            name: 'Tomas', mes: `Original ${i} · ${'rain '.repeat(25)}`, swipe_id: 0, send_date: i,
        })),
        accountStorage: {
            getItem: key => store.get(key) ?? null,
            setItem: (key, value) => store.set(key, value),
            removeItem: key => store.delete(key),
        },
        getTokenCountAsync: async text => Math.ceil(text.length / 4),
        extensionPrompts: {},
        setExtensionPrompt(key, value) { this.extensionPrompts[key] = { value }; },
        stopGeneration() { this.stopped = true; },
    };
    const archive = () => new SceneArchive(() => ctx, String);
    const bridge = new PromptBridge(() => ctx, String);
    return { ctx, archive, bridge };
}

test('only contiguous ranges are accepted, with four recent messages protected', async () => {
    const { archive } = fixture();
    await assert.rejects(archive().approve(1, 5, 'Gap'));
    await assert.rejects(archive().approve(0, 12, 'Too recent'));
    await assert.rejects(archive().approve(0, 2, 'Too long'.repeat(100)));
    await archive().approve(0, 3, 'Orange eyes.', true);
    await archive().approve(3, 6, 'Green hat.');
    assert.throws(() => archive().remove(0));
    archive().remove(1);
    assert.equal(archive().memory.end, 3);
    archive().remove(0);
    assert.equal(archive().memory.raw, null);
});

test('drafts use original messages even after approval and do not expand macros', async () => {
    const { ctx, archive } = fixture();
    ctx.chat[0].mes += '{{incvar::counter}}';
    await archive().approve(0, 3, 'Never feed this back');
    ctx.generateRaw = async ({ prompt }) => {
        assert.match(prompt, /Original 0/);
        assert.doesNotMatch(prompt, /Never feed|Original 3|\{\{/);
        return 'Draft';
    };
    assert.equal(await draftScene(archive(), 0, 3), 'Draft');
    assert.equal(archive().memory.saved[0].text, 'Never feed this back');
});

test('source edits, deletions, hiding and swipes invalidate that scene and its successors', async () => {
    for (const change of [
        chat => { chat[4].mes = 'Revised'; },
        chat => { chat.splice(4, 1); },
        chat => { chat[4].is_system = true; },
        chat => { chat[4].swipe_id++; },
    ]) {
        const { ctx, archive } = fixture();
        for (const start of [0, 3, 6]) await archive().approve(start, start + 3, 'Summary');
        change(ctx.chat);
        assert.equal(archive().memory.validCount, 1);
        archive().remove(1);
        assert.equal(archive().memory.saved.length, 1);
    }
});

test('repair preserves later wording and requires confirmation before reuse', async () => {
    const { ctx, archive } = fixture();
    await archive().approve(0, 3, 'Cause');
    await archive().approve(3, 6, 'Effect');
    ctx.chat[0].mes = 'New cause';
    await assert.rejects(archive().approve(3, 6, 'Skip ahead'));
    await archive().approve(0, 3, 'Updated cause');
    assert.equal(archive().memory.validCount, 1);
    assert.equal(archive().memory.saved[1].text, 'Effect');
    await archive().approve(3, 6, 'Updated effect');
    assert.equal(archive().memory.validCount, 2);
});

test('concurrent saves and changing chat during a draft are rejected', async () => {
    const { ctx, archive } = fixture();
    const old = archive();
    await archive().approve(0, 3, 'Original approval');
    await assert.rejects(old.approve(0, 3, 'Overwrite'));
    ctx.generateRaw = async () => {
        ctx.getCurrentChatId = () => 'Different chat';
        return 'Leaked draft';
    };
    await assert.rejects(draftScene(archive(), 0, 3), /changed/);
    assert.equal(archive().memory.validCount, 0);
    ctx.groupId = 'group';
    assert.equal(memoryKey(ctx), null);
});

test('recall across 5,000 scenes keeps pinned, relevant and newest notes in personal order', () => {
    const saved = Array.from({ length: 5000 }, (_, i) => ({
        start: i, end: i + 1, pinned: i === 0, text: i === 9 ? 'Bramble at Lake Bay' : 'Rain on the pier', tokens: 100,
    }));
    const memory = { saved, validCount: saved.length };
    const recent = [{ mes: 'Where is Bramble? Rain at the lake.' }];
    assert.deepEqual(recall(memory, recent, 1700).selected.map(s => s.start), [0, 9, 4999]);
    assert.equal(recall(memory, recent, 1000).overflow, true);
});

test('only the prompt copy changes and missing memory stops generation', async () => {
    const { ctx, archive, bridge } = fixture();
    await archive().approve(0, 5, 'Approved {{incvar::x}}');
    const chat = ctx.chat.map((m, index) => ({ ...m, index }));
    bridge.intercept(chat, 8000, 'quiet');
    assert.equal(chat.length, 15);
    bridge.intercept(chat, 8000, 'normal');
    assert.equal(chat[0].index, 5);
    assert.equal(ctx.chat.length, 15);
    assert.doesNotMatch(ctx.extensionPrompts.compac_memory.value, /\{\{/);
    await bridge.verify([]);
    assert.equal(ctx.stopped, true);
    assert.deepEqual(ctx.extensionPrompts, {});
});
