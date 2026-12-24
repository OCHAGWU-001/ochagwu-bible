// Node tests for personal reading-plan recommendations (plans.js).
const assert = require('assert');
const fs = require('fs');
const path = require('path');
global.window = {};
eval(fs.readFileSync(path.join(__dirname, '..', 'bible-data.js'), 'utf8'));
const BIBLE = window.BIBLE;
const BP = require('../plans.js');

// Durations offered: presets + custom exact days.
assert.deepStrictEqual(BP.DURATIONS, [7, 14, 21, 30, 60, 90, 180, 365]);
[5, 6, 25, 36, 1, 365].forEach(d => assert.strictEqual(BP.validateDays(d), d));
[0, -3, 366, 'abc', ''].forEach(d => assert.strictEqual(BP.validateDays(d), null));

// Every pre-installed recommendation reference exists in the bundled KJV.
let checked = 0;
BP.NEEDS.forEach(n => n.refs.split('|').forEach(r => {
  const v = BP.resolveRef(BIBLE, r);
  assert.ok(v && v.text.length > 5, 'bad ref ' + r + ' in ' + n.key);
  checked++;
}));
BP.GENERAL.forEach(r => assert.ok(BP.resolveRef(BIBLE, r), 'bad general ref ' + r));
console.log('curated refs validated:', checked, '+ general', BP.GENERAL.length);

// Every need x every preset/custom duration: exactly `days` unique
// recommended verses with real text, plus alternatives to swap in.
const durations = [...BP.DURATIONS, 5, 6, 25, 36];
BP.NEEDS.forEach(n => durations.forEach(days => {
  const r = BP.recommend(BIBLE, n.key, '', days);
  assert.strictEqual(r.recommended.length, days, n.key + ' ' + days);
  assert.ok(r.alternatives.length >= 12, n.key + ' alternatives');
  const refs = r.recommended.concat(r.alternatives).map(v => v.ref);
  assert.strictEqual(new Set(refs).size, refs.length, n.key + ' ' + days + ' duplicates');
  r.recommended.forEach(v => {
    assert.ok(v.text && !/[{}[\]]/.test(v.text), 'markup leaked: ' + v.ref);
    assert.strictEqual(BIBLE[v.book].chapters[v.chapter - 1][v.verse - 1]
      .replace(/[\{\}\[\]]/g, ''), v.text, 'text mismatch ' + v.ref);
  });
}));

// First verses are the need's own curated picks (peace starts John 14:27).
assert.strictEqual(BP.recommend(BIBLE, 'peace', '', 7).recommended[0].ref, 'John 14:27');
assert.strictEqual(BP.recommend(BIBLE, 'healing', '', 7).recommended[0].ref, 'Jeremiah 30:17');

// User's own words pull in matching needs for longer plans.
const matched = BP.matchedNeeds('my marriage and money worries', 'peace').map(n => n.key);
assert.ok(matched.includes('love') || matched.includes('family'), 'marriage match: ' + matched);
assert.ok(matched.includes('provision'), 'money match: ' + matched);

// A full year: 365 different verses, journeying beyond one book.
const year = BP.recommend(BIBLE, 'growth', '', 365);
assert.strictEqual(new Set(year.recommended.map(v => v.ref)).size, 365);
assert.ok(new Set(year.recommended.map(v => v.book)).size >= 10, 'year spans books');
console.log('365-day plan books spanned:', new Set(year.recommended.map(v => v.book)).size);
console.log('test-plans: all assertions passed');
