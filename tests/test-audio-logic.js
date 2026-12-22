// Node tests for per-book audio streaming/download logic (audio.js).
const assert = require('assert');
const BA = require('../audio.js');

// Slugs / URLs point at Isaac's GitHub Releases, one release per book.
assert.strictEqual(BA.bookSlug('Genesis'), 'genesis');
assert.strictEqual(BA.bookSlug('1 Samuel'), '1-samuel');
assert.strictEqual(BA.bookSlug('Song of Solomon'), 'song-of-solomon');
assert.strictEqual(
  BA.streamUrl('male', 0, 'Genesis', 1),
  'https://github.com/OCHAGWU-001/ochagwu-bible/releases/download/audio-genesis/male-0-1.mp3');
assert.strictEqual(
  BA.streamUrl('female', 39, 'Matthew', 5),
  'https://github.com/OCHAGWU-001/ochagwu-bible/releases/download/audio-matthew/female-39-5.mp3');
assert.strictEqual(
  BA.bookZipUrl('female', 'Revelation'),
  'https://github.com/OCHAGWU-001/ochagwu-bible/releases/download/audio-revelation/revelation-female.zip');
assert.strictEqual(
  BA.manifestUrl(),
  'https://github.com/OCHAGWU-001/ochagwu-bible/releases/download/audio-manifest/audio-manifest.json');
// Test-server override (used for local streaming/download verification).
assert.strictEqual(BA.streamUrl('male', 0, 'Genesis', 1, 'http://127.0.0.1:8791'),
  'http://127.0.0.1:8791/male-0-1.mp3');

// Manifest parsing: only published chapters are available, per voice.
const manifest = BA.parseManifest(JSON.stringify({
  version: 1, updated: '2026-12-22',
  books: [{ index: 0, name: 'Genesis', slug: 'genesis', chaptersTotal: 50,
            male: { chapters: [1, 2, 3], bytes: 3000000 },
            female: { chapters: [1], bytes: 1000000 } }]
}));
assert.ok(BA.isAvailable(manifest, 'male', 0, 3));
assert.ok(!BA.isAvailable(manifest, 'male', 0, 4));
assert.ok(BA.isAvailable(manifest, 'female', 0, 1));
assert.ok(!BA.isAvailable(manifest, 'female', 0, 2));
assert.strictEqual(BA.availableCount(manifest, 'male', 0, 50), 3);
assert.strictEqual(manifest.bytes['male-0'], 3000000);
assert.deepStrictEqual(BA.parseManifest('not json').available, {});
assert.deepStrictEqual(BA.parseManifest('').available, {});

// Source choice: downloaded > bundled > stream (online) > prompt/unavailable.
assert.strictEqual(BA.chooseSource({ downloaded: true, bundled: true, available: true, online: true }), 'downloaded');
assert.strictEqual(BA.chooseSource({ downloaded: false, bundled: true, available: false, online: false }), 'bundled');
assert.strictEqual(BA.chooseSource({ downloaded: false, bundled: false, available: true, online: true }), 'stream');
assert.strictEqual(BA.chooseSource({ downloaded: false, bundled: false, available: true, online: false }), 'offline-prompt');
assert.strictEqual(BA.chooseSource({ downloaded: false, bundled: false, available: false, online: true }), 'unavailable');

assert.strictEqual(BA.formatBytes(1536 * 1024), '1.5 MB');
console.log('test-audio-logic: all assertions passed');
