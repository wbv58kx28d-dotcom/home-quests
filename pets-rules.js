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
  petAwayDays: 3, // days away before the welcome-back bonus
  petRecolour: 50, // gold to change colours later (picking at the moment of growing is free)
  // P3, the stable: finds from the world (percent chance per eligible event) and the bad-luck guard
  petFindDiscover: 25, // discovering a new place
  petFindCache: 15, // opening the weekly cache
  petFindBoss: 10, // a boss step: the end of a quest chain, finishing a book
  petFindBattle: 3, // winning a battle
  petGuard: 10, // the Nth eligible event since the last find always pays out
  petSlots: 6, // pets the stable holds
  petLetGo: 3, // treats for letting a pet go
  petTreatDay: 2, // treats a pet can eat a day (1 heart each, outside the daily limits)
  petAbilSwap: 150, // gold to swap one ability for a fresh pick at the Stable
  petStarCap: 1, // bonus Stars a day from pets' abilities, all pets together (Admin switch petStars turns them off)
  // P6, family
  petPlaydate: 1, // playdate hearts a day (outside the daily limits); 0 turns playdates off
  petCookTreat: 1, // treats a day from cooking a real recipe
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
  wait: null, // a find waiting for room in a full stable: {kind, found}
  rel: [], // a kid's let-go requests already settled (asks ids)
  gifts: [], // finds given to a family member and not picked up yet: {id, to, kind, found, at} (P6)
  got: [], // ids of gifts this hero has picked up, so the giver's save can drop them
});

// Fill in anything an older or partial save is missing (keeps unknown fields).
export function normPets(p) {
  const f = freshPets();
  if (!p || typeof p !== 'object') return f;
  const o = { ...f, ...p };
  o.list = Array.isArray(p.list) ? p.list.filter(x => x && KINDS[x.kind]) : [];
  o.day = { ...f.day, ...(p.day || {}) };
  o.rel = Array.isArray(p.rel) ? p.rel.slice(-50) : [];
  o.gifts = Array.isArray(p.gifts) ? p.gifts.filter(g => g && g.id && g.to && KINDS[g.kind]) : [];
  o.got = Array.isArray(p.got) ? p.got.map(String).slice(-50) : [];
  if (o.wait && !KINDS[o.wait.kind]) o.wait = null;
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
  // a find from a region arrives with that region's palette unlocked (the only way to get it)
  const r = String(found.r || '');
  if (REGION_PALS[r]) {
    pet.found.r = r;
    pet.pals.push(r);
  }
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

// The starter quest "A sound in the hedgerow": a three-step introduction that teaches how the game plays
// (Josh, 2026-12-16), then a choice of the three kinds. Only while the hero has no pet yet.
// 1. real: a real-life quest (Stars, AP). 2. map: a trip on the map (roads cost AP). 3. play: a mini-game to coax
// the find out (the same games fight monsters). p.sq counts the steps done.
export const INTRO = [
  { id: 'real', n: 'Do a real-life quest' },
  { id: 'map', n: 'Travel on the map' },
  { id: 'play', n: 'Play a game to coax it out' },
];
export const introStep = p => (!p || p.starter === 2 || p.list.length ? null : INTRO[+p.sq || 0] || null);
// One thing done: counts only when it is the step the intro is on. Returns true when it moved the intro on.
export function starterStep(p, kind) {
  const st = introStep(p);
  if (!st || st.id !== kind) return false;
  p.sq = (+p.sq || 0) + 1;
  p.starter = 1;
  return true;
}
export const starterReady = (p, need = INTRO.length) =>
  !!p && p.starter !== 2 && !p.list.length && (+p.sq || 0) >= need;
export function pickStarter(p, kind, found = {}, need = INTRO.length) {
  if (!starterReady(p, need) || !KINDS[kind]) return null;
  const pet = newPet(p, kind, { ...found, how: 'starter' });
  p.starter = 2;
  p.out = pet.id;
  return pet;
}

// What the next stage needs and what is still missing.
export function canGrow(pet, level) {
  if (!pet || pet.stage < 1 || pet.stage >= STAGES.length - 1) return { ok: false, next: null, lv: 0, bond: 0 };
  const next = STAGES[pet.stage + 1];
  const lv = Math.max(0, next.lv - (+level || 0)),
    bond = Math.max(0, next.bond - (+pet.bond || 0));
  return { ok: !lv && !bond, next, lv, bond };
}

// ---------- colours ----------
// A palette is three colours for the art's mask zones: [body, second, accent] (docs/PETS.md "Colours").
// 'base' is the art as drawn. Young unlocks 4, Grown 4 more, Elder 2 more. Data only: no extra art.
const pal = (id, n, c) => ({ id, n, c });
export const PALETTES = {
  dragon: {
    2: [
      pal('ember', 'Ember', ['#c8401e', '#f2c890', '#3a3a3a']),
      pal('moss', 'Moss', ['#4f8a3c', '#e4e0a8', '#c07a2a']),
      pal('sky', 'Sky', ['#4a86d0', '#eef2f8', '#e0b040']),
      pal('sand', 'Sand', ['#c8a060', '#f4e6c4', '#8a5a3a']),
    ],
    3: [
      pal('storm', 'Storm', ['#5a6478', '#c8d0dc', '#f0d050']),
      pal('rose', 'Rose', ['#d06a8a', '#f8dce4', '#8a4ab0']),
      pal('frost', 'Frost', ['#9ccfe6', '#ffffff', '#4a7ad0']),
      pal('shadow', 'Shadow', ['#34303e', '#8a8496', '#c03a3a']),
    ],
    4: [
      pal('gold', 'Gold', ['#d8a830', '#fff0c0', '#c04a2a']),
      pal('starlight', 'Starlight', ['#3a3a8a', '#c8c8f0', '#f0e070']),
    ],
  },
  wolf: {
    2: [
      pal('grey', 'Grey', ['#8a8e96', '#e8e8ec', '#3a7ac0']),
      pal('timber', 'Timber', ['#7a5a3c', '#d8c4a4', '#c04040']),
      pal('snow', 'Snow', ['#e2e8ee', '#ffffff', '#5a9ad0']),
      pal('russet', 'Russet', ['#b0502c', '#f0dcc0', '#3a8a5a']),
    ],
    3: [
      pal('midnight', 'Midnight', ['#2c2c3a', '#8a8a9a', '#e0b040']),
      pal('silver', 'Silver', ['#b8bcc8', '#f4f4f8', '#6a4ab0']),
      pal('sandstorm', 'Sandstorm', ['#c8a46c', '#f4e8d0', '#c0603a']),
      pal('ember', 'Ember', ['#c84a2a', '#f8d8a0', '#303030']),
    ],
    4: [
      pal('moonlit', 'Moonlit', ['#4a5a8a', '#dce4f4', '#a8e0f0']),
      pal('ghost', 'Ghost', ['#dce0ec', '#ffffff', '#7ad0c0']),
    ],
  },
  cat: {
    2: [
      pal('tabby', 'Tabby', ['#9a7a54', '#e0d0b0', '#3a9a5a']),
      pal('ginger', 'Ginger', ['#d87830', '#f8e0b8', '#3a7ac0']),
      pal('tuxedo', 'Tuxedo', ['#2a2a30', '#f4f4f4', '#d04040']),
      pal('cream', 'Cream', ['#e8d4b0', '#fff8ec', '#c08a3a']),
    ],
    3: [
      pal('smoke', 'Smoke', ['#6a6a74', '#b8b8c0', '#e0b040']),
      pal('calico', 'Calico', ['#d89040', '#f8f4ec', '#4a4a4a']),
      pal('siamese', 'Siamese', ['#efe2c8', '#5a4434', '#4a8ad8']),
      pal('midnight', 'Midnight', ['#1e1e2a', '#4a4a5e', '#f0d040']),
    ],
    4: [
      pal('starlit', 'Starlit', ['#3a3a7a', '#e4e4ff', '#f0e070']),
      pal('sunbeam', 'Sunbeam', ['#f0c040', '#fff4d0', '#e06a2a']),
    ],
  },
};
export const BASE_PAL = { id: 'base', n: 'As found', c: null };
// One palette per region of the map, for every kind. A pet found in a region arrives with it unlocked; it can't be
// had any other way. Ids are the map's region ids (map.js REGIONS).
export const REGION_PALS = {
  vale: pal('vale', 'Vale', ['#6a9a4a', '#f0e4b0', '#c0602a']),
  wood: pal('wood', 'Whisperwood', ['#2f6b4a', '#a8d0a0', '#e0c050']),
  coast: pal('coast', 'Saltreach', ['#3a8ab0', '#f4ecd0', '#e07a5a']),
  plains: pal('plains', 'Goldmeadow', ['#c8a43c', '#fff2c0', '#5a8a3a']),
  crag: pal('crag', 'Ironcrag', ['#6a6874', '#c8c4cc', '#d08a3a']),
  ash: pal('ash', 'Ashen', ['#4a2a24', '#c86a3a', '#f0c040']),
  peaks: pal('peaks', 'Starfall', ['#4a4e98', '#e0e4ff', '#f8f0a0']),
};
// every palette of a kind, base first, region palettes last
export const kindPals = kind => [
  BASE_PAL,
  ...[2, 3, 4].flatMap(st => PALETTES[kind]?.[st] || []),
  ...(PALETTES[kind] ? Object.values(REGION_PALS) : []),
];
export const palette = (kind, id) => kindPals(kind).find(x => x.id === id) || BASE_PAL;
// the palettes a pet has unlocked, in order
export const petPals = pet =>
  pet ? kindPals(pet.kind).filter(x => x.id === 'base' || (pet.pals || []).includes(x.id)) : [];

// Grow one stage when the marks are met: unlocks that stage's palettes and a free colour pick (pet.pick).
// Returns {pet, from, to, pals: newly unlocked palette ids} or null.
export function grow(pet, level) {
  if (!canGrow(pet, level).ok) return null;
  return stageUp(pet);
}
// the stage change itself, without the marks (grow() and the Test lab)
export function stageUp(pet) {
  if (!pet || pet.stage < 1 || pet.stage >= STAGES.length - 1) return null;
  const from = pet.stage,
    to = from + 1;
  pet.stage = to;
  const have = new Set(pet.pals || ['base']);
  const add = (PALETTES[pet.kind]?.[to] || []).map(x => x.id).filter(id => !have.has(id));
  pet.pals = [...have, ...add];
  if (add.length) pet.pick = 1;
  return { pet, from, to, pals: add };
}

// Change colours: free once after growing (pet.pick), otherwise it costs gold.
// Returns {ok, cost, why} and changes the pet only when ok; the caller takes the gold.
export function choosePalette(pet, id, gold, cost = PET_SETTINGS.petRecolour) {
  if (!pet || !petPals(pet).some(x => x.id === id)) return { ok: false, cost: 0, why: 'locked' };
  const free = !!pet.pick;
  if (id === pet.pal) {
    if (free) delete pet.pick;
    return { ok: true, cost: 0 };
  }
  const c = free ? 0 : Math.max(0, Math.round(+cost || 0));
  if ((+gold || 0) < c) return { ok: false, cost: c, why: 'gold' };
  pet.pal = id;
  delete pet.pick;
  return { ok: true, cost: c };
}

// A real-life quest: anything that pays Stars or belongs to a profession (Iron Path, dailies, quests,
// reading). Battles, arrivals, the weekly cache and step logs come with no profession and no Stars.
// A quiet award is game play that names a skill (a landmark activity, a story ending): not real life,
// unless its caller says so (real: the kitchen helper's reward is quiet only to word its own toast).
export const isRealLife = ctx => !!ctx && (!ctx.quiet || !!ctx.real) && (!!ctx.prof || (+ctx.stars || 0) > 0);

// days since the hero last earned anything, for the welcome-back bonus
export const awayLong = (last, now, days = PET_SETTINGS.petAwayDays) => !!last && now - last >= days * 864e5;

// ---------- the stable (P3) ----------
// What each kind of find source pays, keyed by the setting that holds its chance.
export const FIND_SRC = {
  discover: 'petFindDiscover',
  cache: 'petFindCache',
  boss: 'petFindBoss',
  battle: 'petFindBattle',
};
const setting = (o, k) => {
  const v = Math.round(+(o?.[k] ?? PET_SETTINGS[k]));
  return Number.isFinite(v) && v >= 0 ? v : PET_SETTINGS[k];
};
// Finds from play start once the hero has their first pet, and stop while a find waits for room.
export const canFind = p => !!p && (p.starter === 2 || p.list.length > 0) && !p.wait;
// One eligible event: a chance at a find, with the bad-luck guard (each miss counts; the guard-th always pays).
// o: settings (petFind*, petGuard), plus mul: a multiplier on the chance (the cat's Curious ability).
// rng() returns 0 to 1. Returns the kind found, or null. Changes p.miss only.
export function rollFind(p, source, rng = Math.random, o = {}) {
  if (!canFind(p) || !FIND_SRC[source]) return null;
  const pct = setting(o, FIND_SRC[source]) * (+o.mul > 0 ? +o.mul : 1);
  const guard = Math.max(1, setting(o, 'petGuard'));
  const miss = (+p.miss || 0) + 1;
  if (miss < guard && rng() * 100 >= pct) {
    p.miss = miss;
    return null;
  }
  p.miss = 0;
  return KIND_IDS[Math.min(KIND_IDS.length - 1, Math.floor(rng() * KIND_IDS.length))];
}
// A find comes home: into the stable if there's room, otherwise it waits (one at a time).
// Returns {pet} when it moved in, {wait: true} when it waits, or null.
export function takeFind(p, kind, found = {}, slots = PET_SETTINGS.petSlots) {
  if (!KINDS[kind]) return null;
  if (p.list.length < Math.max(1, slots)) return { pet: newPet(p, kind, found) };
  if (p.wait) return null;
  p.wait = { kind, found: { ...found } };
  return { wait: true };
}
// the waiting find moves in when there's room
export function settleWait(p, slots = PET_SETTINGS.petSlots) {
  if (!p.wait || p.list.length >= Math.max(1, slots)) return null;
  const w = p.wait;
  p.wait = null;
  return newPet(p, w.kind, w.found);
}
// make another pet the companion (done at a town's Stable)
export function swapOut(p, id) {
  const pet = p.list.find(x => x.id === id);
  if (!pet || pet.rel) return null;
  p.out = pet.id;
  return pet;
}
// Can this pet be let go? Never the only pet, and not while a grown-up is still deciding.
export const canLetGo = (p, id) => p.list.length > 1 && p.list.some(x => x.id === id && !x.rel);
// Letting a pet go pays treats; the companion is replaced by the next pet. The waiting find moves in.
// Returns {pet, treats, moved: the pet that moved in or null} or null.
export function letGo(p, id, treats = PET_SETTINGS.petLetGo, slots = PET_SETTINGS.petSlots) {
  const i = p.list.findIndex(x => x.id === id);
  if (i < 0 || p.list.length < 2) return null;
  const [pet] = p.list.splice(i, 1);
  const n = Math.max(0, Math.round(+treats || 0));
  p.treats = (+p.treats || 0) + n;
  if (p.out === id) p.out = (p.list.find(x => x.stage > 0) || p.list[0]).id;
  return { pet, treats: n, moved: settleWait(p, slots) };
}
// A treat: one heart for the companion outside the daily limits, up to max a day. Returns the pet fed, or null.
export function feedTreat(p, today, max = PET_SETTINGS.petTreatDay) {
  const pet = companion(p);
  if (!pet || (+p.treats || 0) < 1) return null;
  const d = rollDay(p, today);
  if ((d.treats || 0) >= Math.max(0, max)) return null;
  d.treats = (d.treats || 0) + 1;
  p.treats -= 1;
  pet.bond = (pet.bond || 0) + 1;
  if (pet.stage === 0) pet.warm = (pet.warm || 0) + 1;
  return pet;
}
// A kid's let-go request a grown-up answered: 'given' lets the pet go, anything else keeps it.
// Each request is settled once (p.rel). Returns {gone: letGo() result or null, kept: pet or null} or null.
export function settleRelease(p, ask, treats, slots) {
  if (!ask || !ask.id || (p.rel || []).includes(ask.id)) return null;
  if (ask.status !== 'given' && ask.status !== 'declined') return null;
  p.rel = [...(p.rel || []), ask.id].slice(-50);
  const pet = p.list.find(x => x.id === ask.ref);
  if (!pet) return { gone: null, kept: null };
  delete pet.rel;
  if (ask.status === 'given' && p.list.length > 1) return { gone: letGo(p, pet.id, treats, slots), kept: null };
  return { gone: null, kept: pet };
}

// ---------- abilities (P4a) ----------
// docs/PETS.md "Abilities". Three slots: Grown, Elder, and 800 hearts. Each time a slot opens the player picks one of
// three offers: one from the hero's top stat, one from their top profession, one only that kind can learn.
// t: the type (for the six ability icons). fx: plain bonuses fxSum() adds (via fxSource in pets.js).
// star: a bonus Star on the first quest of the day that matches (capped across all pets, Admin switch).
// live: built and working. Only live abilities are offered; the rest arrive in P4b (travel, shop, forging,
// gathering) and P5 (battle assists), so a pet never learns something that does nothing.
const ab = (id, n, from, t, d, o = {}) => ({ id, n, from, t, d, ...o });
export const ABILITIES = Object.fromEntries(
  [
    ab('packCarrier', 'Pack carrier', 'stat:STR', 'loot', 'A 15% chance of one more of whatever you gather', {
      needs: 'gather',
      live: true,
    }),
    ab('heavyLifter', 'Heavy lifter', 'stat:STR', 'craft', 'A 20% chance to get one material back when forging', {
      needs: 'craft',
      live: true,
    }),
    ab('trailmate', 'Trailmate', 'stat:END', 'travel', 'The first trip of the day costs 1 AP less', {
      fx: { tripfirst: 1 },
      live: true,
    }),
    ab('longLegs', 'Long legs', 'stat:END', 'travel', '+3 room in your AP pool', { fx: { apcap: 3 }, live: true }),
    ab('quickPaws', 'Quick paws', 'stat:FLX', 'battle', '+10% time in timed battle games', { live: true }),
    ab('lightStep', 'Light step', 'stat:FLX', 'travel', '"Turn back" on a journey refunds all the AP', {
      fx: { turnfree: 1 },
      live: true,
    }),
    ab(
      'bookworm',
      'Bookworm’s friend',
      'stat:INT',
      'star',
      '+1 Star on the first Lore quest of the day (reading counts)',
      {
        star: { prof: ['lore'] },
        live: true,
      },
    ),
    ab('sharpEyes', 'Sharp eyes', 'stat:INT', 'battle', 'One free hint per battle in the riddle and number games', {
      live: true,
    }),
    ab('muse', 'Muse', 'stat:CRE', 'star', '+1 Star on the first Bardcraft or Tinkering quest of the day', {
      star: { prof: ['bard', 'tink'] },
      live: true,
    }),
    ab('tinker', 'Tinker’s helper', 'stat:CRE', 'craft', 'Forge gold fees cost 15% less', {
      fx: { forgefee: 15 },
      needs: 'craft',
      live: true,
    }),
    ab('goodCompany', 'Good company', 'stat:CHA', 'star', '+1 Star on the first quest of the day done with family', {
      star: { party: true },
      live: true,
    }),
    ab('crowdPleaser', 'Crowd-pleaser', 'stat:CHA', 'prof', '+5% XP on party quests', { fx: { party: 5 }, live: true }),
    // professions: +10% XP on that profession's quests, and a 25% chance of one more of their material when gathering
    ab('singsAlong', 'Sings along', 'prof:bard', 'prof', '+10% Bardcraft XP', {
      fx: { bard: 10 },
      mat: ['crystal'],
      live: true,
    }),
    ab('fetcher', 'Fetcher', 'prof:tink', 'prof', '+10% Tinkering XP', { fx: { tink: 10 }, mat: ['ore'], live: true }),
    ab('kitchenHelper', 'Kitchen helper', 'prof:cook', 'prof', '+10% Cooking XP', {
      fx: { cook: 10 },
      mat: ['herb', 'fish'],
      live: true,
    }),
    ab('tidyPaws', 'Tidy paws', 'prof:hearth', 'prof', '+10% Hearthkeeping XP', {
      fx: { hearth: 10 },
      mat: ['wood'],
      live: true,
    }),
    ab('pageTurner', 'Page turner', 'prof:lore', 'prof', '+10% Lore XP', {
      fx: { lore: 10 },
      mat: ['crystal'],
      live: true,
    }),
    ab('welcomeParty', 'Welcome party', 'prof:fellow', 'prof', '+10% Fellowship XP', {
      fx: { fellow: 10 },
      mat: ['treat'],
      live: true,
    }),
    // only that kind
    ab(
      'wingbeat',
      'Wingbeat',
      'kind:dragon',
      'travel',
      'Trips into Ironcrag, the Ashen Wastes and Starfall cost 1 AP less',
      {
        fx: { 'trip:crag': 1, 'trip:ash': 1, 'trip:peaks': 1 },
        live: true,
      },
    ),
    ab(
      'forgeBreath',
      'Forge breath',
      'kind:dragon',
      'craft',
      'A 10% chance a forged piece of gear gives one material back',
      {
        needs: 'craft',
        live: true,
      },
    ),
    ab('ember', 'Ember', 'kind:dragon', 'battle', 'Battle assist: one free hit per battle', { live: true }),
    ab('pathfinder', 'Pathfinder', 'kind:wolf', 'travel', 'Trips into Whisperwood and Goldmeadow cost 1 AP less', {
      fx: { 'trip:wood': 1, 'trip:plains': 1 },
      live: true,
    }),
    ab('packHunter', 'Pack hunter', 'kind:wolf', 'loot', '+1 fang or hide from a battle win', { live: true }),
    ab('guard', 'Guard', 'kind:wolf', 'battle', 'Battle assist: blocks one hit per battle', { live: true }),
    ab('townCat', 'Town cat', 'kind:cat', 'loot', 'Town shop prices are 5% lower', { fx: { shop: 5 }, live: true }),
    ab('curious', 'Curious', 'kind:cat', 'loot', 'Finding a new pet is half again as likely', { live: true }),
    ab('distract', 'Distract', 'kind:cat', 'battle', 'Battle assist: extra time on one mini-game per battle', {
      live: true,
    }),
  ].map(a => [a.id, a]),
);
// what an ability says, with the gathering part when it has one
const MAT_WORD = {
  crystal: 'crystal',
  ore: 'iron ore',
  herb: 'herbs',
  fish: 'fish',
  wood: 'wood',
  treat: 'a pet treat',
};
export const abilityText = (a, flags = {}) =>
  a.mat && flags.gather !== false
    ? `${a.d}, and a 25% chance of ${a.mat[0] === 'treat' ? '' : 'one more '}${a.mat.map(m => MAT_WORD[m] || m).join(' or ')} when gathering`
    : a.d;
// Built-in traits, one per kind from Baby on, outside the slots.
export const TRAITS = {
  dragon: { id: 'hoard', n: 'Hoard', d: '+5% gold from battles (at least 1)' },
  wolf: { id: 'tracker', n: 'Tracker', d: 'The first battle win of the day brings back one more material' },
  cat: { id: 'lucky', n: 'Lucky', d: 'A 15% chance of one more material from a battle win' },
};
export const STAT_IDS = ['STR', 'END', 'FLX', 'INT', 'CRE', 'CHA'];
export const PROF_IDS = ['bard', 'tink', 'cook', 'hearth', 'lore', 'fellow'];
export const SLOT_BOND = 800; // the third slot opens at this many hearts, with no new art

// how many ability slots a pet has open
export const abilitySlots = pet =>
  !pet ? 0 : (pet.stage >= 3 ? 1 : 0) + (pet.stage >= 4 ? 1 : 0) + ((+pet.bond || 0) >= SLOT_BOND ? 1 : 0);
export const needsAbility = pet => !!pet && (pet.abil || []).length < abilitySlots(pet);

// ids sorted highest first (ties keep the list's order)
const ranked = (ids, score) =>
  ids
    .map((id, i) => [id, +score?.[id] || 0, i])
    .sort((a, b) => b[1] - a[1] || a[2] - b[2])
    .map(x => x[0]);
// Three offers for a pet: [top stat's, top profession's, the kind's]. A source with nothing left to offer moves on
// to the next highest stat or profession; if the kind has nothing live yet, the next stat or profession fills in.
// stats: {STR: xp, ...}; skills: {bard: level, ...}; rng picks between two abilities of one stat or kind.
// flags: {gather, craft}: abilities that need a feature that's off aren't offered.
export function offerAbilities(pet, stats = {}, skills = {}, rng = Math.random, flags = {}) {
  if (!pet || !KINDS[pet.kind]) return [];
  const have = new Set(pet.abil || []);
  const taken = new Set();
  const open = from =>
    Object.values(ABILITIES).filter(
      a => a.live && a.from === from && !have.has(a.id) && !taken.has(a.id) && (!a.needs || flags[a.needs]),
    );
  const pickFrom = from => {
    const l = open(from);
    if (!l.length) return null;
    const a = l[Math.min(l.length - 1, Math.floor(rng() * l.length))];
    taken.add(a.id);
    return a.id;
  };
  const firstOf = ids => {
    for (const x of ids) {
      const id = pickFrom(x);
      if (id) return id;
    }
    return null;
  };
  const statOrder = ranked(STAT_IDS, stats).map(s => 'stat:' + s);
  const profOrder = ranked(PROF_IDS, skills).map(s => 'prof:' + s);
  const out = [firstOf(statOrder), firstOf(profOrder), pickFrom('kind:' + pet.kind)];
  if (!out[2]) out[2] = firstOf(statOrder) || firstOf(profOrder);
  return out.filter(Boolean);
}
// Learn one of the offers. Returns the ability or null.
export function learnAbility(pet, id) {
  if (!needsAbility(pet) || !(pet.offer || []).includes(id) || !ABILITIES[id]?.live) return null;
  pet.abil = [...(pet.abil || []), id];
  delete pet.offer;
  return ABILITIES[id];
}
// the companion's abilities that work now
export const liveAbilities = pet => (pet?.abil || []).map(id => ABILITIES[id]).filter(a => a && a.live);
export const hasAbility = (pet, id) => liveAbilities(pet).some(a => a.id === id);

// ---------- battle abilities (P5) ----------
// What the companion brings to a fight, or null when it brings nothing. quick: every timer runs 10% longer.
// guard: the first hit on the hero is blocked. hit, time, hint: one use each per battle, when she taps the pet
// (Josh's call pending; `auto` in pets.js would fire them at the first chance instead).
export const QUICK_MUL = 1.1,
  DISTRACT_MS = 8000;
export function battleHelp(pet) {
  if (!pet) return null;
  const h = {
    name: pet.name || 'Your pet',
    quick: hasAbility(pet, 'quickPaws'),
    guard: hasAbility(pet, 'guard'),
    hit: hasAbility(pet, 'ember'),
    time: hasAbility(pet, 'distract'),
    hint: hasAbility(pet, 'sharpEyes'),
  };
  return h.quick || h.guard || h.hit || h.time || h.hint ? h : null;
}
// Can an assist be used now? used = {hit: true, ...} for this battle; now = {timed, hint}: a timer is running,
// the game on screen can give a hint.
export function canAssist(help, used, kind, now = {}) {
  if (!help || !help[kind] || used?.[kind]) return false;
  if (kind === 'time') return !!now.timed;
  if (kind === 'hint') return !!now.hint;
  return kind === 'hit' || kind === 'guard';
}
// The free hit: a plain round's damage (a quarter of the monster's health plus the hero's level), no streak,
// weakness or focus bonus, and never more than the health it has left.
export const freeHit = (max, level, hp) =>
  Math.max(0, Math.min(+hp || 0, Math.ceil((+max || 0) * 0.25) + (+level || 0)));
// plain bonuses for fxSum(): only the companion's, only live ones
export function petFx(p) {
  const out = {};
  for (const a of liveAbilities(companion(p)))
    for (const [k, v] of Object.entries(a.fx || {})) out[k] = (out[k] || 0) + v;
  return out;
}
// A bonus Star for this quest? Real-life quests only, one per ability per day, and at most cap a day from pets.
// ctx: afterAward's/beforeAward's ctx. Returns the ability that gives it (and counts it), or null.
export function bonusStar(p, ctx, today, cap = 1) {
  const pet = companion(p);
  if (!pet || !isRealLife(ctx)) return null;
  const d = rollDay(p, today);
  if ((d.star || 0) >= Math.max(0, cap)) return null;
  const used = new Set(d.starAb || []);
  const a = liveAbilities(pet).find(
    x =>
      x.star && !used.has(x.id) && ((x.star.prof && x.star.prof.includes(ctx.prof)) || (x.star.party && !!ctx.party)),
  );
  if (!a) return null;
  d.star = (d.star || 0) + 1;
  d.starAb = [...used, a.id];
  return a;
}
// Extra materials from abilities and traits stop at this many a day (docs/PETS.md "Rules").
export const MAT_CAP = 3;
// What a battle win brings back from the companion: a list of extra material ids (from the monster's loot).
// rng() 0..1. Counts toward the day's cap and the wolf's first-win-of-the-day.
export function battleExtras(p, loot, today, rng = Math.random) {
  const pet = companion(p);
  const out = [];
  if (!pet || !pet.stage || !Array.isArray(loot) || !loot.length) return out;
  const d = rollDay(p, today);
  const room = () => (d.mats || 0) + out.length < MAT_CAP;
  const one = l => l[Math.min(l.length - 1, Math.floor(rng() * l.length))];
  if (pet.kind === 'wolf' && !d.track && room()) {
    d.track = 1;
    out.push(one(loot));
  }
  if (pet.kind === 'cat' && room() && rng() < 0.15) out.push(one(loot));
  if (hasAbility(pet, 'packHunter') && room()) out.push(rng() < 0.5 ? 'fang' : 'hide');
  d.mats = (d.mats || 0) + out.length;
  return out;
}
// the dragon's Hoard: extra battle gold (5%, at least 1)
export const hoardGold = (p, gold) =>
  companion(p)?.kind === 'dragon' && companion(p).stage > 0 && gold > 0 ? Math.max(1, Math.round(gold * 0.05)) : 0;
// the cat's Curious: finds are half again as likely
export const findMul = p => (hasAbility(companion(p), 'curious') ? 1.5 : 1);

// ---------- P4b: the rest ----------
// Gathering with a profession ability out: a 25% chance of one more of its material (or a treat for Welcome party),
// and with Pack carrier a 15% chance whatever it is.
// Returns {mat: id or 'treat'} or null. Counts toward the day's material cap (treats don't).
export function gatherExtra(p, mat, today, rng = Math.random) {
  const pet = companion(p);
  if (!pet || !pet.stage) return null;
  const d = rollDay(p, today);
  for (const a of liveAbilities(pet)) {
    if (!a.mat) continue;
    if (a.mat[0] === 'treat') {
      if (rng() < 0.25) return { mat: 'treat' };
      continue;
    }
    if (!a.mat.includes(mat) || (d.mats || 0) >= MAT_CAP) continue;
    if (rng() < 0.25) {
      d.mats = (d.mats || 0) + 1;
      return { mat };
    }
  }
  if (hasAbility(pet, 'packCarrier') && (d.mats || 0) < MAT_CAP && rng() < 0.15) {
    d.mats = (d.mats || 0) + 1;
    return { mat };
  }
  return null;
}
// Forging with Heavy lifter (20%) or Forge breath (10%, gear only): one of the recipe's materials back.
// e: craft.js's event {ws, mats, item}. Returns the material id, or ''. Counts toward the day's material cap.
export function forgeBack(p, e, today, rng = Math.random) {
  const pet = companion(p);
  if (!pet || !pet.stage || !e || e.ws !== 'forge') return '';
  const ids = Object.keys(e.mats || {});
  if (!ids.length) return '';
  const d = rollDay(p, today);
  if ((d.mats || 0) >= MAT_CAP) return '';
  const hit =
    (hasAbility(pet, 'heavyLifter') && rng() < 0.2) || (hasAbility(pet, 'forgeBreath') && e.item && rng() < 0.1);
  if (!hit) return '';
  d.mats = (d.mats || 0) + 1;
  return ids[Math.min(ids.length - 1, Math.floor(rng() * ids.length))];
}
// Swap one learned ability for a fresh pick (at the Stable, for gold): pet.swap holds the one to forget.
export function startSwap(pet, oldId, stats, skills, rng, flags) {
  if (!pet || !(pet.abil || []).includes(oldId)) return null;
  pet.swap = oldId;
  pet.offer = offerAbilities(pet, stats, skills, rng, flags);
  return pet.offer;
}
export function finishSwap(pet, newId) {
  if (!pet || !pet.swap || !(pet.offer || []).includes(newId) || !ABILITIES[newId]?.live) return null;
  const i = (pet.abil || []).indexOf(pet.swap);
  if (i < 0) return null;
  const old = pet.swap;
  pet.abil = pet.abil.map((x, j) => (j === i ? newId : x));
  delete pet.swap;
  delete pet.offer;
  return { from: ABILITIES[old], to: ABILITIES[newId] };
}
export const cancelSwap = pet => {
  if (pet) {
    delete pet.swap;
    delete pet.offer;
  }
};

// ---------- family (P6) ----------
// Other heroes' pets are read straight from their saves (everyone reads everyone's save until roadmap 1.13
// publishes a summary). Nothing here writes to another hero's save: a playdate and a gift are both written
// in the doer's own save and picked up by the other hero's game when it next looks.

// The companion another hero has out, cut down to what is drawn: {kind, stage, pal, name}, or null.
// It comes from someone else's save, so nothing in it is trusted.
export function pubPet(pets) {
  const pet = pets && Array.isArray(pets.list) && pets.out ? pets.list.find(x => x && x.id === pets.out) : null;
  if (!pet || !KINDS[pet.kind]) return null;
  return {
    kind: pet.kind,
    stage: clamp(Math.round(+pet.stage || 0), 0, STAGES.length - 1),
    pal: typeof pet.pal === 'string' ? pet.pal : 'base',
    name: typeof pet.name === 'string' ? pet.name.slice(0, 24) : '',
    bond: Math.max(0, Math.round(+pet.bond || 0)),
    trick: typeof pet.trick === 'string' ? pet.trick : '',
  };
}

// A playdate: one heart for the companion outside the daily limits, at most `cap` a day (1), with one family
// hero whose pet has hatched. It is noted in today's counts as pd: [{w: their hero id, n: their pet's name}] so
// their game can see it and give their pet its heart too (owedPlaydate).
// Returns the pet that got the heart, or null.
export function playdate(p, today, mate, cap = PET_SETTINGS.petPlaydate) {
  const pet = companion(p);
  if (!pet || !mate || !mate.id) return null;
  const d = rollDay(p, today);
  const pd = Array.isArray(d.pd) ? d.pd : [];
  if (pd.length >= Math.max(0, Math.round(+cap || 0)) || pd.some(x => x.w === mate.id)) return null;
  d.pd = [...pd, { w: String(mate.id), n: String(mate.name || '').slice(0, 24) }];
  pet.bond = (pet.bond || 0) + 1;
  if (pet.stage === 0) pet.warm = (pet.warm || 0) + 1;
  return pet;
}
// Has a family hero had a playdate with me today that my pet hasn't had its heart for?
// others: [{id, pets}] (their saves' pets). Returns {id, pet: their companion} or null.
export function owedPlaydate(p, myId, others, today) {
  const mine = p.day.d === today && Array.isArray(p.day.pd) ? p.day.pd : [];
  for (const o of others || []) {
    const d = o && o.pets && o.pets.day;
    if (!d || d.d !== today || !Array.isArray(d.pd)) continue;
    if (!d.pd.some(x => x && x.w === myId) || mine.some(x => x.w === o.id)) continue;
    const pet = pubPet(o.pets);
    if (pet && pet.stage > 0) return { id: o.id, pet };
  }
  return null;
}

// Giving a find away. Only a find that hasn't hatched can be given: the one waiting for room ('wait'), or an egg
// or foundling in the stable that isn't the hero's only pet. Named, hatched pets stay with their hero.
export const canGive = (p, src) =>
  src === 'wait' ? !!p.wait : p.list.length > 1 && p.list.some(x => x.id === src && x.stage === 0 && !x.rel);
// Moves the find out of the stable into p.gifts, addressed to another hero. Returns the gift, or null.
export function giveFind(p, src, to, at, slots = PET_SETTINGS.petSlots) {
  if (!to || !canGive(p, src)) return null;
  let kind, found;
  if (src === 'wait') {
    ({ kind, found } = p.wait);
    p.wait = null;
  } else {
    const i = p.list.findIndex(x => x.id === src);
    const [pet] = p.list.splice(i, 1);
    ({ kind, found } = pet);
    if (p.out === src) p.out = (p.list.find(x => x.stage > 0) || p.list[0]).id;
    settleWait(p, slots);
  }
  p.gn = (+p.gn || 0) + 1;
  const g = { id: `g${+at || 0}-${p.gn}`, to: String(to), kind, found: { ...(found || {}) }, at: +at || 0 };
  p.gifts = [...(p.gifts || []), g];
  return g;
}
// A gift nobody has picked up yet comes back to the giver (into the stable, or the waiting spot).
// Returns what takeFind returns, or null when there's no room for it or no such gift.
export function takeBack(p, giftId, slots = PET_SETTINGS.petSlots) {
  const g = (p.gifts || []).find(x => x.id === giftId);
  if (!g) return null;
  const r = takeFind(p, g.kind, g.found, slots);
  if (r) p.gifts = p.gifts.filter(x => x.id !== giftId);
  return r;
}
// Gifts addressed to me that I haven't picked up. others: [{id, name, pets}]. Returns [{from, name, g}].
export function giftsFor(p, myId, others) {
  const got = new Set(p.got || []);
  const out = [];
  for (const o of others || [])
    for (const g of (o && o.pets && Array.isArray(o.pets.gifts) ? o.pets.gifts : []) || [])
      if (g && g.to === myId && g.id && KINDS[g.kind] && !got.has(o.id + ':' + g.id))
        out.push({ from: o.id, name: String(o.name || ''), g });
  return out;
}
// Pick one up: it moves in like any find (or waits for room) and is remembered in p.got. A hero who hasn't met
// their first pet yet can't take one (the introduction comes first), and a find already waiting blocks another.
// Returns what takeFind returns, or null (the gift stays where it is and is tried again later).
export function takeGift(p, gift, slots = PET_SETTINGS.petSlots) {
  const { from, name, g } = gift;
  const key = from + ':' + g.id;
  if (!canFind(p) || (p.got || []).includes(key)) return null;
  const f = g.found && typeof g.found === 'object' ? g.found : {};
  const r = takeFind(p, g.kind, { at: f.at, place: f.place, r: f.r, how: 'gift' }, slots);
  if (!r) return null;
  if (r.pet) r.pet.found.from = String(name || '').slice(0, 24);
  else p.wait.found.from = String(name || '').slice(0, 24);
  p.got = [...(p.got || []), key].slice(-50);
  return r;
}
// Drop the gifts the other heroes have picked up. myId: the giver. others: [{id, pets}]. Returns how many went.
export function clearGiven(p, myId, others) {
  const before = (p.gifts || []).length;
  if (!before) return 0;
  const taken = new Set();
  for (const o of others || []) for (const k of (o && o.pets && o.pets.got) || []) taken.add(o.id + '|' + k);
  p.gifts = p.gifts.filter(g => !taken.has(g.to + '|' + myId + ':' + g.id));
  return before - p.gifts.length;
}

// A treat for cooking a real recipe, up to `cap` a day. Returns true when one was earned.
export function cookTreat(p, today, cap = PET_SETTINGS.petCookTreat) {
  if (!p.list.length) return false;
  const d = rollDay(p, today);
  if ((d.cook || 0) >= Math.max(0, Math.round(+cap || 0))) return false;
  d.cook = (d.cook || 0) + 1;
  p.treats = (+p.treats || 0) + 1;
  return true;
}

// Tricks: a hatched pet learns one at each bond mark and can show it off. They are little moves of the
// sprite (pets.css), so they need no art. pet.trick is the one it does for the family.
export const TRICKS = [
  { id: 'hop', n: 'Hop', bond: 15 },
  { id: 'spin', n: 'Spin', bond: 60 },
  { id: 'bow', n: 'Take a bow', bond: 120 },
  { id: 'roll', n: 'Roll over', bond: 200 },
  { id: 'dance', n: 'Dance', bond: 350 },
  { id: 'flip', n: 'Backflip', bond: 500 },
];
export const tricksOf = pet => (pet && pet.stage > 0 ? TRICKS.filter(t => (pet.bond || 0) >= t.bond) : []);
export const nextTrick = pet => (pet && pet.stage > 0 ? TRICKS.find(t => (pet.bond || 0) < t.bond) || null : null);
// the trick it shows the family: the one picked, else the newest it knows; null when it knows none
export function showTrick(pet) {
  const k = tricksOf(pet);
  return k.find(t => t.id === pet.trick) || k[k.length - 1] || null;
}
// Tricks learned since the pet's hero last looked (pet.tk counts the ones already shown as new). Marks them seen.
export function newTricks(pet) {
  const k = tricksOf(pet);
  const seen = Math.max(0, Math.round(+pet.tk || 0));
  if (k.length <= seen) return [];
  pet.tk = k.length;
  return k.slice(seen);
}
