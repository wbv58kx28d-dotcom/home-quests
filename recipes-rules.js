// Home Quests: the family recipe book (wave 3, docs/plans/08e-recipe-book.md). Pure rules: no DOM, no Firebase.
// A recipe is a real dish with a fantasy name. Cooking it is a Cooking quest: minutes = prep + cook, skill-up by
// its difficulty. Game materials are never needed to cook real food.

export const DISH_PICS = {
  breakfast: 'Breakfast',
  soup: 'Soup',
  pasta: 'Pasta',
  dinner: 'Dinner',
  sandwich: 'Sandwich',
  salad: 'Salad',
  bake: 'Baking',
  dessert: 'Dessert',
};
export const SIGNATURE_AT = 5; // cooks of one dish for the "Signature dish" mark
export const FIRST_COOK_XP = 40; // once per recipe per hero, like discovering a place

const line = (s, max) =>
  String(s ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
const clamp = (n, lo, hi, d) =>
  Number.isFinite(+n) && n !== '' && n != null ? Math.min(hi, Math.max(lo, Math.round(+n))) : d;

// Steps typed one per line. A line that starts with * is one a child helper can do (wash, measure, stir).
export function parseSteps(text) {
  return String(text || '')
    .split('\n')
    .map(l => l.trim())
    .filter(Boolean)
    .slice(0, 20)
    .map(l => {
      const kid = /^[*•]/.test(l);
      return { t: line(l.replace(/^[*•\-\d.)\s]+/, ''), 160), ...(kid ? { kid: true } : {}) };
    })
    .filter(s => s.t);
}
export const parseIngs = text =>
  String(text || '')
    .split('\n')
    .map(l => line(l.replace(/^[-•*\s]+/, ''), 80))
    .filter(Boolean)
    .slice(0, 30);

// A recipe from the form, tidied, or {error}. o = {n, fn, blurb, pic, prep, cook, diff, ings (text), steps (text)}.
export function recipeFrom(o) {
  const n = line(o?.n, 80);
  if (n.length < 2) return { error: 'Give the dish its real name first' };
  const steps = parseSteps(o?.steps);
  if (!steps.length) return { error: 'Add at least one step' };
  return {
    recipe: {
      n,
      fn: line(o?.fn, 80),
      blurb: line(o?.blurb, 200),
      pic: DISH_PICS[o?.pic] ? o.pic : 'dinner',
      prep: clamp(o?.prep, 0, 240, 10),
      cook: clamp(o?.cook, 0, 480, 20),
      diff: clamp(o?.diff, 1, 100, 10),
      ings: parseIngs(o?.ings),
      steps,
    },
  };
}
// a recipe document from Firestore (or a built-in) is usable
export const recipeOk = r =>
  !!r && typeof r.n === 'string' && r.n.length > 0 && Array.isArray(r.steps) && r.steps.length > 0 && !r.gone;
// minutes on the quest: prep + cook, at least 5 and at most 240 (the quest dialog's range)
export const recipeMin = r => Math.min(240, Math.max(5, (+r?.prep || 0) + (+r?.cook || 0)));
export const kidCanHelp = r => (r?.steps || []).some(s => s.kid);

// After cooking: count it. Returns {first, count, signature} (signature: this cook reached the mark).
export function cookDone(cooked, id) {
  const before = Math.max(0, Math.floor(+cooked[id] || 0));
  cooked[id] = before + 1;
  return { first: before === 0, count: before + 1, signature: before + 1 === SIGNATURE_AT };
}

// Three examples so the book isn't empty. Shown until the family has three recipes of its own.
export const EXAMPLES = [
  {
    id: 'x-pancakes',
    n: 'Pancakes',
    fn: 'Griddle Cakes of Hearthstead',
    blurb: 'Stacked high at the inn on market mornings. Travellers say the third one is always the best.',
    pic: 'breakfast',
    prep: 10,
    cook: 15,
    diff: 8,
    ings: [
      '1 cup flour',
      '1 tablespoon sugar',
      '2 teaspoons baking powder',
      '1 egg',
      '1 cup milk',
      'Butter for the pan',
    ],
    steps: [
      { t: 'Measure the flour, sugar and baking powder into a bowl', kid: true },
      { t: 'Crack in the egg and pour in the milk', kid: true },
      { t: 'Whisk until smooth', kid: true },
      { t: 'Heat a pan and melt a little butter' },
      { t: 'Cook each pancake until bubbles show, then flip' },
      { t: 'Set the table and pick the toppings', kid: true },
    ],
  },
  {
    id: 'x-soup',
    n: 'Tomato soup',
    fn: 'Ember Rift Red',
    blurb: 'The colour of the Rift at dusk, and nearly as warming.',
    pic: 'soup',
    prep: 10,
    cook: 25,
    diff: 12,
    ings: ['1 onion', '2 cans of chopped tomatoes', '2 cups of stock', 'A splash of cream', 'Bread rolls'],
    steps: [
      { t: 'Chop the onion' },
      { t: 'Soften the onion in a pot with a little oil' },
      { t: 'Open the cans and pour in the tomatoes and stock', kid: true },
      { t: 'Simmer for 20 minutes' },
      { t: 'Blend until smooth' },
      { t: 'Swirl in the cream and hand out the rolls', kid: true },
    ],
  },
  {
    id: 'x-sandwich',
    n: 'Build-your-own sandwiches',
    fn: "Traveller's Stack",
    blurb: 'What every adventurer packs for the road to Bramble Crossing.',
    pic: 'sandwich',
    prep: 15,
    cook: 0,
    diff: 4,
    ings: ['Bread', 'Butter', 'Cheese or ham', 'Lettuce and tomato', 'Anything else you like'],
    steps: [
      { t: 'Wash the lettuce and tomato', kid: true },
      { t: 'Slice the tomato' },
      { t: 'Butter the bread', kid: true },
      { t: 'Stack your fillings', kid: true },
      { t: 'Cut the sandwiches in two' },
    ],
  },
];
// the book: the family's own recipes, plus the examples while there are fewer than three of them
export function bookOf(own) {
  const mine = (own || []).filter(recipeOk);
  return mine.length >= 3 ? mine : [...mine, ...EXAMPLES.map(r => ({ ...r, example: true }))];
}

// ---- Cook mode and the shopping list (docs/plans/L2-cook-mode.md) ----
// A step that names a time gets a timer: "Simmer for 20 minutes" is 1200 seconds, "1 hour 30 minutes" 5400,
// "8 to 10 minutes" the lower end (check early). 0 when the step names no time. At most four hours.
export function stepSeconds(text) {
  const s = String(text || '').toLowerCase();
  const U = [
    ['h', /(\d+(?:\.\d+)?)(?:\s*(?:-|–|to)\s*\d+(?:\.\d+)?)?\s*(?:hours?|hrs?)\b/, 3600],
    ['m', /(\d+(?:\.\d+)?)(?:\s*(?:-|–|to)\s*\d+(?:\.\d+)?)?\s*(?:minutes?|mins?)\b/, 60],
    ['s', /(\d+(?:\.\d+)?)(?:\s*(?:-|–|to)\s*\d+(?:\.\d+)?)?\s*(?:seconds?|secs?)\b/, 1],
  ];
  let t = 0;
  for (const [, re, mul] of U) {
    const m = s.match(re);
    if (m) t += +m[1] * mul;
  }
  return Math.min(4 * 3600, Math.round(t));
}
// 75 -> '1:15', 3700 -> '1:01:40'
export function clock(sec) {
  const s = Math.max(0, Math.ceil(+sec || 0)),
    h = Math.floor(s / 3600),
    m = Math.floor((s % 3600) / 60),
    p = n => String(n).padStart(2, '0');
  return h ? `${h}:${p(m)}:${p(s % 60)}` : `${m}:${p(s % 60)}`;
}
// '20 min', '1 h 30 min', '45 sec': the words on the timer button
export function timeWords(sec) {
  const s = Math.max(0, Math.round(+sec || 0)),
    h = Math.floor(s / 3600),
    m = Math.floor((s % 3600) / 60);
  if (s < 60) return `${s} sec`;
  return [h ? `${h} h` : '', m ? `${m} min` : ''].filter(Boolean).join(' ');
}

const FRAC = { '½': 0.5, '¼': 0.25, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3, '⅛': 0.125 };
// units the list can add up, by every way they are typed; the value is [one, many] as written back
const UNITS = (() => {
  const out = {};
  const add = (one, many, ...also) => [one, many, ...also].forEach(k => (out[k] = [one, many]));
  add('cup', 'cups');
  add('tablespoon', 'tablespoons', 'tbsp', 'tbsps', 'tbs');
  add('teaspoon', 'teaspoons', 'tsp', 'tsps');
  add('can', 'cans', 'tin', 'tins');
  add('g', 'g', 'gram', 'grams');
  add('kg', 'kg', 'kilo', 'kilos');
  add('ml', 'ml');
  add('l', 'l', 'litre', 'litres', 'liter', 'liters');
  add('oz', 'oz', 'ounce', 'ounces');
  add('lb', 'lb', 'lbs', 'pound', 'pounds');
  add('pinch', 'pinches');
  add('clove', 'cloves');
  add('slice', 'slices');
  add('stick', 'sticks');
  add('bunch', 'bunches');
  add('jar', 'jars');
  add('pack', 'packs', 'packet', 'packets', 'package', 'packages');
  add('bag', 'bags');
  add('bottle', 'bottles');
  add('box', 'boxes');
  return out;
})();
// One ingredient line: {q: amount or 0, u: unit ('' for none), n: the thing}. "1 1/2 cups of flour" ->
// {q: 1.5, u: 'cup', n: 'flour'}; "Butter for the pan" -> {q: 0, u: '', n: 'Butter for the pan'}.
export function parseIng(text) {
  let s = String(text || '')
    .replace(/\s+/g, ' ')
    .trim();
  let q = 0;
  const m = s.match(/^(\d+(?:\.\d+)?)?\s*(?:(\d+)\s*\/\s*(\d+)|([½¼¾⅓⅔⅛]))?\s*/);
  if (m && m[0].trim()) {
    const whole = m[1] ? +m[1] : 0;
    // "1/2" reads as whole=1 then nothing: catch the plain fraction first
    const fr = s.match(/^(\d+)\s*\/\s*(\d+)\s*/);
    if (fr && +fr[2]) {
      q = +fr[1] / +fr[2];
      s = s.slice(fr[0].length);
    } else {
      q = whole + (m[2] && +m[3] ? +m[2] / +m[3] : m[4] ? FRAC[m[4]] : 0);
      s = s.slice(m[0].length);
    }
  }
  let u = '';
  if (q) {
    const w = s.match(/^([a-zA-Z]+)\.?\s+(?:of\s+)?(.+)$/);
    if (w && UNITS[w[1].toLowerCase()]) {
      u = UNITS[w[1].toLowerCase()][0];
      s = w[2];
    }
  }
  return { q: Number.isFinite(q) ? q : 0, u, n: s.trim() };
}
// 0.5 -> '½', 1.5 -> '1 ½', 2 -> '2', 0.4 -> '0.4'
export function amount(q) {
  const whole = Math.floor(q + 1e-9),
    rest = q - whole;
  const f = Object.entries(FRAC).find(([, v]) => Math.abs(v - rest) < 0.02);
  if (rest < 0.02) return String(whole);
  if (f) return `${whole ? whole + ' ' : ''}${f[0]}`;
  return String(Math.round(q * 100) / 100);
}
// the name two lines must share to be added up: case, a trailing "s" and "es" don't matter
const nameKey = n =>
  n
    .toLowerCase()
    .replace(/[.,;]+$/, '')
    .replace(/(oes|s)$/, m => (m === 'oes' ? 'o' : ''));
const manyOf = n => (/\s/.test(n) || /s$/i.test(n) ? n : /(tomato|potato)$/i.test(n) ? n + 'es' : n + 's');
// The shopping list for the picked recipes: [{key, text, from: [dish names]}], sorted by the thing's name.
// Same thing and same unit add up; a line with no amount is listed once; every line knows its dishes.
export function shopList(recipes) {
  const items = new Map();
  for (const r of recipes || []) {
    for (const line of r?.ings || []) {
      const p = parseIng(line);
      if (!p.n) continue;
      const key = `${p.q ? p.u || '#' : '-'}|${nameKey(p.n)}`;
      const it = items.get(key) || { key, q: 0, u: p.u, n: p.n, many: false, from: [] };
      it.q += p.q;
      // keep the plural spelling if anyone typed one ("2 onions" + "1 onion" = "3 onions")
      if (/s$/i.test(p.n) && !/s$/i.test(it.n)) it.n = p.n;
      if (!it.from.includes(r.n)) it.from.push(r.n);
      items.set(key, it);
    }
  }
  return [...items.values()]
    .sort((a, b) => nameKey(a.n).localeCompare(nameKey(b.n)) || a.key.localeCompare(b.key))
    .map(it => {
      const unit = it.u ? UNITS[it.u][it.q > 1 ? 1 : 0] + ' ' : '';
      const name = it.q > 1 && !it.u ? manyOf(it.n) : it.n;
      return { key: it.key, text: it.q ? `${amount(it.q)} ${unit}${name}` : it.n, from: it.from };
    });
}
// the list as plain text, to copy or share; `got` is the set of keys already ticked off (left out)
export const shopText = (items, got = []) =>
  ['Shopping list', ...(items || []).filter(i => !got.includes(i.key)).map(i => `- ${i.text}`)].join('\n');

// ---- The kitchen helper's own reward (docs/plans/L3-recipe-helper.md) ----
export const HELP_DAYS = 30; // a helper note is good for this long
// The helper's part of a recipe: the chef's-hat steps for a kid's hero; the oven-glove steps for a grown-up
// helping a kid who leads; the hat steps when one grown-up helps another. Her minutes are the recipe's minutes
// times her share of the steps: at least 5, and at least one step's worth, since she did join.
export function helperShare(r, { cookKid, helperKid } = {}) {
  const steps = Array.isArray(r?.steps) ? r.steps : [];
  if (!steps.length) return { n: 0, min: 0 };
  const hat = !!helperKid || !cookKid;
  const n = steps.filter(s => !!s?.kid === hat).length;
  const all = recipeMin(r);
  return { n, min: Math.min(all, Math.max(5, Math.round((all * Math.max(1, n)) / steps.length))) };
}
// the note the cook's game writes for the helper's hero (the caller adds uid)
export function helpNote(r, { from, by, to, cookKid, helperKid, ts }) {
  return {
    from,
    by: line(by, 40),
    to,
    rid: String(r.id || ''),
    n: line(r.n, 80),
    min: helperShare(r, { cookKid, helperKid }).min,
    diff: Math.max(1, Math.round((+r.diff || 1) / 3)), // a third of the recipe's difficulty (roadmap 5.4)
    ts,
  };
}
// what a note pays, with its numbers clamped (a note is another device's word)
export function helpReward(h) {
  const min = clamp(h?.min, 5, 240, 5);
  return { min, xp: min * 2, diff: clamp(h?.diff, 1, 100, 1) };
}
// Stars need a grown-up in the kitchen, as the cook or as the helper
export const helpStars = (base, { cookKid, helperKid }) => (cookKid && helperKid ? 0 : Math.max(0, +base || 0));
// The notes a hero is still owed: for her, not from herself, not paid yet, not too old. Oldest first, five at most.
export function helpsDue(notes, { to, done, now }) {
  const paid = new Set(done || []);
  return (notes || [])
    .filter(
      h =>
        h &&
        !h.k && // a quest done together (together-rules.js) shares the collection
        h.id &&
        h.to === to &&
        h.from !== to &&
        !paid.has(h.id) &&
        Number.isFinite(+h.ts) &&
        now - h.ts < HELP_DAYS * 864e5 &&
        h.ts < now + 864e5,
    )
    .sort((a, b) => a.ts - b.ts)
    .slice(0, 5);
}
