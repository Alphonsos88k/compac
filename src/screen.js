import { HELP, LAYOUT, SHORTCUTS } from './review/layout.js';
import { ReviewController } from './review/controller.js';

export { helpButton } from './review/layout.js';

/**
 * Create the single modal shared by compac pages. The shadow root isolates
 * styles from SillyTavern, while the dialog handles focus and the backdrop.
 * @param {{theme: () => string, onTheme: (theme: string) => void}} options
 */
export function createScreen({ theme, onTheme }) {
    const host = document.createElement('div');
    host.id = 'compac';
    const root = host.attachShadow({ mode: 'open' });
    root.innerHTML = LAYOUT;
    document.body.append(host);
    const $ = (id) => root.getElementById(id);
    const dialog = root.querySelector('dialog');

    const review = new ReviewController(root);
    const close = () => dialog.close();
    const cancel = () => {
        const { onCancel } = review.state.view;
        if (onCancel) onCancel();
        else close();
    };

    function showDialog() {
        $('st').dataset.theme = $('theme').value = theme();
        if (!dialog.open) dialog.showModal();
        $('overlay').hidden = $('tip').hidden = true;
        $('right').classList.remove('open');
    }

    /** Body accepts trusted application markup. Escape user content before passing it in. */
    function message(title, body, button = 'Close', onOk = null) {
        $('overlay').innerHTML = `<h1>${title}</h1>${body}<button class="btn" id="ok">${button}</button>`;
        $('overlay').hidden = false;
        $('ok').onclick = () => { $('overlay').hidden = true; onOk?.(); };
        $('ok').focus();
    }

    $('theme').onchange = ev => {
        $('st').dataset.theme = ev.target.value;
        onTheme(ev.target.value);
    };
    $('cancel').onclick = cancel;
    $('help').onclick = () => message('Keyboard shortcuts', `<div class="keys">${SHORTCUTS.map(([k, v]) => `<span><kbd>${k}</kbd></span><span>${v}</span>`).join('')}</div>`);

    root.addEventListener('click', (ev) => {
        const b = ev.target.closest('.q'), was = b?.getAttribute('aria-expanded') === 'true';
        root.querySelectorAll('.q[aria-expanded=true]').forEach((x) => x.setAttribute('aria-expanded', 'false'));
        $('tip').hidden = true;
        if (!b) return;
        ev.preventDefault(); ev.stopPropagation();
        if (was) return;
        b.setAttribute('aria-expanded', 'true');
        $('tip').textContent = { ...HELP, ...review.state.view.help }[b.dataset.q]; $('tip').hidden = false;
        const app = $('app').getBoundingClientRect(), at = b.getBoundingClientRect(), tip = $('tip').getBoundingClientRect(), under = at.bottom - app.top + 6;
        $('tip').style.left = `${Math.max(12, Math.min(at.left - app.left - 20, app.width - tip.width - 12))}px`;
        $('tip').style.top = `${under + tip.height > app.height - 8 ? at.top - app.top - tip.height - 6 : under}px`;
    }, true);

    // Capture shortcuts before SillyTavern can swipe or regenerate behind the dialog.
    dialog.addEventListener('cancel', ev => ev.preventDefault());
    window.addEventListener('keydown', ev => {
        if (!dialog.open) return;
        ev.stopImmediatePropagation();
        const typing = ev.composedPath()[0].matches?.('textarea, input, select');
        if (ev.key === 'Escape') {
            ev.preventDefault();
            if (!$('overlay').hidden) return $('ok')?.click();
            if (!$('tip').hidden) { $('tip').hidden = true; return; }
            if ($('review').hidden) return cancel();
            return review.escape(typing);
        }
        if ($('overlay').hidden && !$('review').hidden) review.keydown(ev, typing);
    }, true);

    return {
        root, close, message,
        isOpen: () => dialog.open,
        items: () => structuredClone(review.state.view.items),
        /**
         * Start a fresh review from items, window, reply, title and names.
         * A preview simulates anchors. A held view can send via onSend.
         * Only views with an onCompact callback expose the memory editor.
         */
        open(view) {
            showDialog();
            $('home').hidden = true;
            $('review').hidden = false;
            review.open(view);
        },
        /** Display loading and error notices in place of the review. */
        openMessage(title, body) {
            showDialog();
            $('home').hidden = $('review').hidden = true;
            message(title, body, 'Close', close);
        },
        /** Replace the visible page while retaining review entries for the caller. */
        openPage(html, more = {}) {
            review.state.view = { ...review.state.view, ...more };
            showDialog();
            $('review').hidden = true;
            $('home').hidden = false;
            $('home').innerHTML = html;
            return $('home');
        },
    };
}
