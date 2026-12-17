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
