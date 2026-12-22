<img src="assets/icon.svg" width="64" height="64" alt="">

[![CI](https://github.com/Alphonsos88k/compac/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Alphonsos88k/compac/actions/workflows/ci.yml)
[![Version](https://img.shields.io/github/v/release/Alphonsos88k/compac?label=version)](https://github.com/Alphonsos88k/compac/releases)
[![Windows](https://img.shields.io/badge/platform-Windows-4d78cc)](https://github.com/Alphonsos88k/compac/actions/workflows/ci.yml)
[![Linux](https://img.shields.io/badge/platform-Linux-4d78cc)](https://github.com/Alphonsos88k/compac/actions/workflows/ci.yml)
[![License](https://img.shields.io/badge/license-AGPL--3.0-blue)](LICENSE)

# compac

A SillyTavern extension for long stories. Replace older messages in outgoing prompts with short scene notes you approve. Keep the complete chat in SillyTavern.

## Compact a scene

1. Open a single character chat using **Chat Completion**. Open **compac → Compact chat**.
2. Choose how many of the oldest uncovered messages belong together. The default is 20, with a maximum of 200 per batch. The latest four messages stay out of new batches.
3. Write a note or click **Draft with AI**. This makes a separate request to your connected provider with the selected original text and drafting instructions. It may cost tokens. No draft runs in the background.
4. Compare both panes. Check names, causes, secrets and personal order when the dates run backwards. Highlight original text and choose **Keep quote** for exact wording. Missing numbers are a hint, not a fact check.
5. Tick **Always include this scene** for critical continuity. Click **Approve** to use the note on future turns. Repeat for the next scene. Choose an earlier range from the menu to edit or redraft it. Removing the newest summary returns its range to ordinary chat history.

## What the model receives

On ordinary sends, swipes, continuations and regenerations, compac replaces the covered prefix in SillyTavern's working copy before it trims history. The preview estimates what fits. The newest message may change which scenes are relevant.

- Up to 20% of the prompt space after reserving the reply goes to summaries. Pinned scenes and the latest summary come first. Shared words from the last six messages favor distinctive names, places and dates. Ties favor newer scenes. Selected notes go out in the order experienced.
- If required notes exceed that allowance, compac warns and falls back to ordinary history. SillyTavern can still trim that history. If compac removes originals and then cannot verify the memory in the assembled prompt, it stops the request.
- Editing, hiding, deleting or swiping a source pauses its summary and all later ones. Review the changed range in **Compact chat** and reapprove in order, or clear the affected summaries. Redrafting always reads original messages.
- Approved notes live in SillyTavern account storage, keyed by character, chat name and chat integrity ID. A renamed or branched chat starts separately. Back up account settings with your chats. Compac does not write to the Data Bank, lorebooks, character card or message text.

**Limits.** Retrieval is a word match. Models can miss details, invent facts or reveal secrets. Other extensions can inject their own copies of older material. The colored overview's per-line anchors remain a preview. Only the scene pins in Compact chat are saved. Group chats and Text Completion do not use compaction.

## Install a copy

| | Windows | Linux, macOS |
|---|---|---|
| First time | `.\scripts\dispatch.ps1 -Path "D:\SillyTavern"` | `bash scripts/dispatch.sh --path ~/SillyTavern` |
| After a change | `.\scripts\dispatch.ps1` | `bash scripts/dispatch.sh` |
| Without test stories | `-Release` | `--release` |
| Remove | `-Remove` | `--remove` |

The scripts copy a **debug** version by default. Its Situation menu offers two offline stories and **Practice with your own scene**. Paste one message per line in `Speaker: message` format and optionally supply a sample note per line. Blank notes use short excerpts. These exercises make no model calls and keep no saved memory. The normal version only shows the chat and character you have open.

All examples live under [debug](debug). Only top-level debug JavaScript files ship with a debug dispatch. The [development tools](debug/dev) stay in the repository. Release dispatches omit the entire debug folder.

Reload SillyTavern, then open compac from the wand menu or the Extensions panel.

## Test

```
node --test debug/dev/tests/memory.mjs
node debug/dev/tests/extension.mjs <test copy of SillyTavern> <empty work folder> <folder with playwright-core>
```

Use an isolated SillyTavern installation. The integration test replaces its compac folder, clears the work folder and uses a local fake provider. See [the model exercise](debug/dev/spikes/04-compaction/README.md) for the separate story-quality test.

## Code map

| Module | Responsibility |
|---|---|
| [index.js](index.js) | Register menus, session events and the prompt bridge |
| [session](src/session.js), [budget](src/budget.js) | Read prompt sources and estimate the preview |
| [screen](src/screen.js), [review](src/review) | Shared modal, review state, controls, layout and rendering |
| [compaction](src/compaction.js), [editor](src/compact-editor.js) | Connect the side-by-side editor to the active chat |
| [archive](src/archive.js), [memory](src/memory.js) | Save revisions, verify source ranges and select scenes |
| [draft](src/draft.js) | Construct and send standalone requests from original text |
| [prompt bridge](src/prompt-bridge.js) | Substitute summaries in the working prompt and verify delivery before sending |
