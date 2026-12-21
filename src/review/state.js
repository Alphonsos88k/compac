import { basicLines, isLocked, plan, withChoices } from '../budget.js';
import { makePainter } from '../text.js';

/**
 * A disposable working copy of one review. IDs survive filtering and reordering.
 * Only the entries participate in undo. UI focus, theme and callbacks stay live.
 * No method here has access to the actual chat or writes to SillyTavern.
 */
export class ReviewState {
    constructor(view = { items: [], window: 1, reply: 0 }) {
        this.view = { ...view, items: view.items.map(withChoices) };
        this.paint = makePainter(view.names ?? []);
        this.query = '';
        this.undo = [];
        this.editing = false;
        this.expanded = new Set([view.openPart ?? 'lore']);
        const items = this.visible();
        this.current = (items.find(i => i.name === view.openItem)
            ?? items.find(i => this.expanded.has(i.part)) ?? items[0])?.id ?? null;
    }

    byId(id) { return this.view.items.find(i => i.id === id); }
    visible() { return this.view.items.filter(i => !i.gone); }
    canChange(id) { return this.byId(id) && !isLocked(this.byId(id)); }
    canRewrite(item) { return !!item && !this.view.preview && !isLocked(item) && !item.wordForWord; }

    /** Search only affects the displayed rows. Budget the entire outgoing selection. */
    budget() { return plan(this.visible(), this.view); }

    change(fn) {
        this.undo.push(JSON.stringify(this.view.items));
        fn();
    }

    undoLast() {
        if (!this.undo.length) return;
        this.view.items = JSON.parse(this.undo.pop());
        this.editing = false;
    }

    toggleLine(n) {
        const item = this.byId(this.current);
        if (!this.canChange(this.current) || item.off) return;
        this.change(() => {
            if (item.all) {
                item.all = false;
                item.picked = item.lines.map((_, x) => x).filter(x => x !== n);
            } else {
                item.picked = item.picked.includes(n)
                    ? item.picked.filter(x => x !== n)
                    : [...item.picked, n].sort((a, b) => a - b);
            }
        });
    }

    toggleAnchor(id) {
        if (!this.canChange(id)) return;
        this.change(() => {
            const item = this.byId(id);
            item.all = !item.all;
            item.off = false;
            if (!item.all) item.picked = [];
        });
    }

    toggleOut(id) {
        if (!this.canChange(id)) return;
        this.change(() => {
            const item = this.byId(id);
            item.off = !item.off;
            if (item.off) {
                item.all = false;
                item.picked = [];
            }
        });
    }

    /** Treat bulk changes as a single undo step. */
    anchorItems(items, clear = false) {
        this.change(() => {
            for (const item of items) {
                if (isLocked(item)) continue;
                if (clear) {
                    item.all = false;
                    item.picked = [];
                } else if (!item.all) {
                    item.picked = basicLines(item);
                    item.off = false;
                }
            }
        });
    }

    /** Keep line anchors attached to unchanged text when a rewrite shifts its position. */
    rewrite(text) {
        const item = this.byId(this.current);
        if (!this.canRewrite(item)) return;
        const before = item.lines.join('\n');
        if (before === text) return;
        this.change(() => {
            const chosen = new Set(item.picked.map(n => item.lines[n]));
            if (item.total) item.total += Math.round((text.length - before.length) / 4);
            item.lines = text.split('\n').filter(Boolean);
            item.flag = null;
            item.picked = item.lines.flatMap((line, n) => chosen.has(line) ? [n] : []);
        });
    }

    /** Within a section, earlier entries win when space runs out. */
    moveTo(id, targetId, after) {
        const item = this.byId(id), target = this.byId(targetId);
        if (!item || !target || item === target || item.part !== target.part) return;
        this.change(() => {
            const { items } = this.view;
            items.splice(items.indexOf(item), 1);
            items.splice(items.indexOf(target) + Number(after), 0, item);
        });
    }
}
