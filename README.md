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

## v3.2 — Personal plans with recommended verses (22 Dec 2026)
- Create-your-own-plan flow: plan name + spiritual need/reason (17 pre-installed
  needs — peace, healing, strength, prayer, hope, love, joy, wisdom, faith,
  forgiveness, protection, grief, purpose, temptation, family, provision,
  growth — plus the user's own words) + duration 7/14/21/30/60/90/180/365 days
  or a custom exact number of days (1–365, e.g. 5, 6, 25, 36).
- Next page recommends one verse for every day of the plan, matched to the need
  (`plans.js`: 512 curated references + general pool, text from the bundled
  complete KJV, topped up by keyword search of the full text for long plans —
  a 365-day plan gets 365 different verses). Verses are pre-selected; the user
  unticks/ticks alternatives, or searches and adds a personal favourite, and
  the plan is created only at exactly the chosen number of verses.
- Each day shows that day's chosen verse with Read chapter (and Listen where
  the verse is one of the 25 bundled exact-voice verses). Plans are stored
  locally; older custom plans keep working.
- Tests: `tests/test-plans.js` (every need × every duration incl. custom,
  all curated refs validated) and `tests/test-plans-ui.js` (headless flow).
- Windows: apply the exact same change in the next Windows/Store update only
  after Isaac approves the Android build (his instruction, 22 Dec 2026).

## v3.3 — Floating audio player (22 Dec 2026)
- Tapping Listen (verse or chapter — bundled, streamed or downloaded) now
  opens a floating player fixed above the bottom nav, so it follows the user
  while scrolling: title, Prev/Next, play/pause, music-style seek bar with
  elapsed/total time, ±10 second skip, and close. Prev/Next step to the
  previous/next verse for verse audio, or the adjacent chapter for chapter
  audio (across book boundaries, e.g. Genesis 50 → Exodus 1; disabled at
  Genesis 1 / Revelation 22 and at the first/last verse). Already-streaming
  playback continues to the next chapter without re-asking about data;
  switching from bundled/downloaded to a streamed chapter still asks first,
  and the reading view follows when the user was reading that book.
- Pause keeps the exact position; play resumes from where it stopped, never
  from the beginning. Seek/skip clamp to the track length; pausing or
  seeking while a streamed chapter is still buffering is honoured when it
  starts. One player drives HTML Audio (bundled/web) and the native Android
  MediaPlayer bridge (`pauseAudio`/`resumeAudio`/`seekAudio`/`getAudioState`).
- Tests: `tests/test-player.js` (headless fake DOM/Audio/bridge: exact
  pause-resume, seek bar, ±10s clamping, native path, close). All earlier
  tests still pass; APK still bundles exactly the 20 sample chapter MP3s.
- Windows: apply the exact same change in the next Windows/Store update only
  after Isaac approves the Android build (his instruction, 22 Dec 2026).

## v3.4 — Music-player lock-screen controls (22 Dec 2026)
- Android audio now behaves like a music player: ALL sources (bundled
  verse/chapter, downloaded, streamed) play through a foreground
  `PlaybackService` with a framework `MediaSession` + MediaStyle
  notification. Reading continues with the screen off; play/pause,
  Prev/Next and a seek bar appear on the lock screen, in the
  notification shade and in the Xiaomi/MIUI media panel, showing the
  verse/chapter title, Male/Female voice and app artwork.
- Prev/Next from the lock screen/panel route back to the same WebView
  player logic (verse list / adjacent chapter, stream-prompt rules
  unchanged); play/pause/seek are native and keep the exact position.
  Audio focus (pause for calls/other apps, resume after) and
  headphone-unplug pause included. Notification permission is asked
  once on first Listen (Android 13+); declining still leaves playback
  + lock-screen session controls, just no shade notification.
- Permissions added: FOREGROUND_SERVICE,
  FOREGROUND_SERVICE_MEDIA_PLAYBACK, POST_NOTIFICATIONS. No ads,
  tracking or personal data; privacy wording unchanged in substance.
- Tests: `tests/test-player.js` extended (bundled verse/chapter go
  native, now-playing metadata + Prev/Next availability pushed,
  media-panel Next/Prev routing, native pause/resume/seek on bundled
  audio) plus all earlier suites. Real-device lock-screen/Xiaomi-panel
  check still needed from Isaac.
- Windows: apply the equivalent in the next Windows/Store update only
  after Isaac approves the Android build (his instruction, 22 Dec 2026).

## v3.5 — Play bug fix (22 Dec 2026)
- Fixed v3.4 bug where tapping play never played: requestFocus() created
  a new audio-focus listener on every call, so each new request delivered
  AUDIOFOCUS_LOSS to the previous listener and paused playback right
  after it started. Now one reused focus request/listener, skipped while
  focus is already held. Also removed a lock-ordering hazard in
  startPending. Version 3.5, versionCode 11.

## v3.6 — Continuous listening: verse announcements + autoplay (22 Dec 2026)
- Chapter narration now announces every verse by number: "Genesis
  chapter 1. Verse 1. ... Verse 2. ..." (`chunks()` in
  `scripts/generate-chapter-audio.py`, tested by
  `tests/test-chapter-audio-text.py`). The 10 bundled chapters were
  regenerated in this format for v3.6. Isaac confirmed the format must
  apply Genesis to Revelation, so on 22 Dec 2026 evening the old-format
  background pass was stopped, its 256 chapter files archived to
  `audio-old-format-archive-20261222/`, and generation restarted from
  the 10 bundled chapters per voice with the new narration text. The
  supervisor (`scripts/generate-all-audio-supervisor.py`) now uploads
  each book batch to GitHub Releases as it completes (large books in
  25-chapter chunks), and the live manifest was corrected immediately
  so the app only offers new-format chapters while regeneration runs.
- Autoplay next (default ON, toggle in the floating player, remembered):
  when a verse finishes the next verse plays; when a chapter finishes
  the next chapter plays automatically, across book boundaries
  (Genesis 50 -> Exodus 1), so users can listen to the whole Bible
  without pressing Next. Autoplay never interrupts with the
  stream/download prompt; if the next chapter's audio is not published
  yet or the device is offline, playback stops there with a plain
  message instead of skipping Scripture. Revelation 22 / last verse
  stop. Manual Prev/Next keep their existing prompt rules. Duplicate
  'ended' events cannot skip a track. Version 3.6, versionCode 12.
- Tests: `tests/test-player.js` extended (autoplay verse/chapter,
  cross-book, bundled->stream without prompt, unpublished next
  chapter stops, autoplay off stops, duplicate ended) plus all
  earlier suites.
- Windows: apply the exact same change in the next Windows/Store
  update only after Isaac approves the Android build.

## v3.7 — Verse announcements actually heard (22 Dec 2026)
- Isaac reported v3.6 did not announce verses. Bundled Genesis 1 was
  verified new-format (Male 328.5s vs ~275s old-format; byte-identical
  in APK and on disk), so the old-format audio he heard came from a
  chapter downloaded by an earlier version: `chooseSource` preferred
  downloaded over bundled, shadowing the new bundled copy.
- Fix: bundled chapter wins over downloaded; one-time migration on
  first v3.7 launch deletes pre-format downloaded chapters and the
  cached pre-format manifest (re-downloads arrive in the new format
  as book batches publish). No other player behaviour changed.
- Tests: test-audio-logic + test-player extended (bundled beats
  downloaded, migration flag), all suites pass. Version 3.7,
  versionCode 13. Windows untouched per Isaac's approval gate.

## v3.7 Windows port (22 Dec 2026, Isaac approved exact port)
- Windows EXE/MSIX now carry the exact same shared source as Android
  v3.7 (complete KJV 66/1,189/31,102, red-letter, OT/NT tabs, search,
  welcome, mood verse, personal plans, floating player, autoplay,
  verse announcements, 25 key verses + 10 chapters bundled both
  voices). Shared files byte-identical; only `windows/desktop.js`
  fits Windows: GitHub manifest fetch via built-in curl.exe (Releases
  has no CORS header) so new audio batches appear as they upload,
  book-pack downloads open in the browser, Windows media overlay /
  media keys drive play/pause/Prev/Next/seek.
- Version numbering: Android 3.7 (versionCode 13) = Windows 3.7.0 =
  MSIX 3.7.0.0. Every future upload bumps all three together.
- Build: `bash windows/build-windows.sh` -> `builds/OchagwuBible.exe`;
  `python3 scripts/build-msix.py 3.7.0.0` ->
  `builds/OchagwuBible_3.7.0.0_x64.msix` (Store identity
  OCHAGWU.OCHAGWUBible, unsigned; Store re-signs on submission).
- Store update: submit 3 days after the initial Store upload went
  live (initial v2.0.0.0 submitted 22 Dec 2026, in certification);
  see STORE-UPDATE-v3.7.md.

## Windows v2.0 — seek fix, final Store package (22 Dec 2026)
- Isaac's video: dragging the seek bar on Genesis 1 (Male) reset playback
  to 0:00. Cause: Neutralino's embedded-resource server does not answer
  HTTP Range requests, which Chromium/WebView2 needs to seek — a seek
  reloaded the MP3 from the start. Fix is Windows-only (`windows/desktop.js`):
  bundled audio is fetched into a Blob and played from an object URL
  (fully seekable: drag, click-to-jump, ±10s); streamed GitHub chapters
  stay direct https (Range supported). Android/shared source untouched.
- Test: `tests/test-windows-seek.js` (blob src, queued play, seek sticks,
  streamed direct, fetch-failure fallback) + full player/audio/data suites.
- This final Windows build is the Microsoft Store update package:
  EXE v2.0.0, MSIX 2.0.1.0 (2.0 series per Isaac; .1 because Partner
  Center requires a higher package version than the 2.0.0.0 already in
  certification). Submit 3 days after the initial upload goes live —
  see STORE-UPDATE-v2.0.md. Fill-screen + game fullscreen retained.

## v3.8 — Clean editorial redesign (23 Dec 2026)
- Presentation layer only; every feature preserved exactly (complete KJV
  66/1,189/31,102, red-letter, search, Male/Female voices with verse
  announcements, autoplay, floating player, plans 7–365 + custom, saved,
  mood verses, offline text, audio stream/download). No ads, no Premium.
- Design: warm paper background, ink text, one burgundy accent used
  sparingly; serif for Scripture and headings, quiet sans for interface
  labels; hairline rules and list rows instead of floating cards; small
  consistent 8px radius; proper inline SVG icons (one stroke weight)
  replacing glyph/emoji icons; no gradients or glass effects.
- Home: verse of the day as a plain editorial block with quiet text
  actions; comfort moods as a calm two-column list. Bible: book index
  rows with chapter counts, underlined testament tabs. Reading view set
  like a printed page (generous line-height, subtle verse numbers).
  Plans: serif day-count numerals and hairline progress. Player: calm
  paper-white bar with ink controls. Welcome: plain paper, line cross,
  serif title.
- Tests: all existing suites pass (test-player icon assertions updated
  for SVG play/pause); headless tap-through of home/read/search/plans/
  saved/player flows 22/22; screenshots inspected at phone size.
- Version 3.8, versionCode 14. Android first for Isaac's confirmation;
  Windows port and Store update only after he confirms.

## v3.8 Windows port — approved (24 Dec 2026)
- Isaac approved the v3.8 clean editorial redesign on 24 Dec 2026
  (first option). Windows EXE 3.8.0 / MSIX 3.8.0.0 now carry the exact
  same shared source as Android v3.8 (versionCode 14): complete KJV,
  Male/Female exact voices with verse announcements, autoplay, plans,
  saved verses, search, offline text, per-book audio stream/download.
  Completely free, no ads, no Premium — ever.
- Build: `bash windows/build-windows.sh` ->
  `builds/OchagwuBible-v3.8.0-win_x64.exe`;
  `python3 scripts/build-msix.py 3.8.0.0` ->
  `builds/OchagwuBible_3.8.0.0_x64.msix` (identity
  OCHAGWU.OCHAGWUBible, unsigned; Store re-signs).
- Store: this package supersedes the prepared 2.0.1.0 / 3.7.0.0
  packages. Submit as an existing-app update 2 days after the initial
  Bible submission (2.0.0.0, Store ID 9NJ7MSVDKMS2) is live — not
  while it is still in certification. See STORE-UPDATE-v3.8.md.
