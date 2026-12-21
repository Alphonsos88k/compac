import { SceneArchive } from './archive.js';
import { openCompactEditor } from './compact-editor.js';
import { draftScene } from './draft.js';
import { sceneText } from './memory.js';

/** Connect the editor to a fresh archive on each open, approval and removal. */
export class Compaction {
    constructor(screen, context, hash, back) {
        this.screen = screen;
        this.context = context;
        this.hash = hash;
        this.back = back;
    }

    open() {
        const archive = new SceneArchive(this.context, this.hash);
        const { saved, validCount, key } = archive.memory;
        if (!key) return this.back();
        const ctx = this.context();
        openCompactEditor(this.screen, {
            title: `${ctx.name2} · ${ctx.getCurrentChatId()}`,
            messages: archive.messages, maxEnd: archive.maxEnd, saved, validCount,
            count: text => ctx.getTokenCountAsync(text),
            countScene: (start, end, text) => ctx.getTokenCountAsync(sceneText({ start, end, text })),
            draft: (start, end) => draftScene(archive, start, end),
            approve: async (...args) => {
                await archive.approve(...args);
                this.open();
            },
            remove: index => {
                archive.remove(index);
                this.open();
            },
            back: this.back,
        });
    }
}
