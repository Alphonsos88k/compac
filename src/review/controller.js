import { ReviewState } from './state.js';
import { renderReview } from './render.js';

/**
 * Wires review events once on the persistent shadow root. The handlers read
 * this.state at dispatch time so swapping chats cannot retain old callbacks.
 */
export class ReviewController {
    constructor(root) {
        const $ = this.$ = id => root.getElementById(id);
        this.state = new ReviewState();
        $('compact-open').onclick = () => this.state.view.onCompact?.();
        $('send').onclick = () => this.send();
        $('undo').onclick = () => this.undo();
        $('search').oninput = ev => {
            this.state.query = ev.target.value;
            this.render();
        };
        $('right').addEventListener('click', ev => this.entryClick(ev.target));
        $('tree').addEventListener('click', ev => this.treeClick(ev.target));
        root.querySelector('.map').addEventListener('click', ev => this.jump(ev.target.closest('[data-jump]')?.dataset.jump));
        this.bindDrag($('tree'));
    }

    open(view) {
        this.state = new ReviewState(view);
        this.$('search').value = '';
        this.render();
        this.$('search').focus();
    }

    render() { renderReview(this.$, this.state); }
    undo() { this.state.undoLast(); this.render(); }

    send() {
        const { view } = this.state;
        if (!view.held) return;
        const plan = this.state.budget();
        if (plan.over <= 0) view.onSend?.(plan);
    }

    /** A map segment jumps to the first available item in its section. */
    jump(id) {
        if (!id) return;
        const { $, state } = this;
        state.expanded = new Set([id]);
        state.query = $('search').value = '';
        state.editing = false;
        state.current = state.visible().find(i => i.part === id)?.id ?? state.current;
        this.render();
        $('tree').querySelector(`[data-sec="${id}"]`).scrollIntoView({ block: 'start' });
    }

    select(id) {
        this.state.current = id;
        this.state.editing = false;
        this.render();
        const row = this.$('tree').querySelector(`[data-id="${id}"]`);
        row?.focus({ preventScroll: true });
        row?.scrollIntoView({ block: 'nearest' });
    }

    treeClick(target) {
        const { $, state } = this;
        const sec = target.closest('.sechead'), all = target.closest('[data-all]'), row = target.closest('.row');
        if (sec) {
            const id = sec.dataset.sec;
            if (state.expanded.has(id)) state.expanded.delete(id);
            else state.expanded.add(id);
            this.render();
            $('tree').querySelector(`[data-sec="${id}"]`).focus();
        } else if (all) {
            const id = all.closest('.sec').querySelector('.sechead').dataset.sec;
            state.anchorItems(state.visible().filter(i => i.part === id), all.dataset.all === 'clear');
            this.render();
        } else if (row) {
            const id = Number(row.dataset.id);
            if (target.closest('.pin')) state.toggleAnchor(id);
            else if (target.closest('.out')) state.toggleOut(id);
            else {
                this.select(id);
                $('right').classList.add('open');
                return;
            }
            this.render();
        }
    }

    entryClick(target) {
        const { $, state } = this;
        const line = target.closest('[data-line]')?.dataset.line;
        if (line !== undefined) {
            state.toggleLine(Number(line));
            this.render();
            $('right').querySelector(`[data-line="${line}"]`)?.focus();
        } else if (target.closest('.close')) $('right').classList.remove('open');
        else if (target.id === 'edit') this.startEdit();
        else if (target.id === 'basics') {
            state.anchorItems([state.byId(state.current)]);
            this.render();
        } else if (target.id === 'whole') {
            state.toggleAnchor(state.current);
            this.render();
        }
    }

    /** Inline rewrites affect trial entries only. Saved summaries use Compact chat. */
    startEdit() {
        const { $, state } = this;
        const i = state.byId(state.current);
        if (!state.canRewrite(i)) return;
        state.editing = true;
        const before = i.lines.join('\n'), own = i.part === 'memory' && !i.folded;
        $('right').querySelectorAll('.code, .facts').forEach((n) => n.remove());
        $('right').querySelector('.tab').insertAdjacentHTML('afterend', '<textarea id="editor" aria-label="New wording"></textarea>');
        $('right').querySelector('.foot').innerHTML = `<span class="grow">${own ? 'Once, or keep it for good?' : 'Only for this message. The original stays as it is.'}</span><button class="btn plain" id="stop">Cancel</button>${own ? '<button class="btn" id="keep">Keep for good</button>' : ''}<button class="btn primary" id="once">Use once</button>`;
        $('editor').value = before; $('editor').focus();
        const done = save => {
            state.editing = false;
            if (save) state.rewrite($('editor').value);
            this.render();
        };
        $('stop').onclick = () => done(false);
        $('once').onclick = () => done(true);
        if ($('keep')) $('keep').onclick = () => done(true);
    }

    bindDrag(tree) {
        let dragged = null;
        const clearDrop = () => tree.querySelectorAll('.over-top, .over-bottom').forEach(r => r.classList.remove('over-top', 'over-bottom'));
        const below = (ev, row) => {
            const r = row.getBoundingClientRect();
            return ev.clientY > r.top + r.height / 2;
        };
        tree.addEventListener('dragstart', ev => {
            dragged = Number(ev.target.closest('.row').dataset.id);
            ev.dataTransfer.effectAllowed = 'move';
        });
        tree.addEventListener('dragover', ev => {
            clearDrop();
            const row = ev.target.closest('.row');
            if (!row || this.state.byId(Number(row.dataset.id)).part !== this.state.byId(dragged)?.part) return;
            ev.preventDefault();
            row.classList.add(below(ev, row) ? 'over-bottom' : 'over-top');
        });
        tree.addEventListener('drop', ev => {
            const row = ev.target.closest('.row');
            clearDrop();
            if (!row) return;
            ev.preventDefault();
            this.state.moveTo(dragged, Number(row.dataset.id), below(ev, row));
            this.render();
        });
        tree.addEventListener('dragend', () => { dragged = null; clearDrop(); });
    }

    /** Walk the actual rows, skipping filtered entries and collapsed sections. */
    step(delta, moving) {
        const { state } = this;
        const ids = [...this.$('tree').querySelectorAll('.row')].map(r => Number(r.dataset.id));
        const next = ids[ids.indexOf(state.current) + delta];
        if (next === undefined) return;
        if (!moving) return this.select(next);
        if (state.canChange(state.current) && state.canChange(next)) state.moveTo(state.current, next, delta > 0);
        this.select(state.current);
    }

    escape(typing) {
        const { $, state } = this;
        if (state.editing) return $('stop').click();
        if (typing && state.query) {
            state.query = $('search').value = '';
            return this.select(state.current);
        }
        const right = $('right');
        if (right.classList.contains('open') && getComputedStyle(right).position === 'absolute') return right.classList.remove('open');
        $('cancel').click();
    }

    keydown(ev, typing) {
        const { $, state } = this;
        const mod = ev.ctrlKey || ev.metaKey, key = ev.key.toLowerCase();
        if (mod && key === 'enter') {
            ev.preventDefault();
            return this.send();
        }
        if (typing) return;
        if (mod) {
            if (key === 'z') { ev.preventDefault(); this.undo(); }
            return;
        }
        const action = {
            arrowdown: () => this.step(1, ev.altKey),
            arrowup: () => this.step(-1, ev.altKey),
            a: () => { state.toggleAnchor(state.current); this.select(state.current); },
            x: () => { state.toggleOut(state.current); this.select(state.current); },
            e: () => {
                if (!state.canRewrite(state.byId(state.current))) return;
                $('right').classList.add('open');
                this.startEdit();
            },
            '/': () => $('search').focus(),
            '?': () => $('help').click(),
        }[key];
        if (action) { ev.preventDefault(); action(); }
    }
}
