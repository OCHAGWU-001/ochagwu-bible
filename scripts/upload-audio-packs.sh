#!/bin/bash
# Publish Bible audio packs to Isaac's GitHub Releases.
# Repo: OCHAGWU-001/ochagwu-bible — one release per book (tag audio-<slug>)
# with individual chapter MP3s (streaming) + <slug>-male/female.zip, plus an
# "audio-manifest" release holding audio-manifest.json.
#
# Prerequisites: the repo must exist (Isaac creates the empty public repo
# "ochagwu-bible" — the GitHub App cannot create repos) and `gh` must be
# authenticated as OCHAGWU-001 (gh auth login). Dry-run by default.
#
# Usage: scripts/upload-audio-packs.sh            # dry-run, prints plan
#        scripts/upload-audio-packs.sh --upload   # actually publish
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
REPO="OCHAGWU-001/ochagwu-bible"
MODE="${1:-dry-run}"
python3 "$ROOT/scripts/build-audio-packs.py"
if ! gh auth status >/dev/null 2>&1; then
  echo "gh is not authenticated — run: gh auth login (as OCHAGWU-001). Nothing uploaded."
  [ "$MODE" = "--upload" ] && exit 1 || true
fi
if ! gh repo view "$REPO" >/dev/null 2>&1; then
  echo "Repo $REPO not found/accessible — Isaac must create the empty public repo 'ochagwu-bible' first. Nothing uploaded."
  [ "$MODE" = "--upload" ] && exit 1 || true
fi
# Per-book releases from the manifest.
python3 - "$ROOT" <<'PY' > /tmp/bible-audio-upload-plan.txt
import json, os, sys
root = sys.argv[1]
m = json.load(open(os.path.join(root, 'audio', 'packs', 'audio-manifest.json')))
for b in m['books']:
    files = []
    for g in ('male', 'female'):
        for ci in b[g]['chapters']:
            files.append(os.path.join(root, 'audio', 'chapters', f"{g}-{b['index']}-{ci}.mp3"))
        if b[g]['chapters']:
            files.append(os.path.join(root, 'audio', 'packs', f"{b['slug']}-{g}.zip"))
    print(f"audio-{b['slug']}\t{b['name']} audio\t" + ' '.join(files))
print(f"audio-manifest\tBible audio manifest\t{os.path.join(root,'audio','packs','audio-manifest.json')}")
PY
while IFS=$'\t' read -r tag title files; do
  echo "Release $tag ($title): $(echo $files | wc -w) files"
  if [ "$MODE" = "--upload" ]; then
    if gh release view "$tag" --repo "$REPO" >/dev/null 2>&1; then
      # shellcheck disable=SC2086
      gh release upload "$tag" $files --repo "$REPO" --clobber
    else
      # shellcheck disable=SC2086
      gh release create "$tag" $files --repo "$REPO" --title "$title" \
        --notes "OCHAGWU Bible chapter audio (Male/Female voices) — stream in-app or download per book for offline listening. Developed by Isaac Ochagwu Ijachi."
    fi
  fi
done < /tmp/bible-audio-upload-plan.txt
[ "$MODE" = "--upload" ] && echo "Uploaded." || echo "Dry-run only — re-run with --upload to publish."
