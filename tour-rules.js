// Home Quests: the first-run tour and the "How it works" page (roadmap 2.9, docs/plans/18-parent-tools.md).
// The tour is a spotlight walk: a welcome card, then it lights up each tab of the menu in turn, then the first
// quest on the board ("try one now"). Pure: no DOM. parent.js finds the thing to light up for each `spot`.
//
// A step is [picture under art/, title, one line for the tour, more for the How it works page, spot].
// spot: a tab ('board', 'map', 'pets', 'family', 'treasure', 'character', 'more'), 'stars' (the Star count at
// the top), 'first' (the first quest on the board) or '' (a plain card in the middle).

const WELCOME = {
  kid: [
    'icons/half_real.png',
    'Welcome, hero!',
    'Do real things at home and your hero gets stronger. Let me show you around!',
    'Every real job you do gives your hero XP to level up. Battles, pets and the map are the fun part; the real jobs are the power.',
    '',
  ],
  grown: [
    'icons/half_real.png',
    'Welcome to Home Quests',
    'Real-life quests level up your hero. Here is a quick look around the menu.',
    'Half of it is real life (quests, chores, routines) and half is the game they power (map, monsters, pets, gear).',
    '',
  ],
};
const STARS = {
  kid: [
    'icons/star.png',
    'Stars',
    'Real jobs earn Stars. Stars buy real treats. Games never give Stars.',
    'Your Stars show at the top. A grown-up may check a job before its Star lands.',
    'stars',
  ],
  grown: [
    'icons/star.png',
    'Stars',
    'Stars only come from real life. They buy real rewards in the Treasure Shop.',
    'Battles and games never give Stars. Prices and rewards are set in Admin; kid Stars can wait for a grown-up check.',
    'stars',
  ],
};
// one step per tab in the menu, kid and grown-up wording
const TABS = {
  board: {
    kid: [
      'icons/scroll.png',
      'Quests',
      'Your jobs for today live here.',
      'Today is the short list to do each day. Extra and story quests are for when you want more.',
    ],
    grown: [
      'icons/scroll.png',
      'Quests',
      'Dailies, chores and quest chains live here.',
      'Tick a quest when it is really done. Each one gives XP, gold, AP and sometimes Stars.',
    ],
  },
  map: {
    kid: [
      'icons/compass.png',
      'Map',
      'Jobs give you AP. Spend AP to walk to new places and meet monsters.',
      'New places have shops, stories and monsters. Beat a monster by winning a quick mini-game.',
    ],
    grown: [
      'icons/compass.png',
      'Map',
      'Quests give AP. AP walks your hero to new places, shops and monsters.',
      'Monsters are beaten with short mini-games for gold and crafting things. Places open as you level.',
    ],
  },
  pets: {
    kid: [
      'icons/heart.png',
      'Pets',
      'Hatch a pet and look after it. It grows when you do jobs.',
      'Your pet walks with your hero and can help in battles once it grows up.',
    ],
    grown: [
      'icons/heart.png',
      'Pets',
      'Hatch and raise a pet. Real quests fill its bond hearts.',
      'Pets grow up through stages, live in the Stable and help in battles.',
    ],
  },
  family: {
    kid: [
      'icons/mugs.png',
      'Family',
      'See what everyone did and cheer them on!',
      'Some quests are better together and give more XP.',
    ],
    grown: [
      'icons/mugs.png',
      'Family',
      'See what everyone did this week and cheer them on.',
      'Party quests done together give more XP.',
    ],
  },
  treasure: {
    kid: [
      'icons/star.png',
      'Treasure',
      'Real treats you buy with Stars. Pick one to save for!',
      'Your treasure jar fills up as you earn Stars.',
    ],
    grown: [
      'icons/star.png',
      'Treasure Shop',
      'Spend Stars on real rewards.',
      'Grown-ups add rewards and prices in Admin.',
    ],
  },
  character: {
    kid: [
      'icons/shield.png',
      'Me',
      'Your hero: level, looks and gear.',
      'Change how your hero looks and see what you are wearing.',
    ],
    grown: [
      'icons/shield.png',
      'Me',
      'Your hero: level, stats, looks and gear.',
      'Level gifts and skills show here too.',
    ],
  },
  more: {
    grown: [
      'icons/pouch.png',
      'Everything else',
      'Family, Treasure Shop, Quest Creator, Admin and How it works are in the menu too.',
      'The Quest Creator turns any goal into steps. Admin holds the Treasure Shop, level gifts, built-in dailies per hero and the switches for new features.',
    ],
  },
};
const FIRST = {
  kid: [
    'icons/scroll.png',
    'Try one now!',
    'Do this job for real, then tap the tick. That is all there is to it!',
    'If you change your mind, the Undo button puts it back.',
    'first',
  ],
  grown: [
    'icons/scroll.png',
    'Start here',
    'Pick a quest, do it for real, then tick it.',
    'Mistakes can be undone from the message that pops up.',
    'first',
  ],
};

// the menu's tabs in order (as shown in the bar), kid or grown-up: the steps of the tour
export function tourSteps(kid, tabs = ['board', 'map', 'family', 'character']) {
  const who = kid ? 'kid' : 'grown';
  const out = [WELCOME[who]];
  for (const t of tabs) {
    const s = TABS[t]?.[who];
    if (s) out.push([...s, t]);
    // Stars right after Quests, where they are earned
    if (t === 'board') out.push(STARS[who]);
  }
  out.push(FIRST[who]);
  return out;
}
// every tab the tour knows about (tests check each has words for kid and grown-up, but `more` is grown-up only)
export const TOUR_TABS = Object.keys(TABS);
// the device remembers who has seen it
export const tourKey = cid => 'hq-tour-' + String(cid || '');
