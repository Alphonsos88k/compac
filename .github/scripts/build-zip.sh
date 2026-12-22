#!/usr/bin/env bash
# Builds the installable ZIP: one "compac" folder, without test stories or development files.
# Usage: bash .github/scripts/build-zip.sh <file.zip>
set -euo pipefail
out="$PWD/$1"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
mkdir "$work/compac"
cp -R manifest.json index.js src assets README.md LICENSE "$work/compac/"
rm -f "$out"
(cd "$work" && zip -qr "$out" compac)
echo "Built $1"
