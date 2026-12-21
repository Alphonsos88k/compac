#!/usr/bin/env bash
# Copies compac into your SillyTavern folder (Linux, macOS, WSL, Git Bash).
#
#   bash scripts/dispatch.sh                      Debug copy: your open chat, plus the test stories
#   bash scripts/dispatch.sh --release            Normal copy: only your open chat, no test stories
#   bash scripts/dispatch.sh --remove             Takes compac out of SillyTavern again
#   bash scripts/dispatch.sh --path ~/SillyTavern Remembers another SillyTavern folder, then copies
set -euo pipefail

source_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
path_file="$source_dir/.st-path"
release=false remove=false path='' new_path=false

stop() { echo "$1" >&2; exit 1; }

while (($#)); do
    case "$1" in
        --release) release=true ;;
        --remove) remove=true ;;
        --path) [[ -n "${2:-}" ]] || stop '--path needs a folder'; path="$2"; new_path=true; shift ;;
        *) stop "Unknown option: $1 (use --release, --remove or --path <folder>)" ;;
    esac
    shift
done

if [[ -z "$path" ]]; then
    [[ -f "$path_file" ]] || stop 'Which SillyTavern? Run once with: bash scripts/dispatch.sh --path ~/SillyTavern'
    path="$(head -n 1 "$path_file" | tr -d '\r')"
fi
# The file is shared with dispatch.ps1, so it can hold a Windows path.
if [[ "$path" =~ ^[A-Za-z]:[\\/] ]]; then
    if command -v wslpath >/dev/null; then path="$(wslpath -u "$path")"
    elif command -v cygpath >/dev/null; then path="$(cygpath -u "$path")"
    fi
fi

extensions="$path/public/scripts/extensions/third-party"
[[ -d "$extensions" ]] || stop "This is not a SillyTavern folder: $path"
if $new_path; then
    path="$(cd "$path" && pwd)"
    extensions="$path/public/scripts/extensions/third-party"
    if command -v wslpath >/dev/null; then wslpath -w "$path"
    elif command -v cygpath >/dev/null; then cygpath -w "$path"
    else echo "$path"
    fi > "$path_file"
fi

# Only ever deletes a folder that is a compac copy.
target="$extensions/compac"
if [[ -e "$target" || -L "$target" ]]; then
    [[ ! -L "$target" ]] || stop "Stopped: $target is a link. Remove it yourself first."
    grep -qsF '"display_name": "compac"' "$target/manifest.json" || stop "Stopped: $target exists but is not compac."
    [[ ! -e "$target/.git" ]] || stop "Stopped: $target is a git checkout. Move it away first."
    rm -rf -- "$target"
fi
if $remove; then echo "Removed from $target"; exit 0; fi

mkdir "$target"
for item in manifest.json index.js src; do cp -R "$source_dir/$item" "$target/"; done
if ! $release; then
    # Runtime examples only. Keep debug/dev and other tooling out of SillyTavern.
    mkdir "$target/debug"
    for file in "$source_dir"/debug/*.js; do
        if [[ -f "$file" ]]; then cp "$file" "$target/debug/"; fi
    done
    echo 'export const DEBUG = true;' > "$target/src/build.js"
fi

if $release; then kind=normal; else kind=debug; fi
echo "Copied compac ($kind) to $target"
echo 'Reload SillyTavern in the browser (Ctrl+F5), then open compac from the wand menu.'
