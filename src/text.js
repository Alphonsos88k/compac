export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const fmt = (n) => Math.round(n).toLocaleString('en-US');
export const plural = (n, one, many) => `${fmt(n)} ${n === 1 ? one : many}`;

export const ICON = {
    anchor: '<svg viewBox="0 0 16 16"><circle cx="8" cy="3.2" r="1.5"/><path d="M8 4.7V14M5.4 7h5.2M2.5 9.5C2.8 12.200 5 14 8 14s5.200-1.800 5.500-4.500"/></svg>',
    x: '<svg viewBox="0 0 16 16"><path d="M4 4l8 8M12 4l-8 8"/></svg>',
    back: '<svg viewBox="0 0 16 16"><path d="M3 7h7a3 3 0 010 6H7M6 4L3 7l3 3"/></svg>',
    lock: '<svg viewBox="0 0 16 16"><path d="M4 7.500h8V13H4zM5.500 7.500V5.300a2.500 2.500 0 015 0v2.200"/></svg>',
    chevron: '<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round"><path d="M4 2l4 4-4 4"/></svg>',
};

/** Colours names, dates, labels and quotes the way a code editor colours code. */
export function makePainter(names) {
    const known = names.filter((n) => n?.trim()).map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    const name = known.length ? `(?<![\\p{L}\\p{N}])(?:${known.join('|')})(?![\\p{L}\\p{N}])` : '(?!)';
    const syntax = new RegExp(`("[^"]*"|\u201c[^\u201d]*\u201d)|(^#.*|^//.*)|(^[A-Z][A-Za-z ]{0,18}:)|(\\{\\{[^{}]+\\}\\})|(${name})|(\\b\\d[\\d,-]*\\b)`, 'gu');
    const css = ['t-str', 't-com', 't-key', 't-mac', 't-name', 't-num'];
    return (text) => {
        let out = '', at = 0;
        for (const m of text.matchAll(syntax)) {
            out += `${esc(text.slice(at, m.index))}<span class="${css[m.slice(1).findIndex((g) => g !== undefined)]}">${esc(m[0])}</span>`;
            at = m.index + m[0].length;
        }
        return out + esc(text.slice(at));
    };
}
