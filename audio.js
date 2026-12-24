// OCHAGWU Bible — per-book audio streaming/download logic.
// Audio lives on Isaac's GitHub (OCHAGWU-001/ochagwu-bible) as Releases:
//   one release per book, tag "audio-<book-slug>", containing individual
//   chapter MP3s (for streaming) plus "<slug>-male.zip"/"<slug>-female.zip".
//   A small "audio-manifest" release holds audio-manifest.json listing which
//   chapters are published, so new packs appear in-app without an app update.
// Voices are the exact Male/Female narration voices — never a generic voice.
(function (root) {
  'use strict';
  var AUDIO_OWNER = 'OCHAGWU-001';
  var AUDIO_REPO = 'ochagwu-bible';
  var RELEASE_BASE = 'https://github.com/' + AUDIO_OWNER + '/' + AUDIO_REPO + '/releases/download/';

  function bookSlug(name) {
    return String(name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  }
  function chapterFile(gender, bookIndex, chapter) {
    return gender + '-' + bookIndex + '-' + chapter + '.mp3';
  }
  function streamUrl(gender, bookIndex, bookName, chapter, baseOverride) {
    if (baseOverride) return baseOverride.replace(/\/?$/, '/') + chapterFile(gender, bookIndex, chapter);
    return RELEASE_BASE + 'audio-' + bookSlug(bookName) + '/' + chapterFile(gender, bookIndex, chapter);
  }
  function bookZipUrl(gender, bookName, baseOverride) {
    var zip = bookSlug(bookName) + '-' + gender + '.zip';
    if (baseOverride) return baseOverride.replace(/\/?$/, '/') + zip;
    return RELEASE_BASE + 'audio-' + bookSlug(bookName) + '/' + zip;
  }
  function manifestUrl(baseOverride) {
    if (baseOverride) return baseOverride.replace(/\/?$/, '/') + 'audio-manifest.json';
    return RELEASE_BASE + 'audio-manifest/audio-manifest.json';
  }
  // Manifest shape: {version, updated, books:[{index,name,slug,
  //   male:{chapters:[1,2..],bytes:N}, female:{...}}]}
  function parseManifest(json) {
    var out = { available: {}, bytes: {}, updated: null, raw: null };
    try {
      var m = typeof json === 'string' ? JSON.parse(json) : json;
      if (!m || !Array.isArray(m.books)) return out;
      out.updated = m.updated || null; out.raw = m;
      m.books.forEach(function (b) {
        ['male', 'female'].forEach(function (g) {
          var side = b[g]; if (!side || !Array.isArray(side.chapters)) return;
          side.chapters.forEach(function (ch) { out.available[g + '-' + b.index + '-' + ch] = true; });
          if (side.bytes) out.bytes[g + '-' + b.index] = side.bytes;
        });
      });
    } catch (e) { /* malformed manifest -> treat as nothing published */ }
    return out;
  }
  function isAvailable(manifest, gender, bookIndex, chapter) {
    return !!(manifest && manifest.available[gender + '-' + bookIndex + '-' + chapter]);
  }
  function availableCount(manifest, gender, bookIndex, totalChapters) {
    var n = 0;
    for (var ch = 1; ch <= totalChapters; ch++) if (isAvailable(manifest, gender, bookIndex, ch)) n++;
    return n;
  }
  // Decide how a chapter should play. The copy bundled in the app wins
  // first: it is guaranteed current-format (verse announcements), while a
  // chapter downloaded by an older app version may predate that format
  // (Isaac heard old-format Genesis 1 in v3.6 because a downloaded copy
  // shadowed the bundled one). Then downloaded (offline), then streaming.
  function chooseSource(opts) {
    if (opts.bundled) return 'bundled';
    if (opts.downloaded) return 'downloaded';
    if (!opts.available) return 'unavailable';
    return opts.online ? 'stream' : 'offline-prompt';
  }
  function formatBytes(n) {
    if (!n) return '';
    if (n < 1024 * 1024) return Math.round(n / 1024) + ' KB';
    return (n / (1024 * 1024)).toFixed(1) + ' MB';
  }
  var api = {
    AUDIO_OWNER: AUDIO_OWNER, AUDIO_REPO: AUDIO_REPO, RELEASE_BASE: RELEASE_BASE,
    bookSlug: bookSlug, chapterFile: chapterFile, streamUrl: streamUrl,
    bookZipUrl: bookZipUrl, manifestUrl: manifestUrl, parseManifest: parseManifest,
    isAvailable: isAvailable, availableCount: availableCount,
    chooseSource: chooseSource, formatBytes: formatBytes
  };
  root.BibleAudio = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
