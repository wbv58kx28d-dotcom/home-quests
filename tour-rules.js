// Home Quests: the first-run tour and the "How it works" page (roadmap 2.9, docs/plans/18-parent-tools.md).
// Pure: no DOM. Each card is [picture under art/, title, one line for the tour, more for the How it works page].
export const TOUR_KID = [
  [
    'kid/board.png',
    'Quests',
    'Real things you do are quests. Tap Done when you finish one.',
    'Your quests are on the Quests tab. Each one you finish gives XP, gold and Stars. A grown-up may check a chore before its Stars arrive.',
  ],
  [
    'icons/rank_1.png',
    'Stars',
    'Stars only come from real life. Spend them in the Treasure Shop.',
    'Battles and games never give Stars. Save your Stars for a real reward, or pick one to save for and watch the jar fill.',
  ],
  [
    'kid/road.png',
    'The map',
    'Quests give you AP. AP lets your hero walk the roads.',
    'Walk from place to place on the Map tab. New places have new shops, monsters and stories.',
  ],
  [
    'icons/fang.png',
    'Monsters',
    'Win a mini-game to beat a monster.',
    'Monsters wander near your hero. Beat them with quick puzzles for gold and things to craft with.',
  ],
  [
    'icons/heart.png',
    'Your family',
    'Everyone plays together. Cheer each other on!',
    'The Family tab shows what everyone did this week. Some quests are better together and give more XP.',
  ],
];
export const TOUR_GROWN = [
  ...TOUR_KID.slice(0, 2),
  [
    'kid/grownup.png',
    'Grown-up tools',
    'Make quests in the Quest Creator. Set rewards and dailies in Admin.',
    'The Quest Creator turns any goal into steps. Admin holds the Treasure Shop, level gifts, which built-in dailies each hero gets, and the switches for new features.',
  ],
  ...TOUR_KID.slice(2),
];
export const tourFor = kid => (kid ? TOUR_KID : TOUR_GROWN);
// the device remembers who has seen it
export const tourKey = cid => 'hq-tour-' + String(cid || '');
