// Headless UI test for the personal-plan flow in app.js (fake DOM, no browser).
// Simulates: name + need + custom 36 days -> recommendations -> untick/tick
// alternatives -> create -> stored plan has exactly 36 chosen verses.
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');

function el() {
  return { value: '', textContent: '', innerHTML: '', hidden: false, disabled: false,
    style: {}, dataset: {}, children: [],
    classList: { add() {}, remove() {}, toggle() {} },
    append(c) { this.children.push(c); }, focus() {}, scrollIntoView() {},
    set onclick(f) { this._onclick = f; }, get onclick() { return this._onclick; } };
}
const els = {};
global.window = global;
global.document = {
  getElementById: id => (els[id] = els[id] || el()),
  querySelectorAll: () => [],
  createElement: () => el()
};
global.localStorage = {};
global.navigator = {};
global.Audio = function () { return { play: () => Promise.resolve(), pause() {} }; };
global.fetch = () => Promise.reject(new Error('offline in test'));

const E = id => document.getElementById(id);
for (const f of ['bible-data.js', 'audio.js', 'plans.js', 'app.js'])
  eval(fs.readFileSync(path.join(root, f), 'utf8').replace('let planDraft', 'globalThis.planDraft'));

// Need dropdown is populated from the pre-installed needs.
assert.ok(E('cpNeed').innerHTML.includes('Peace &amp;') || E('cpNeed').innerHTML.includes('Peace &'),
  'need options rendered');
assert.ok((E('cpNeed').innerHTML.match(/<option/g) || []).length >= 16, 'all needs offered');

// Step 1: name + reason + custom exact days (36).
E('cpName').value = 'My Season of Healing';
E('cpNeed').value = 'healing';
E('cpNeedWords').value = 'healing for my body';
E('cpDays').value = 'custom';
onPlanDaysChange();
assert.strictEqual(E('cpCustomDaysWrap').hidden, false, 'custom days input shown');
E('cpCustomDays').value = '36';
showPlanRecommendations();
assert.strictEqual(E('planStep1').hidden, true);
assert.strictEqual(E('planStep2').hidden, false, 'recommendation page shown');
assert.strictEqual(planDraft.items.filter(x => x.selected).length, 36, '36 pre-selected');
assert.ok(E('recList').innerHTML.includes('Jeremiah 30:17'), 'healing verse first');
assert.ok(E('recList').innerHTML.includes('Day 36'), 'day numbering to 36');
assert.ok(E('recList').innerHTML.includes('Alternative'), 'alternatives offered');
assert.strictEqual(E('createPlanBtn').disabled, false);
assert.ok(E('recCount').textContent.includes('36 of 36'));

// Untick one -> must choose one more; tick an alternative -> exact again.
togglePlanVerse(0, false);
assert.strictEqual(E('createPlanBtn').disabled, true, 'blocked at 35/36');
assert.ok(E('recCount').textContent.includes('choose 1 more'));
const altIdx = planDraft.items.findIndex(x => x.kind === 'alternative');
togglePlanVerse(altIdx, true);
assert.strictEqual(E('createPlanBtn').disabled, false, 'back to 36/36');

// Add a personal favourite by search, then untick another to stay exact.
E('recSearch').value = 'Genesis 1:3';
runRecSearch();
assert.ok(E('recSearchResults').innerHTML.includes('Genesis 1:3'), 'search finds verse');
addPlanVerse(BiblePlans.resolveRef(BIBLE, 'Genesis 1:3'));
assert.strictEqual(planDraft.items.filter(x => x.selected).length, 37);
togglePlanVerse(1, false);
assert.strictEqual(planDraft.items.filter(x => x.selected).length, 36);

// Create: stored with exactly the 36 chosen verses, Day 1 shown.
createCustomPlan();
const plans = JSON.parse(localStorage.customPlans);
assert.strictEqual(plans.length, 1);
assert.strictEqual(plans[0].days, 36);
assert.strictEqual(plans[0].verses.length, 36, 'exactly 36 verses stored');
assert.ok(plans[0].verses.some(v => v[0] === 'Genesis 1:3'), 'user pick kept');
assert.ok(!plans[0].verses.some(v => v[0] === 'Jeremiah 30:17'), 'unticked verse excluded');
assert.ok(E('customPlans').innerHTML.includes('Day 1 of 36'));
assert.ok(E('customPlans').innerHTML.includes('Read chapter'));
doneCustom(0);
assert.ok(E('customPlans').innerHTML.includes('Day 2 of 36'), 'advances to day 2 verse');

// Preset durations incl. 365 render the right count.
for (const d of [7, 14, 21, 30, 60, 90, 180, 365]) {
  E('cpName').value = 'Plan ' + d; E('cpNeed').value = 'peace';
  E('cpNeedWords').value = ''; E('cpDays').value = String(d);
  showPlanRecommendations();
  assert.strictEqual(planDraft.items.filter(x => x.selected).length, d, d + ' selected');
  assert.strictEqual(E('createPlanBtn').disabled, false);
}
// Custom small durations from Isaac's examples.
for (const d of [5, 6, 25]) {
  E('cpName').value = 'Plan ' + d; E('cpDays').value = 'custom';
  E('cpCustomDays').value = String(d);
  showPlanRecommendations();
  assert.strictEqual(planDraft.items.filter(x => x.selected).length, d, 'custom ' + d);
}
// Invalid custom days are rejected, no draft created.
E('cpName').value = 'Bad'; E('cpDays').value = 'custom'; E('cpCustomDays').value = '400';
planDraft = null; showPlanRecommendations();
assert.strictEqual(planDraft, null, '400 days rejected');

console.log('test-plans-ui: all assertions passed');
