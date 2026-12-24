#!/usr/bin/env bash
# Copies this game into the web-games repository as super-eva/ and patches the
# root GitHub Pages workflow so both the root game and Super Eva are deployed.
#
# Usage: tools/integrate-web-games.sh [path-to-web-games-repo]
set -euo pipefail

SRC="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
REPO="${1:-/home/m/projects/web-games}"
DEST="$REPO/super-eva"
WORKFLOW="$REPO/.github/workflows/deploy.yml"

if [ ! -f "$REPO/package.json" ]; then
  echo "Not a web-games repo: $REPO" >&2
  exit 1
fi

mkdir -p "$DEST"
rm -f "$DEST"/pnpm-lock.yaml "$DEST"/pnpm-workspace.yaml "$DEST"/*.pid
rsync -a --delete \
  --exclude node_modules --exclude dist --exclude .git --exclude .github \
  --exclude .deploy-test --exclude .preview --exclude .shots --exclude .browser \
  --exclude pnpm-lock.yaml --exclude pnpm-workspace.yaml --exclude '*.pid' \
  "$SRC/" "$DEST/"

python3 - "$WORKFLOW" <<'PY'
import sys
from pathlib import Path

path = Path(sys.argv[1])
text = path.read_text()

old_cache = "          node-version: 22\n          cache: npm\n"
new_cache = (
    "          node-version: 22\n"
    "          cache: npm\n"
    "          cache-dependency-path: |\n"
    "            package-lock.json\n"
    "            super-eva/package-lock.json\n"
)
if "cache-dependency-path:" not in text:
    if old_cache not in text:
        raise SystemExit(f"Unexpected setup-node block in {path}; patch it manually.")
    text = text.replace(old_cache, new_cache, 1)

anchor = "      - run: npm run build\n      - uses: actions/configure-pages@v5\n"
insert = (
    "      - run: npm run build\n"
    "      - name: Build Super Eva\n"
    "        working-directory: super-eva\n"
    "        run: |\n"
    "          npm ci\n"
    "          npm run build\n"
    "      - name: Merge Super Eva into the Pages site\n"
    "        run: |\n"
    "          mkdir -p dist/super-eva\n"
    "          cp -R super-eva/dist/. dist/super-eva/\n"
    "      - uses: actions/configure-pages@v5\n"
)
if "Build Super Eva" not in text:
    if anchor not in text:
        raise SystemExit(f"Could not find build step in {path}; patch it manually.")
    text = text.replace(anchor, insert, 1)

path.write_text(text)
print(f"Patched {path}")
PY

echo "Synced game to $DEST"
