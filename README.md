<img src="assets/icon.svg" width="64" height="64" alt="">

[![CI](https://github.com/Alphonsos88k/compac/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Alphonsos88k/compac/actions/workflows/ci.yml)
[![Version](https://img.shields.io/github/v/release/Alphonsos88k/compac?label=version)](https://github.com/Alphonsos88k/compac/releases)
[![Windows](https://img.shields.io/badge/platform-Windows-4d78cc)](https://github.com/Alphonsos88k/compac/actions/workflows/ci.yml)
[![Linux](https://img.shields.io/badge/platform-Linux-4d78cc)](https://github.com/Alphonsos88k/compac/actions/workflows/ci.yml)
[![License](https://img.shields.io/badge/license-AGPL--3.0-blue)](LICENSE)

# compac

A SillyTavern extension for long stories. The goal: shorten older parts of a chat for the AI without ever changing the chat itself, and always send the facts you choose.

**Status: early.** It shows what the AI can read of your open chat: preset, character card, lorebook, Data Bank and chat history, with token counts. You can try out anchors (lines that should always be sent), but they are not saved or sent yet, and nothing is shortened yet.

## Install a copy

| | Windows | Linux, macOS |
|---|---|---|
| First time | `.\scripts\dispatch.ps1 -Path "D:\SillyTavern"` | `bash scripts/dispatch.sh --path ~/SillyTavern` |
| After a change | `.\scripts\dispatch.ps1` | `bash scripts/dispatch.sh` |
| Without test stories | `-Release` | `--release` |
| Remove | `-Remove` | `--remove` |

The scripts copy a **debug** version by default. It adds a bar with invented test stories. The normal version only shows the chat and character you have open.

Reload SillyTavern, then open compac from the wand menu or the Extensions panel.

## Test

```
node tests/extension.mjs <test copy of SillyTavern> <empty work folder> <folder with playwright-core>
```

Use a separate copy of SillyTavern, not the one you write in. The work folder is wiped on every run.
