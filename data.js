// Game data and placeholder pixel art. Swap ART entries for Pixel Labs images later.
// ---------- data ----------
const PROF = {
  iron: { n: 'Iron Path', c: '#ff8a2a', st: {} },
  bard: {
    n: 'Bardcraft',
    c: '#c58cff',
    st: { CRE: 1 },
    trial: [
      'Play a full song start to finish for family',
      'Learn a song by ear',
      'Play two songs back to back with no stops',
    ],
  },
  tink: {
    n: 'Tinkering',
    c: '#4fc1c6',
    st: { INT: 0.5, CRE: 0.5 },
    trial: ['Demo a finished build', 'Build something without a tutorial', 'Design and solder your own board'],
  },
  cook: {
    n: 'Cooking',
    c: '#ff6b5a',
    st: { CRE: 1 },
    trial: ['Cook a full multi-dish meal', 'Host a dinner for guests', 'Invent a recipe of your own'],
  },
  hearth: {
    n: 'Hearthkeeping',
    c: '#e3b35b',
    st: { END: 1 },
    trial: ['Whole-house deep clean', 'Declutter one room completely', 'Finish a home repair project'],
  },
  lore: {
    n: 'Lore',
    c: '#6fa8ff',
    st: { INT: 1 },
    trial: ['Finish a book over 300 pages', 'Finish 3 books in one season', 'Finish a book outside your usual genre'],
  },
  fellow: {
    n: 'Fellowship',
    c: '#ff8fb1',
    st: { CHA: 1 },
    trial: ['Plan and run a family game night', 'Teach a family member a new skill', 'Plan a full family day out'],
  },
};
const RANKS = ['Apprentice', 'Journeyman', 'Expert', 'Master'];
const STATS = [
  ['STR', 'Strength'],
  ['END', 'Endurance'],
  ['FLX', 'Flexibility'],
  ['INT', 'Mind'],
  ['CRE', 'Craft'],
  ['CHA', 'Bond'],
];
const IRONCH = [
  {
    n: 'Re-entry',
    circ: 2,
    ph: 0,
    boss: {
      n: 'Baseline test',
      min: 20,
      obj: ['Max push-ups (counter or floor)', 'Goblet squats in 1 minute', 'Side plank hold, each side'],
    },
  },
  {
    n: 'Build',
    circ: 2,
    ph: 2,
    boss: { n: 'The long march', min: 30, obj: ['Brisk walk 30 minutes without stopping'] },
  },
  {
    n: 'Push',
    circ: 2,
    ph: 4,
    boss: {
      n: 'Retest',
      min: 20,
      obj: ['Max push-ups', 'Goblet squats in 1 minute', 'Side plank hold', 'Beat at least one baseline number'],
    },
  },
  { n: 'Deload', circ: 1, ph: 6, boss: null },
];
const PHASES = [
  { sets: 2, eff: 'Easy. Stop each set with about 4 good reps left.', walk: 0 },
  { sets: 2, walk: 0 },
  { sets: 3, eff: 'Moderate. Stop with about 3 reps left. Add a third set.', walk: 1 },
  { sets: 3, walk: 1 },
  {
    sets: 3,
    eff: 'Working. Stop with 1–2 reps left. Top of the range on every set? Go up one dumbbell step next time.',
    walk: 2,
  },
  { sets: 3, walk: 2 },
  { sets: 2, eff: "Recover. 2 sets at about 70% of last week's weight.", walk: 0 },
];
const WARM = [
  ['Treadmill walk', '3 min', 'Easy pace, then build to brisk.'],
  ['Arm circles + band pull-aparts', '1 min', 'Light band, squeeze shoulder blades.'],
  ['Bodyweight squats + hip hinges', '10 each', 'Slow, full range.'],
];
const COOL = [
  ['Hip flexor lunge stretch', '30 s/side', 'Tuck pelvis, tall chest.'],
  ['Doorway or band chest stretch', '30 s', ''],
  ["Child's pose", '45 s', 'Slow breathing, reach long.'],
];
const PLAN = [
  {
    k: 'str',
    t: 'Strength A',
    f: 'Squat and push',
    min: 25,
    st: 'STR',
    main: [
      ['Goblet squat', '8–10', 'Dumbbell at chest, sit between heels, knees track toes.'],
      ['Dumbbell floor press', '8–10', 'Elbows about 45°, pause when they touch the floor.'],
      ['Split squat', '8 / side', 'Long stance, back knee straight down.'],
      ['Band pull-apart', '15', 'Straight arms, pull to chest height.'],
      ['Dead bug', '8 / side', 'Low back flat, exhale as the leg lowers.'],
    ],
  },
  { k: 'walk', t: 'Treadmill intervals', f: 'Heart and legs', min: 22, st: 'END', walk: 'int' },
  {
    k: 'str',
    t: 'Strength B',
    f: 'Hinge and pull',
    min: 25,
    st: 'STR',
    main: [
      ['Dumbbell Romanian deadlift', '8–10', 'Soft knees, push hips back.'],
      ['One-arm dumbbell row', '10 / side', 'Hand on a chair, pull elbow to hip.'],
      ['Band face pull', '15', 'Pull to the ears, thumbs back.'],
      ['Dumbbell glute bridge', '12', 'Pause 1 s at the top.'],
      ['Side plank', '20–30 s / side', 'Knees down if needed.'],
    ],
  },
  {
    k: 'mob',
    t: 'Yoga flow',
    f: 'Hips, back, shoulders',
    min: 20,
    st: 'FLX',
    main: [
      ['Cat–cow', '8 slow', 'Move with the breath.'],
      ['Downward dog, pedal the feet', '45 s', 'Bent knees are fine.'],
      ['Low lunge with reach', '45 s / side', ''],
      ["World's greatest stretch", '5 / side', ''],
      ['Thread the needle', '45 s / side', ''],
      ['Figure-4 or pigeon', '60 s / side', ''],
      ['90/90 hip switches', '8 / side', ''],
      ['Supine twist', '45 s / side', ''],
    ],
  },
  {
    k: 'str',
    t: 'Strength C',
    f: 'Full body',
    min: 28,
    st: 'STR',
    main: [
      ['Reverse lunge', '8 / side', 'Front shin stays vertical.'],
      ['Half-kneeling dumbbell press', '8 / side', 'Squeeze the down-knee glute.'],
      ['Band row or lat pulldown', '12', 'Pull elbows down and back.'],
      ['Push-up', '6–12', 'Counter or couch if needed. Lower over 2 s.'],
      ['Suitcase carry', '30 s / side', "Walk tall, don't lean."],
      ['Band Pallof press', '10 / side', 'Resist the twist.'],
    ],
  },
  { k: 'walk', t: 'Long walk', f: 'Steady endurance', min: 30, st: 'END', walk: 'long' },
  {
    k: 'mob',
    t: 'Recovery stretch',
    f: 'Unwind and breathe',
    min: 15,
    st: 'FLX',
    main: [
      ['Band hamstring stretch', '60 s / side', ''],
      ['Happy baby', '45 s', ''],
      ['Sphinx', '60 s', ''],
      ['Band shoulder dislocates', '10', ''],
      ['Supine twist', '45 s / side', ''],
      ['Legs up the wall + box breathing', '3 min', 'In 4, hold 4, out 4, hold 4.'],
    ],
  },
];
function walkParts(p, ph) {
  if (p.walk === 'int') {
    const r = [4, 5, 6][PHASES[ph].walk];
    return [
      ['Warm-up walk', '4 min', 'Easy, conversational.'],
      [
        'Intervals × ' + (ph === 6 ? 3 : r),
        '2 min brisk + 1 min easy',
        'Brisk = fastest pace you can hold with good posture.',
      ],
      ['Cool-down walk', '3 min', ''],
      ['Calf + hamstring stretch', '30 s each side', ''],
    ];
  }
  const m = ph === 6 ? 20 : [20, 25, 30][PHASES[ph].walk];
  return [
    ['Steady brisk walk', m + ' min', 'Full sentences, but you would rather not sing.'],
    ['Standing quad + calf stretch', '30 s each side', ''],
  ];
}
// Starter quests, from Josh's goal list
const S = (n, min, diff, boss) => ({ n, min, diff, boss: !!boss });
const STARTER = [
  {
    id: 's-oca',
    prof: 'bard',
    type: 'chain',
    n: 'Learn a song: ocarina',
    steps: [
      S('Pick the song and find the tabs', 15, 1),
      S('Learn the first phrase slowly', 20, 3),
      S('Learn the second phrase', 20, 5),
      S('Join the phrases at half speed', 20, 7),
      S('Play the whole song at tempo', 20, 9),
      S('Perform it for family', 15, 10, 1),
    ],
  },
  {
    id: 's-gtr',
    prof: 'bard',
    type: 'chain',
    n: 'Guitar: first four chords',
    steps: [
      S('Tune up and learn G and C', 20, 2),
      S('Learn D and E minor', 20, 4),
      S('Switch G to C cleanly 20 times', 15, 6),
      S('Strum a pattern through all four', 20, 8),
      S('Play a full song with the four chords', 25, 12, 1),
    ],
  },
  {
    id: 's-pno',
    prof: 'bard',
    type: 'chain',
    n: 'Piano: right-hand melody',
    steps: [
      S('Learn the notes of the melody', 20, 2),
      S('Play the first half slowly', 20, 4),
      S('Play the second half slowly', 20, 6),
      S('Whole melody with a metronome', 20, 9),
      S('Add simple left-hand roots', 25, 13, 1),
    ],
  },
  {
    id: 's-mcu',
    prof: 'tink',
    type: 'chain',
    n: 'Epic: first microcontroller build',
    steps: [
      S('Choose a board and starter kit', 20, 1),
      S('Install the tools and blink an LED', 30, 3),
      S('Read a button', 30, 6),
      S('Read a sensor (temperature or light)', 40, 9),
      S('Drive an output: buzzer or servo', 40, 12),
      S('Combine it into a mini project', 60, 16),
      S('Put it in an enclosure', 45, 18),
      S('Demo the build', 20, 20, 1),
    ],
  },
  {
    id: 's-meal',
    prof: 'cook',
    type: 'chain',
    n: 'Cook a special meal',
    steps: [
      S('Choose the menu and write the shopping list', 15, 1),
      S('Shop and prep ahead', 40, 4),
      S('Cook and serve it', 75, 8, 1),
    ],
  },
  { id: 's-k', prof: 'hearth', type: 'repeat', n: 'Clean the kitchen', steps: [S('Clean the kitchen', 30, 6)] },
  { id: 's-b', prof: 'hearth', type: 'repeat', n: 'Clean the bathroom', steps: [S('Clean the bathroom', 25, 6)] },
  { id: 's-l', prof: 'hearth', type: 'repeat', n: 'Tidy the living room', steps: [S('Tidy the living room', 20, 3)] },
  { id: 's-bd', prof: 'hearth', type: 'repeat', n: 'Reset the bedroom', steps: [S('Reset the bedroom', 20, 3)] },
  { id: 's-g', prof: 'hearth', type: 'repeat', n: 'Garage push', steps: [S('Garage push', 45, 12)] },
  {
    id: 's-bg',
    prof: 'fellow',
    type: 'repeat',
    party: 1,
    n: 'Board game together',
    steps: [S('Board game together', 45, 3)],
  },
  { id: 's-pz', prof: 'fellow', type: 'repeat', party: 1, n: 'Puzzle session', steps: [S('Puzzle session', 40, 3)] },
  {
    id: 's-art',
    prof: 'fellow',
    type: 'repeat',
    party: 1,
    n: 'Art project together',
    steps: [S('Art project together', 45, 6)],
  },
];
// Starter quests for a kid's hero (Josh's list, December 2026). A hero ticked "This is a kid" gets these in
// place of the grown-up list above: the repeatables on her board, the chains as her own quests. Brushing teeth
// and feeding the dog are tick boxes in her routines (routines-rules.js), not quests here.
const KID_STARTER = [
  { id: 'k-room', prof: 'hearth', type: 'repeat', n: 'Tidy your room', steps: [S('Tidy your room', 15, 3)] },
  {
    id: 'k-dish',
    prof: 'hearth',
    type: 'repeat',
    n: 'Help with the dishes',
    steps: [S('Help with the dishes', 10, 2)],
  },
  {
    id: 'k-laundry',
    prof: 'hearth',
    type: 'repeat',
    n: 'Put your laundry away',
    steps: [S('Put your laundry away', 10, 2)],
  },
  { id: 'k-plants', prof: 'hearth', type: 'repeat', n: 'Water the plants', steps: [S('Water the plants', 5, 1)] },
  { id: 'k-dinner', prof: 'cook', type: 'repeat', n: 'Help make dinner', steps: [S('Help make dinner', 20, 4)] },
  { id: 'k-books', prof: 'hearth', type: 'repeat', n: 'Put all books away', steps: [S('Put all books away', 10, 2)] },
  { id: 'k-lunch', prof: 'hearth', type: 'repeat', n: 'Pack lunch', steps: [S('Pack lunch', 15, 3)] },
  {
    id: 'k-backpack',
    prof: 'hearth',
    type: 'repeat',
    n: 'Clean out backpack',
    steps: [S('Clean out backpack', 10, 2)],
  },
  {
    id: 'k-ready',
    prof: 'hearth',
    type: 'repeat',
    n: 'Getting ready for school (no help)',
    steps: [S('Getting ready for school (no help)', 15, 4)],
  },
  { id: 'k-floor', prof: 'hearth', type: 'repeat', n: 'Clean bedroom floor', steps: [S('Clean bedroom floor', 15, 3)] },
  // read: with the `readtime` switch on this opens the reading session (timer, minutes or pages) and is called "Reading"
  {
    id: 'k-read',
    prof: 'lore',
    type: 'repeat',
    read: 1,
    n: 'Read for 15 minutes',
    steps: [S('Read for 15 minutes', 15, 3)],
  },
  {
    id: 'k-study',
    prof: 'lore',
    type: 'repeat',
    n: 'Study (math, science, English)',
    steps: [S('Study (math, science, English)', 15, 4)],
  },
  {
    id: 'k-music',
    prof: 'bard',
    type: 'repeat',
    n: 'Practise your instrument',
    steps: [S('Practise your instrument', 10, 3)],
  },
  {
    id: 'k-make',
    prof: 'tink',
    type: 'repeat',
    n: 'Draw or build something',
    steps: [S('Draw or build something', 20, 3)],
  },
  { id: 'k-outside', prof: 'fellow', type: 'repeat', party: 1, n: 'Play outside', steps: [S('Play outside', 30, 2)] },
  {
    id: 'k-game',
    prof: 'fellow',
    type: 'repeat',
    party: 1,
    n: 'Board game together',
    steps: [S('Board game together', 30, 3)],
  },
  {
    id: 'k-book',
    prof: 'lore',
    type: 'chain',
    n: 'Finish a chapter book',
    steps: [
      S('Read the first part', 20, 3),
      S('Read to the middle', 20, 5),
      S('Read to the end', 20, 7),
      S('Tell the family the story', 15, 8, 1),
    ],
  },
  {
    id: 'k-bake',
    prof: 'cook',
    type: 'chain',
    n: 'Bake something for the family',
    steps: [
      S('Pick a recipe and check what you need', 10, 2),
      S('Get everything ready', 15, 4),
      S('Bake and serve it', 45, 6, 1),
    ],
  },
  {
    id: 'k-lego',
    prof: 'tink',
    type: 'chain',
    n: 'Build a Lego set',
    steps: [
      S('Sort the pieces and open the book', 10, 2),
      S('Build the first half', 20, 4),
      S('Build the rest', 20, 6),
      S('Show it off', 10, 7, 1),
    ],
  },
];
const DAILY = [
  { id: 'd-walk', prof: 'iron', st: 'END', n: 'Daily walk', min: 25, walk: 1 },
  { id: 'd-dish', prof: 'hearth', n: 'Dishes', min: 15, diff: 2 },
];
const COLORS = ['#ff8a2a', '#4fc1c6', '#c58cff', '#62c96d', '#ff8fb1', '#6fa8ff', '#f4c34f', '#ff6b5a'];
const TITLES = [
  [1, 'Wanderer'],
  [3, 'Squire of the Hearth'],
  [5, 'Adventurer'],
  [8, 'Journeyed'],
  [12, 'Hero of Home Base'],
  [20, 'Legend'],
];

// ---------- pixel art (placeholders) ----------
const ART = {
  hero: [
    '....HHHH....',
    '...HHHHHH...',
    '...HSSSSH...',
    '...SeSSeS...',
    '...SSSSSS...',
    '....SmmS....',
    '..AAOOOOAA..',
    '.AAAOOOOAAA.',
    '.SAAOGGOAAS.',
    '.S.AOOOOA.S.',
    '...BBBBBB...',
    '...BB..BB...',
    '...BB..BB...',
    '..KKK..KKK..',
  ],
  iron: ['........', 'KK....KK', 'KK....KK', 'KKKKKKKK', 'KKKKKKKK', 'KK....KK', 'KK....KK', '........'],
  bard: ['...KKKKK', '...K...K', '...K...K', '...K...K', '.KKK.KKK', 'KKKKKKKK', '.KK..KK.', '........'],
  tink: ['.K.K.K..', 'KKKKKKK.', '.KCCCK..', 'KKCCCKK.', '.KCCCK..', 'KKKKKKK.', '.K.K.K..', '........'],
  cook: ['..C..C..', '...C..C.', '........', 'KKKKKKKK', '.KKKKKK.', '.KKKKKK.', '.KKKKKK.', '..KKKK..'],
  hearth: ['......K.', '.....K..', '....K...', '...K....', '..CCC...', '.CCCCC..', 'CCCCCC..', 'C.C.C...'],
  lore: ['KKKKKKK.', 'KCCCCCK.', 'KCKKKCK.', 'KCCCCCK.', 'KCKKKCK.', 'KCCCCCK.', 'KKKKKKK.', '........'],
  fellow: ['.KK..CC.', '.KK..CC.', '........', 'KKKKCCCC', 'KKKKCCCC', '.KK..CC.', '.KK..CC.', '........'],
  walk: ['..KK....', '..KK....', '..KK....', '..KK....', '..KKKK..', '..KKKKKK', '..KKKKKK', '........'],
  dish: ['..KKKK..', '.KCCCCK.', 'KCCKKCCK', 'KCKCCKCK', 'KCKCCKCK', 'KCCKKCCK', '.KCCCCK.', '..KKKK..'],
  boss: ['.KKKKKK.', 'KKKKKKKK', 'K..KK..K', 'K..KK..K', 'KKKKKKKK', '.KK..KK.', '.K.KK.K.', '........'],
  sun: ['...K....', 'K..K..K.', '.KKKKK..', 'KKCCCKKK', '.KKKKK..', 'K..K..K.', '...K....', '........'],
  board: ['KKKKKKKK', 'KCCCCCCK', 'KCKKKKCK', 'KCCCCCCK', 'KCKKKCCK', 'KCCCCCCK', 'KKKKKKKK', '.K....K.'],
};
function spr(name, size, col, tunic) {
  const g = ART[name];
  const pal = {
    H: '#6b3e1f',
    S: '#e8b48a',
    e: '#1c1b1f',
    m: '#b97a5a',
    A: '#8a8f9c',
    O: tunic || '#ff8a2a',
    G: '#f4c34f',
    B: '#3d3a52',
    K: col || '#ff8a2a',
    C: '#f5e6cf',
  };
  const w = g[0].length,
    h = g.length;
  let r = '';
  g.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      if (ch !== '.') r += `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${pal[ch]}"/>`;
    }),
  );
  return `<svg class="spr" width="${size}" height="${(size * h) / w}" viewBox="0 0 ${w} ${h}" aria-hidden="true">${r}</svg>`;
}
