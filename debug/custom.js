import { plural } from '../src/text.js';
import { practice } from './practice.js';

const FORM = `<style>
    .custom-practice { display: grid; gap: 16px; }
    .custom-practice header, .custom-practice footer { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
    .custom-practice header h1, .custom-practice footer p { flex: 1 1 150px; }
    .custom-practice label { display: grid; gap: 5px; color: var(--bright); font-weight: 600; }
    .custom-practice label span { font-size: 13px; font-weight: normal; color: var(--fg); }
    .custom-practice textarea { width: 100%; min-width: 0; padding: 10px; resize: vertical; border: 1px solid var(--line); border-radius: 5px; background: var(--side); font: 14px/1.55 var(--code); }
    .custom-practice textarea::placeholder { color: var(--dim); }
    .custom-practice footer { padding-top: 12px; border-top: 1px solid var(--line); }
</style>
<form class="custom-practice inner" autocomplete="off">
    <header><h1>Practice with your own scene</h1><button class="btn" type="button" id="custom-back">Back</button></header>
    <p>Try compacting a scene offline. Nothing goes to an AI or gets saved to your chat. Leaving practice clears your work.</p>
    <label>Transcript
        <span>Use one line per message. Start each line with the speaker’s name and a colon.</span>
        <textarea id="custom-transcript" rows="8" required spellcheck="false" placeholder="Scout: I hid the key under the broken step.&#10;Guard: The courier still thinks it went down with the ship."></textarea>
    </label>
    <label>Sample draft (optional)
        <span>Enter a short note for each message in the same order. Blank lines use labeled excerpts. You can edit the result before approving.</span>
        <textarea id="custom-draft" rows="3" spellcheck="false" placeholder="Key under broken step.&#10;Courier thinks it sank."></textarea>
    </label>
    <footer><p id="custom-status" role="status"></p><button class="btn primary" id="custom-start" type="submit">Open editor</button></footer>
</form>`;

/** Split only on the first colon so timestamps and dialogue stay intact. */
function parseScene(transcript, draft) {
    const messages = [];
    for (const [index, line] of transcript.split('\n').entries()) {
        if (!line.trim()) continue;
        const split = line.indexOf(':');
        const name = line.slice(0, split).trim(), mes = line.slice(split + 1).trim();
        if (split < 1 || !name || !mes) return { error: `Line ${index + 1} needs a speaker and message, like “Scout: I remember.”` };
        messages.push({ name, mes });
    }
    if (!messages.length) return { error: 'Paste at least one message to begin.' };
    const supplied = draft.trimEnd().split('\n');
    if (supplied.length > messages.length) return { error: 'There are more draft lines than messages. Use one line per message.' };
    const notes = messages.map(({ mes }, i) => {
        if (supplied[i]?.trim()) return supplied[i].trim();
        const words = mes.split(/\s+/);
        const excerpt = words.slice(0, Math.ceil(words.length / 3)).join(' ');
        return `Excerpt · ${excerpt}${words.length > 1 ? '…' : ''}`;
    });
    return { title: 'Your scene · Offline practice', messages, notes };
}

/** Keep pasted text local to this practice session, including when returning to the form. */
export function customPractice(screen, back) {
    function show(transcript = '', draft = '') {
        const page = screen.openPage(FORM, { onCancel: back });
        page.scrollTop = 0;
        const form = page.querySelector('.custom-practice');
        const source = form.querySelector('#custom-transcript');
        const sample = form.querySelector('#custom-draft');
        const status = form.querySelector('#custom-status');
        source.value = transcript;
        sample.value = draft;
        form.querySelector('#custom-back').onclick = back;
        const validate = () => {
            const scene = parseScene(source.value, sample.value);
            status.textContent = scene.error || plural(scene.messages.length, 'message ready', 'messages ready');
            status.classList.toggle('bad', !!scene.error && !!source.value.trim());
            form.querySelector('#custom-start').disabled = !!scene.error;
            return scene;
        };
        form.oninput = validate;
        form.onsubmit = event => {
            event.preventDefault();
            const scene = validate();
            if (!scene.error) practice(screen, () => show(source.value, sample.value), scene);
        };
        validate();
        source.focus();
    }
    show();
}
