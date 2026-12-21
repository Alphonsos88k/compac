import { esc, fmt, makePainter, plural } from './text.js';

const range = (start, end) => start + 1 === end ? `Message ${fmt(end)}` : `Messages ${fmt(start + 1)}–${fmt(end)}`;
const numbers = text => new Set(text.match(/\p{Nd}+/gu) ?? []);

/**
 * @typedef {Object} EditorModel
 * @property {string} title Chat name shown above the source.
 * @property {{notice:string, range:string, draft:string, guidance:string}} [labels] Optional wording for alternate data sources.
 * @property {{name:string, mes:string}[]} messages Snapshot of visible chat, oldest first.
 * @property {{start:number, end:number, text:string, pinned?:boolean}[]} saved Approved scenes, end exclusive.
 * @property {number} validCount Number of scenes still matching their original messages.
 * @property {number} maxEnd Exclusive upper bound of the next scene, preserving recent chat.
 * @property {(text:string) => Promise<number>} count
 * @property {(start:number, end:number, text:string) => Promise<number>} [countScene] Include source label overhead.
 * @property {(start:number, end:number) => Promise<string>} draft
 * @property {(start:number, end:number, text:string, pinned:boolean) => Promise<void>} approve
 * @property {(index:number) => void | Promise<void>} remove Drops the selected tail of the archive.
 * @property {() => void} back
 */

/** HTML for a single scene. All story text is populated separately as text or escaped syntax. */
function editorMarkup({ model, index, entry, available, outdated, stale, blocked, empty }) {
    const { saved, validCount } = model;
    const options = saved.map(({ start, end }, i) =>
        `<option value="${i}">${range(start, end)} · ${i < validCount ? 'Approved' : 'Out of date'}</option>`).join('');
    const notice = model.labels?.notice ?? 'Send these messages to your model for a draft, or write your own.';

    const count = entry ? entry.end - entry.start : Math.min(20, available);
    return `<div class="compact">
        <header>
            <button class="btn" id="compact-back" title="Back (Esc)">Back</button>
            <div><h1>Compact chat</h1><p class="dim">${esc(model.title)}</p></div>
            <select id="compact-saved" aria-label="Choose a section of chat" ${saved.length ? '' : 'hidden'}>
                ${available && !outdated ? '<option value="new">Next messages</option>' : ''}${options}
            </select>
        </header>
        <div class="compact-tools">
            <label ${entry || empty ? 'hidden' : ''}>Messages to shorten <input id="compact-count" type="number" min="1" max="${available}" value="${count}"></label>
            <span class="${stale ? 'bad' : 'dim'}">${empty ? 'The latest four messages stay intact. Come back when the chat is longer.' :
                stale ? 'The chat changed. This summary and later ones are paused.' :
                entry ? 'Edit the saved text or make a fresh draft from the original chat.' :
                model.labels ? esc(model.labels.range) :
                `Up to ${fmt(available)} at a time. The latest four stay intact.`}</span>
        </div>
        <div class="compact-panes" ${empty ? 'hidden' : ''}>
            <section class="compact-source">
                <div class="tab"><h2 id="compact-range"></h2><span class="num" id="compact-before"></span>
                    <button id="compact-quote" class="btn plain" title="Highlight original text to add it to the summary" hidden>Keep quote</button>
                    <button id="compact-toggle" class="btn plain" aria-expanded="true" aria-controls="compact-log">Hide</button>
                </div>
                <div class="compact-log" id="compact-log" tabindex="0" aria-label="Original chat"></div>
            </section>
            <section class="compact-memory">
                <div class="tab"><h2><label for="compact-text">Story memory</label></h2><span class="num" id="compact-after"></span></div>
                <div class="compact-request" ${blocked ? 'hidden' : ''}>
                    <p id="compact-notice">${esc(notice)}</p>
                    <button class="btn" id="compact-draft" aria-describedby="compact-notice">${esc(model.labels?.draft ?? 'Draft with AI')}</button>
                </div>
                <textarea id="compact-text" placeholder="Keep dates, causes, promises and who knows what. Check the order each character experienced events."></textarea>
                <p class="num" id="compact-savings"></p>
                <p class="num" id="compact-check" role="status" hidden></p>
                <div class="compact-pin" ${blocked ? 'hidden' : ''}>
                    <label><input type="checkbox" id="compact-pin" ${entry?.pinned ? 'checked' : ''}> Always include this scene</label>
                    <p>Pinned scenes and the latest summary come first. Older scenes return when they match the conversation and fit.</p>
                </div>
            </section>
        </div>
        <footer class="foot" ${empty ? 'hidden' : ''}>
            <p id="compact-status" class="grow" role="status"></p>
            <button id="compact-remove" class="btn plain" ${stale || index === saved.length - 1 && entry ? '' : 'hidden'}>${stale ? 'Clear outdated' : 'Remove'}</button>
            <button id="compact-discard" class="btn" ${blocked ? 'hidden' : ''}>Discard</button>
            <button id="compact-approve" class="btn primary" ${blocked ? 'hidden' : ''}>${stale ? 'Reapprove' : 'Approve'}</button>
        </footer>
    </div>`;
}

/** One editor per selected scene. Replacing its DOM detaches any pending token counts or drafts. */
class CompactEditor {
    busy = false;
    revision = 0;

    constructor(screen, model, index) {
        this.screen = screen;
        this.model = model;
        this.index = index;
        this.entry = model.saved[index];
        this.original = this.entry?.text ?? '';
        const next = model.saved[model.validCount - 1]?.end ?? 0;
        this.start = this.entry?.start ?? next;
        this.available = Math.max(0, model.maxEnd - next);
        this.empty = !this.entry && !this.available;
        this.outdated = model.saved.length - model.validCount;
        this.stale = index >= model.validCount;
        this.blocked = this.stale && (index > model.validCount || this.entry.end > model.maxEnd);
    }

    /** The screen reuses the home element, so track the individual pane as well. */
    get active() { return this.pane.isConnected && !this.home.hidden && this.screen.isOpen(); }
    get end() { return this.entry?.end ?? this.start + this.amount.valueAsNumber; }
    get valid() { return !!this.entry || (this.amount.validity.valid && Number.isInteger(this.amount.valueAsNumber)); }
    get dirty() { return this.editor.value !== this.original || this.pin.checked !== !!this.entry?.pinned; }
    get guidance() {
        if (this.index > this.model.validCount) return 'Review the first paused scene before this one.';
        if (this.blocked) return 'The original range is no longer available. Clear outdated summaries to start again.';
        if (this.stale) return 'Check the current originals and any earlier changes. Reapprove one scene at a time, or clear the outdated summaries.';
        if (this.model.labels) return this.model.labels.guidance;
        return 'Approval changes future prompts for this chat. Your original messages stay intact.';
    }

    element(name) { return this.pane.querySelector('#compact-' + name); }
    canLeave() { return !this.dirty || window.confirm('Discard your unsaved draft?'); }

    open() {
        const back = () => { if (this.canLeave()) this.model.back(); };
        this.home = this.screen.openPage(editorMarkup(this), { onCancel: back });
        this.home.scrollTop = 0;
        this.pane = this.home.querySelector('.compact');
        this.editor = this.element('text');
        this.editor.value = this.original;
        this.amount = this.element('count');
        this.pin = this.element('pin');
        this.element('back').onclick = back;
        const picker = this.element('saved');
        const selected = this.index < 0 ? 'new' : String(this.index);
        picker.value = selected;
        picker.onchange = () => {
            if (!this.canLeave()) { picker.value = selected; return; }
            const target = picker.value === 'new' ? -1 : Number(picker.value);
            new CompactEditor(this.screen, this.model, target).open();
        };
        if (this.empty) return;
        this.bindActions();
        this.refreshSource();
    }

    bindActions() {
        this.bindQuotes();
        const toggle = this.element('toggle');
        toggle.onclick = () => {
            const open = toggle.getAttribute('aria-expanded') !== 'true';
            toggle.setAttribute('aria-expanded', String(open));
            toggle.textContent = open ? 'Hide' : 'Show';
        };
        this.amount.oninput = () => this.refreshSource();
        this.editor.oninput = () => this.refreshDraft();
        this.pin.onchange = () => this.updateButtons();
        this.element('discard').onclick = () => {
            this.editor.value = this.original;
            this.pin.checked = !!this.entry?.pinned;
            this.refreshDraft();
        };
        this.element('draft').onclick = () => this.requestDraft();
        this.element('approve').onclick = () => this.run('Saving…', () =>
            this.model.approve(this.start, this.end, this.editor.value.trim(), this.pin.checked));
        this.element('remove').onclick = () => this.remove();
    }

    /** Preserve exact evidence without another request. Never copy from outside the source pane. */
    bindQuotes() {
        const log = this.element('log'), button = this.element('quote');
        const selectionText = () => {
            const selection = this.screen.root.getSelection?.() ?? window.getSelection();
            if (!log.contains(selection.anchorNode) || !log.contains(selection.focusNode)) return '';
            return selection.toString().trim();
        };
        const update = () => { button.hidden = this.editor.readOnly || !selectionText(); };
        log.addEventListener('pointerup', () => setTimeout(update, 0));
        log.addEventListener('keyup', update);
        log.addEventListener('touchend', () => setTimeout(update, 100));
        button.onmousedown = event => event.preventDefault();
        button.onclick = () => {
            const quote = selectionText();
            button.hidden = true;
            if (!quote || this.editor.readOnly) return;
            this.editor.value = [this.editor.value.trimEnd(), '“' + quote + '”'].filter(Boolean).join('\n');
            this.editor.focus();
            this.editor.scrollTop = this.editor.scrollHeight;
            this.refreshDraft();
        };
    }

    status(text, error = false) {
        const output = this.element('status');
        output.textContent = text;
        output.classList.toggle('bad', error);
    }

    /** Lock the source range once wording exists. Never approve while a count is pending. */
    updateButtons() {
        const locked = this.busy || this.blocked || !this.valid;
        this.element('saved').disabled = this.busy;
        this.amount.disabled = this.busy || this.editor.value !== this.original;
        this.pin.disabled = locked;
        this.editor.readOnly = locked;
        this.element('draft').disabled = locked;
        this.element('remove').disabled = this.busy;
        this.element('discard').disabled = this.busy || !this.dirty;
        this.element('approve').disabled = locked || (!this.dirty && !this.stale) || !this.editor.value.trim() || !(this.after < this.before);
    }

    /** Repaint only on range changes so typing never moves the source reading position. */
    refreshSource() {
        this.before = undefined;
        this.element('before').textContent = '';
        const rows = this.valid ? this.model.messages.slice(this.start, this.end) : [];
        this.sourceText = rows.map(m => `${m.name}: ${m.mes}`).join('\n');
        this.sourceNumbers = numbers(rows.map(m => m.mes).join('\n'));
        this.element('range').textContent = this.valid ? range(this.start, this.end) : 'Original chat';
        const paint = makePainter([...new Set(rows.map(m => m.name))]);
        this.element('log').innerHTML = rows.map((m, i) =>
            `<article><b>${fmt(this.start + i + 1)} · ${esc(m.name)}</b><p>${paint(m.mes)}</p></article>`).join('');
        this.refreshDraft();
    }

    /** Missing dates are review hints. A shorter note may intentionally omit a number. */
    refreshDraft() {
        const version = ++this.revision;
        clearTimeout(this.timer);
        this.after = undefined;
        this.element('after').textContent = this.element('savings').textContent = '';
        const present = numbers(this.editor.value);
        const missing = [...this.sourceNumbers].filter(n => !present.has(n)).slice(0, 5);
        const warning = this.element('check');
        warning.hidden = this.blocked || !this.editor.value.trim() || !missing.length;
        warning.textContent = `Check missing dates or numbers · ${missing.join(', ')}`;
        this.updateButtons();
        if (!this.valid) return this.status(`Choose between 1 and ${fmt(this.available)} messages.`, true);
        this.status(this.guidance);
        this.timer = setTimeout(() => this.measure(version), 220);
    }

    /** Reuse the original count across edits. Older asynchronous results must never unlock approval. */
    async measure(version) {
        if (!this.active) return;
        try {
            const text = this.editor.value.trim();
            const [before, after] = await Promise.all([
                this.before ?? this.model.count(this.sourceText),
                text ? (this.model.countScene?.(this.start, this.end, text) ?? this.model.count(text)) : 0,
            ]);
            if (!this.active || this.revision !== version) return;
            this.before = before;
            this.after = after;
            this.element('before').textContent = `~${fmt(before)} tokens`;
            this.element('after').textContent = `~${fmt(after)} tokens`;
            const savings = this.element('savings');
            savings.textContent = !after || this.blocked ? '' : after < before
                ? `About ${fmt(before - after)} tokens saved · ${Math.round(100 * (before - after) / before)}% shorter`
                : 'Shorten the summary to save space.';
            savings.classList.toggle('bad', after >= before);
            this.updateButtons();
        } catch {
            if (this.active && this.revision === version && !this.busy) this.status('Could not count tokens. Edit the text to retry.', true);
        }
    }

    requestDraft() {
        if (this.editor.value !== this.original && !window.confirm('Replace your unsaved draft?')) return;
        this.run('Drafting from the original chat…', async () => {
            const draft = await this.model.draft(this.start, this.end);
            if (!this.active) return;
            this.editor.value = draft;
            this.refreshDraft();
        });
    }

    /** Only the last scene or the entire invalid tail can be removed, keeping the archive contiguous. */
    remove() {
        const what = this.stale ? plural(this.outdated, 'outdated summary', 'outdated summaries') : 'this summary';
        if (window.confirm(`Remove ${what}? The original chat stays intact.`)) {
            this.run('Removing…', () => this.model.remove(this.stale ? this.model.validCount : this.index));
        }
    }

    async run(label, action) {
        this.busy = true;
        this.updateButtons();
        this.status(label);
        try {
            await action();
        } catch (error) {
            if (this.active) this.status(error.message || 'Could not complete that action. Please try again.', true);
        } finally {
            this.busy = false;
            if (this.active) this.updateButtons();
        }
    }
}

/**
 * Surface an outdated scene first, otherwise continue from the last approved boundary.
 * @param {ReturnType<typeof import('./screen.js').createScreen>} screen
 * @param {EditorModel} model
 */
export function openCompactEditor(screen, model) {
    const { validCount, saved, maxEnd } = model;
    const next = saved[validCount - 1]?.end ?? 0;
    const index = validCount < saved.length ? validCount : next < maxEnd ? -1 : saved.length - 1;
    new CompactEditor(screen, model, index).open();
}
