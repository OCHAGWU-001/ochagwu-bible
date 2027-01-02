// OCHAGWU Bible — personal reading-plan recommendations (pre-installed).
// Pure logic (no DOM) so it can be unit-tested in Node and reused by the
// Android WebView and the Windows/web build unchanged.
//
// Flow: plan name + spiritual need/reason + duration (7/14/21/30/60/90/180/
// 365 days, or a custom exact number of days) -> a recommended verse for
// every day of the plan, matched to the need, plus alternatives. The user
// then ticks/unticks verses to choose the exact set they prefer; the plan
// is created with exactly `days` verses, one per day.
//
// Verse text is read from the bundled complete KJV (bible-data.js), so a
// 365-day plan still gets 365 different, real verses, fully offline.
(function (root) {
  'use strict';

  var DURATIONS = [7, 14, 21, 30, 60, 90, 180, 365];
  var MIN_DAYS = 1, MAX_DAYS = 365;

  // Curated, pre-installed recommendations per spiritual need. References
  // only — text comes from the bundled KJV. Every reference is validated
  // against bible-data.js by tests/test-plans.js.
  var NEEDS = [
    { key: 'peace', label: 'Peace & freedom from anxiety',
      keywords: 'peace anxious anxiety worry worried fear afraid calm rest trouble troubled heart mind still quiet',
      refs: 'John 14:27|Philippians 4:6|Philippians 4:7|Isaiah 26:3|Psalms 23:1|Psalms 23:2|Psalms 46:10|Matthew 11:28|John 16:33|Colossians 3:15|Psalms 4:8|Isaiah 41:10|Psalms 55:22|1 Peter 5:7|Psalms 94:19|Romans 15:13|Psalms 29:11|Isaiah 54:10|Psalms 37:7|Matthew 6:34|Psalms 121:7|Psalms 121:8|2 Thessalonians 3:16|Psalms 34:14|Isaiah 32:17|Psalms 85:8|John 14:1|Psalms 42:11|Philippians 4:9|Psalms 27:1|Nahum 1:7|Psalms 56:3' },
    { key: 'healing', label: 'Healing & health',
      keywords: 'healing heal sick sickness health pain body disease recovery ill weak strength restore',
      refs: 'Jeremiah 30:17|Isaiah 53:5|Psalms 103:2|Psalms 103:3|Exodus 15:26|James 5:15|Psalms 41:3|Jeremiah 17:14|Psalms 147:3|Isaiah 40:31|3 John 1:2|Psalms 30:2|Matthew 11:28|Isaiah 41:10|Psalms 6:2|Proverbs 4:22|Psalms 107:20|Isaiah 58:8|Malachi 4:2|Psalms 34:18|Luke 4:18|Psalms 73:26|2 Corinthians 12:9|Psalms 138:3|Isaiah 38:16|Psalms 91:10|Matthew 9:22|Psalms 71:20|Hosea 6:1|Psalms 118:17' },
    { key: 'strength', label: 'Strength & courage',
      keywords: 'strength strong courage brave bold weak tired weary endurance persevere overcome battle victory',
      refs: 'Philippians 4:13|Isaiah 40:31|Joshua 1:9|Psalms 46:1|Isaiah 41:10|Deuteronomy 31:8|Psalms 27:1|2 Timothy 1:7|Psalms 18:32|Nehemiah 8:10|Isaiah 40:29|Psalms 28:7|Ephesians 6:10|Psalms 31:24|1 Corinthians 16:13|Psalms 73:26|Habakkuk 3:19|Psalms 59:16|Isaiah 35:4|Psalms 84:7|Zechariah 4:6|Psalms 138:3|2 Corinthians 12:9|Psalms 144:1|Daniel 10:19|Psalms 68:35|Isaiah 12:2|Psalms 29:11|Galatians 6:9|Psalms 55:22' },
    { key: 'prayer', label: 'Prayer & closeness to God',
      keywords: 'prayer pray praying worship devotion intimacy god presence seek communion intercession',
      refs: 'Philippians 4:6|1 Thessalonians 5:17|Jeremiah 33:3|Psalms 145:18|Matthew 6:6|James 5:16|Psalms 5:3|John 15:7|Psalms 19:14|Romans 8:26|Psalms 34:17|Matthew 7:7|Psalms 42:1|1 John 5:14|Psalms 63:1|Luke 18:1|Psalms 86:7|Colossians 4:2|Psalms 116:2|Mark 11:24|Psalms 141:2|Hebrews 4:16|Psalms 55:17|Matthew 21:22|Psalms 17:6|Ephesians 6:18|Psalms 27:4|John 16:24|Psalms 130:5|James 4:8' },
    { key: 'hope', label: 'Hope & my future',
      keywords: 'hope future purpose plans tomorrow waiting expect expectation dream vision direction lost',
      refs: 'Jeremiah 29:11|Romans 15:13|Psalms 42:11|Lamentations 3:22|Lamentations 3:23|Isaiah 40:31|Romans 8:28|Psalms 27:14|Hebrews 11:1|Psalms 31:24|Proverbs 23:18|Romans 5:5|Psalms 130:5|Isaiah 43:19|Psalms 37:4|Micah 7:7|Psalms 71:14|Romans 12:12|Psalms 62:5|Jeremiah 31:17|Psalms 33:20|Hebrews 6:19|Psalms 39:7|Isaiah 30:18|Psalms 119:114|Romans 8:25|Psalms 25:5|Zechariah 9:12|Psalms 9:18|Titus 2:13' },
    { key: 'love', label: 'Love & relationships',
      keywords: 'love relationship marriage husband wife friend friendship kindness compassion heart family unity',
      refs: '1 Corinthians 13:4|1 Corinthians 13:5|1 Corinthians 13:6|1 Corinthians 13:7|1 Corinthians 13:13|John 13:34|John 15:12|Colossians 3:14|1 John 4:7|1 John 4:8|1 John 4:19|Romans 12:10|Ephesians 4:2|Ephesians 5:25|Proverbs 17:17|Ecclesiastes 4:9|Ecclesiastes 4:10|Song of Solomon 8:7|Psalms 133:1|John 15:13|Romans 13:10|Galatians 5:22|1 Peter 4:8|Proverbs 10:12|Matthew 22:39|1 John 3:18|Colossians 3:13|Ephesians 4:32|Proverbs 18:24|Ruth 1:16' },
    { key: 'joy', label: 'Joy & gratitude',
      keywords: 'joy joyful happy happiness gratitude grateful thankful praise rejoice glad celebration blessing',
      refs: 'Psalms 118:24|Philippians 4:4|1 Thessalonians 5:16|1 Thessalonians 5:18|Psalms 100:4|Psalms 100:5|Nehemiah 8:10|Psalms 16:11|John 15:11|Psalms 30:11|Romans 15:13|Psalms 34:1|Habakkuk 3:18|Psalms 95:2|Galatians 5:22|Psalms 126:3|Isaiah 61:10|Psalms 103:1|Psalms 103:2|Luke 1:47|Psalms 28:7|Psalms 107:1|Zephaniah 3:17|Psalms 9:1|Psalms 92:4|John 16:24|Psalms 145:7|Colossians 3:17|Psalms 65:11|Psalms 21:6' },
    { key: 'wisdom', label: 'Wisdom & guidance',
      keywords: 'wisdom guidance decision decisions direction understanding knowledge counsel discernment choice choices path',
      refs: 'Proverbs 3:5|Proverbs 3:6|James 1:5|Psalms 32:8|Proverbs 2:6|Isaiah 30:21|Psalms 119:105|Proverbs 16:3|Proverbs 19:21|Psalms 25:4|Psalms 25:5|Proverbs 4:7|Ecclesiastes 7:12|Psalms 73:24|Proverbs 11:14|Isaiah 58:11|Psalms 143:10|Proverbs 15:22|Colossians 3:16|Psalms 37:23|Proverbs 20:24|Jeremiah 10:23|Psalms 16:7|Proverbs 9:10|Daniel 2:21|Psalms 111:10|Proverbs 14:29|Isaiah 28:29|Psalms 90:12|Ephesians 5:15' },
    { key: 'faith', label: 'Faith & trusting God',
      keywords: 'faith trust believe believing doubt unbelief confidence assurance rely surrender obedience',
      refs: 'Hebrews 11:1|Proverbs 3:5|Mark 11:24|Romans 10:17|Psalms 37:5|Isaiah 26:4|Matthew 17:20|Psalms 56:3|2 Corinthians 5:7|Psalms 62:8|James 1:6|Psalms 9:10|Romans 4:20|Psalms 20:7|Hebrews 11:6|Psalms 84:12|John 20:29|Psalms 125:1|Galatians 2:20|Psalms 143:8|Matthew 21:22|Psalms 40:4|Romans 15:13|Psalms 112:7|1 John 5:4|Psalms 31:14|Isaiah 12:2|Psalms 13:5|Mark 9:23|Psalms 26:1' },
    { key: 'forgiveness', label: 'Forgiveness & a clean heart',
      keywords: 'forgiveness forgive forgiven sin guilt shame repentance mercy clean heart grace confession',
      refs: '1 John 1:9|Psalms 51:10|Psalms 51:1|Psalms 51:2|Isaiah 1:18|Psalms 103:12|Micah 7:19|Ephesians 4:32|Colossians 3:13|Psalms 32:5|Psalms 130:4|Isaiah 43:25|Matthew 6:14|Psalms 86:5|Daniel 9:9|Psalms 25:11|Acts 3:19|Psalms 79:9|Nehemiah 9:17|Psalms 65:3|Luke 15:20|Psalms 145:8|Isaiah 55:7|Psalms 38:18|Romans 8:1|Psalms 51:17|Ezekiel 36:26|Psalms 19:12|2 Chronicles 7:14|Psalms 41:4' },
    { key: 'protection', label: 'Protection & safety',
      keywords: 'protection protect safety safe danger enemy enemies guard shield refuge shelter travel journey',
      refs: 'Psalms 91:1|Psalms 91:2|Psalms 91:11|Psalms 121:7|Psalms 121:8|Proverbs 18:10|Psalms 46:1|Isaiah 54:17|Psalms 34:7|2 Thessalonians 3:3|Psalms 27:1|Nahum 1:7|Psalms 32:7|Deuteronomy 31:8|Psalms 125:2|Isaiah 41:10|Psalms 18:2|Psalms 59:16|Zechariah 2:5|Psalms 140:4|Exodus 14:14|Psalms 121:3|Psalms 121:4|2 Samuel 22:3|Psalms 61:3|Isaiah 26:3|Psalms 5:11|Psalms 16:8|Romans 8:31|Psalms 138:7' },
    { key: 'grief', label: 'Grief, sadness & comfort',
      keywords: 'grief sad sadness sorrow mourning loss death lonely loneliness broken comfort tears pain depression',
      refs: 'Psalms 34:18|Matthew 5:4|John 11:35|Psalms 42:11|Isaiah 41:10|Psalms 23:4|Revelation 21:4|Psalms 30:5|2 Corinthians 1:3|2 Corinthians 1:4|Psalms 147:3|Matthew 11:28|Psalms 56:8|Isaiah 61:1|Psalms 94:19|John 14:1|Psalms 27:10|Lamentations 3:22|Psalms 73:26|Isaiah 43:2|Psalms 40:1|Psalms 40:2|Romans 8:38|Romans 8:39|Psalms 9:9|Psalms 10:17|Isaiah 66:13|Psalms 86:17|John 16:33|Psalms 119:50' },
    { key: 'purpose', label: 'Purpose, calling & work',
      keywords: 'purpose calling work job career ministry assignment destiny created mission talent gifts success diligence',
      refs: 'Jeremiah 29:11|Ephesians 2:10|Colossians 3:23|Proverbs 16:3|Psalms 90:17|Genesis 1:27|Matthew 5:16|Psalms 138:8|Philippians 1:6|Proverbs 22:29|Ecclesiastes 9:10|Psalms 37:23|Isaiah 43:7|Romans 12:2|Psalms 20:4|Deuteronomy 28:12|Psalms 1:3|Joshua 1:8|Psalms 127:1|Proverbs 10:4|Galatians 6:9|Psalms 75:6|Psalms 75:7|Isaiah 48:17|Psalms 32:8|1 Corinthians 15:58|Psalms 115:14|Proverbs 21:5|Ecclesiastes 3:1|Psalms 16:11' },
    { key: 'temptation', label: 'Overcoming temptation & habits',
      keywords: 'temptation sin habit addiction lust anger overcome victory holiness purity self control discipline',
      refs: '1 Corinthians 10:13|James 4:7|Psalms 119:11|Galatians 5:16|Romans 6:14|Matthew 26:41|Psalms 51:10|2 Timothy 2:22|1 Peter 5:8|Psalms 19:13|Romans 8:37|Hebrews 4:15|Psalms 141:4|Proverbs 4:23|Galatians 5:22|Galatians 5:23|Psalms 101:3|Ephesians 6:11|Psalms 37:31|James 1:12|Psalms 17:5|1 John 4:4|Psalms 26:2|Romans 12:2|Psalms 139:23|Psalms 139:24|Philippians 4:8|Psalms 119:9|2 Corinthians 10:5|Psalms 86:11' },
    { key: 'family', label: 'Family & children',
      keywords: 'family children child parents mother father home household kids son daughter marriage spouse',
      refs: 'Joshua 24:15|Psalms 127:3|Proverbs 22:6|Ephesians 6:4|Colossians 3:21|Psalms 128:3|Deuteronomy 6:6|Deuteronomy 6:7|Proverbs 17:6|Isaiah 54:13|Psalms 103:17|Genesis 18:19|Proverbs 31:28|Ecclesiastes 4:12|Psalms 133:1|Malachi 4:6|Proverbs 14:1|Psalms 78:4|Colossians 3:13|Ephesians 5:25|Proverbs 11:29|Psalms 112:2|Isaiah 44:3|Proverbs 20:7|Psalms 115:14|1 Timothy 5:8|Proverbs 15:20|Psalms 144:12|Genesis 28:14|Psalms 68:6' },
    { key: 'provision', label: 'Provision, finances & breakthrough',
      keywords: 'provision finances finance money debt breakthrough blessing abundance need needs job business favour favor increase',
      refs: 'Philippians 4:19|Matthew 6:33|Psalms 23:1|Deuteronomy 28:12|Malachi 3:10|Psalms 34:10|2 Corinthians 9:8|Proverbs 10:22|Psalms 84:11|Luke 6:38|Psalms 37:25|Genesis 22:14|Psalms 65:11|Proverbs 3:9|Proverbs 3:10|Psalms 112:3|Ecclesiastes 11:1|Psalms 1:3|Isaiah 45:3|Psalms 115:14|Deuteronomy 8:18|Psalms 20:4|Proverbs 16:3|Psalms 90:17|Haggai 2:8|Psalms 35:27|Matthew 7:11|Psalms 145:16|Proverbs 21:5|Psalms 128:2' },
    { key: 'growth', label: 'General spiritual growth',
      keywords: 'growth grow maturity disciple discipleship holiness transformation character fruit spirit daily word',
      refs: '2 Peter 3:18|Psalms 1:2|Psalms 1:3|Colossians 2:6|Colossians 2:7|John 15:5|Galatians 5:22|Galatians 5:23|Romans 12:2|Psalms 119:11|Philippians 1:6|Ephesians 4:15|Psalms 92:13|Psalms 92:14|2 Timothy 3:16|Psalms 19:7|James 1:22|Psalms 119:105|Hebrews 5:14|Psalms 84:7|1 Peter 2:2|Psalms 63:1|Matthew 4:4|Psalms 37:4|John 8:31|Psalms 27:4|Colossians 3:16|Psalms 42:1|Romans 8:29|Psalms 16:8' }
  ];

  // General pool used to top up long plans after the need-specific verses.
  var GENERAL = ('Genesis 1:1|Psalms 23:1|Psalms 19:1|John 3:16|Romans 8:28|Psalms 118:24|' +
    'Lamentations 3:23|Isaiah 40:31|Philippians 4:13|Joshua 1:9|Proverbs 3:5|Psalms 121:1|' +
    'Psalms 121:2|Matthew 11:28|John 14:27|Psalms 46:1|Jeremiah 29:11|Psalms 34:8|' +
    'Psalms 37:4|Isaiah 41:10|Romans 15:13|Psalms 100:5|Matthew 6:33|Psalms 27:1|' +
    'Psalms 91:1|Proverbs 16:3|Galatians 6:9|Psalms 55:22|1 Peter 5:7|Psalms 42:11|' +
    'John 15:5|Psalms 1:3|Isaiah 43:2|Psalms 30:5|Romans 8:31|Psalms 62:8|' +
    'Matthew 5:16|Psalms 84:11|Hebrews 11:1|Psalms 9:10|John 16:33|Psalms 73:26|' +
    'Proverbs 18:10|Psalms 16:11|Isaiah 26:3|Philippians 4:7|Psalms 103:2|Psalms 103:3|' +
    'Romans 12:12|Psalms 130:5|John 1:1|Psalms 139:14|Genesis 1:27|Psalms 8:3|' +
    'Matthew 22:37|Psalms 51:10|Isaiah 53:5|Romans 5:8|Psalms 145:18|John 10:10|' +
    'Psalms 107:1|Proverbs 3:6|Psalms 20:7|Isaiah 54:17|Psalms 34:18|Matthew 7:7').split('|');

  function plain(t) { return String(t || '').replace(/[\{\}\[\]]/g, ''); }

  function needByKey(key) {
    // Keys arrive from UI/storage and may carry capitals or stray spaces;
    // 'Peace' must not silently fall back to the general-growth plan.
    var k = String(key || '').slice(0, 64).trim().toLowerCase();
    for (var i = 0; i < NEEDS.length; i++) if (NEEDS[i].key === k) return NEEDS[i];
    return NEEDS[NEEDS.length - 1];
  }

  // "1 Corinthians 13:4" -> {book, chapter, verse, ref, text} from bundled KJV.
  function resolveRef(bible, ref) {
    // Cap before the regex (input-length/ReDoS rule): a real reference
    // like "2 Chronicles 7:14" is far shorter than 80 chars.
    var text = String(ref || '');
    if (text.length > 80) return null;
    var m = text.match(/^(.+?)\s+(\d+):(\d+)$/);
    if (!m || !bible) return null;
    var name = m[1].trim().toLowerCase().replace(/^psalm$/, 'psalms');
    for (var i = 0; i < bible.length; i++) {
      // Skip junk rows (null / missing name or chapters) instead of
      // throwing: one bad entry must not kill every plan lookup.
      if (!bible[i] || typeof bible[i].name !== 'string' ||
          !Array.isArray(bible[i].chapters)) continue;
      if (bible[i].name.toLowerCase() === name) {
        var ch = +m[2], v = +m[3];
        var chapter = bible[i].chapters[ch - 1];
        if (!chapter || !chapter[v - 1]) return null;
        return { ref: bible[i].name + ' ' + ch + ':' + v, text: plain(chapter[v - 1]),
                 book: i, chapter: ch, verse: v };
      }
    }
    return null;
  }

  function validateDays(days) {
    days = Math.floor(Number(days));
    if (!isFinite(days) || days < MIN_DAYS || days > MAX_DAYS) return null;
    return days;
  }

  // Rank the other needs by how well the user's own words match them, so
  // "my marriage and money" also pulls love/provision verses into a long plan.
  function matchedNeeds(customText, primaryKey) {
    // Ignore 1-2 letter words: prefix matching would let "a"/"i" match any
    // keyword starting with that letter and pull in unrelated needs.
    // De-duplicate so repeating one word cannot outrank broader matches.
    var words = String(customText || '').slice(0, 500).toLowerCase().split(/[^a-z]+/)
      .filter(function (w, i, all) { return w.length >= 3 && all.indexOf(w) === i; });
    if (!words.length) return [];
    return NEEDS.filter(function (n) { return n.key !== primaryKey; })
      .map(function (n) {
        var kw = n.keywords.split(' ');
        var score = words.filter(function (w) {
          return kw.some(function (k) { return k.indexOf(w) === 0 || w.indexOf(k) === 0; });
        }).length;
        return { need: n, score: score };
      })
      .filter(function (x) { return x.score > 0; })
      .sort(function (a, b) { return b.score - a.score; })
      .map(function (x) { return x.need; });
  }

  // Fill the tail of a long plan (e.g. 180/365 days) with further verses
  // from the complete KJV that mention the need's keywords. Deterministic,
  // spread across books, readable length — never repeats a chosen verse.
  function keywordFill(bible, keywords, seen, want) {
    var out = [];
    if (!bible || want <= 0) return out;
    var words = keywords.split(' ').filter(function (w) { return w.length > 3; });
    var hits = [];
    for (var bi = 0; bi < bible.length; bi++) {
      var b = bible[bi];
      if (!b || typeof b.name !== 'string' || !Array.isArray(b.chapters)) continue;
      for (var ci = 0; ci < b.chapters.length; ci++) {
        var verses = b.chapters[ci];
        for (var vi = 0; vi < verses.length; vi++) {
          var text = plain(verses[vi]);
          if (text.length < 40 || text.length > 260) continue;
          var ref = b.name + ' ' + (ci + 1) + ':' + (vi + 1);
          if (seen[ref]) continue;
          var lower = text.toLowerCase();
          for (var wi = 0; wi < words.length; wi++) {
            if (lower.indexOf(words[wi]) >= 0) {
              hits.push({ ref: ref, text: text, book: bi, chapter: ci + 1, verse: vi + 1 });
              break;
            }
          }
        }
      }
    }
    // Even stride through the hits so the plan journeys across the Bible
    // instead of clustering in one book.
    if (hits.length) {
      var stride = Math.max(1, Math.floor(hits.length / want));
      for (var i = 0; i < hits.length && out.length < want; i += stride) {
        if (!seen[hits[i].ref]) { seen[hits[i].ref] = 1; out.push(hits[i]); }
      }
      for (var j = 0; j < hits.length && out.length < want; j++) {
        if (!seen[hits[j].ref]) { seen[hits[j].ref] = 1; out.push(hits[j]); }
      }
    }
    return out;
  }

  // Main entry: exactly `days` recommended verses + alternatives to swap in.
  function recommend(bible, needKey, customText, days) {
    days = validateDays(days);
    if (!days) return null;
    // Without the bundled KJV there is nothing real to recommend: return
    // null (the UI already toasts on null) instead of a plan object with
    // zero verses that looks like success.
    if (!bible || !bible.length) return null;
    var primary = needByKey(needKey);
    var seen = {}, pool = [];
    function addRefs(refs) {
      refs.split('|').forEach(function (r) {
        var v = resolveRef(bible, r);
        if (v && !seen[v.ref]) { seen[v.ref] = 1; pool.push(v); }
      });
    }
    addRefs(primary.refs);
    matchedNeeds(customText, primary.key).forEach(function (n) { addRefs(n.refs); });
    addRefs(GENERAL.join('|'));
    NEEDS.forEach(function (n) { if (n.key !== primary.key) addRefs(n.refs); });

    var altCount = Math.min(30, Math.max(12, days));
    var want = days + altCount;
    if (pool.length < want) {
      pool = pool.concat(keywordFill(bible, primary.keywords, seen, want - pool.length));
    }
    // Absolute fallback (should not happen with the complete KJV bundled):
    // walk Psalms/Proverbs in order until the plan is full.
    if (pool.length < want && bible) {
      for (var bi = 0; bi < bible.length && pool.length < want; bi++) {
        if (!bible[bi] || typeof bible[bi].name !== 'string' ||
            !Array.isArray(bible[bi].chapters)) continue;
        for (var ci = 0; ci < bible[bi].chapters.length && pool.length < want; ci++) {
          for (var vi = 0; vi < bible[bi].chapters[ci].length && pool.length < want; vi++) {
            var ref = bible[bi].name + ' ' + (ci + 1) + ':' + (vi + 1);
            if (!seen[ref]) {
              seen[ref] = 1;
              pool.push({ ref: ref, text: plain(bible[bi].chapters[ci][vi]),
                          book: bi, chapter: ci + 1, verse: vi + 1 });
            }
          }
        }
      }
    }
    // A plan must hold exactly one verse per day; never hand back a
    // short plan as if it were complete.
    if (pool.length < days) return null;
    return {
      need: primary,
      days: days,
      recommended: pool.slice(0, days),
      alternatives: pool.slice(days, days + altCount)
    };
  }

  var api = { DURATIONS: DURATIONS, MIN_DAYS: MIN_DAYS, MAX_DAYS: MAX_DAYS,
              NEEDS: NEEDS, GENERAL: GENERAL, needByKey: needByKey,
              resolveRef: resolveRef, validateDays: validateDays,
              matchedNeeds: matchedNeeds, recommend: recommend };
  root.BiblePlans = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
