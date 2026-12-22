#!/usr/bin/env python3
"""Generate exact-voice chapter audio in resumable batches.

Male = avocado_v2:vdc_31875, Female = avocado_v2:qvd_04170 (the Male/Female
narration voices). Output: audio/chapters/{gender}-{bookIndex}-{chapter}.mp3
(bookIndex 0=Genesis .. 65=Revelation), mono 32kbps speech.

Full coverage reality check: KJV ~780,000 words = ~87 hours of speech PER
voice. Generation runs book by book in the background (resumable: existing
files are skipped), then scripts/build-audio-packs.py zips each book/voice
and writes audio-manifest.json, and scripts/upload-audio-packs.sh publishes
them to Isaac's GitHub Releases (OCHAGWU-001/ochagwu-bible, one release per
book) for in-app streaming + per-book offline download.

Long chapters are split into ~600-word verse chunks for TTS, then joined.

Usage: python3 scripts/generate-chapter-audio.py Genesis Matthew Revelation
       python3 scripts/generate-chapter-audio.py --all   # everything (days)
       python3 scripts/generate-chapter-audio.py --status
"""
import json, os, re, subprocess, sys, concurrent.futures, threading
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
data = subprocess.check_output(['node', '-e',
  "global.window={};eval(require('fs').readFileSync(process.argv[1],'utf8'));"
  "console.log(JSON.stringify(window.BIBLE))", os.path.join(ROOT, 'bible-data.js')])
BIBLE = json.loads(data)
VOICES = {'male': 'avocado_v2:vdc_31875', 'female': 'avocado_v2:qvd_04170'}
OUT = os.path.join(ROOT, 'audio', 'chapters'); os.makedirs(OUT, exist_ok=True)
LOG = os.path.join(ROOT, 'audio', 'generation.log')
_lock = threading.Lock()
def log(msg):
    with _lock:
        print(msg, flush=True)
        with open(LOG, 'a') as f: f.write(msg + '\n')
def done_path(gender, i, ci):
    return os.path.join(OUT, f'{gender}-{i}-{ci}.mp3')
def is_done(gender, i, ci):
    p = done_path(gender, i, ci)
    return os.path.exists(p) and os.path.getsize(p) > 10000
if '--status' in sys.argv:
    total_ch = sum(len(b['chapters']) for b in BIBLE)
    for gender in VOICES:
        n = sum(1 for i, b in enumerate(BIBLE) for ci in range(1, len(b['chapters']) + 1)
                if is_done(gender, i, ci))
        print(f'{gender}: {n}/{total_ch} chapters')
    for i, b in enumerate(BIBLE):
        m = sum(1 for ci in range(1, len(b['chapters']) + 1) if is_done('male', i, ci))
        f = sum(1 for ci in range(1, len(b['chapters']) + 1) if is_done('female', i, ci))
        if m or f: print(f"  {b['name']}: male {m}/{len(b['chapters'])} female {f}/{len(b['chapters'])}")
    sys.exit(0)
wanted = sys.argv[1:] or ['--help']
if wanted == ['--help']:
    print(__doc__); sys.exit(0)
def chunks(book_name, ci, verses, max_words=600):
    parts, cur = [], f"{book_name} chapter {ci}."
    for v in verses:
        v = re.sub(r'[\{\}\[\]]', '', v)
        if len(cur.split()) + len(v.split()) > max_words and cur:
            parts.append(cur); cur = v
        else:
            cur = cur + ' ' + v
    if cur: parts.append(cur)
    return parts
jobs = []
for i, book in enumerate(BIBLE):
    if '--all' not in wanted and book['name'] not in wanted:
        continue
    for ci, verses in enumerate(book['chapters'], 1):
        for gender, voice in VOICES.items():
            if not is_done(gender, i, ci):
                jobs.append((gender, voice, book['name'], i, ci, chunks(book['name'], ci, verses)))
log(f"START books={wanted} jobs={len(jobs)}")
def run(job):
    gender, voice, name, i, ci, parts = job
    out = done_path(gender, i, ci)
    if is_done(gender, i, ci):
        return f'{out} exists'
    part_files = []
    try:
        for n, text in enumerate(parts):
            raw = f'{out}.part{n}.mp3'
            p = subprocess.run(['/opt/hatch/bin/tts', 'speak', '--voice', voice,
                                '--language', 'en', '--output', raw, '--text-stdin'],
                               input=text.encode(), capture_output=True, timeout=1800)
            if p.returncode != 0 or not os.path.exists(raw):
                return f'{name} {ci} {gender} FAIL ' + p.stderr.decode()[-200:]
            part_files.append(raw)
        tmp = out + '.tmp.mp3'
        if len(part_files) == 1:
            subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', part_files[0],
                            '-ac', '1', '-b:a', '32k', tmp], check=True)
        else:
            lst = out + '.list.txt'
            with open(lst, 'w') as f:
                for pf in part_files: f.write(f"file '{os.path.abspath(pf)}'\n")
            subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'concat', '-safe', '0',
                            '-i', lst, '-ac', '1', '-b:a', '32k', tmp], check=True)
            os.remove(lst)
        os.replace(tmp, out)
        return f'{name} {ci} {gender} ok ({os.path.getsize(out)} bytes, {len(parts)} chunk(s))'
    except Exception as e:
        return f'{name} {ci} {gender} FAIL {e}'
    finally:
        for pf in part_files:
            if os.path.exists(pf): os.remove(pf)
ok = fail = 0
with concurrent.futures.ThreadPoolExecutor(max_workers=5) as ex:
    for r in ex.map(run, jobs):
        log(r)
        if ' ok ' in r or r.endswith('exists'): ok += 1
        else: fail += 1
log(f"DONE books={wanted} ok={ok} fail={fail}")
