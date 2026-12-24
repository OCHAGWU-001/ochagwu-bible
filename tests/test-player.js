// Headless test for the floating audio player in app.js (fake DOM + fake
// HTML Audio + fake AndroidAudio bridge). Verifies: player shows on Listen,
// pause keeps the exact position, play resumes there (never restarts),
// seek bar + ±10s skip clamp correctly, native (downloaded/streamed) path
// uses pause/resume/seek bridge calls, close stops and hides.
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');

function el() {
  return { value: '', textContent: '', innerHTML: '', hidden: false, disabled: false,
    style: {}, dataset: {}, children: [],
    classList: { add() {}, remove() {}, toggle() {} },
    append(c) { this.children.push(c); }, focus() {}, scrollIntoView() {},
    setAttribute() {},
    set onclick(f) { this._onclick = f; }, get onclick() { return this._onclick; } };
}
const els = {};
global.window = global;
global.document = {
  getElementById: id => (els[id] = els[id] || el()),
  querySelectorAll: () => [],
  createElement: () => el(),
  body: { classList: { add() {}, remove() {} } }
};
global.localStorage = {};
global.navigator = { onLine: true };
global.fetch = () => Promise.reject(new Error('offline in test'));

// Fake HTML Audio: tracks position; pause() must NOT reset it.
let lastAudio = null;
global.Audio = function (url) {
  lastAudio = { url, currentTime: 0, duration: 300, paused: true, ended: false,
    play() { this.paused = false; this.ended = false; return Promise.resolve(); },
    pause() { this.paused = true; } };
  return lastAudio;
};
// Fake native bridge (downloaded/streamed chapters on Android).
const native = { calls: [], positionMs: 0, durationMs: 240000, playing: false, active: false };
global.AndroidAudio = {
  isOnline: () => true,
  isDownloaded: () => false,
  downloadedCount: () => 0,
  fetchManifest() {},
  stopAudio() { native.calls.push(['stop']); native.active = false; native.playing = false; },
  playUrl(url) { native.calls.push(['playUrl', url]); native.active = true; native.playing = true; native.positionMs = 0; },
  playDownloaded(g, i, ch) { native.calls.push(['playDownloaded', g, i, ch]); native.active = true; native.playing = true; native.positionMs = 0; },
  pauseAudio() { native.calls.push(['pause']); native.playing = false; },
  resumeAudio() { native.calls.push(['resume']); native.playing = true; },
  seekAudio(ms) { native.calls.push(['seek', ms]); native.positionMs = ms; },
  getAudioState: () => JSON.stringify({ active: native.active, playing: native.playing,
    positionMs: native.positionMs, durationMs: native.durationMs })
};

const E = id => document.getElementById(id);
E('voice').value = 'male';
E('player').hidden = true;
for (const f of ['bible-data.js', 'audio.js', 'plans.js', 'app.js'])
  eval(fs.readFileSync(path.join(root, f), 'utf8').replace('const V=', 'globalThis.V='));

// --- Bundled verse via HTML Audio ---
speak(V[0]);
assert.strictEqual(E('player').hidden, false, 'floating player appears on Listen');
assert.ok(E('playerTitle').textContent.includes(V[0][0]), 'title shows reference');
assert.strictEqual(lastAudio.paused, false, 'playing');
assert.ok(E('playerPlay').innerHTML.includes('M7 5h3.6'), 'pause icon while playing');

// Pause at 42s, resume must continue at 42s — not from the beginning.
lastAudio.currentTime = 42; pollPlayer();
assert.strictEqual(E('playerPos').textContent, '0:42');
assert.strictEqual(E('playerDur').textContent, '5:00');
togglePlayer();
assert.strictEqual(lastAudio.paused, true, 'paused');
assert.strictEqual(lastAudio.currentTime, 42, 'pause keeps exact position');
togglePlayer();
assert.strictEqual(lastAudio.paused, false, 'resumed');
assert.strictEqual(lastAudio.currentTime, 42, 'resume continues at exact position');

// ±10s skip, clamped to [0, duration].
skipPlayer(10); assert.strictEqual(lastAudio.currentTime, 52, '+10s');
skipPlayer(-10); assert.strictEqual(lastAudio.currentTime, 42, '-10s');
lastAudio.currentTime = 5; skipPlayer(-10);
assert.strictEqual(lastAudio.currentTime, 0, 'skip back clamps at 0');
lastAudio.currentTime = 295; skipPlayer(10);
assert.strictEqual(lastAudio.currentTime, 300, 'skip forward clamps at duration');

// Seek bar: drag to halfway -> 150s; label updates while dragging.
lastAudio.currentTime = 10; pollPlayer();
onPlayerSeekInput(500);
assert.strictEqual(E('playerPos').textContent, '2:30', 'seek label while dragging');
assert.strictEqual(lastAudio.currentTime, 10, 'no seek until released');
onPlayerSeekChange(500);
assert.strictEqual(lastAudio.currentTime, 150, 'seek bar jumps to halfway');

// Autoplay is ON by default; toggle persists and shows in the player.
assert.strictEqual(E('playerAutoplay').textContent, 'Autoplay next: On', 'autoplay default on');
toggleAutoplay();
assert.strictEqual(E('playerAutoplay').textContent, 'Autoplay next: Off', 'autoplay toggled off');
assert.strictEqual(localStorage.autoplayNext, '0', 'autoplay choice remembered');
// Ended state flips icon back to play (autoplay off: no advance).
lastAudio.ended = true; lastAudio.paused = true; lastAudio.onended();
assert.ok(E('playerPlay').innerHTML.includes('M8 5.5'), 'play icon after end');
assert.ok(E('playerTitle').textContent.includes(V[0][0]), 'autoplay off stays on same verse');
toggleAutoplay();
assert.strictEqual(localStorage.autoplayNext, '1', 'autoplay back on');
// Verse finished -> next verse plays automatically, exactly once even if
// the ended event somehow fires twice for the same track.
speak(V[0]);
const endedOnce = lastAudio.onended;
lastAudio.ended = true; lastAudio.paused = true; endedOnce(); endedOnce();
assert.ok(E('playerTitle').textContent.includes(V[1][0]), 'verse end autoplays next verse');
assert.ok(lastAudio.url.includes('audio/male-1.mp3'), 'autoplayed verse file');
assert.strictEqual(lastAudio.paused, false, 'autoplayed verse is playing');
// Last verse finished -> stops, does not wrap around.
speak(V[V.length - 1]);
lastAudio.ended = true; lastAudio.paused = true; lastAudio.onended();
assert.ok(E('playerTitle').textContent.includes(V[V.length - 1][0]), 'last verse end stops');
assert.ok(E('playerPlay').innerHTML.includes('M8 5.5'), 'play icon after last verse');

// --- v3.7: old-format downloads purged once, bundled beats downloaded ---
assert.strictEqual(localStorage.audioFormat, 'verse-announcements',
  'one-time old-format download purge ran on load');
AndroidAudio.isDownloaded = () => true; // simulate an old downloaded copy
listenChapter(0, 1); // Genesis 1: bundled new-format must win
assert.ok(lastAudio.url.includes('audio/chapters/male-0-1.mp3'),
  'bundled verse-announcement chapter wins over downloaded copy');
AndroidAudio.isDownloaded = () => false;

// --- Bundled chapter also uses the player ---
listenChapter(0, 1); // Genesis 1, bundled
assert.ok(lastAudio.url.includes('audio/chapters/male-0-1.mp3'), 'bundled chapter file');
assert.ok(E('playerTitle').textContent.includes('Genesis 1'), 'chapter title');
assert.strictEqual(E('player').hidden, false);

// --- Native path: streamed chapter ---
streamChapter(1, 1); // Exodus 1 via AndroidAudio.playUrl
assert.ok(native.calls.some(c => c[0] === 'playUrl'), 'native stream started');
assert.ok(E('playerTitle').textContent.includes('Exodus 1'));
native.positionMs = 65000; pollPlayer();
assert.strictEqual(E('playerPos').textContent, '1:05', 'native position shown');
assert.strictEqual(E('playerDur').textContent, '4:00', 'native duration shown');
togglePlayer();
assert.ok(native.calls.some(c => c[0] === 'pause'), 'native pause called');
assert.strictEqual(native.positionMs, 65000, 'native pause keeps position');
pollPlayer();
togglePlayer();
assert.ok(native.calls.some(c => c[0] === 'resume'), 'native resume called');
skipPlayer(-10);
assert.strictEqual(native.positionMs, 55000, 'native -10s seek');
skipPlayer(10);
assert.strictEqual(native.positionMs, 65000, 'native +10s seek');
onPlayerSeekChange(250);
assert.strictEqual(native.positionMs, 60000, 'native seek bar to quarter');

// --- Prev/Next: verse audio steps through the verse list ---
speak(V[0]);
assert.strictEqual(E('playerPrev').disabled, true, 'prev disabled on first verse');
assert.strictEqual(E('playerNext').disabled, false, 'next enabled on first verse');
playerStep(1);
assert.ok(E('playerTitle').textContent.includes(V[1][0]), 'next verse plays');
assert.ok(lastAudio.url.includes('audio/male-1.mp3'), 'next verse file');
playerStep(-1);
assert.ok(E('playerTitle').textContent.includes(V[0][0]), 'prev verse plays');
playerStep(-1);
assert.ok(E('playerTitle').textContent.includes(V[0][0]), 'prev at start stays put');
speak(V[V.length - 1]);
assert.strictEqual(E('playerNext').disabled, true, 'next disabled on last verse');
playerStep(1);
assert.ok(E('playerTitle').textContent.includes(V[V.length - 1][0]), 'next at end stays put');

// --- Prev/Next: chapter audio steps chapter to chapter ---
listenChapter(0, 1); // Genesis 1 bundled
assert.strictEqual(E('playerPrev').disabled, true, 'prev disabled at Genesis 1');
assert.strictEqual(E('playerNext').disabled, false, 'next enabled at Genesis 1');
playerStep(1); // Genesis 2 not published yet (empty manifest): stay put
assert.ok(E('playerTitle').textContent.includes('Genesis 1'), 'unavailable next chapter stays put');

// Publish Genesis + Exodus 1-2 in the manifest.
window.onAudioManifest(JSON.stringify({ books: [
  { index: 0, name: 'Genesis', male: { chapters: Array.from({ length: 50 }, (_, i) => i + 1) } },
  { index: 1, name: 'Exodus', male: { chapters: [1, 2] } }
] }));
playerStep(1); // bundled -> stream needs the data-use prompt first
assert.strictEqual(E('audioModal').hidden, false, 'stream prompt before next chapter');
assert.ok(E('playerTitle').textContent.includes('Genesis 1'), 'still Genesis 1 until confirmed');
E('audioModalPrimary').onclick(); // Stream now
assert.ok(E('playerTitle').textContent.includes('Genesis 2'), 'confirmed next chapter streams');
playerStep(1); // already streaming: next chapter streams with no re-prompt
assert.strictEqual(E('audioModal').hidden, true, 'no re-prompt while streaming');
assert.ok(E('playerTitle').textContent.includes('Genesis 3'), 'next chapter streams directly');
assert.ok(native.calls.some(c => c[0] === 'playUrl' && c[1].includes('male-0-3.mp3')), 'Genesis 3 stream URL');
playerStep(-1);
assert.ok(E('playerTitle').textContent.includes('Genesis 2'), 'prev chapter streams');
// Chapter finished while streaming -> next chapter autoplays, no prompt.
playerStep(1); // back to Genesis 3 (streaming)
assert.ok(E('playerTitle').textContent.includes('Genesis 3'));
window.onChapterAudioEnded();
assert.strictEqual(E('audioModal').hidden, true, 'autoplay next chapter: no prompt');
assert.ok(E('playerTitle').textContent.includes('Genesis 4'), 'chapter end autoplays next chapter');
assert.ok(native.calls.some(c => c[0] === 'playUrl' && c[1].includes('male-0-4.mp3')), 'Genesis 4 stream URL');

// Cross-book boundary both ways.
streamChapter(0, 50);
playerStep(1);
assert.ok(E('playerTitle').textContent.includes('Exodus 1'), 'Genesis 50 -> Exodus 1');
playerStep(-1);
assert.ok(E('playerTitle').textContent.includes('Genesis 50'), 'Exodus 1 -> Genesis 50');

// Reading view follows when the user was reading that book.
openChapter(0, 2); streamChapter(0, 2); playerStep(1);
assert.ok(E('playerTitle').textContent.includes('Genesis 3'), 'next while reading plays Genesis 3');
assert.ok(E('bookVerses').innerHTML.includes('Genesis 3'), 'reading view moved to Genesis 3');

// Chapter end autoplays across the book boundary too.
streamChapter(0, 50);
window.onChapterAudioEnded();
assert.ok(E('playerTitle').textContent.includes('Exodus 1'), 'Genesis 50 end autoplays Exodus 1');
// Next chapter audio not published yet: stop there, never skip Scripture.
window.onChapterAudioEnded(); // Exodus 1 -> Exodus 2 (published)
assert.ok(E('playerTitle').textContent.includes('Exodus 2'), 'Exodus 1 end autoplays Exodus 2');
window.onChapterAudioEnded(); // Exodus 3 not in manifest
assert.ok(E('playerTitle').textContent.includes('Exodus 2'), 'unavailable next chapter: autoplay stops');
assert.ok(E('playerPlay').innerHTML.includes('M8 5.5'), 'stopped at unpublished chapter');
// Last chapter of the Bible: next disabled and stays put.
streamChapter(65, 22);
assert.strictEqual(E('playerNext').disabled, true, 'next disabled at Revelation 22');
playerStep(1);
assert.ok(E('playerTitle').textContent.includes('Revelation 22'), 'next at Revelation 22 stays put');
window.onChapterAudioEnded();
assert.ok(E('playerTitle').textContent.includes('Revelation 22'), 'Revelation 22 end stops autoplay');

// --- v3.4 music-player behaviour: bundled audio goes native on Android ---
// (PlaybackService + MediaSession: lock screen / notification / Xiaomi
// media panel). Simulate the v3.4 bridge gaining playAsset/setNowPlaying.
const nowPlaying = [];
AndroidAudio.playAsset = path => { native.calls.push(['playAsset', path]);
  native.active = true; native.playing = true; native.positionMs = 0; };
AndroidAudio.setNowPlaying = (t, sub, prev, next) => nowPlaying.push([t, sub, prev, next]);

speak(V[0]); // bundled verse: native now, not HTML Audio
assert.ok(native.calls.some(c => c[0] === 'playAsset' && c[1] === 'audio/male-0.mp3'),
  'bundled verse plays via native service');
let np = nowPlaying[nowPlaying.length - 1];
assert.strictEqual(np[0], V[0][0], 'lock-screen title is the reference');
assert.ok(np[1].includes('Male voice'), 'lock-screen subtitle has voice');
assert.strictEqual(np[2], false, 'no Prev on first verse (media panel)');
assert.strictEqual(np[3], true, 'Next available on first verse (media panel)');

// Lock-screen / media-panel Next and Prev route to the same player logic.
window.onMediaCommand('next');
assert.ok(E('playerTitle').textContent.includes(V[1][0]), 'media-panel Next plays next verse');
assert.ok(native.calls.some(c => c[0] === 'playAsset' && c[1] === 'audio/male-1.mp3'),
  'media-panel Next loads next verse asset');
window.onMediaCommand('prev');
assert.ok(E('playerTitle').textContent.includes(V[0][0]), 'media-panel Prev plays previous verse');

// Bundled chapter also native, with chapter metadata.
listenChapter(0, 1); // Genesis 1 bundled
assert.ok(native.calls.some(c => c[0] === 'playAsset' && c[1] === 'audio/chapters/male-0-1.mp3'),
  'bundled chapter plays via native service');
np = nowPlaying[nowPlaying.length - 1];
assert.strictEqual(np[0], 'Genesis 1', 'lock-screen title is the chapter');
assert.strictEqual(np[2], false, 'no Prev at Genesis 1 (media panel)');
assert.strictEqual(np[3], true, 'Next available at Genesis 1 (media panel)');
// Pause/resume/seek on bundled audio use the native bridge (exact position).
native.positionMs = 42000; pollPlayer();
togglePlayer();
assert.ok(native.calls.some(c => c[0] === 'pause'), 'bundled pause via native');
assert.strictEqual(native.positionMs, 42000, 'bundled pause keeps position');
pollPlayer(); togglePlayer();
assert.ok(native.calls.some(c => c[0] === 'resume'), 'bundled resume via native');
assert.strictEqual(native.positionMs, 42000, 'bundled resume exact position');
onPlayerSeekChange(500);
assert.strictEqual(native.positionMs, 120000, 'bundled seek bar via native');
// Bundled Genesis 1 finished -> Genesis 2 streams automatically.
window.onChapterAudioEnded();
assert.strictEqual(E('audioModal').hidden, true, 'bundled->stream autoplay: no prompt');
assert.ok(E('playerTitle').textContent.includes('Genesis 2'), 'bundled chapter end autoplays next');
// Autoplay off: chapter end stops instead of advancing.
toggleAutoplay();
window.onChapterAudioEnded();
assert.ok(E('playerTitle').textContent.includes('Genesis 2'), 'autoplay off: chapter end stops');
toggleAutoplay();

// --- Close stops everything and hides ---
closePlayer();
assert.strictEqual(E('player').hidden, true, 'player hidden on close');
assert.ok(native.calls.some(c => c[0] === 'stop'), 'native audio stopped on close');

console.log('test-player: all assertions passed');
