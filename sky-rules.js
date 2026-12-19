// Home Quests: seasons, time of day and today's weather (docs/plans/31-seasons-weather.md, switches `livemap`
// and `seasons`). Pure rules: everything takes a Date (or a day key) so tests can set any day and hour.
// Northern hemisphere. The game's own festivals, one a season.

export const SEASONS = ['winter', 'spring', 'summer', 'autumn'];
export const SEASON_NAME = { winter: 'Winter', spring: 'Spring', summer: 'Summer', autumn: 'Autumn' };
// month (0-11) -> season
const SEASON_OF_MONTH = [0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 0].map(i => SEASONS[i]);
const nextSeason = s => SEASONS[(SEASONS.indexOf(s) + 1) % 4];
const daysInMonth = d => new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
export const BLEND_DAYS = 7;

// The season, and how far into the next one the last week has blended (0 to 1): a few blossoms in late
// February, the first orange leaves in late August.
export function seasonOf(d) {
  const m = d.getMonth(),
    s = SEASON_OF_MONTH[m],
    last = SEASON_OF_MONTH[(m + 1) % 12] !== s;
  let blend = 0;
  if (last) {
    const left = daysInMonth(d) - d.getDate(); // 0 on the last day
    if (left < BLEND_DAYS) blend = (BLEND_DAYS - left) / (BLEND_DAYS + 1);
  }
  return { season: s, next: nextSeason(s), blend };
}

const dayOfYear = d =>
  Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 0)) / 864e5);
// sunrise and sunset in hours, roughly for a mid-latitude family on summer time in summer: 9 hours of day at
// midwinter, 15 at midsummer
export function sunTimes(d) {
  const len = 12 + 3 * Math.sin((2 * Math.PI * (dayOfYear(d) - 80)) / 365);
  const noon = 12.75;
  return { rise: noon - len / 2, set: noon + len / 2 };
}
// The time of day: phase (dawn, day, dusk, night) and dark, how dark the map is (0 by day to 1 at the middle of
// the night; the map's darkest wash is set by the drawing code, not here). alwaysDay pins it to day.
export function dayPhase(d, alwaysDay = false) {
  if (alwaysDay) return { phase: 'day', dark: 0, warm: 0 };
  const h = d.getHours() + d.getMinutes() / 60,
    { rise, set } = sunTimes(d);
  const clamp = v => Math.max(0, Math.min(1, v));
  if (h >= rise - 0.75 && h < rise + 1) {
    const f = clamp((h - (rise - 0.75)) / 1.75);
    return { phase: 'dawn', dark: 1 - f, warm: Math.sin(f * Math.PI) };
  }
  if (h >= rise + 1 && h < set - 1) return { phase: 'day', dark: 0, warm: 0 };
  if (h >= set - 1 && h < set + 0.75) {
    const f = clamp((h - (set - 1)) / 1.75);
    return { phase: 'dusk', dark: f, warm: Math.sin(f * Math.PI) };
  }
  return { phase: 'night', dark: 1, warm: 0 };
}
export const isNight = ph => ph.phase === 'night';

// ---------- weather ----------
export const WEATHERS = ['clear', 'cloudy', 'rain', 'storm', 'snow', 'windy', 'fog'];
export const WEATHER_NAME = {
  clear: 'Clear',
  cloudy: 'Cloudy',
  rain: 'Rainy',
  storm: 'Stormy',
  snow: 'Snowy',
  windy: 'Windy',
  fog: 'Foggy',
};
// made-up weather: the chance of each kind by season (adds up to 100)
export const WEATHER_ODDS = {
  winter: { clear: 25, cloudy: 25, rain: 5, storm: 0, snow: 30, windy: 10, fog: 5 },
  spring: { clear: 35, cloudy: 20, rain: 30, storm: 5, snow: 0, windy: 10, fog: 0 },
  summer: { clear: 55, cloudy: 15, rain: 10, storm: 15, snow: 0, windy: 5, fog: 0 },
  autumn: { clear: 30, cloudy: 20, rain: 20, storm: 5, snow: 0, windy: 15, fog: 10 },
};
// a stable 0..1 number from a string (FNV-1a)
export function hash01(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967296;
}
// One weather for the whole family each day, the same on every device: a roll seeded by the day key
// ('2026-12-19'), weighted by the season.
export function madeUpWeather(dayKey, season) {
  const odds = WEATHER_ODDS[season] || WEATHER_ODDS.summer;
  let r = hash01('wx|' + dayKey) * 100;
  for (const w of WEATHERS) {
    r -= odds[w] || 0;
    if (r < 0) return w;
  }
  return 'clear';
}
// Open-Meteo's weather code (WMO) and wind speed in km/h -> one of WEATHERS
export function weatherFromCode(code, wind = 0) {
  const c = +code;
  let w = 'clear';
  if (c >= 95) w = 'storm';
  else if ((c >= 71 && c <= 77) || c === 85 || c === 86) w = 'snow';
  else if ((c >= 51 && c <= 67) || (c >= 80 && c <= 82)) w = 'rain';
  else if (c === 45 || c === 48) w = 'fog';
  else if (c === 2 || c === 3) w = 'cloudy';
  if ((w === 'clear' || w === 'cloudy') && +wind >= 30) w = 'windy';
  return w;
}
// how hard the wind blows on the map (0 calm to 1 gale), for the drawing code
export const WIND = { clear: 0.25, cloudy: 0.35, rain: 0.45, storm: 0.9, snow: 0.3, windy: 0.8, fog: 0.1 };

// ---------- weather in fights (switch `seasons`) ----------
export const WEATHER_BOOST = 0.15;
// the element today's weather helps; '' for none. night: a clear night helps Shadow instead of Light.
export function weatherElement(w, night) {
  if (w === 'clear') return night ? 'shadow' : 'light';
  return { rain: 'water', storm: 'storm', snow: 'stone', fog: 'stone', windy: 'leaf' }[w] || '';
}
// the damage multiplier for an attack of element `att` today
export const weatherMul = (att, w, night) => (att && weatherElement(w, night) === att ? 1 + WEATHER_BOOST : 1);

// ---------- festivals (switch `seasons`) ----------
// from / to: [month 1-12, day]. A festival that crosses the new year belongs to the year it starts in.
export const FESTIVALS = [
  {
    id: 'frostfire',
    n: 'Frostfire Nights',
    title: 'Frostfire Friend',
    from: [12, 15],
    to: [1, 5],
    quests: [
      ['cocoa', 'Make cocoa with a grown-up', 'cook'],
      ['walk', 'Go on a winter walk', 'fellow'],
      ['flake', 'Make a paper snowflake', 'tink'],
      ['card', 'Make a card for someone', 'bard'],
      ['meal', 'Help with a holiday meal', 'cook'],
    ],
  },
  {
    id: 'blossom',
    n: 'Blossom Fair',
    title: 'Blossom Keeper',
    from: [3, 20],
    to: [4, 5],
    quests: [
      ['seed', 'Plant a seed', 'hearth'],
      ['flowers', 'Find five kinds of flower', 'lore'],
      ['kite', 'Fly a kite or blow bubbles', 'fellow'],
      ['toys', 'Spring-clean your toy box', 'hearth'],
      ['picnic', 'Eat a picnic lunch', 'cook'],
    ],
  },
  {
    id: 'midsummer',
    n: 'Lantern Midsummer',
    title: 'Lantern Bearer',
    from: [6, 21],
    to: [7, 5],
    quests: [
      ['sunset', 'Watch a sunset', 'lore'],
      ['garden', 'Water the garden', 'hearth'],
      ['readout', 'Read a book outside', 'lore'],
      ['outdoor', 'Play a game outside after dinner', 'fellow'],
      ['lemon', 'Make lemonade', 'cook'],
    ],
  },
  {
    id: 'harvest',
    n: 'Harvest Moon',
    title: 'Harvest Hero',
    from: [10, 10],
    to: [10, 31],
    quests: [
      ['leaves', 'Rake leaves (jumping in them counts)', 'hearth'],
      ['bake', 'Bake with apples or pumpkin', 'cook'],
      ['colours', 'Collect five coloured leaves', 'lore'],
      ['veg', "Help pick dinner's vegetables", 'cook'],
      ['pumpkin', 'Carve or paint a pumpkin', 'tink'],
    ],
  },
];
export const FEST_KEEP = 3; // quests done to keep the festival's keepsake
const md = d => (d.getMonth() + 1) * 100 + d.getDate();
// Admin can move a festival's dates or turn it off: settings.fest = { [id]: { off, from, to } }
export function festCfg(f, settings) {
  const o = settings?.fest?.[f.id] || {};
  const ok = v => Array.isArray(v) && v[0] >= 1 && v[0] <= 12 && v[1] >= 1 && v[1] <= 31;
  return { ...f, off: !!o.off, from: ok(o.from) ? o.from : f.from, to: ok(o.to) ? o.to : f.to };
}
// the festival running on date d, with key (id + the year it started), or null
export function festivalOn(d, settings) {
  const t = md(d);
  for (const f0 of FESTIVALS) {
    const f = festCfg(f0, settings);
    if (f.off) continue;
    const a = f.from[0] * 100 + f.from[1],
      b = f.to[0] * 100 + f.to[1];
    const wraps = b < a;
    const inside = wraps ? t >= a || t <= b : t >= a && t <= b;
    if (inside) {
      const year = wraps && t <= b ? d.getFullYear() - 1 : d.getFullYear();
      return { ...f, key: `${f.id}-${year}`, year };
    }
  }
  return null;
}
// her progress in one festival: { done: [quest ids], kept }
export const festDone = (state, key) => state?.fest?.[key]?.done || [];
export const festKept = (state, key) => !!state?.fest?.[key]?.kept;
// mark a quest done; returns { fresh: this quest is new, keep: this one earned the keepsake }
export function festMark(state, fest, qid) {
  if (!fest.quests.some(q => q[0] === qid)) return { fresh: false, keep: false };
  state.fest = state.fest || {};
  const e = (state.fest[fest.key] = state.fest[fest.key] || { done: [] });
  if (e.done.includes(qid)) return { fresh: false, keep: false };
  e.done.push(qid);
  const keep = !e.kept && e.done.length >= FEST_KEEP;
  if (keep) e.kept = true;
  return { fresh: true, keep };
}
// the line on the map card: "Snowy morning in the Hearthlands"
export function skyLine(w, ph, where) {
  const part = { dawn: 'morning', day: 'day', dusk: 'evening', night: 'night' }[ph.phase];
  return `${WEATHER_NAME[w] || 'Clear'} ${part} in ${where}`;
}
