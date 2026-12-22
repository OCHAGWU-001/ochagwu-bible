#!/usr/bin/env python3
"""Build per-book audio packs + audio-manifest.json from generated chapters.

For every book/voice with at least one generated chapter:
  audio/packs/{slug}-{gender}.zip   (chapter MP3s, for bulk download)
  audio/packs/audio-manifest.json   (what the app reads to know what is live)
Individual chapter MP3s are uploaded alongside the zip in the same GitHub
release so the app can stream a single chapter.
Only chapters present on disk are listed — coverage is never overstated.
"""
import json, os, re, subprocess, zipfile, datetime
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
data = subprocess.check_output(['node', '-e',
  "global.window={};eval(require('fs').readFileSync(process.argv[1],'utf8'));"
  "console.log(JSON.stringify(window.BIBLE))", os.path.join(ROOT, 'bible-data.js')])
BIBLE = json.loads(data)
CH = os.path.join(ROOT, 'audio', 'chapters')
PACKS = os.path.join(ROOT, 'audio', 'packs'); os.makedirs(PACKS, exist_ok=True)
def slug(name): return re.sub(r'[^a-z0-9]+', '-', name.lower()).strip('-')
manifest = {'version': 1, 'updated': datetime.date.today().isoformat(),
            'repo': 'OCHAGWU-001/ochagwu-bible', 'books': []}
total = {g: 0 for g in ('male', 'female')}
for i, book in enumerate(BIBLE):
    entry = {'index': i, 'name': book['name'], 'slug': slug(book['name']),
             'chaptersTotal': len(book['chapters'])}
    any_audio = False
    for gender in ('male', 'female'):
        chapters, nbytes = [], 0
        for ci in range(1, len(book['chapters']) + 1):
            p = os.path.join(CH, f'{gender}-{i}-{ci}.mp3')
            if os.path.exists(p) and os.path.getsize(p) > 10000:
                chapters.append(ci); nbytes += os.path.getsize(p)
        entry[gender] = {'chapters': chapters, 'bytes': nbytes,
                         'complete': len(chapters) == len(book['chapters'])}
        total[gender] += len(chapters)
        if chapters:
            any_audio = True
            zpath = os.path.join(PACKS, f"{slug(book['name'])}-{gender}.zip")
            with zipfile.ZipFile(zpath, 'w', zipfile.ZIP_STORED) as z:
                for ci in chapters:
                    z.write(os.path.join(CH, f'{gender}-{i}-{ci}.mp3'),
                            f'{gender}-{i}-{ci}.mp3')
            print(f"{book['name']} {gender}: {len(chapters)}/{len(book['chapters'])} "
                  f"chapters, {nbytes/1e6:.1f} MB -> {os.path.basename(zpath)}")
    if any_audio:
        manifest['books'].append(entry)
mpath = os.path.join(PACKS, 'audio-manifest.json')
with open(mpath, 'w') as f: json.dump(manifest, f, indent=1)
total_ch = sum(len(b['chapters']) for b in BIBLE)
print(f"manifest: {mpath}")
print(f"coverage: male {total['male']}/{total_ch} chapters, "
      f"female {total['female']}/{total_ch} chapters")
