#!/bin/bash
# Build single-file Windows EXE for OCHAGWU Bible Windows v3.8.0 (exact Android v3.8 content, clean editorial redesign approved by Isaac Dec 24, 2026) (Neutralinojs,
# resources embedded). Same shared source as Android v3.8; only the
# Windows fitting layer (desktop.js + neutralino.js) is added.
set -euo pipefail
cd "$(dirname "$0")"
ROOT=".."
mkdir -p resources/icons resources/audio/chapters
cp "$ROOT/index.html" "$ROOT/style.css" "$ROOT/app.js" "$ROOT/audio.js" \
   "$ROOT/plans.js" "$ROOT/bible-data.js" resources/
cp desktop.js resources/
# Bundled exact-voice audio: 25 key verses x Male/Female + 10 chapters
# x Male/Female (verse-announcement format, identical to Android v3.8).
cp "$ROOT"/audio/male-*.mp3 "$ROOT"/audio/female-*.mp3 resources/audio/
cp "$ROOT"/android/assets/audio/chapters/*.mp3 resources/audio/chapters/
# Inject Neutralino client + Windows fitting layer into the Windows copy
# of index.html only (shared/Android index.html stays untouched).
python3 - <<'PY'
p = 'resources/index.html'
s = open(p).read()
inject = '<script src="neutralino.js"></script><script src="desktop.js"></script>'
assert 'desktop.js' not in s
s = s.replace('<script src="bible-data.js"></script>',
              inject + '<script src="bible-data.js"></script>')
open(p, 'w').write(s)
print('index.html: neutralino + desktop layer injected')
PY
cp "$ROOT/android/res/mipmap-xxxhdpi/ic_launcher.png" resources/icons/appIcon.png
cp "$ROOT/android/res/mipmap-xxxhdpi/ic_launcher.png" resources/icons/trayIcon.png
if [ ! -d node_modules ]; then npm install --no-audit --no-fund; fi
./node_modules/.bin/neu build --release --embed-resources
ls -lh dist/OchagwuBible/
cp dist/OchagwuBible/OchagwuBible-win_x64.exe ../builds/OchagwuBible.exe
cp dist/OchagwuBible/OchagwuBible-win_x64.exe ../builds/OchagwuBible-v3.8.0-win_x64.exe
ls -lh ../builds/OchagwuBible.exe
