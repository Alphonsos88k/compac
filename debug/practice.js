import { openCompactEditor } from '../src/compact-editor.js';

/** A completely in-memory editor. No SillyTavern context or model calls. */
export function practice(screen, back, { title, messages, notes }) {
    const saved = [];
    const refresh = () => openCompactEditor(screen, {
        title, messages,
        labels: {
            notice: 'Practice only. No AI request or changes to your chat.',
            range: 'Choose how much of this scene to shorten.',
            draft: 'Try sample draft',
            guidance: 'Approval applies only to this practice story.',
        },
        saved, validCount: saved.length, maxEnd: messages.length,
        count: async text => Math.ceil(text.length / 4),
        draft: async (start, end) => notes.slice(start, end).join('\n'),
        approve(start, end, text, pinned) {
            const index = saved.findIndex(s => s.start === start);
            saved[index < 0 ? saved.length : index] = { start, end, text, pinned };
            refresh();
        },
        remove(index) { saved.splice(index); refresh(); },
        back,
    });
    refresh();
}
