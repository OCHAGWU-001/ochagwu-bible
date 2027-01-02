// Edge-case tests for reading-plan logic in plans.js.
//
// Companion to tests/test-plans.js (which covers every need x duration and
// validates all curated references). This file pins down the boundary
// behaviour that file does not: day-count limits and coercion, reference
// parsing at the edges of the bundled KJV, need matching/ranking, the
// alternatives-count formula, determinism, and unknown-need fallback.
//
// plans.js exposes no completion-percentage, streak, or date logic, so
// there is nothing of that kind to test here; plan progress lives in the
// UI layer (see tests/test-plans-ui.js).
const assert = require('assert');
const fs = require('fs');
const path = require('path');
global.window = {};
eval(fs.readFileSync(path.join(__dirname, '..', 'bible-data.js'), 'utf8'));
const BIBLE = window.BIBLE;
const BP = require('../plans.js');

let checks = 0;
function check(name, fn) {
  try { fn(); } catch (e) { e.message = name + ': ' + e.message; throw e; }
  checks++;
}

// --- validateDays: boundaries and coercion -------------------------------
check('MIN/MAX constants', () => {
  assert.strictEqual(BP.MIN_DAYS, 1);
  assert.strictEqual(BP.MAX_DAYS, 365);
});
check('validateDays accepts both boundaries', () => {
  assert.strictEqual(BP.validateDays(1), 1);
  assert.strictEqual(BP.validateDays(365), 365);
});
check('validateDays rejects just outside both boundaries', () => {
  assert.strictEqual(BP.validateDays(0), null);
  assert.strictEqual(BP.validateDays(366), null);
  assert.strictEqual(BP.validateDays(-1), null);
});
check('validateDays floors fractional days', () => {
  assert.strictEqual(BP.validateDays(7.9), 7);
  assert.strictEqual(BP.validateDays(365.9), 365);
  assert.strictEqual(BP.validateDays(0.9), null); // floors to 0, below MIN
});
check('validateDays accepts numeric strings (UI input values)', () => {
  assert.strictEqual(BP.validateDays('30'), 30);
  assert.strictEqual(BP.validateDays(' 30 '), 30);
  assert.strictEqual(BP.validateDays('30.9'), 30);
});
check('validateDays rejects non-numeric and non-finite input', () => {
  ['', 'abc', null, undefined, NaN, Infinity, -Infinity, {}]
    .forEach(d => assert.strictEqual(BP.validateDays(d), null, String(d)));
});

// --- needByKey: known keys and fallback ----------------------------------
check('needByKey returns the named need', () => {
  assert.strictEqual(BP.needByKey('peace').key, 'peace');
  assert.strictEqual(BP.needByKey('growth').key, 'growth');
});
check('needByKey falls back to general growth for unknown keys', () => {
  ['', 'nope', null, undefined].forEach(k =>
    assert.strictEqual(BP.needByKey(k).key, 'growth', String(k)));
});
check('need keys are unique and complete', () => {
  assert.strictEqual(new Set(BP.NEEDS.map(n => n.key)).size, BP.NEEDS.length);
  BP.NEEDS.forEach(n => assert.ok(n.label && n.keywords && n.refs, n.key));
});

// --- resolveRef: parsing at the edges of the KJV -------------------------
check('resolveRef is case-insensitive and returns the canonical ref', () => {
  const v = BP.resolveRef(BIBLE, 'john 14:27');
  assert.strictEqual(v.ref, 'John 14:27');
  assert.strictEqual(BIBLE[v.book].name, 'John');
  assert.strictEqual(v.chapter, 14);
  assert.strictEqual(v.verse, 27);
  assert.ok(v.text.length > 5 && !/[{}[\]]/.test(v.text));
});
check('resolveRef accepts the singular "Psalm" alias', () => {
  assert.strictEqual(BP.resolveRef(BIBLE, 'Psalm 23:1').ref, 'Psalms 23:1');
});
check('resolveRef handles numbered and multi-word book names', () => {
  assert.strictEqual(BP.resolveRef(BIBLE, '1 John 1:9').ref, '1 John 1:9');
  assert.strictEqual(BP.resolveRef(BIBLE, 'Song of Solomon 8:7').ref,
    'Song of Solomon 8:7');
});
check('resolveRef resolves the first and last verses of the Bible', () => {
  assert.strictEqual(BP.resolveRef(BIBLE, 'Genesis 1:1').book, 0);
  const last = BP.resolveRef(BIBLE, 'Revelation 22:21');
  assert.strictEqual(last.book, BIBLE.length - 1);
  assert.ok(last.text.length > 5);
});
check('resolveRef rejects one past the last verse/chapter of a book', () => {
  assert.ok(BP.resolveRef(BIBLE, 'John 21:25')); // last verse of John
  assert.strictEqual(BP.resolveRef(BIBLE, 'John 21:26'), null);
  assert.strictEqual(BP.resolveRef(BIBLE, 'John 22:1'), null);
});
check('resolveRef rejects zero chapter/verse and far out-of-range refs', () => {
  ['John 0:1', 'John 14:0', 'John 999:1', 'John 14:999']
    .forEach(r => assert.strictEqual(BP.resolveRef(BIBLE, r), null, r));
});
check('resolveRef rejects malformed references', () => {
  ['John14:27', 'John 14', '14:27', 'John 14:27:1', 'Nonexistent 1:1', '']
    .forEach(r => assert.strictEqual(BP.resolveRef(BIBLE, r), null, r));
});
check('resolveRef rejects non-string refs and a missing Bible', () => {
  [null, undefined, 123].forEach(r =>
    assert.strictEqual(BP.resolveRef(BIBLE, r), null, String(r)));
  assert.strictEqual(BP.resolveRef(null, 'John 1:1'), null);
  assert.strictEqual(BP.resolveRef([], 'John 1:1'), null);
});

// --- matchedNeeds: matching, exclusion, ranking --------------------------
check('matchedNeeds returns [] for empty or punctuation-only text', () => {
  ['', null, undefined, '   !!! 123'].forEach(t =>
    assert.deepStrictEqual(BP.matchedNeeds(t, 'peace'), [], String(t)));
});
check('matchedNeeds never returns the primary need itself', () => {
  const keys = BP.matchedNeeds('peace anxiety worry calm', 'peace')
    .map(n => n.key);
  assert.ok(!keys.includes('peace'), keys.join(','));
});
check('matchedNeeds is case- and punctuation-insensitive', () => {
  const keys = BP.matchedNeeds('MONEY!!! and my Marriage...', 'peace')
    .map(n => n.key);
  assert.ok(keys.includes('provision'), keys.join(','));
  assert.ok(keys.includes('love') || keys.includes('family'), keys.join(','));
});
check('matchedNeeds ranks the need with the most matching words first', () => {
  const keys = BP.matchedNeeds('marriage husband wife money', 'peace')
    .map(n => n.key);
  assert.strictEqual(keys[0], 'love', keys.join(','));
  assert.ok(keys.includes('provision'), keys.join(','));
});
check('matchedNeeds returns [] when no word matches any need', () => {
  assert.deepStrictEqual(BP.matchedNeeds('xylophone zebra', 'peace'), []);
});

// --- recommend: boundaries, alternatives, determinism --------------------
check('recommend returns null for invalid day counts', () => {
  [0, 366, -7, NaN, 'abc'].forEach(d =>
    assert.strictEqual(BP.recommend(BIBLE, 'peace', '', d), null, String(d)));
});
check('recommend floors fractional and accepts string day counts', () => {
  assert.strictEqual(BP.recommend(BIBLE, 'peace', '', 7.9).days, 7);
  const r = BP.recommend(BIBLE, 'peace', '', '30');
  assert.strictEqual(r.days, 30);
  assert.strictEqual(r.recommended.length, 30);
});
check('a 1-day plan is exactly one verse, the need\'s first pick', () => {
  const r = BP.recommend(BIBLE, 'peace', '', 1);
  assert.strictEqual(r.recommended.length, 1);
  assert.strictEqual(r.recommended[0].ref, 'John 14:27');
});
check('alternatives count is clamped between 12 and 30', () => {
  // altCount = min(30, max(12, days)) — pin both clamps and the ramp.
  [[1, 12], [12, 12], [13, 13], [30, 30], [31, 30], [365, 30]]
    .forEach(([days, alts]) => assert.strictEqual(
      BP.recommend(BIBLE, 'peace', '', days).alternatives.length, alts,
      days + ' days'));
});
check('recommended and alternatives never overlap or repeat', () => {
  [1, 31, 365].forEach(days => {
    const r = BP.recommend(BIBLE, 'peace', '', days);
    const refs = r.recommended.concat(r.alternatives).map(v => v.ref);
    assert.strictEqual(r.recommended.length, days);
    assert.strictEqual(new Set(refs).size, refs.length, days + ' days');
  });
});
check('recommend is deterministic for identical input', () => {
  const a = BP.recommend(BIBLE, 'hope', 'money marriage', 30);
  const b = BP.recommend(BIBLE, 'hope', 'money marriage', 30);
  assert.deepStrictEqual(a.recommended.map(v => v.ref),
    b.recommended.map(v => v.ref));
  assert.deepStrictEqual(a.alternatives.map(v => v.ref),
    b.alternatives.map(v => v.ref));
});
check('recommend with an unknown need falls back to general growth', () => {
  const r = BP.recommend(BIBLE, 'no-such-need', '', 7);
  assert.strictEqual(r.need.key, 'growth');
  assert.strictEqual(r.recommended.length, 7);
  assert.strictEqual(r.recommended[0].ref, '2 Peter 3:18');
});
check('custom words pull matching verses in after the curated picks', () => {
  // Peace has 32 curated refs, so day 33 is the first slot filled from
  // elsewhere: the general pool normally, provision verses when the
  // user's own words ask about money.
  const plain = BP.recommend(BIBLE, 'peace', '', 40).recommended;
  const custom = BP.recommend(BIBLE, 'peace', 'money debt finances', 40)
    .recommended;
  assert.strictEqual(plain[32].ref, 'Genesis 1:1');
  assert.strictEqual(custom[32].ref, 'Philippians 4:19');
  assert.deepStrictEqual(custom.slice(0, 32).map(v => v.ref),
    plain.slice(0, 32).map(v => v.ref),
    'curated peace picks still lead the plan');
});

check('matchedNeeds ignores 1-2 letter words (no prefix false matches)', () => {
  assert.deepStrictEqual(BP.matchedNeeds('a i to of', 'peace'), []);
  assert.deepStrictEqual(BP.matchedNeeds('I am in debt', 'peace').map(n => n.key),
    ['provision']);
});
check('matchedNeeds does not let a repeated word outrank broader matches', () => {
  const keys = BP.matchedNeeds('money money money marriage husband', 'peace')
    .map(n => n.key);
  assert.strictEqual(keys[0], 'love', keys.join(','));
});

check('recommend returns null without a usable Bible, not an empty plan', () => {
  assert.strictEqual(BP.recommend(null, 'peace', '', 7), null);
  assert.strictEqual(BP.recommend(undefined, 'peace', '', 7), null);
  assert.strictEqual(BP.recommend([], 'peace', '', 7), null);
});
check('recommend returns null when the Bible cannot fill every day', () => {
  const tiny = [{ name: 'Genesis', chapters: [['In the beginning God created the heaven and the earth.']] }];
  assert.strictEqual(BP.recommend(tiny, 'peace', '', 7), null);
});
check('needByKey tolerates capitals and stray spaces (26 Dec 2026)', () => {
  assert.strictEqual(BP.needByKey('Peace').key, 'peace');
  assert.strictEqual(BP.needByKey('  HEALING ').key, 'healing');
  const r = BP.recommend(BIBLE, 'Peace', '', 7);
  assert.strictEqual(r.need.key, 'peace');
  assert.strictEqual(r.recommended[0].ref, 'John 14:27');
});
check('over-long plan input is capped before matching/parsing (1 Jan 2027)', () => {
  assert.strictEqual(BP.matchedNeeds('money ' + 'word '.repeat(1000), 'peace')[0].key,
    'provision'); // real words at the start still match
  assert.strictEqual(BP.resolveRef(BIBLE, 'John 14:27' + ' '.repeat(100)), null);
  assert.strictEqual(BP.resolveRef(BIBLE, 'John 14:27').ref, 'John 14:27');
  assert.strictEqual(BP.needByKey('peace' + 'x'.repeat(100)).key, 'growth');
});
check('junk Bible rows are skipped, not thrown on (2 Jan 2027)', () => {
  const junk = [null, undefined, {}, { name: 'John' },
    { name: 'John', chapters: [['In the beginning was the Word.']] }];
  assert.strictEqual(BP.resolveRef(junk, 'John 1:1').ref, 'John 1:1');
  assert.strictEqual(BP.resolveRef([null], 'John 1:1'), null);
  assert.strictEqual(BP.recommend([null, {}], 'peace', '', 7), null);
});
console.log('test-plans-edge: ' + checks + ' checks, all assertions passed');
