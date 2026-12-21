// Home Quests: Quest boards, the pure parts (docs/plans/46-quest-boards.md, switch `questboards`).
// One hero's whole board as rows, whatever made each row: a tick list (routines, good-day lists), a built-in
// daily, a built-in quest, a chore from the library or a quest someone made. Every row says its quest type,
// whether it is on, what it pays by and which days it shows, so one screen can list and change them all.
import { ROUTINES, routineIds } from './routines-rules.js';
import { LIB, cleanDays, daysLabel, dueOn } from './chorelib-rules.js';
import { diffPresets, matches } from './questkit-rules.js';

export const HOUSE = 'house'; // the Household tile: what everyone shares
// the quest types a row can sit in, in the board's order and with the board's names (questtypes-rules.js TYPES)
export const BOARD_TYPES = ['daily', 'rep', 'chain'];
export const typeOf = q => (q?.type === 'daily' ? 'daily' : q?.type === 'repeat' ? 'rep' : 'chain');
// where a row comes from, for its small tag
export const SRC = { tick: 'Tick list', builtin: 'Built-in', lib: 'Library', own: 'Yours' };

// ---------- the same real-life thing in two places ----------
// Each group is one thing a hero does; its tokens are the places it can come from: `rt:` an item of a tick list,
// `b:` a built-in quest or daily, `lib:` a library chore. Two rows that are on and share a group are doubles
// (but not two tick lists: teeth belong in the morning list and the evening one).
export const SAME = [
  ['rt:teeth', 'lib:teeth-am', 'lib:teeth-pm'],
  ['rt:bed', 'lib:bed'],
  ['rt:bath', 'lib:shower'],
  ['rt:pet', 'lib:feed'],
  ['rt:table', 'lib:set'],
  ['rt:toys', 'lib:toys'],
  ['rt:basket', 'lib:hamper'],
  ['rt:tomorrow', 'rt:bag', 'lib:backpack'],
  ['rt:lights', 'rt:sleep', 'lib:bedtime'],
  ['rt:water', 'rt:water2', 'lib:water'],
  ['rt:fruit', 'lib:veg'],
  ['rt:hands', 'lib:hands'],
  ['b:d-dish', 'b:k-dish', 'lib:hand-wash', 'lib:dw-load'],
  ['b:k-room', 'lib:room'],
  ['b:k-plants', 'lib:plants'],
  ['b:k-dinner', 'lib:help-dinner'],
  ['b:k-read', 'lib:read15'],
  ['b:k-laundry', 'lib:l-away'],
  ['b:k-lunch', 'lib:lunches'],
];
const GROUP = {};
SAME.forEach((g, i) => g.forEach(t => (GROUP[t] = i)));
const norm = s =>
  String(s || '')
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
const LIB_BY_NAME = Object.fromEntries(LIB.map(e => [norm(e.n), e.id]));
// the tokens of a custom quest: the library chore it was added from, or one with the same name
const ownTokens = q => {
  const id = q.lib || LIB_BY_NAME[norm(q.n)];
  return id ? ['lib:' + id] : [];
};
// ---------- a double pays its Stars once (docs/plans/49-star-cap.md) ----------
// The tokens a quest or a daily stands for. q: {id} for a built-in one, the quest document for a custom one.
const starTokens = q => (GROUP['b:' + q?.id] !== undefined ? ['b:' + q.id] : q ? ownTokens(q) : []);
// brushing in the morning and at bedtime are two real things: a list for the other end of the day is no double
const OTHER_END = { 'lib:teeth-am': 'evening', 'lib:teeth-pm': 'morning' };
// Why this quest pays no Stars now, or '': another place already pays them for the same real thing.
//   lists: this hero's tick lists that pay Stars [{k, n, routine: [[item, ...]]}]. The list always wins, whichever
//          is done first, so what a row says it pays doesn't change through the day.
//   marks: what paid today, state.daily.same (starMark). Two different library chores of one group are both real
//          (loading the dishwasher and washing up by hand), so only a built-in one or a copy counts.
// The XP is never touched.
export function starDouble(q, lists, marks) {
  for (const tok of starTokens(q)) {
    const g = GROUP[tok];
    if (g !== undefined) {
      const l = (lists || []).find(
        r => r.k !== OTHER_END[tok] && (r.routine || []).some(i => GROUP['rt:' + i[0]] === g),
      );
      if (l) return `with your ${l.n}`;
    }
    for (const m of marks || []) {
      const [t, id] = String(m).split('|');
      if (id === String(q.id)) continue;
      if (t === tok || (g !== undefined && GROUP[t] === g && !(t.startsWith('lib:') && tok.startsWith('lib:'))))
        return 'already earned today';
    }
  }
  return '';
}
// the mark a quest leaves when it pays its Stars: 'token|quest id', or '' when nothing doubles it
export const starMark = q => (starTokens(q)[0] ? `${starTokens(q)[0]}|${q.id}` : '');
// For the rows that are on: {row key: name of the other row it doubles}. A tick list is named with the item
// ("Brush your teeth" in Morning routine).
export function doubles(rows) {
  const seen = {}; // group -> first row and the words for it
  const out = {};
  for (const r of rows || []) {
    if (!r.on) continue;
    for (const [tok, words] of r.tokens || []) {
      const g = GROUP[tok];
      if (g === undefined) continue;
      const first = seen[g];
      if (!first) seen[g] = { key: r.key, words, tick: r.kind === 'tick' };
      // two tick lists may share an item on purpose (teeth in the morning and at night)
      else if (first.key !== r.key && !(first.tick && r.kind === 'tick')) {
        out[r.key] ??= first.words;
        out[first.key] ??= words;
      }
    }
  }
  return out;
}

// ---------- one hero's board ----------
// boardRows(hero, ctx) -> [{key, kind, type, id, n, prof, min, days, src, on, starKey, note, tokens, ...}]
//   hero: a hero id, or HOUSE for what everyone shares
//   ctx: { chars, quests (every custom quest document, retired ones too), hidden (settings.hideStarters),
//          flag(name), starter, kidStarter, daily (data.js STARTER / KID_STARTER / DAILY), meUid, ownCid }
// kind says how a row is switched: 'tick' (the hero's own list, chars/<id>.routines), 'bdaily' (off per hero,
// chars/<id>.dailyOff), 'builtin' (hidden for everyone, settings.hideStarters), 'own' (retired or restored).
export function boardRows(hero, ctx) {
  const { chars = {}, quests = [], hidden = [], flag = () => false } = ctx || {};
  const house = hero === HOUSE;
  const c = house ? null : chars[hero];
  if (!house && !c) return [];
  const kid = !!c?.kid;
  const rows = [];
  const shown = id => !hidden.includes(id);
  if (!house) {
    for (const r of ROUTINES) {
      if (!flag(r.flag)) continue;
      const ids = routineIds(c, r.k);
      // a list with no starter for this kind of hero stays out of the way until it is switched on from Add
      // (a list the family made is always shown, so it can be filled for this hero)
      if (!ids.length && !(kid ? r.kid : r.grown) && !r.custom) continue;
      rows.push({
        key: 'tick:' + r.k,
        kind: 'tick',
        type: 'daily',
        id: r.id,
        k: r.k,
        custom: !!r.custom,
        n: r.n,
        prof: r.prof || 'hearth',
        min: r.min,
        src: 'tick',
        on: ids.length > 0,
        items: ids,
        starKey: r.id,
        tokens: ids.map(i => ['rt:' + i, r.n]),
      });
    }
    const off = [].concat(c.dailyOff || []);
    const kidDish = kid && shown('k-dish') && (ctx.kidStarter || []).some(q => q.id === 'k-dish');
    const dailies = [
      ...(ctx.daily || []).filter(d => (!d.walk || c.iron) && !(d.id === 'd-dish' && kidDish)),
      { id: 'd-road', n: 'Road quest', prof: 'iron', min: 20, road: 1 },
    ];
    for (const d of dailies)
      rows.push({
        key: 'bdaily:' + d.id,
        kind: 'bdaily',
        type: 'daily',
        id: d.id,
        n: d.n,
        prof: d.prof,
        min: d.min,
        src: 'builtin',
        on: !off.includes(d.id),
        starKey: d.id,
        note: d.road ? 'only while travelling on the map' : '',
        tokens: [['b:' + d.id, d.n]],
      });
  }
  // built-in quests: a kid's hero has the kid list, a grown-up's the household repeatables and the offers
  const built = house
    ? (ctx.starter || []).filter(q => q.type === 'repeat')
    : kid
      ? ctx.kidStarter || []
      : ctx.starter || [];
  for (const q of built) {
    const rep = q.type === 'repeat';
    rows.push({
      key: 'builtin:' + q.id,
      kind: 'builtin',
      type: typeOf(q),
      id: q.id,
      n: q.n,
      prof: q.prof,
      min: q.steps?.[0]?.min,
      steps: q.steps?.length || 1,
      src: 'builtin',
      on: shown(q.id),
      starKey: q.id,
      note: kid ? '' : rep ? 'household' : (c?.state?.accepted || []).includes(q.id) ? 'accepted' : 'offer',
      everyone: kid ? 'every kid' : 'everyone',
      tokens: [['b:' + q.id, q.n]],
    });
  }
  for (const q of quests) {
    if (!q || q.bad) continue;
    const mine =
      q.scope === 'house' ||
      (!house &&
        ((q.scope === 'me' && (q.cid ? q.cid === hero : q.uid === ctx.meUid && hero === ctx.ownCid)) ||
          q.scope === 'offer'));
    if (!mine) continue;
    rows.push({
      key: 'own:' + q.id,
      kind: 'own',
      type: typeOf(q),
      id: q.id,
      n: q.n,
      prof: q.prof,
      min: q.steps?.[0]?.min,
      steps: q.steps?.length || 1,
      days: cleanDays(q.days),
      src: q.lib ? 'lib' : 'own',
      on: !q.gone,
      starKey: q.id,
      note:
        q.scope === 'house'
          ? 'household'
          : q.scope === 'offer'
            ? (c?.state?.accepted || []).includes(q.id)
              ? 'accepted'
              : 'offer'
            : '',
      at: +q.at || 0,
      tokens: ownTokens(q).map(t => [t, q.n]),
    });
  }
  return rows;
}
// what a row says under its name: "15 min · Mon, Thu · household"
export function rowMeta(r, itemWords = {}) {
  const bits = [];
  if (r.kind === 'tick')
    bits.push(
      r.items.length
        ? `${r.items.length} tick${r.items.length === 1 ? '' : 's'}: ${r.items.map(i => itemWords[i] || i).join(', ')}`
        : 'nothing ticked',
    );
  else if (r.type === 'chain' && r.steps > 1) bits.push(`${r.steps} steps`);
  else if (r.min) bits.push(`${r.min} min`);
  if (r.days?.length) bits.push(daysLabel(r.days));
  if (r.note) bits.push(r.note);
  return bits.filter(Boolean).join(' · ');
}
// the rows for one view: wd = a weekday (0 Sunday .. 6 Saturday) keeps what is on and shows that day; null = all
export const forDay = (rows, wd) =>
  wd === null || wd === undefined ? rows : rows.filter(r => r.on && dueOn({ days: r.days }, wd));
// grouped for the screen: [{type, rows, on}] in the board's order; repeatables by skill (as the board does)
export function byType(rows) {
  return BOARD_TYPES.map(type => {
    const l = rows.filter(r => r.type === type);
    return { type, rows: l, on: l.filter(r => r.on).length };
  });
}
export function bySkill(rows) {
  const out = [];
  for (const r of rows) {
    let g = out.find(x => x.prof === r.prof);
    if (!g) out.push((g = { prof: r.prof, rows: [] }));
    g.rows.push(r);
  }
  return out;
}
// the line under the day chips: how many are on, and the Stars if each daily and repeatable is done once
// (a chain pays per step, an offer nobody accepted pays nothing: both are left out of the Stars)
export function boardSum(rows, starsOf) {
  const on = rows.filter(r => r.on);
  return {
    n: on.length,
    stars: on.filter(r => r.type !== 'chain').reduce((s, r) => s + (+starsOf(r.starKey) || 0), 0),
  };
}

// ---------- the Add catalogue ----------
// One list to add from: the library's categories, narrowed by a search and a quest type. Each entry carries
// `on` (the hero's rows already made from it) and `same` (words for a row that is the same thing under
// another name, like an item of her Evening routine), so nothing is added twice by accident.
export function catalogue(view, rows, { type = '' } = {}) {
  const onRows = (rows || []).filter(r => r.on);
  const mark = e => {
    const tok = 'lib:' + e.id;
    const made = onRows.find(r => (r.tokens || []).some(([t]) => t === tok));
    let same = '';
    if (!made && GROUP[tok] !== undefined)
      for (const r of onRows) {
        const hit = (r.tokens || []).find(([t]) => GROUP[t] === GROUP[tok]);
        if (hit) {
          same = r.kind === 'tick' ? `In ${r.n}` : `Same as "${r.n}"`;
          break;
        }
      }
    return { ...e, on: made ? made.key : '', same };
  };
  const keep = e => !type || (type === 'daily' ? e.type === 'daily' : e.type !== 'daily');
  const fav = view.fav.filter(keep).map(mark);
  const cats = view.cats.map(c => ({ ...c, items: c.items.filter(keep).map(mark) })).filter(c => c.items.length);
  return { fav, cats };
}
// built-ins and tick lists that are off for this hero and match the search: shown first in the catalogue,
// so switching one back on is found in the same place as adding a new one
export const offRows = (rows, query = '') => (rows || []).filter(r => !r.on && (!query || matches(r.n, query)));

// ---------- a quest of your own, from the small form ----------
// {n, how: 'daily'|'repeat'|'once', min, days, prof} -> the quest fields (one step, easy for who it's for)
export function ownDraft({ n, how = 'repeat', min = 15, days = [], prof = 'hearth' } = {}, skill) {
  const name = String(n || '')
    .trim()
    .slice(0, 120);
  if (!name) return null;
  const type = ['daily', 'repeat', 'once'].includes(how) ? how : 'repeat';
  const m = Math.max(5, Math.min(240, Math.round(+min) || 15));
  const d = type === 'once' ? [] : cleanDays(days);
  return {
    n: name,
    prof,
    type,
    ...(d.length ? { days: d } : {}),
    steps: [{ n: name, min: m, diff: diffPresets(skill).easy, boss: false }],
  };
}
// switching a tick list on or off for a hero: off is an empty list, on is the starter list for that kind of
// hero (or the first three of the catalogue when it has none). Returns the hero's whole `routines` to save.
export function tickSwitch(char, k, on) {
  const next = {};
  for (const r of ROUTINES) next[r.k] = routineIds(char, r.k);
  const r = ROUTINES.find(x => x.k === k);
  if (!r) return next;
  next[k] = on ? [...((char?.kid ? r.kid : r.grown) || r.items.slice(0, 3))] : [];
  return next;
}
// the list of built-in dailies a hero has switched off, with one id added or taken away
export function dailyOffNext(char, id, on) {
  const off = new Set([].concat(char?.dailyOff || []));
  if (on) off.delete(id);
  else off.add(id);
  return [...off];
}
