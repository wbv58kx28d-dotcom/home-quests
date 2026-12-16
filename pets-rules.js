// Home Quests: pet rules (docs/PETS.md): kinds, stages, bond hearts, the starter quest, hatching.
// Pure: no DOM, no Firebase, so the tests can load it. pets.js draws and wires it into the game.

// The three first kinds. c is the placeholder colour until the Pixel Lab atlas exists.
export const KINDS = {
  dragon: {
    id: 'dragon',
    n: 'Dragon',
    baby: 'dragon egg',
    c: '#e0703a',
    names: ['Ember', 'Sparky', 'Cinder', 'Blaze'],
  },
  wolf: { id: 'wolf', n: 'Wolf', baby: 'wolf pup', c: '#8e9bb0', names: ['Shadow', 'Scout', 'Luna', 'Pepper'] },
  cat: { id: 'cat', n: 'Cat', baby: 'kitten', c: '#e2b25a', names: ['Whiskers', 'Mittens', 'Biscuit', 'Pumpkin'] },
};
export const KIND_IDS = Object.keys(KINDS);

// Growth: a pet grows when the hero's level and its bond (total hearts) both reach the mark.
// Stage 1 comes from warming up (warm hearts), not from these marks.
export const STAGES = [
  { n: 'Egg', lv: 0, bond: 0 },
  { n: 'Baby', lv: 0, bond: 0 },
  { n: 'Young', lv: 4, bond: 60 },
  { n: 'Grown', lv: 10, bond: 200 },
  { n: 'Elder', lv: 18, bond: 500 },
];
export const stageName = (pet, kind = KINDS[pet?.kind]) =>
  pet && pet.stage === 0
    ? pet.kind === 'dragon'
      ? 'Egg'
      : 'Shy ' + (kind?.baby || 'foundling')
    : STAGES[pet?.stage]?.n || '';

// Starting values; pets.js registers them with settingDefaults() so Admin can change them.
export const PET_SETTINGS = {
  petHalf: 5, // hearts a day from each half (real life, adventure)
  petWarm: 6, // hearts to hatch or coax out a new find
  petStarter: 3, // real-life quests for the starter quest
  petAwayDays: 3, // days away before the welcome-back bonus
};

export const freshPets = () => ({
  list: [],
  out: null,
  day: { d: '', real: 0, play: 0, treats: 0, star: 0 },
  miss: 0,
  starter: 0, // 0 not begun, 1 in progress, 2 done
  sq: 0, // real-life quests done toward the starter quest
  treats: 0,
  n: 0, // last pet number handed out, for ids
});

// Fill in anything an older or partial save is missing (keeps unknown fields).
export function normPets(p) {
  const f = freshPets();
  if (!p || typeof p !== 'object') return f;
  const o = { ...f, ...p };
  o.list = Array.isArray(p.list) ? p.list.filter(x => x && KINDS[x.kind]) : [];
  o.day = { ...f.day, ...(p.day || {}) };
  if (o.out && !o.list.some(x => x.id === o.out)) o.out = null;
  return o;
}

export const companion = p => (p && p.out && p.list.find(x => x.id === p.out)) || null;

// a new game day clears today's counts; bond itself never goes down
export function rollDay(p, today) {
  if (p.day.d !== today) p.day = { d: today, real: 0, play: 0, treats: 0, star: 0 };
  return p.day;
}

const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));

// Add hearts to the companion from one half ('real' or 'play'), up to that half's daily limit.
// o: {max: hearts a half a day, warm: hearts to hatch, n: hearts wanted (1), fill: fill the half (welcome back),
//     free: ignore the limit (Test lab)}
// Returns {got, pet, ready} — ready is true when this gift made a find ready to hatch.
export function addHeart(p, half, today, o = {}) {
  const pet = companion(p);
  if (!pet || (half !== 'real' && half !== 'play')) return { got: 0, pet, ready: false };
  const d = rollDay(p, today);
  const max = Math.max(0, Math.round(o.max ?? PET_SETTINGS.petHalf));
  const want = o.fill ? max : Math.max(0, Math.round(o.n ?? 1));
  const got = o.free ? want : clamp(Math.min(want, max - (d[half] || 0)), 0, want);
  if (!got) return { got: 0, pet, ready: false };
  d[half] = (d[half] || 0) + got;
  pet.bond = (pet.bond || 0) + got;
  let ready = false;
  if (pet.stage === 0) {
    const need = Math.max(1, Math.round(o.warm ?? PET_SETTINGS.petWarm));
    const was = pet.warm || 0;
    pet.warm = was + got;
    ready = was < need && pet.warm >= need;
  }
  return { got, pet, ready };
}

export const readyToHatch = (pet, warm = PET_SETTINGS.petWarm) => !!pet && pet.stage === 0 && (pet.warm || 0) >= warm;

// a found egg or foundling; becomes the companion if none is out
export function newPet(p, kind, found = {}) {
  if (!KINDS[kind]) return null;
  p.n = Math.max(+p.n || 0, p.list.length) + 1;
  const pet = {
    id: 'p' + p.n,
    kind,
    name: '',
    stage: 0,
    bond: 0,
    warm: 0,
    pal: 'base',
    pals: ['base'],
    abil: [],
    found: { at: +found.at || 0, place: String(found.place || ''), how: String(found.how || '') },
  };
  p.list.push(pet);
  if (!companion(p)) p.out = pet.id;
  return pet;
}

// a pet's name: family-only text, still kept short and plain (esc() it when drawing)
export const cleanName = s =>
  String(s ?? '')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 20);

// warming done: the find becomes a baby with a name
export function hatch(p, id, name, warm = PET_SETTINGS.petWarm) {
  const pet = p.list.find(x => x.id === id);
  if (!readyToHatch(pet, warm)) return null;
  const n = cleanName(name);
  if (!n) return null;
  pet.stage = 1;
  pet.name = n;
  return pet;
}

// The starter quest "A sound in the hedgerow": a few real-life quests, then a choice of the three kinds.
// Only while the hero has no pet yet. Returns true when this quest finished the count.
export function starterStep(p, need = PET_SETTINGS.petStarter) {
  if (p.starter === 2 || p.list.length) return false;
  const was = +p.sq || 0;
  p.sq = Math.min(need, was + 1);
  p.starter = 1;
  return was < need && p.sq >= need;
}
export const starterReady = (p, need = PET_SETTINGS.petStarter) =>
  !!p && p.starter !== 2 && !p.list.length && (+p.sq || 0) >= need;
export function pickStarter(p, kind, found = {}, need = PET_SETTINGS.petStarter) {
  if (!starterReady(p, need) || !KINDS[kind]) return null;
  const pet = newPet(p, kind, { ...found, how: 'starter' });
  p.starter = 2;
  p.out = pet.id;
  return pet;
}

// What the next stage needs and what is still missing. Growing itself comes in P2.
export function canGrow(pet, level) {
  if (!pet || pet.stage < 1 || pet.stage >= STAGES.length - 1) return { ok: false, next: null, lv: 0, bond: 0 };
  const next = STAGES[pet.stage + 1];
  const lv = Math.max(0, next.lv - (+level || 0)),
    bond = Math.max(0, next.bond - (+pet.bond || 0));
  return { ok: !lv && !bond, next, lv, bond };
}

// A real-life quest: anything that pays Stars or belongs to a profession (Iron Path, dailies, quests,
// reading). Battles, arrivals, the weekly cache and step logs come with no profession and no Stars.
export const isRealLife = ctx => !!ctx && (!!ctx.prof || (+ctx.stars || 0) > 0);

// days since the hero last earned anything, for the welcome-back bonus
export const awayLong = (last, now, days = PET_SETTINGS.petAwayDays) => !!last && now - last >= days * 864e5;
