/** Static structure shared by the viewer, held review, demo pages and compaction editor. */
export const HELP = {
    anchor: 'An anchor always goes into the message. You can anchor a whole entry, or open it and pick only the lines that matter. Everything without an anchor fills the space that is left.',
    basics: 'Picks lines that start with words like Name, Age, Appearance or Bio. You can change the choice line by line.',
};
export const helpButton = (key) => `<button class="q" type="button" data-q="${key}" aria-label="What is this?" aria-expanded="false">?</button>`;
export const SHORTCUTS = [['Up, Down', 'Move through entries'], ['Alt+Up, Alt+Down', 'Move the entry in its section'], ['A', 'Anchor or remove anchor'], ['X', 'Leave out or put back'], ['E', 'Rewrite'], ['/', 'Search'], ['Ctrl+Z', 'Undo'], ['Ctrl+Enter', 'Send'], ['Esc', 'Cancel or go back']];

export const LAYOUT = `<link rel="stylesheet" href="${new URL('../screen.css', import.meta.url)}">
<dialog aria-label="compac"><div id="debug"></div><div class="st" id="st"><div class="app" id="app">
    <main class="page home" id="home" hidden></main>
    <div class="page review" id="review" hidden>
        <header class="head">
            <div class="grow"><h1 id="title"></h1><p id="status" aria-live="polite"></p></div>
            <select id="theme" class="desktop" aria-label="Theme"><option value="dark">One Dark Pro</option><option value="st">SillyTavern theme</option><option value="light">One Light</option></select>
            <button class="btn plain desktop" id="help" title="Keyboard shortcuts (?)">Shortcuts</button>
            <div class="actions"><button class="btn primary" id="compact-open" hidden>Compact chat</button><button class="btn" id="cancel" title="Esc">Cancel</button><button class="btn primary" id="send" title="Ctrl+Enter">Send</button></div>
        </header>
        <section class="map" aria-label="What the AI will read">
            <div class="bar" id="bar"></div>
            <div class="names" id="names"></div>
            <div class="key num"><span><i></i>Anchored, always sent</span><span><i class="light"></i>The rest, fills what is left</span><span class="total" id="total"></span></div>
        </section>
        <div class="work">
            <div class="left">
                <div class="search"><input type="search" id="search" placeholder="Search all sections" aria-label="Search all sections"><button class="btn" id="undo" title="Ctrl+Z">Undo</button></div>
                <div class="tree" id="tree"></div>
            </div>
            <aside class="right" id="right" aria-label="Open entry"></aside>
        </div>
    </div>
    <div class="tip" id="tip" role="note" hidden></div>
    <div class="overlay" id="overlay" role="alertdialog" hidden></div>
</div></div></dialog>`;
