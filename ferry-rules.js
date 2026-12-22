// Home Quests: the ferry (economy G5, docs/plans/68-tools-ferry-gems.md). Pure: no DOM, no Firebase, no globals.
// One boat along the south coast. It is not a road: world.js and the painted map don't know it, routes never use it.
import { r1 } from './rules.js';

export const FERRY_STOPS = ['brine', 'tide', 'rift'];
// the hop from each stop to the next: AP, gold, and the way over the water in map units
export const FERRY_HOPS = [
  {
    ap: 2,
    gold: 10,
    sea: [
      [528, 554],
      [527, 602],
      [545, 628],
      [610, 632],
      [640, 614],
      [645, 602],
    ],
  },
  {
    ap: 8,
    gold: 40,
    sea: [
      [652, 602],
      [662, 625],
      [780, 634],
      [880, 632],
      [966, 628],
      [972, 580],
      [966, 544],
    ],
  },
];

// The fare between two stops: {ap, gold}, or null. pct: Admin's share of the gold fare.
export function ferryFare(from, to, pct = 100) {
  const a = FERRY_STOPS.indexOf(from),
    b = FERRY_STOPS.indexOf(to);
  if (a < 0 || b < 0 || a === b) return null;
  const hops = FERRY_HOPS.slice(Math.min(a, b), Math.max(a, b)),
    sum = k => hops.reduce((t, h) => t + h[k], 0);
  return { ap: r1(sum('ap')), gold: Math.max(0, Math.round((sum('gold') * Math.max(0, +pct || 0)) / 100)) };
}
// Why she can't sail there: '' when she can, else 'fare' (no such trip), 'road' (she is on one), 'new' (a stop she
// hasn't reached by road yet), 'ap' or 'gold'. The boat never opens a new place, so it can't skip any of the map.
export function ferryWhy({ from, to, moving = false, visited = [], ap = 0, gold = 0, pct = 100 }) {
  const f = ferryFare(from, to, pct);
  if (!f) return 'fare';
  if (moving) return 'road';
  if (!visited.includes(to)) return 'new';
  if (Math.round(ap * 10) < Math.round(f.ap * 10)) return 'ap';
  return gold < f.gold ? 'gold' : '';
}
// The hops to draw on the map: both ends found
export const ferryOpen = visited =>
  FERRY_HOPS.filter((_, i) => visited.includes(FERRY_STOPS[i]) && visited.includes(FERRY_STOPS[i + 1]));

// A line with its corners rounded off (Chaikin), so the boat turns wide
export function rounded(pts, times = 2) {
  for (; times > 0; times--)
    pts = [
      pts[0],
      ...pts.slice(1).flatMap(([x, y], i) => {
        const [a, b] = pts[i];
        return [
          [a * 0.75 + x * 0.25, b * 0.75 + y * 0.25],
          [a * 0.25 + x * 0.75, b * 0.25 + y * 0.75],
        ];
      }),
      pts[pts.length - 1],
    ];
  return pts;
}
