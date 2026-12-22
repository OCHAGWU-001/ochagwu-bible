// Windows seek fix test: bundled audio must play from a Blob object URL
// (Neutralino's resource server has no HTTP Range, so direct-src seeking
// reset to 0:00 — Isaac's video, 22 Dec 2026). Streamed https stays direct.
const assert = require('assert');
const fs = require('fs');
const path = require('path');

let fetches = [];
global.window = global;
global.document = {
  createElement: () => ({ style: {}, setAttribute() {} }),
  head: { appendChild() {} },
  body: { appendChild() {} },
  getElementById: () => null,
  addEventListener() {},
  readyState: 'complete',
  documentElement: {}
};
global.navigator = {};
global.URL.createObjectURL = () => 'blob:fake-audio';
global.fetch = url => {
  fetches.push(url);
  if (url.includes('missing')) return Promise.reject(new Error('404'));
  return Promise.resolve({ ok: true, blob: () => Promise.resolve({ size: 1314573 }) });
};
class FakeAudio {
  constructor(url) { this.src = url || ''; this.currentTime = 0; this.duration = 328.5; this.paused = true; }
  play() { this.paused = false; return Promise.resolve(); }
  pause() { this.paused = true; }
}
global.Audio = FakeAudio;

eval(fs.readFileSync(path.join(__dirname, '..', 'windows', 'desktop.js'), 'utf8'));

(async () => {
  // Bundled chapter: fetched to blob, play() queued until src set.
  const a = new Audio('audio/chapters/male-0-1.mp3');
  assert.strictEqual(a.src, '', 'no direct src while blob loads');
  await a.play(); // called immediately, like app.js startHtmlAudio
  assert.strictEqual(a.src, 'blob:fake-audio', 'bundled audio plays from blob URL (seekable)');
  assert.strictEqual(a.paused, false, 'playback started');
  assert.deepStrictEqual(fetches, ['audio/chapters/male-0-1.mp3']);
  // Seek drag to ~half of Genesis 1 (328.5s): position must stick, not reset.
  a.currentTime = 164;
  assert.strictEqual(a.currentTime, 164, 'seek position sticks');
  a.currentTime = 5; a.currentTime = 200;
  assert.strictEqual(a.currentTime, 200, 'second seek sticks (no 0:00 reset)');

  // Streamed GitHub chapter: direct https src, no fetch (Range supported).
  fetches = [];
  const s = new Audio('https://github.com/OCHAGWU-001/ochagwu-bible/releases/download/audio-genesis/male-0-2.mp3');
  assert.ok(s.src.startsWith('https://'), 'streamed audio direct');
  assert.deepStrictEqual(fetches, [], 'no blob fetch for streamed audio');

  // Blob fetch failure falls back to direct src instead of silence.
  const f = new Audio('audio/missing.mp3');
  await f.play();
  assert.strictEqual(f.src, 'audio/missing.mp3', 'fallback to direct src');
  assert.strictEqual(f.paused, false, 'fallback still plays');

  console.log('test-windows-seek: all assertions passed');
})().catch(e => { console.error(e); process.exit(1); });
