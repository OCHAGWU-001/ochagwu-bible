# OCHAGWU Bible
Completely free, no ads. Daily verse, mood comfort, search, favourites, reading plans, Isaac/Ada voice picker. KJV public domain, offline.
Developed by Isaac Ochagwu Ijachi.

## v3.0 — Complete KJV (22 Dec 2026)
- Complete King James Version text bundled offline (`bible-data.js`, Pure Cambridge
  Edition, public domain/CC0 via nolanbaxter/kjv-bible): 66 books, 1,189 chapters,
  31,102 verses — verified by `tests/verify-bible-data.js` against canonical counts.
- Bible tab: Old Testament / New Testament tabs, every book → chapter picker →
  full chapter text, words of Jesus in red (2,031 red-letter verses), full-text
  search across all verses plus reference search (e.g. John 3:16).
- Audio (exact Male/Female narration voices): 25 key verses (both voices) plus
  chapter audio for Genesis 1, Psalms 23, Proverbs 3, Isaiah 53, Matthew 5,
  John 1, John 3, Romans 8, 1 Corinthians 13, Revelation 22 (both voices).
  Full both-voice chapter audio is ~87 hours/voice and ~1.2 GB/voice at 32 kbps,
  so remaining chapters are generated in resumable batches with
  `scripts/generate-chapter-audio.py` and shipped as audio packs — never faked
  with a generic voice.
- Windows/EXE: apply this same v3.0 update (bible-data.js + UI + audio) in the
  next Microsoft Store update submission; current Store submission was still in
  certification when v3.0 Android was built.

## v3.1 — Per-book audio streaming + offline download (22 Dec 2026)
- Chapter audio (exact Male/Female voices) is hosted on Isaac's GitHub
  Releases: `OCHAGWU-001/ochagwu-bible`, one release per book
  (`audio-genesis`, `audio-matthew`, `audio-revelation`, …) with individual
  chapter MP3s for streaming plus `<slug>-male.zip`/`<slug>-female.zip`.
  An `audio-manifest` release holds `audio-manifest.json`; the app reads it
  on launch so newly published books appear without an app update.
- In-app: tapping Listen on a non-bundled chapter prompts to stream online
  (turn on mobile data/Wi-Fi) or download the whole book; each book page has
  a "Download <Book> audio" button with progress, downloaded chapters play
  offline, and downloaded audio can be deleted. Downloads are per chapter
  and resumable. 10 chapters + 25 verses remain bundled for offline use.
- Android now requests INTERNET/ACCESS_NETWORK_STATE (audio only; text is
  fully offline, no ads/tracking/personal data).
- Generation: `scripts/generate-chapter-audio.py Genesis Matthew Revelation`
  started 22 Dec 2026 in the background (194 chapter-voice jobs, resumable,
  log `audio/generation.log`, pid `audio/generation.pid`). Then
  `scripts/build-audio-packs.py` + `scripts/upload-audio-packs.sh --upload`.
  Upload needs the empty public repo `ochagwu-bible` created by Isaac and
  `gh auth login` as OCHAGWU-001 — neither exists yet, so packs are prepared
  locally only. Honest coverage at v3.1 build: 10/1,189 chapters per voice.
