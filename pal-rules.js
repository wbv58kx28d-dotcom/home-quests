// Home Quests: the "Quest together" button (plan 70, switch `questpal`). Pure rules: no DOM, no Firebase.
// Two heroes in the same town can set out together: the companion is ticked for them in the next quest's
// "Who joined you?". A pick is {who, day, ts, ids}: the hero playing, the game day, when, and the companions.
import { heroesIn } from './together-rules.js';

const townOf = (map, towns) => (map && !map.to && towns[map.at] ? map.at : '');

// the family heroes in the same town as the hero playing: {town, ids}, or null when they are not in a town
export function sameTown(chars, active, map, towns) {
  const town = townOf(map, towns);
  if (!town) return null;
  const ids = Object.keys(chars || {})
    .filter(id => id !== active && chars[id]?.name && townOf(chars[id].state?.map, towns) === town)
    .sort();
  return { town, ids };
}
// a hero counts as around once they have done something in the game that day: heroes stay in the town they last
// walked to, so without this the board would offer someone who hasn't played for weeks
export const aroundToday = (c, day) => (+c?.state?.days?.[day] || 0) > 0;

// The companions still waiting for their quest. A pick is for one quest, and the log says when that was: a line
// from after the pick that names them. So Undo, which takes the line back, brings the companion back too, and it
// makes no difference which of the two finished it. A new day clears the pick.
export function palsLeft(pick, { who, day, log, chars }) {
  if (!pick || pick.who !== who || pick.day !== day || !Array.isArray(pick.ids)) return [];
  const met = new Set();
  for (const l of log || []) if (l.party && l.ts >= pick.ts) heroesIn(l.party, chars, who).forEach(id => met.add(id));
  return pick.ids.filter(id => id !== who && chars[id]?.name && !met.has(id));
}

// The heroes a feed line names after its own hero: they did the quest together. Ids, only ones that still exist.
export const feedWith = (line, chars) =>
  Array.isArray(line?.with) ? [...new Set(line.with)].filter(id => id !== line.cid && chars[id]?.name) : [];
