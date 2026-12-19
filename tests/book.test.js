import { test } from 'node:test';
import assert from 'node:assert/strict';
import { storyOf, pickEpithet, showDraft, weekFacts, weeksToSeal, worthIt, writeChapter } from '../book-rules.js';

// 2026-12-14 is a Monday. Rewards are stamped in UTC; a 4-hour reset moves the small hours to the day before.
const WS = '2026-12-14';
const at = (day, hour = 12) => Date.parse(`${day}T${String(hour).padStart(2, '0')}:00:00Z`);
const dayOf = ts => new Date(ts - 4 * 3600e3).toISOString().slice(0, 10);
const day = i => `2026-12-${String(14 + i).padStart(2, '0')}`;
const L = (d, t, xp, o = {}) => ({ t, xp, prof: 'prof' in o ? o.prof : 'hearth', ts: at(d, o.h), ...o });
const levelOf = xp => 1 + Math.floor(xp / 100);
const opts = { places: new Set(['Willow Ford']), levelOf };

test('log lines are read for the story', () => {
  assert.equal(storyOf({ t: 'Defeated Gray Wolf in battle', prof: null }).k, 'fight');
  assert.equal(storyOf({ t: 'Defeated Gray Wolf in battle', prof: null }).n, 'Gray Wolf');
  assert.equal(storyOf({ t: 'Discovered Willow Ford', prof: null }).k, 'place');
  assert.equal(storyOf({ t: 'Fish at Willow Ford', prof: 'cook' }, opts.places).k, 'skip');
  assert.equal(storyOf({ t: 'Arrived at Willow Ford', prof: null }).k, 'skip');
  assert.equal(storyOf({ t: 'Read Matilda for 20 minutes', prof: 'lore' }).min, 20);
  assert.equal(storyOf({ t: 'Boss defeated: finished Matilda', prof: 'lore' }).k, 'book');
  assert.equal(storyOf({ t: 'Cooked Pancakes for the first time', prof: 'cook' }).n, 'Pancakes');
  assert.equal(storyOf({ t: 'Feed the dog', prof: 'hearth' }).k, 'quest');
  assert.equal(storyOf({ t: 'Some game thing', prof: null }).k, 'skip');
});

test('a week: quests by days, fights, places, levels; the reset hour and corrections', () => {
  const log = [];
  for (let i = 0; i < 7; i++) log.push(L(day(i), 'Feed the dog', 20, { stars: 1 }));
  log.push(L(day(1), 'Make bed', 10), L(day(2), 'Make bed', 10));
  log.push(L(day(3), 'Defeated Gray Wolf in battle', 60, { prof: null }));
  log.push(L(day(3), 'Defeated Slime', 10, { prof: null }));
  log.push(L(day(4), 'Discovered Willow Ford', 30, { prof: null }));
  log.push(L(day(5), 'Adjusted by the admin', -50, { prof: null }));
  log.push(L('2026-12-21', 'Feed the dog', 20, { h: 2 })); // Monday 2am: still Sunday's game day
  log.push(L('2026-12-22', 'Feed the dog', 1000)); // after the week
  const days = {};
  for (let i = 0; i < 7; i++) days[day(i)] = 2;
  days['2026-12-12'] = days['2026-12-13'] = 1;
  const save = { days, log: log.reverse(), xp: 1500 };
  const f = weekFacts(save, WS, '2026-12-22', dayOf, opts);
  assert.equal(f.active, 7);
  assert.deepEqual(f.quests[0], { n: 'Feed the dog', c: 8, days: 7, walk: false, boss: false });
  assert.equal(f.quests[1].n, 'Make bed');
  assert.equal(f.fights, 2);
  assert.equal(f.bigFight, 'Gray Wolf');
  assert.deepEqual(f.found, ['Willow Ford']);
  assert.equal(f.best, 7);
  assert.equal(f.carry, 9);
  assert.equal(f.ep, 'kind');
  // XP now 1500, 1000 earned after: the week ended at 500 (level 6) and began at 500 - (week's XP)
  assert.equal(f.lvEnd, 6);
  assert.ok(f.lvStart < f.lvEnd);
  assert.equal(f.stars, 7);
});

test('the epithet: what the week was mostly about, real life wins a tie, fights count half', () => {
  assert.equal(pickEpithet({}), 'busy');
  assert.equal(pickEpithet({ brave: 2, wise: 1 }), 'brave');
  assert.equal(pickEpithet({ brave: 1, wise: 1 }), 'wise');
  const save = {
    days: { [day(0)]: 3 },
    log: [
      L(day(0), 'Defeated Slime', 5, { prof: null }),
      L(day(0), 'Defeated Slime', 5, { prof: null }),
      L(day(0), 'Read for 10 minutes', 5, { prof: 'lore' }),
    ],
  };
  assert.equal(weekFacts(save, WS, day(6), dayOf, opts).ep, 'wise');
});

test('a chapter: title, every-single-day line, levels, Stars; the same seed writes the same words', () => {
  const log = [];
  for (let i = 0; i < 7; i++) log.push(L(day(i), 'Feed the dog', 20, { stars: 1 }));
  log.push(L(day(3), 'Defeated Gray Wolf in battle', 60, { prof: null }));
  const days = Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map(i => [day(i), 1]));
  const f = weekFacts({ days, log, xp: 200 }, WS, '2026-12-22', dayOf, opts);
  const a = writeChapter(f, 'Mia', 4, 'mia:' + WS);
  const b = writeChapter(f, 'Mia', 4, 'mia:' + WS);
  assert.deepEqual(a, b);
  assert.match(a.title, /^Chapter 4: Mia the Kind and /);
  const text = a.lines.join(' ');
  assert.match(text, /“Feed the dog” every single day\. Seven days in a row!/);
  assert.match(text, /Gray Wolf/);
  assert.match(text, /seven Stars/);
  assert.match(text, /level 3/);
  assert.doesNotMatch(text, /\b(she|he|her|his|they)\b/i);
  // a different week reads differently somewhere (seeded picks)
  const seeds = new Set(Array.from({ length: 8 }, (_, i) => writeChapter(f, 'Mia', 4, 's' + i).lines.join('|')));
  assert.ok(seeds.size > 1);
});

test('a brave week is named for its biggest monster', () => {
  const log = [3, 3, 4, 4, 5].map(i => L(day(i), 'Defeated Gray Wolf', 50, { prof: null }));
  log.push(L(day(4), 'Defeated Slime', 5, { prof: null }));
  const f = weekFacts({ days: { [day(3)]: 2, [day(4)]: 3 }, log }, WS, day(6), dayOf, opts);
  assert.equal(f.ep, 'brave');
  assert.equal(writeChapter(f, 'Mia', 1, 'x').title, 'Chapter 1: Mia the Brave and the Gray Wolf');
});

test('an empty week or a broken save has no chapter and does not throw', () => {
  const f = weekFacts({}, WS, day(6), dayOf, opts);
  assert.equal(worthIt(f), false);
  assert.equal(worthIt(weekFacts({ days: 'x', log: [null, { t: 1 }] }, WS, day(6), dayOf)), false);
  assert.ok(writeChapter(f, '', 1, 'x').title.startsWith('Chapter 1: Our hero'));
});

test('sealing: finished weeks only, from the first week, after the last chapter, caught up', () => {
  assert.deepEqual(weeksToSeal({ ch: [], from: WS }, day(6)), []);
  assert.deepEqual(weeksToSeal({ ch: [], from: WS }, '2026-12-21'), [WS]);
  assert.deepEqual(weeksToSeal({ ch: [], from: WS }, '2027-01-05'), [WS, '2026-12-21', '2026-12-28']);
  assert.deepEqual(weeksToSeal({ ch: [{ ws: '2026-12-21' }], from: WS }, '2027-01-05'), ['2026-12-28']);
  assert.deepEqual(weeksToSeal({ ch: [{ ws: '2026-12-28' }], from: WS }, '2027-01-05'), []);
});

test('the Sunday draft shows on Sunday only', () => {
  assert.equal(showDraft('2026-12-20'), true); // Sunday
  assert.equal(showDraft('2026-12-19'), false); // Saturday
  assert.equal(showDraft('2026-12-14', 0), true); // "growing all week"
});
