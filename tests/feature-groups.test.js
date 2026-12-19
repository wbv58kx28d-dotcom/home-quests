import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FEATURE_GROUPS, featureGroupsHtml, groupFeatures, groupFlagNames } from '../feature-groups.js';

const esc = s => String(s);
const F = [
  { name: 'kid', label: 'Kid mode' },
  { name: 'recipes', label: 'Recipe book' },
  { name: 'brandnew', label: 'Not grouped yet' },
  { name: 'cookmode', label: 'Cook mode' },
];

test('no feature is in two groups and group keys are unique', () => {
  const all = FEATURE_GROUPS.flatMap(g => g.flags);
  assert.equal(new Set(all).size, all.length);
  const keys = FEATURE_GROUPS.map(g => g.key);
  assert.equal(new Set(keys).size, keys.length);
  assert.ok(!keys.includes('other'));
});

test('features land in their groups in list order, unknown ones in Other, empty groups are left out', () => {
  const g = groupFeatures(F);
  assert.deepEqual(
    g.map(x => [x.key, x.items.map(f => f.name)]),
    [
      ['setup', ['kid']],
      ['cooking', ['recipes', 'cookmode']],
      ['other', ['brandnew']],
    ],
  );
  assert.deepEqual(groupFlagNames(F, 'cooking'), ['recipes', 'cookmode']);
  assert.deepEqual(groupFlagNames(F, 'other'), ['brandnew']);
  assert.deepEqual(groupFlagNames(F, 'nope'), []);
});

test('the group box is ticked when all are on and marked half-on when some are', () => {
  const html = featureGroupsHtml(F, { isOn: n => n === 'recipes' || n === 'kid', open: new Set(['cooking']), esc });
  const box = key => html.match(new RegExp(`<input[^>]*data-fgroup="${key}"[^>]*>`))[0];
  assert.match(box('setup'), /checked/);
  assert.doesNotMatch(box('cooking'), /checked/);
  assert.match(box('cooking'), /data-some="1"/);
  assert.doesNotMatch(box('other'), /checked|data-some/);
  assert.match(html, /<details class="fgroup" data-fgkey="cooking" open>/);
  assert.match(html, /1 of 2 on/);
});

test('every feature registered in the code has a group', async () => {
  const { readdirSync, readFileSync } = await import('node:fs');
  const dir = new URL('../', import.meta.url);
  const names = readdirSync(dir)
    .filter(f => f.endsWith('.js'))
    .flatMap(f => [...readFileSync(new URL(f, dir), 'utf8').matchAll(/feature\(\s*'([a-z0-9]+)'/g)].map(m => m[1]));
  const grouped = new Set(FEATURE_GROUPS.flatMap(g => g.flags));
  assert.deepEqual(
    names.filter(n => !grouped.has(n)),
    [],
    'add new feature switches to a group in feature-groups.js (they show under "Other" until then)',
  );
});
