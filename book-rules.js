// Home Quests: her storybook (docs/plans/B1-storybook.md). Pure rules: no DOM, no Firebase.
// Once a week the game writes a short chapter about the hero's real week from what the save already holds:
// state.days (things done per game day) and state.log (the last 300 rewards). The log is trimmed, so a chapter is
// written down (sealed) when its week ends and never changes after that. Nothing here is made up: every line
// comes from a reward that was paid. No pronouns: the hero is named, or "our hero", so it fits any hero.
import { dayAdd, weekOf } from './rules.js';
import { heroWeek } from './week-rules.js';

const num = n => (Number.isFinite(+n) ? +n : 0);
const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const say = n => (n >= 0 && n <= 10 ? WORDS[n] : n.toLocaleString());
const Say = n => (s => s[0].toUpperCase() + s.slice(1))(say(n));
const times = n => (n === 1 ? 'once' : n === 2 ? 'twice' : `${say(n)} times`);
const plural = (n, w, ws = w + 's') => `${say(n)} ${n === 1 ? w : ws}`;
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

// ---------- what the week held ----------
// One log line read for the story. places = the names of map places (a landmark activity, "Fish at Willow Ford",
// is a game thing even though it carries a profession).
export function storyOf(l, places) {
  const t = String(l?.t || '').trim(),
    prof = l?.prof || null;
  let m;
  if ((m = t.match(/^Defeated (.+?)(?: in battle)?$/))) return { k: 'fight', n: m[1] };
  if ((m = t.match(/^Discovered (.+)$/))) return { k: 'place', n: m[1] };
  if ((m = t.match(/^Story: (.+)$/))) return { k: 'story', n: m[1] };
  if ((m = t.match(/^Map quest: (.+)$/))) return { k: 'mapq', n: m[1] };
  if (/^(Arrived at |Weekly cache|Adjusted by)/.test(t)) return { k: 'skip' };
  if (prof && places && [...places].some(p => t.endsWith(` at ${p}`))) return { k: 'skip' };
  if ((m = t.match(/^Boss defeated: finished (.+)$/))) return { k: 'book', n: m[1], real: 1, ep: 'wise' };
  if ((m = t.match(/^Boss defeated: performed (.+)$/))) return { k: 'song', n: m[1], real: 1, ep: 'bard' };
  if ((m = t.match(/^Read (?:.+ )?for (\d+) minutes?$/))) return { k: 'read', min: +m[1], real: 1, ep: 'wise' };
  if ((m = t.match(/^Read (\d+) pages of /))) return { k: 'pages', n: +m[1], real: 1, ep: 'wise' };
  if ((m = t.match(/^Practised (.+) for (\d+) minutes$/))) return { k: 'practise', min: +m[2], real: 1, ep: 'bard' };
  if ((m = t.match(/^(.+) lesson: /))) return { k: 'lesson', n: m[1], real: 1, ep: 'wise' };
  if ((m = t.match(/^Cooked (.+?)(?: for the first time)?$/))) return { k: 'cook', n: m[1], real: 1, ep: 'cook' };
  if (/^Kitchen helper: /.test(t)) return { k: 'helper', real: 1, ep: 'kind' };
  if ((m = t.match(/^A thank-you from (\S+)/))) return { k: 'thanks', n: m[1], real: 1, ep: 'kind' };
  if ((m = t.match(/^Walked ([\d,]+) steps$/)))
    return { k: 'steps', n: +m[1].replace(/,/g, ''), real: 1, ep: 'strong' };
  if (/^Daily walk: /.test(t)) return { k: 'walk', real: 1, ep: 'strong' };
  if (/^Road quest: /.test(t)) return { k: 'walk', real: 1, ep: 'strong' };
  if (/: reached (Journeyman|Expert|Master)$/.test(t)) return { k: 'rank', n: t, real: 1, ep: EP_OF[prof] || 'busy' };
  if ((m = t.match(/^Boss defeated: (.+)$/))) return { k: 'boss', n: m[1], real: prof ? 1 : 0, ep: EP_OF[prof] };
  if (prof) return { k: 'quest', n: t.replace(/^Iron Path: /, ''), real: 1, ep: EP_OF[prof] || 'busy' };
  return { k: 'skip' };
}
// what a profession's quests make the hero: the week's epithet
const EP_OF = {
  iron: 'strong',
  bard: 'bard',
  tink: 'clever',
  cook: 'cook',
  hearth: 'kind',
  lore: 'wise',
  fellow: 'kind',
};
export const EPITHETS = {
  kind: 'the Kind',
  wise: 'the Wise',
  brave: 'the Brave',
  strong: 'the Strong',
  explorer: 'the Explorer',
  cook: 'the Cook',
  bard: 'the Bard',
  clever: 'the Clever',
  busy: 'the Busy',
};

// Everything a chapter needs from one week. `ws` the week's Monday, `today` the game day, dayOf(ts) a reward's
// game day, levelOf(xp) the level for a total XP. `xpNow` is the hero's XP now (state.xp): the level at the end
// of the week is worked out by taking off what was earned since.
export function weekFacts(save, ws, today, dayOf, { places, levelOf } = {}) {
  const w = heroWeek(save, ws, today, dayOf);
  const end = dayAdd(ws, 7);
  const log = (Array.isArray(save?.log) ? save.log : []).filter(l => l && Number.isFinite(+l.ts));
  const quests = {}, // real-life quests by name: { n, c, days: Set }
    fights = {},
    found = [],
    stories = [],
    mapqs = [],
    books = [],
    songs = [],
    cooked = [],
    thanks = [],
    lessons = {},
    eps = {};
  let readMin = 0,
    pages = 0,
    practise = 0,
    steps = 0,
    helper = 0,
    after = 0, // XP earned after the week ended
    weekXp = 0,
    bigFight = null,
    real = 0;
  for (const l of log) {
    const d = dayOf(+l.ts);
    if (d >= end) {
      after += num(l.xp);
      continue;
    }
    if (d < ws) continue;
    weekXp += num(l.xp);
    if (num(l.xp) < 0) continue; // an admin's correction tells no story
    const r = storyOf(l, places);
    if (r.k === 'skip') continue;
    if (r.real) real++;
    const ep = r.k === 'fight' ? 'brave' : r.k === 'place' ? 'explorer' : r.ep;
    // a fight is quick and there are many, so it counts half toward what the week was about; real life leads
    if (ep) eps[ep] = (eps[ep] || 0) + (r.k === 'fight' ? 0.5 : 1);
    if (r.k === 'fight') {
      fights[r.n] = (fights[r.n] || 0) + 1;
      if (!bigFight || num(l.xp) > bigFight.xp) bigFight = { n: r.n, xp: num(l.xp) };
    } else if (r.k === 'place') !found.includes(r.n) && found.unshift(r.n);
    else if (r.k === 'story') stories.unshift(r.n);
    else if (r.k === 'mapq') mapqs.unshift(r.n);
    else if (r.k === 'book') books.unshift(r.n);
    else if (r.k === 'song') songs.unshift(r.n);
    else if (r.k === 'cook') !cooked.includes(r.n) && cooked.unshift(r.n);
    else if (r.k === 'thanks') !thanks.includes(r.n) && thanks.unshift(r.n);
    else if (r.k === 'read') readMin += r.min;
    else if (r.k === 'pages') pages += r.n;
    else if (r.k === 'practise') practise += r.min;
    else if (r.k === 'lesson') lessons[r.n] = (lessons[r.n] || 0) + 1;
    else if (r.k === 'steps') steps += r.n;
    else if (r.k === 'helper') helper++;
    else if (r.k === 'quest' || r.k === 'walk' || r.k === 'boss') {
      const name = r.k === 'walk' ? 'a walk' : r.n;
      const q = (quests[name] ||= { n: name, c: 0, days: new Set(), walk: r.k === 'walk', boss: r.k === 'boss' });
      q.c++;
      q.days.add(d);
    }
  }
  // the days in a row: the longest run inside the week, and the run that reaches the week's last active day
  const days = save?.days || {};
  const on = d => num(days[d]) > 0;
  let best = 0,
    run = 0;
  for (let i = 0; i < 7; i++) {
    const d = dayAdd(ws, i);
    run = d <= today && on(d) ? run + 1 : 0;
    best = Math.max(best, run);
  }
  // the run still going at the end of the week (Sunday played), counted back into the weeks before
  let carry = 0;
  const sun = dayAdd(ws, 6);
  if (sun <= today) for (let d = sun; on(d) && carry < 1000; d = dayAdd(d, -1)) carry++;
  const xpNow = num(save?.xp);
  const lvEnd = levelOf ? levelOf(Math.max(0, xpNow - after)) : 0,
    lvStart = levelOf ? levelOf(Math.max(0, xpNow - after - weekXp)) : 0;
  const qs = Object.values(quests)
    .map(q => ({ n: q.n, c: q.c, days: q.days.size, walk: q.walk, boss: q.boss }))
    .sort((a, b) => b.days - a.days || b.c - a.c || (a.n < b.n ? -1 : 1));
  return {
    ws,
    active: w.active,
    done: w.done,
    stars: w.stars,
    xp: w.xp,
    week: w.week.map(x => x.st === 'on'),
    real,
    quests: qs,
    fights: Object.values(fights).reduce((a, b) => a + b, 0),
    kinds: Object.keys(fights).length,
    bigFight: bigFight?.n || '',
    found,
    stories,
    mapqs,
    books,
    songs,
    cooked,
    thanks,
    lessons: Object.entries(lessons).map(([n, c]) => ({ n, c })),
    readMin,
    pages,
    practise,
    steps,
    helper,
    best,
    carry,
    lvStart,
    lvEnd,
    ep: pickEpithet(eps),
  };
}

// the week's epithet: what it was mostly about; a tie goes to real life (kind, wise, ...) in this order
const EP_ORDER = ['kind', 'wise', 'cook', 'bard', 'clever', 'strong', 'explorer', 'brave'];
export function pickEpithet(eps) {
  let top = 'busy',
    n = 0;
  for (const k of EP_ORDER)
    if ((eps?.[k] || 0) > n) {
      top = k;
      n = eps[k];
    }
  return top;
}

// ---------- the words ----------
// A small seeded random (mulberry32 on a string hash), so a week always reads the same and two weeks differ.
export function seeded(str) {
  let h = 1779033703 ^ String(str).length;
  for (let i = 0; i < String(str).length; i++) {
    h = Math.imul(h ^ String(str).charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const TITLE_END = {
  kind: ['the Helping Hands', 'the Happy Home', 'the Big Clean-Up'],
  wise: ['the Open Book', 'the Hundred Pages', 'the Wise Owl'],
  brave: ['the Wild Monsters', 'the Mighty Battle'],
  strong: ['the Long Road', 'the Mighty Muscles'],
  explorer: ['the Unknown Road'],
  cook: ['the Busy Kitchen', 'the Tasty Treats'],
  bard: ['the Happy Song', 'the Magic Music'],
  clever: ['the Clever Build', 'the Secret Workshop'],
  busy: ['the Busy Week', 'the Big Adventure'],
};

// The chapter: { title, lines, ep, pic }. f = weekFacts(), name = the hero's name, n = its chapter number,
// seed = a string that is the same for the same hero and week.
export function writeChapter(f, name, n, seed) {
  const r = seeded(seed);
  const pick = a => a[Math.floor(r() * a.length) % a.length];
  const who = String(name || '').trim() || 'Our hero';
  const N = () => (r() < 0.25 ? 'our hero' : who);
  const Nc = () => (s => s[0].toUpperCase() + s.slice(1))(N());
  const ep = f.ep;
  const hero = `${who} ${EPITHETS[ep]}`;
  let end = pick(TITLE_END[ep]);
  if (ep === 'brave' && f.bigFight) end = `the ${f.bigFight.replace(/^(the|a|an) /i, '')}`;
  if (ep === 'explorer' && f.found[0]) end = f.found[0];
  const title = `Chapter ${n}: ${hero} and ${end}`;
  const L = [];

  // the opening: the days she showed up
  if (f.active === 7)
    L.push(
      pick([
        `${who} went on quests every day this week. All seven days!`,
        `What a week! ${who} went on quests on all seven days.`,
      ]),
    );
  else if (f.active === 1) {
    const d = DAYS[f.week.indexOf(true)] || 'one day';
    L.push(pick([`This week ${who} went on quests on ${d}.`, `On ${d}, ${who} set out on a quest.`]));
  } else
    L.push(
      pick([
        `This week ${who} went on quests on ${say(f.active)} days.`,
        `${Say(f.active)} days this week, ${who} picked up a quest and got going.`,
        `Once upon a week, ${who} went on quests on ${say(f.active)} different days.`,
      ]),
    );

  // real life first: up to three of the quests done most
  for (const q of f.quests.slice(0, 3)) {
    if (q.walk) L.push(q.c === 1 ? `${Nc()} went for a walk.` : `${Nc()} went for ${say(q.c)} walks.`);
    else if (q.boss) L.push(pick([`${Nc()} beat a big boss quest: ${q.n}!`, `Boss time! ${Nc()} finished ${q.n}.`]));
    else if (q.days === 7) L.push(`${Nc()} did “${q.n}” every single day. Seven days in a row!`);
    else if (q.days >= 3 && q.c === q.days)
      L.push(
        pick([`${Nc()} did “${q.n}” on ${say(q.days)} days.`, `“${q.n}”? Done on ${say(q.days)} different days!`]),
      );
    else if (q.c > 1)
      L.push(pick([`${Nc()} did “${q.n}” ${times(q.c)}.`, `${Nc()} took on the quest “${q.n}” ${times(q.c)}.`]));
    else L.push(pick([`${Nc()} did the quest “${q.n}”.`, `${Nc()} finished “${q.n}”.`]));
  }
  if (f.quests.length > 3) {
    const more = f.quests.slice(3).reduce((a, q) => a + q.c, 0);
    L.push(`And ${plural(more, 'more quest')} besides!`);
  }
  if (f.books.length)
    L.push(
      `${Nc()} finished a whole book: ${f.books[0]}!${f.books.length > 1 ? ` And ${plural(f.books.length - 1, 'more')} after that.` : ''}`,
    );
  if (f.readMin >= 5)
    L.push(
      pick([
        `${Nc()} read for ${plural(f.readMin, 'minute')}.`,
        `Page after page: ${who} read for ${plural(f.readMin, 'minute')}.`,
      ]),
    );
  else if (f.pages) L.push(`${Nc()} read ${plural(f.pages, 'page')}.`);
  const ls = f.lessons.reduce((a, x) => a + x.c, 0);
  if (ls) L.push(`${Nc()} did ${plural(ls, 'lesson')}${f.lessons.length === 1 ? ` in ${f.lessons[0].n}` : ''}.`);
  if (f.cooked.length)
    L.push(
      `In the kitchen, ${who} cooked ${f.cooked.slice(0, 2).join(' and ')}${f.cooked.length > 2 ? ' and more' : ''}.`,
    );
  else if (f.helper) L.push(`${Nc()} helped in the kitchen.`);
  if (f.songs.length) L.push(`${Nc()} played ${f.songs[0]} for everyone!`);
  else if (f.practise >= 5) L.push(`${Nc()} practised music for ${plural(f.practise, 'minute')}.`);
  if (f.thanks.length)
    L.push(
      `${f.thanks[0]} said thank you to ${who}${f.thanks.length > 1 ? `, and so did ${f.thanks.length > 2 ? 'others' : f.thanks[1]}` : ''}.`,
    );
  if (f.steps >= 1000) L.push(`${Nc()} walked ${f.steps.toLocaleString()} steps.`);

  // days in a row, only ever counted up (never "broken")
  if (f.carry > f.best && f.carry >= 5)
    L.push(pick([`That makes ${say(f.carry)} days in a row!`, `${Say(f.carry)} days in a row and still going!`]));
  else if (f.best >= 3 && f.best < 7) L.push(`${Say(f.best)} of those days were in a row!`);

  // the adventure
  if (f.fights) {
    const big = f.bigFight ? f.bigFight.replace(/^(the|a|an) /i, '') : '';
    const rest = f.fights - 1;
    if (f.fights === 1)
      L.push(
        pick([
          `Out on the map, ${who} beat the ${big}!`,
          `${/^[aeiou]/i.test(big) ? 'An' : 'A'} ${big} jumped out, and ${who} won the battle!`,
        ]),
      );
    else
      L.push(
        pick([
          `Out on the map, ${who} beat the ${big}${rest ? ` and ${plural(rest, 'other monster')}` : ''}!`,
          `${Nc()} won ${say(f.fights)} battles. The toughest was the ${big}.`,
        ]),
      );
  }
  if (f.found.length)
    L.push(
      f.found.length === 1
        ? `${Nc()} found a new place: ${f.found[0]}.`
        : `${Nc()} found ${say(f.found.length)} new places, like ${f.found[0]}.`,
    );
  if (f.stories.length) L.push(`${Nc()} finished a chapter of the map's story: ${f.stories[0]}.`);
  if (f.mapqs.length) L.push(`${Nc()} helped someone on the map: ${f.mapqs[0]}.`);

  // growing
  if (f.lvEnd > f.lvStart)
    L.push(
      f.lvEnd - f.lvStart === 1 ? `${Nc()} grew to level ${f.lvEnd}!` : `${Nc()} grew all the way to level ${f.lvEnd}!`,
    );
  if (f.stars)
    L.push(
      pick([
        `${Nc()} earned ${plural(f.stars, 'Star')}!`,
        `And ${plural(f.stars, 'Star')} went into the treasure chest.`,
      ]),
    );

  // the end
  L.push(
    pick([
      `What will ${who} do next week?`,
      `The end of the week. What will ${who} do next?`,
      `And that was the week. Next week, a new adventure!`,
    ]),
  );
  return { title, lines: L, ep, pic: ep };
}

// ---------- the book ----------
// A week is worth a chapter when something was done in it.
export const worthIt = f => f.active > 0 && (f.real > 0 || f.fights > 0 || f.found.length > 0 || f.done > 0);
// the weeks to seal now: every finished week from `from` (the book's first week) on, after the last chapter.
// The week still running is never sealed. Returns week Mondays, oldest first.
export function weeksToSeal(book, today) {
  const cur = weekOf(today);
  const lastWs = (book?.ch || []).reduce((a, c) => (c.ws > a ? c.ws : a), '');
  let ws = book?.from || cur;
  if (lastWs && dayAdd(lastWs, 7) > ws) ws = dayAdd(lastWs, 7);
  const out = [];
  for (let i = 0; ws < cur && i < 60; i++, ws = dayAdd(ws, 7)) out.push(ws);
  return out;
}
// when this week's chapter-so-far is shown: from Sunday (index 6), the design Josh is asked about
export const DRAFT_FROM = 6;
export const showDraft = (today, from = DRAFT_FROM) => (new Date(today + 'T12:00:00Z').getUTCDay() + 6) % 7 >= from;
