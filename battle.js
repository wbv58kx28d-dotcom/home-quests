// Monsters, materials and the three first mini-games (Josh's picks, Dec 14).
// Passive encounters lose health from real activity; active battles are won one mini-game at a time.
// weak: what hurts this monster 50% more: 'steps', 'quests' or 'battle' (mini-games).
const MONSTERS = Object.fromEntries(
  [
    ['wolf', 'Gray Wolf', 'vale', 60, 10, 'steps', ['fang', 'hide']],
    ['boar', 'Wild Boar', 'vale', 70, 12, 'quests', ['hide', 'herb']],
    ['goblin', 'Goblin Thief', 'vale', 55, 10, 'battle', ['ore', 'herb']],
    ['spider', 'Forest Spider', 'wood', 90, 14, 'battle', ['herb', 'hide']],
    ['treant', 'Angry Sapling', 'wood', 110, 13, 'quests', ['wood', 'herb']],
    ['bandit', 'Road Bandit', 'wood', 95, 15, 'steps', ['ore', 'hide']],
    ['crab', 'Giant Crab', 'coast', 120, 16, 'quests', ['fish', 'crystal']],
    ['pirate', 'Pirate Raider', 'coast', 115, 18, 'battle', ['fish', 'ore']],
    ['gnoll', 'Gnoll Raider', 'plains', 140, 18, 'steps', ['hide', 'fang']],
    ['harpy', 'Harpy', 'plains', 130, 20, 'battle', ['crystal', 'herb']],
    ['golem', 'Stone Golem', 'crag', 200, 22, 'quests', ['ore', 'crystal']],
    ['troll', 'Mountain Troll', 'crag', 210, 24, 'steps', ['hide', 'wood']],
    ['imp', 'Fire Imp', 'ash', 230, 26, 'battle', ['crystal', 'ore']],
    ['salamander', 'Lava Salamander', 'ash', 260, 26, 'quests', ['hide', 'crystal']],
    ['wyvern', 'Frost Wyvern', 'peaks', 320, 30, 'steps', ['crystal', 'fang']],
    ['wraith', 'Sky Wraith', 'peaks', 300, 32, 'battle', ['crystal', 'herb']],
  ].map(([id, n, r, hp, atk, weak, loot]) => [id, { id, n, r, hp, atk, weak, loot }]),
);
const MATS = {
  wood: 'Wood',
  ore: 'Iron ore',
  fish: 'Fish',
  herb: 'Herbs',
  fang: 'Fang',
  hide: 'Hide',
  crystal: 'Crystal',
  grain: 'Grain', // grain, obsidian and star crystal come only from gathering spots (economy G1)
  obsidian: 'Obsidian',
  star: 'Star crystal',
  // refined goods and meals, made at workshops (economy G2)
  plank: 'Planks',
  ingot: 'Iron ingot',
  leather: 'Leather',
  ration: 'Trail ration',
  stew: 'Hearty stew',
  feast: 'Harbour feast',
  // each monster's own part (class battles, docs/plans/C1-battle-classes.md): dropped by that monster only
  p_wolf: 'Silver pelt',
  p_boar: 'Boar tusk',
  p_goblin: 'Goblin buckle',
  p_spider: 'Spider silk',
  p_treant: 'Heartwood',
  p_bandit: 'Bandit badge',
  p_crab: 'Crab shell',
  p_pirate: 'Pirate coin',
  p_gnoll: 'Gnoll charm',
  p_harpy: 'Harpy feather',
  p_golem: 'Golem core',
  p_troll: 'Troll moss',
  p_imp: 'Imp ember',
  p_salamander: 'Salamander scale',
  p_wyvern: 'Wyvern frost-scale',
  p_wraith: 'Wraith wisp',
  // won from the Guardians of Cloudclimb Tower (floor 30 up); the Epic step of improving armour needs one
  trophy: 'Guardian trophy',
};
// A material's icon is art/icons/<key>.png, the monster parts too (p_<monster>.png, docs/ART-REQUESTS-COMBAT.md).
// A new material with no picture yet borrows the nearest one with a line here.
// materials whose icon file has another name (none today: the Guardian trophy has art/icons/trophy.png)
const MAT_ICON = {};
const matIc = k => MAT_ICON[k] || k;
const WEAK_TXT = { steps: 'steps', quests: 'finished quests', battle: 'active battles' };
const ENC_MAX = 3,
  ENC_DAYS = 3; // monsters on the map at once; days before one flees

// ---------- mini-games ----------
// Each takes (el, level 'easy'|'medium'|'hard', done(win)) and draws itself into el.
const MG_ICONS = [
  'sword',
  'shield',
  'ring',
  'potion',
  'scroll',
  'book',
  'hat',
  'boots',
  'amulet',
  'lute',
  'goggles',
  'pouch',
];
const mgRand = n => Math.floor(Math.random() * n);
const mgShuffle = a => {
  for (let i = a.length - 1; i > 0; i--) {
    const j = mgRand(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const mgImg = (ic, sz = 40) => `<img class="pix" src="art/icons/${ic}.png" alt="" width="${sz}" height="${sz}">`;
// Help from outside a game (a pet's battle abilities, pets P5). mul: every timer runs this much longer. add:
// milliseconds handed to the timer that's running (or the next one). timed: a timer is running. hint: set by a
// game that can give one (it removes wrong answers), cleared when the game ends. Left alone, nothing changes.
// left: how much of the last timer was left when its game ended (1 = all of it), and flawless: set by a game
// with no countdown that was played without a slip. Class battles read both to grade a critical (class-rules.js).
const mgBoost = { mul: 1, add: 0, timed: false, hint: null, left: 0, flawless: false };
function mgTimer(el, secs, onOut) {
  const bar = el.querySelector('.mgtime i');
  const t0 = performance.now();
  secs *= mgBoost.mul > 0 ? mgBoost.mul : 1;
  let extra = 0;
  mgBoost.timed = true;
  mgBoost.left = 1;
  let id = 0,
    stop = false;
  const tick = now => {
    if (stop) return;
    if (bar && !bar.isConnected) {
      stop = true;
      mgBoost.timed = false;
      return;
    }
    if (mgBoost.add > 0) {
      extra += mgBoost.add;
      mgBoost.add = 0;
    }
    const f = 1 - (now - t0) / (secs * 1000 + extra);
    mgBoost.left = Math.max(0, f);
    if (bar) bar.style.width = Math.max(0, f * 100) + '%';
    if (f <= 0) {
      stop = true;
      mgBoost.timed = false;
      onOut();
      return;
    }
    id = requestAnimationFrame(tick);
  };
  id = requestAnimationFrame(tick);
  return () => {
    stop = true;
    mgBoost.timed = false;
    cancelAnimationFrame(id);
  };
}
// a hint for a pick-the-answer game: half of the wrong answers are crossed out. isRight(button) knows the answer.
function mgHint(el, isRight) {
  mgBoost.hint = () => {
    mgBoost.hint = null;
    const wrong = mgShuffle([...el.querySelectorAll('.mgopts button')].filter(b => !b.disabled && !isRight(b)));
    wrong.slice(0, Math.ceil(wrong.length / 2)).forEach(b => {
      b.disabled = true;
      b.classList.add('out');
    });
  };
}
// The sums come from mgSum (mgbank.js): plain sums, missing numbers, number patterns and little stories.
function mgDuel(el, lv, done) {
  const { q, ans, story } = mgFresh('duel' + lv, () => mgSum(lv));
  const opts = new Set([ans]);
  while (opts.size < 4) {
    const d = ans + (mgRand(2) ? 1 : -1) * (1 + mgRand(Math.max(3, Math.round(ans * 0.15))));
    if (d >= 0) opts.add(d);
  }
  el.innerHTML = `<div class="mghead">Number duel<span>Pick the answer</span></div><div class="mgtime"><i></i></div>${story ? `<p class="mgriddle">${q}</p>` : `<div class="mgq">${q}</div>`}<div class="mgopts">${mgShuffle(
    [...opts],
  )
    .map(v => `<button data-v="${v}">${v}</button>`)
    .join('')}</div>`;
  const stop = mgTimer(el, { easy: 15, medium: 12, hard: 10 }[lv] + (story ? 10 : 0), () => finish(false));
  let over = false;
  function finish(win, btn) {
    if (over) return;
    over = true;
    stop();
    el.querySelectorAll('.mgopts button').forEach(b => {
      b.disabled = true;
      if (+b.dataset.v === ans) b.classList.add('right');
    });
    if (btn && !win) btn.classList.add('wrong');
    setTimeout(() => done(win), 650);
  }
  el.querySelectorAll('.mgopts button').forEach(b => (b.onclick = () => finish(+b.dataset.v === ans, b)));
  mgHint(el, b => +b.dataset.v === ans);
}
function mgPairs(el, lv, done) {
  const n = { easy: 3, medium: 4, hard: 6 }[lv],
    ics = mgShuffle([...MG_ICONS]).slice(0, n),
    cards = mgShuffle([...ics, ...ics]);
  const cols = n === 6 ? 4 : n;
  el.innerHTML = `<div class="mghead">Memory pairs<span>Match every pair</span></div><div class="mgtime"><i></i></div><div class="mgcards" style="grid-template-columns:repeat(${cols},minmax(0,1fr))">${cards.map((c, i) => `<button class="mgcard" data-i="${i}" aria-label="Card ${i + 1}"><span class="back"></span><span class="face">${mgImg(c, 36)}</span></button>`).join('')}</div>`;
  const stop = mgTimer(el, n * 5 + 8, () => finish(false));
  let open = [],
    matched = 0,
    over = false,
    busy = false;
  function finish(win) {
    if (over) return;
    over = true;
    stop();
    el.querySelectorAll('.mgcard').forEach(b => {
      b.disabled = true;
      b.classList.add('up');
    });
    setTimeout(() => done(win), win ? 500 : 900);
  }
  el.querySelectorAll('.mgcard').forEach(
    b =>
      (b.onclick = () => {
        if (busy || over || b.classList.contains('up')) return;
        b.classList.add('up');
        open.push(b);
        if (open.length === 2) {
          const [x, y] = open;
          open = [];
          if (cards[x.dataset.i] === cards[y.dataset.i]) {
            x.classList.add('ok');
            y.classList.add('ok');
            x.disabled = y.disabled = true;
            if (++matched === n) finish(true);
          } else {
            busy = true;
            setTimeout(() => {
              x.classList.remove('up');
              y.classList.remove('up');
              busy = false;
            }, 600);
          }
        }
      }),
  );
}
// Patterns are in RUNE_PATS (mgbank.js). The row can start part way into the pattern, and from medium up the gap
// is sometimes in the middle of the row instead of at the end.
function mgRune(el, lv, done) {
  const pats = RUNE_PATS[lv];
  const { p, at, show, gap, ics } = mgFresh('rune' + lv, () => {
    const p = pats[mgRand(pats.length)],
      at = mgRand(p.length),
      show = Math.max(5, p.length * 2),
      mid = { easy: 0, medium: 0.3, hard: 0.5 }[lv],
      gap = Math.random() < mid ? p.length + mgRand(show - p.length) : show,
      ics = mgShuffle([...MG_ICONS]).slice(0, new Set(p).size);
    return { id: `${p}:${at}:${gap === show ? 'end' : gap}`, p, at, show, gap, ics };
  });
  const letters = [...new Set(p)],
    map = Object.fromEntries(letters.map((l, i) => [l, ics[i]])),
    seq = Array.from({ length: show + 1 }, (_, i) => map[p[(at + i) % p.length]]),
    ans = seq[gap],
    row = gap === show ? seq.slice(0, show) : seq;
  const opts = mgShuffle([...new Set([ans, ...mgShuffle(MG_ICONS.filter(x => x !== ans)).slice(0, 3)])]).slice(0, 4);
  if (!opts.includes(ans)) opts[0] = ans;
  el.innerHTML = `<div class="mghead">Rune lock<span>${gap === show ? 'What comes next?' : 'What is missing?'}</span></div><div class="mgtime"><i></i></div><div class="mgseq">${row
    .map((ic, i) => (i === gap ? '<span class="q">?</span>' : `<span>${mgImg(ic, 30)}</span>`))
    .join('')}${gap === show ? '<span class="q">?</span>' : ''}</div><div class="mgopts">${mgShuffle(opts)
    .map(ic => `<button data-v="${ic}" aria-label="${ic}">${mgImg(ic, 34)}</button>`)
    .join('')}</div>`;
  const stop = mgTimer(el, { easy: 15, medium: 13, hard: 11 }[lv], () => finish(false));
  let over = false;
  function finish(win, btn) {
    if (over) return;
    over = true;
    stop();
    el.querySelectorAll('.mgopts button').forEach(b => {
      b.disabled = true;
      if (b.dataset.v === ans) b.classList.add('right');
    });
    if (btn && !win) btn.classList.add('wrong');
    setTimeout(() => done(win), 700);
  }
  el.querySelectorAll('.mgopts button').forEach(b => (b.onclick = () => finish(b.dataset.v === ans, b)));
}
const MINIGAMES = [mgDuel, mgRune, mgPairs];

// ---------- the other five mini-games (Dec 14) ----------
const mgArt = (f, sz = 28) => `<img class="pix mgico" src="art/mg/${f}.png" alt="" width="${sz}" height="${sz}">`;
const mgHead = (ic, t, s) => `<div class="mghead"><b>${mgArt(ic)}${t}</b><span>${s}</span></div>`;
// What she has seen lately, kept on this device across visits (localStorage hq-mgseen: {list key: [ids, oldest
// first]}), so a riddle, word or sum doesn't come back until the rest of its list has had a turn.
const MG_SEEN_KEY = 'hq-mgseen',
  MG_SEEN_MAX = 400;
let mgSeenAll = null;
function mgSeenGet(key) {
  if (!mgSeenAll) {
    try {
      mgSeenAll = JSON.parse(localStorage.getItem(MG_SEEN_KEY));
    } catch (e) {}
    if (!mgSeenAll || typeof mgSeenAll !== 'object' || Array.isArray(mgSeenAll)) mgSeenAll = {};
  }
  return Array.isArray(mgSeenAll[key]) ? mgSeenAll[key] : [];
}
function mgSeenPut(key, ids) {
  mgSeenAll[key] = ids.slice(-MG_SEEN_MAX);
  try {
    localStorage.setItem(MG_SEEN_KEY, JSON.stringify(mgSeenAll));
  } catch (e) {}
}
const mgId = x => String(Array.isArray(x) ? x[0] : x).toLowerCase();
// One item of a list she hasn't had lately. Once she has had all of it, the older half comes back first, so the
// last ones she saw stay away the longest. Items are known by their first entry (the riddle, the word).
function mgPick(list, key) {
  const ids = new Set(list.map(mgId));
  let seen = mgSeenGet(key).filter(i => ids.has(i)),
    left = list.filter(x => !seen.includes(mgId(x)));
  if (!left.length) {
    const k = Math.floor(list.length / 2);
    seen = k ? seen.slice(-k) : [];
    left = list.filter(x => !seen.includes(mgId(x)));
  }
  const x = left[mgRand(left.length)];
  mgSeenPut(key, [...seen, mgId(x)]);
  return x;
}
// A made-up question that isn't one of her last `keep` of that kind. make() returns {id, ...}; a few tries.
function mgFresh(key, make, keep = 150) {
  const seen = mgSeenGet(key);
  let q,
    age = Infinity;
  // none new in a few tries: take the one she saw longest ago
  for (let i = 0; i < 40 && age >= 0; i++) {
    const c = make(),
      a = seen.indexOf(c.id);
    if (a < age) [q, age] = [c, a];
  }
  mgSeenPut(key, [...seen.filter(i => i !== q.id), q.id].slice(-keep));
  return q;
}

// Family word lists (plan 17): wordlists.js fills these in. Left alone, the games use only their own lists.
const MG_FAM = { words: () => [], riddles: () => [] };
// Word forge: put the letters back in order, or pick the right spelling.
const WORDS = {
  easy: [
    ['owl', 'Hoots at night'],
    ['fox', 'Clever, with a bushy tail'],
    ['sun', 'Bright in the sky'],
    ['map', 'Shows the way'],
    ['gem', 'A shiny stone'],
    ['cup', 'You drink from it'],
    ['hat', 'Goes on your head'],
    ['bow', 'Shoots arrows'],
    ['axe', 'Chops wood'],
    ['key', 'Opens a lock'],
    ['egg', 'A dragon hatches from one'],
    ['ring', 'Worn on a finger'],
    ['frog', 'Green and hops'],
    ['king', 'Wears a crown'],
    ['bell', 'Rings in a tower'],
    ['fish', 'Swims in the lake'],
    ['moon', 'Shines at night'],
    ['tree', 'Grows in the forest'],
    ['star', 'Twinkles above'],
    ['boat', 'Floats on water'],
    ['cake', 'A sweet treat'],
    ['bear', 'Big, furry, loves honey'],
    ['gold', 'Coins are made of it'],
    ['nest', "A bird's home"],
  ],
  medium: [
    ['sword', "A knight's blade"],
    ['shield', 'Blocks a blow'],
    ['dragon', 'Breathes fire'],
    ['castle', 'A royal home'],
    ['potion', 'Brewed by an alchemist'],
    ['wizard', 'Casts spells'],
    ['forest', 'Full of trees'],
    ['knight', 'Rides into battle'],
    ['candle', 'Lights a dark room'],
    ['bridge', 'Crosses a river'],
    ['goblin', 'Small, green and sneaky'],
    ['cloak', 'Worn over the shoulders'],
    ['tower', 'Tall and made of stone'],
    ['river', 'Flows to the sea'],
    ['flame', 'Part of a fire'],
    ['crown', 'A royal hat'],
    ['armor', 'Metal you wear'],
    ['honey', 'Bees make it'],
    ['magic', 'What a spell uses'],
    ['quest', "A hero's journey"],
  ],
  hard: [
    ['lantern', 'Carried to light the way'],
    ['kingdom', 'Land ruled by a king'],
    ['treasure', 'Buried in a chest'],
    ['dungeon', 'A cell under the castle'],
    ['compass', 'Always points north'],
    ['journey', 'A long trip'],
    ['warrior', 'A brave fighter'],
    ['phoenix', 'Rises from its ashes'],
    ['griffin', 'Half eagle, half lion'],
    ['harvest', 'Gathering the crops'],
    ['mountain', 'Taller than a hill'],
    ['scabbard', 'Holds a sword'],
    ['blizzard', 'A wild snowstorm'],
    ['alchemist', 'Turns lead to gold'],
    ['enchanted', 'Under a spell'],
    ['shipwreck', 'A sunken boat'],
  ],
};
const SPELL = {
  medium: [
    ['friend', 'freind', 'frend', 'friand'],
    ['because', 'becuase', 'becouse', 'beacause'],
    ['believe', 'beleive', 'belive', 'beleave'],
    ['castle', 'castel', 'cassle', 'casle'],
    ['knight', 'night', 'knite', 'kniht'],
    ['wizard', 'wizzard', 'wisard', 'wizerd'],
    ['potion', 'posion', 'potoin', 'pocion'],
    ['weird', 'wierd', 'wird', 'weerd'],
    ['island', 'iland', 'ilsand', 'islend'],
    ['answer', 'anser', 'awnser', 'answar'],
    ['different', 'diffrent', 'diferent', 'differant'],
    ['library', 'libary', 'liberry', 'librery'],
  ],
  hard: [
    ['necessary', 'neccessary', 'necessery', 'nessesary'],
    ['separate', 'seperate', 'separite', 'seprate'],
    ['rhythm', 'rythm', 'rhythym', 'rythem'],
    ['definitely', 'definately', 'definitly', 'defenitely'],
    ['recommend', 'reccomend', 'recomend', 'reccommend'],
    ['embarrass', 'embarass', 'embarras', 'embaress'],
    ['mischievous', 'mischievious', 'mischevious', 'mischeivous'],
    ['privilege', 'privelege', 'priviledge', 'privilage'],
    ['occasion', 'ocassion', 'occassion', 'ocasion'],
    ['calendar', 'calender', 'calandar', 'calander'],
    ['tomorrow', 'tommorow', 'tommorrow', 'tomorow'],
    ['guarantee', 'garantee', 'guarentee', 'gaurantee'],
  ],
};
// A pick-one-of-four round with text answers: head and body are HTML, opts the answers, ans the right one.
function mgChoose(el, lv, head, body, opts, ans, secs, done) {
  const q = v => String(v).replace(/"/g, '&quot;');
  el.innerHTML = `${head}<div class="mgtime"><i></i></div>${body}<div class="mgopts txt">${mgShuffle([...opts])
    .map(w => `<button data-v="${q(w)}">${w}</button>`)
    .join('')}</div>`;
  const stop = mgTimer(el, secs, () => finish(false));
  let over = false;
  function finish(win, btn) {
    if (over) return;
    over = true;
    stop();
    el.querySelectorAll('.mgopts button').forEach(b => {
      b.disabled = true;
      if (b.dataset.v === ans) b.classList.add('right');
    });
    if (btn && !win) btn.classList.add('wrong');
    setTimeout(() => done(win), win ? 700 : 1300);
  }
  el.querySelectorAll('.mgopts button').forEach(b => (b.onclick = () => finish(b.dataset.v === ans, b)));
  mgHint(el, b => b.dataset.v === ans);
}
// Word forge, four ways: put the letters back in order; pick the right spelling (medium up); fill in the missing
// letter; or (easy) pick the word that fits the clue.
function mgWord(el, lv, done) {
  const roll = Math.random(),
    mode =
      lv === 'easy'
        ? roll < 0.5
          ? 'build'
          : roll < 0.75
            ? 'gap'
            : 'match'
        : roll < 0.4
          ? 'build'
          : roll < 0.7
            ? 'spell'
            : 'gap';
  const fam = MG_FAM.words(lv),
    pickWord = key => (fam.length && mgRand(2) === 0 ? mgPick(fam, 'fam' + key + lv) : mgPick(WORDS[lv], key + lv));
  if (mode === 'spell') {
    const set = mgPick(SPELL[lv], 'spell' + lv);
    return mgChoose(
      el,
      lv,
      mgHead('hammer', 'Word forge', 'Which one is spelled right?'),
      '',
      set,
      set[0],
      { medium: 15, hard: 14 }[lv],
      done,
    );
  }
  if (mode === 'gap') {
    const [word, clue] = pickWord('gap'),
      g = mgWordGap(word);
    return mgChoose(
      el,
      lv,
      mgHead('hammer', 'Word forge', 'Which letter is missing?'),
      `<p class="mgclue">${clue}</p><div class="mgq">${g.shown}</div>`,
      g.opts,
      g.ans,
      { easy: 20, medium: 16, hard: 15 }[lv],
      done,
    );
  }
  if (mode === 'match') {
    const [word, clue] = mgPick(WORDS[lv], 'match' + lv),
      others = mgShuffle(WORDS[lv].filter(w => w[0] !== word)).slice(0, 3);
    return mgChoose(
      el,
      lv,
      mgHead('hammer', 'Word forge', 'Which word fits the clue?'),
      `<p class="mgriddle">${clue}</p>`,
      [word, ...others.map(w => w[0])],
      word,
      22,
      done,
    );
  }
  const [word, clue] = pickWord('word'),
    W = word.toUpperCase();
  let tiles;
  do tiles = mgShuffle([...W]);
  while (tiles.join('') === W);
  el.innerHTML = `${mgHead('hammer', 'Word forge', 'Put the letters in order')}<div class="mgtime"><i></i></div><p class="mgclue">${clue}</p><div class="mgslots">${[...W].map((_, i) => `<button class="slot" data-s="${i}" aria-label="Letter ${i + 1}"></button>`).join('')}</div><div class="mgtiles">${tiles.map((c, i) => `<button class="tile" data-t="${i}">${c}</button>`).join('')}</div>`;
  const slots = [...el.querySelectorAll('.slot')],
    tbtn = [...el.querySelectorAll('.tile')],
    placed = [];
  const stop = mgTimer(el, { easy: 35, medium: 32, hard: 32 }[lv], () => finish(false));
  let over = false;
  const draw = () =>
    slots.forEach((s, i) => {
      s.textContent = placed[i] != null ? tiles[placed[i]] : '';
      s.classList.toggle('on', placed[i] != null);
    });
  function finish(win) {
    if (over) return;
    over = true;
    stop();
    slots.forEach((s, i) => {
      s.textContent = W[i];
      s.classList.add(win ? 'ok' : 'show');
    });
    tbtn.forEach(b => (b.disabled = true));
    setTimeout(() => done(win), win ? 600 : 1100);
  }
  tbtn.forEach(
    b =>
      (b.onclick = () => {
        if (over || b.classList.contains('used')) return;
        placed.push(+b.dataset.t);
        b.classList.add('used');
        draw();
        if (placed.length === W.length) {
          const guess = placed.map(i => tiles[i]).join('');
          if (guess === W) return finish(true);
          const box = el.querySelector('.mgslots');
          box.classList.remove('shake');
          void box.offsetWidth;
          box.classList.add('shake');
          setTimeout(() => {
            if (over) return;
            placed.length = 0;
            tbtn.forEach(t => t.classList.remove('used'));
            draw();
          }, 450);
        }
      }),
  );
  slots.forEach(
    s =>
      (s.onclick = () => {
        if (over || !placed.length) return;
        const i = placed.pop();
        tbtn[i].classList.remove('used');
        draw();
      }),
  );
}

// Path puzzle: turn the road tiles until the path runs from your hero to the chest.
// Sides: 0 up, 1 right, 2 down, 3 left. Straight joins 1-3 and corner joins 3-2 before turning; each turn adds 1.
const PATH_BASE = { s: [1, 3], c: [3, 2] };
const pathSides = (t, r) => (t.k === 'g' ? [] : PATH_BASE[t.k].map(d => (d + r) % 4));
function mgPath(el, lv, done) {
  const N = { easy: 3, medium: 4, hard: 5 }[lv],
    D = [
      [-1, 0],
      [0, 1],
      [1, 0],
      [0, -1],
    ];
  let path;
  const r0 = mgRand(N),
    r1 = mgRand(N);
  for (let tries = 0; tries < 200 && !path; tries++) {
    const seen = new Set([r0 * N]),
      p = [[r0, 0]];
    const walk = () => {
      const [r, c] = p[p.length - 1];
      if (c === N - 1 && r === r1) return p.length >= N + (lv === 'easy' ? 0 : 2);
      for (const d of mgShuffle([0, 1, 2, 3])) {
        const nr = r + D[d][0],
          nc = c + D[d][1],
          k = nr * N + nc;
        if (nr < 0 || nc < 0 || nr >= N || nc >= N || seen.has(k)) continue;
        seen.add(k);
        p.push([nr, nc]);
        if (walk()) return true;
        p.pop();
        seen.delete(k);
      }
      return false;
    };
    if (walk()) path = p;
  }
  const T = Array.from({ length: N * N }, () => ({ k: mgRand(3) ? (mgRand(2) ? 's' : 'c') : 'g', r: 0 }));
  path.forEach(([r, c], i) => {
    const into = i
      ? (() => {
          const [pr, pc] = path[i - 1];
          return D.findIndex(d => d[0] === pr - r && d[1] === pc - c);
        })()
      : 3;
    const out =
      i < path.length - 1
        ? (() => {
            const [nr, nc] = path[i + 1];
            return D.findIndex(d => d[0] === nr - r && d[1] === nc - c);
          })()
        : 1;
    const k = (into + 2) % 4 === out ? 's' : 'c',
      t = T[r * N + c];
    t.k = k;
    t.r = [0, 1, 2, 3].find(q => {
      const s = pathSides(t, q);
      return s.includes(into) && s.includes(out);
    });
  });
  const lit = () => {
    const on = new Set();
    let r = r0,
      c = 0,
      from = 3;
    for (let g = 0; g < N * N; g++) {
      if (r < 0 || c < 0 || r >= N || c >= N) return { on, win: false };
      const s = pathSides(T[r * N + c], T[r * N + c].r);
      if (!s.includes(from)) return { on, win: false };
      on.add(r * N + c);
      const out = s.find(x => x !== from);
      if (c === N - 1 && r === r1 && out === 1) return { on, win: true };
      r += D[out][0];
      c += D[out][1];
      from = (out + 2) % 4;
    }
    return { on, win: false };
  };
  do
    T.forEach(t => {
      if (t.k !== 'g') t.r = mgRand(4);
    });
  while (lit().win);
  const cell = `min(${Math.floor(300 / N)}px,calc((100vw - 140px)/${N}))`;
  el.innerHTML = `${mgHead('chest', 'Path puzzle', 'Tap tiles to turn them')}<div class="mgtime"><i></i></div><div class="mgpath" style="grid-template-columns:40px repeat(${N},${cell}) 40px;grid-auto-rows:${cell}">${Array.from(
    { length: N },
    (_, r) =>
      [
        `<span class="pend" style="grid-row:${r + 1}">${r === r0 ? mgArt('start', 40) : ''}</span>`,
        ...Array.from({ length: N }, (_, c) => {
          const i = r * N + c,
            t = T[i];
          return `<button class="ptile" data-i="${i}" style="grid-row:${r + 1}" aria-label="Tile ${r + 1}-${c + 1}">${t.k === 'g' ? '' : `<img class="pix" src="art/mg/path-${t.k === 's' ? 'straight' : 'corner'}.png" alt="">`}</button>`;
        }),
        `<span class="pend" style="grid-row:${r + 1}">${r === r1 ? mgArt('chest', 40) : ''}</span>`,
      ].join(''),
  ).join('')}</div>`;
  const btns = [...el.querySelectorAll('.ptile')],
    turns = T.map(t => t.r);
  const draw = () => {
    const L = lit();
    btns.forEach((b, i) => {
      const im = b.querySelector('img');
      if (im) im.style.transform = `rotate(${turns[i] * 90}deg)`;
      b.classList.toggle('lit', L.on.has(i));
    });
    return L.win;
  };
  draw();
  const stop = mgTimer(el, { easy: 40, medium: 50, hard: 60 }[lv], () => finish(false));
  let over = false;
  function finish(win) {
    if (over) return;
    over = true;
    stop();
    btns.forEach(b => (b.disabled = true));
    el.querySelector('.mgpath').classList.add(win ? 'won' : 'lost');
    setTimeout(() => done(win), win ? 700 : 900);
  }
  btns.forEach(
    (b, i) =>
      (b.onclick = () => {
        if (over || T[i].k === 'g') return;
        T[i].r = (T[i].r + 1) % 4;
        turns[i]++;
        if (draw()) finish(true);
      }),
  );
}

// Rhythm strike: drum beats slide toward the ring; tap as each one lands.
let mgAudio = null;
const mgSoundOn = () => {
  try {
    return localStorage.getItem('hq-mgsound') !== 'off';
  } catch (e) {
    return false;
  }
};
function mgTone(f, dur, vol, type = 'sine') {
  if (!mgSoundOn()) return;
  try {
    mgAudio = mgAudio || new (window.AudioContext || window.webkitAudioContext)();
    const a = mgAudio,
      t = a.currentTime,
      o = a.createOscillator(),
      g = a.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(f * 0.5, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(a.destination);
    o.start(t);
    o.stop(t + dur);
  } catch (e) {}
}
function mgRhythm(el, lv, done) {
  const cfg = {
    easy: { bpm: 72, n: 6, gaps: [1, 1, 2], win: 0.2 },
    medium: { bpm: 88, n: 8, gaps: [1, 1, 1, 2, 0.5], win: 0.15 },
    hard: { bpm: 100, n: 10, gaps: [1, 0.5, 0.5, 1, 1.5], win: 0.11 },
  }[lv];
  const beat = 60 / cfg.bpm,
    lead = 3;
  let b = lead;
  const notes = [];
  for (let i = 0; i < cfg.n; i++) {
    notes.push({ t: b * beat, hit: false, miss: false });
    b += cfg.gaps[mgRand(cfg.gaps.length)];
  }
  const end = notes[notes.length - 1].t + 1.2,
    need = Math.ceil(cfg.n * 0.7),
    speed = 1 / (2.5 * beat); // a note crosses the lane in 2.5 beats
  el.innerHTML = `${mgHead('drum', 'Rhythm strike', `Hit ${need} of ${cfg.n} beats`)}<div class="mgtime"><i></i></div><div class="mglane"><span class="ring"></span>${notes.map((_, i) => `<span class="note" data-n="${i}"></span>`).join('')}<span class="mgfb"></span></div><div class="mgdrumrow"><button class="mgdrum" aria-label="Strike the drum">${mgArt('drum', 56)}<span class="lbl">Strike<span class="combo" aria-live="polite">&nbsp;</span></span></button><button class="ghost mini mgsnd" aria-label="Sound">${mgSoundOn() ? 'Sound on' : 'Sound off'}</button></div>`;
  const lane = el.querySelector('.mglane'),
    ring = lane.querySelector('.ring'),
    fb = el.querySelector('.mgfb'),
    cb = el.querySelector('.combo'),
    nEl = [...el.querySelectorAll('.note')],
    bar = el.querySelector('.mgtime i'),
    box = el.closest('.mg') || el;
  const btn = el.querySelector('.mgdrum');
  let t0 = 0,
    over = false,
    hits = 0,
    offs = 0,
    combo = 0,
    ticked = -1,
    raf = 0;
  const now = () => (performance.now() - t0) / 1000,
    RING = 40; // ring centre, px from the lane's left edge (matches CSS)
  const replay = (node, cls) => {
    node.classList.remove(cls);
    void node.offsetWidth;
    node.classList.add(cls);
  };
  const flash = (t, c) => {
    fb.textContent = t;
    fb.className = 'mgfb ' + c;
    void fb.offsetWidth;
    fb.classList.add('go');
  };
  function burst(kind) {
    // sparks and a shockwave from the ring
    const n = kind === 'perfect' ? 12 : 7;
    for (let i = 0; i < n; i++) {
      const sp = document.createElement('span'),
        a = (i / n) * Math.PI * 2 + Math.random() * 0.4,
        r = (kind === 'perfect' ? 46 : 32) + Math.random() * 14;
      sp.className = 'spark ' + kind;
      sp.style.setProperty('--dx', Math.cos(a) * r + 'px');
      sp.style.setProperty('--dy', Math.sin(a) * r * 0.6 + 'px');
      lane.append(sp);
      setTimeout(() => sp.remove(), 600);
    }
    const w = document.createElement('span');
    w.className = 'wave ' + kind;
    lane.append(w);
    setTimeout(() => w.remove(), 600);
  }
  function setCombo() {
    cb.textContent = combo >= 2 ? `${combo}× combo` : '\u00a0';
    lane.classList.toggle('hot', combo >= 3);
    if (combo >= 2) replay(cb, 'bump');
  }
  function strike() {
    if (over || !t0) return;
    mgTone(150, 0.18, 0.5, 'triangle');
    replay(btn, 'bounce');
    const tn = now();
    let best = -1,
      bd = 9;
    notes.forEach((n, i) => {
      if (n.hit || n.miss) return;
      const d = Math.abs(n.t - tn);
      if (d < bd) {
        bd = d;
        best = i;
      }
    });
    if (best >= 0 && bd <= cfg.win) {
      const perfect = bd <= cfg.win / 2,
        kind = perfect ? 'perfect' : 'good';
      notes[best].hit = true;
      hits++;
      combo++;
      nEl[best].classList.add('hit');
      ring.classList.remove('pulse', 'perfect', 'good', 'bad');
      void ring.offsetWidth;
      ring.classList.add('pulse', kind);
      replay(lane, 'flash');
      burst(kind);
      if (perfect) {
        mgTone(880, 0.22, 0.12);
        replay(box, 'mgshake2');
        try {
          navigator.vibrate && navigator.vibrate(15);
        } catch (e) {}
      }
      flash(perfect ? 'Perfect!' : 'Good', kind);
      setCombo();
    } else {
      offs++;
      combo = 0;
      setCombo();
      ring.classList.remove('pulse', 'perfect', 'good', 'bad');
      void ring.offsetWidth;
      ring.classList.add('bad');
      replay(lane, 'oops');
      flash('Off beat', 'off');
    }
  }
  function frame() {
    if (over) return;
    if (!lane.isConnected) {
      over = true;
      return;
    }
    const tn = now(),
      w = lane.clientWidth;
    const bi = Math.floor(tn / beat);
    if (bi !== ticked && tn >= 0) {
      ticked = bi;
      mgTone(bi < lead ? 660 : 520, 0.05, 0.08);
      replay(ring, 'tick');
    }
    notes.forEach((n, i) => {
      const x = RING + (n.t - tn) * speed * w;
      nEl[i].style.transform = `translateX(${x}px)`;
      nEl[i].style.opacity = x > w + 14 ? 0 : 1;
      if (!n.hit && !n.miss && tn - n.t > cfg.win) {
        n.miss = true;
        nEl[i].classList.add('miss');
        combo = 0;
        setCombo();
        ring.classList.remove('pulse', 'perfect', 'good', 'bad');
        void ring.offsetWidth;
        ring.classList.add('bad');
      }
    });
    if (bar) bar.style.width = Math.max(0, 100 * (1 - tn / end)) + '%';
    if (tn >= end || (hits - offs >= need && notes.every(n => n.hit || n.miss))) return finish();
    raf = requestAnimationFrame(frame);
  }
  function finish() {
    if (over) return;
    over = true;
    cancelAnimationFrame(raf);
    const win = hits - Math.floor(offs / 2) >= need;
    mgBoost.flawless = hits === cfg.n && !offs;
    btn.disabled = true;
    flash(`${hits} of ${cfg.n}`, win ? 'good' : 'off');
    if (win) burst('perfect');
    setTimeout(() => done(win), 900);
  }
  btn.addEventListener('pointerdown', e => {
    e.preventDefault();
    strike();
  });
  btn.addEventListener('keydown', e => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      if (!e.repeat) strike();
    }
  });
  el.querySelector('.mgsnd').onclick = e => {
    try {
      localStorage.setItem('hq-mgsound', mgSoundOn() ? 'off' : 'on');
    } catch (x) {}
    e.target.textContent = mgSoundOn() ? 'Sound on' : 'Sound off';
  };
  t0 = performance.now();
  btn.focus({ preventScroll: true });
  raf = requestAnimationFrame(frame);
}

// Calm focus: a hold makes the circle grow (breathe in), letting go makes it shrink (breathe out). The circle only
// moves while the finger does its part, so nobody can fall out of step without seeing it. Running out of time is
// the one way to lose. A win heals and steadies your next strike. The words sit above the circle, clear of the
// hand, and until the first press a pretend fingertip shows how it goes.
function mgCalm(el, lv, done) {
  const cfg = {
      easy: { n: 3, half: 4, time: 44 },
      medium: { n: 4, half: 4, time: 50 },
      hard: { n: 4, half: 5, time: 54 },
    }[lv],
    grace = 0.6;
  el.innerHTML = `${mgHead('lotus', 'Calm focus', `${cfg.n} slow breaths`)}<div class="mgtime"><i></i></div><div class="mgcalm wait"><p class="cue">Press and hold</p><p class="sub calmsay">The circle grows while you hold it</p><button class="orb" aria-label="Hold to breathe in, let go to breathe out"><span class="ring"></span><span class="core">${mgArt('lotus', 48)}</span><span class="tip"></span></button><p class="sub calmtip">Hold until it is big, then let go until it is small.</p></div>`;
  const pad = el.querySelector('.mgcalm'),
    orb = el.querySelector('.orb'),
    ring = el.querySelector('.ring'),
    cue = el.querySelector('.cue'),
    say = el.querySelector('.calmsay'),
    tip = el.querySelector('.calmtip'),
    bar = el.querySelector('.mgtime i');
  let held = false,
    inhale = true,
    p = 0, // seconds into this half of the breath
    n = 0, // breaths finished
    wrong = 0, // seconds the finger has been doing the opposite
    t0 = 0,
    begun = false,
    over = false,
    last = 0;
  const put = (e, s) => e.textContent !== s && (e.textContent = s);
  const hold = () => {
      if (over) return;
      held = true;
      pad.classList.add('held');
      if (begun) return;
      begun = true;
      t0 = last = performance.now();
      pad.classList.remove('wait');
      requestAnimationFrame(frame);
    },
    up = () => {
      held = false;
      pad.classList.remove('held');
    };
  // anywhere around the circle counts, so a small finger beside it isn't a miss
  pad.addEventListener('pointerdown', e => {
    e.preventDefault();
    try {
      pad.setPointerCapture(e.pointerId);
    } catch (x) {}
    hold();
  });
  pad.addEventListener('pointerup', up);
  pad.addEventListener('pointercancel', up);
  pad.addEventListener('contextmenu', e => e.preventDefault());
  orb.addEventListener('keydown', e => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      hold();
    }
  });
  orb.addEventListener('keyup', up);
  orb.addEventListener('blur', up);
  function turn() {
    p = wrong = 0;
    inhale = !inhale;
    if (inhale) n++;
    if (n >= cfg.n) return finish(true);
    mgTone(inhale ? 392 : 294, 0.35, 0.12);
    try {
      navigator.vibrate && navigator.vibrate(25);
    } catch (e) {}
  }
  function frame(nowMs) {
    if (over) return;
    if (!orb.isConnected) {
      over = true;
      return;
    }
    const dt = Math.max(0, Math.min(0.1, (nowMs - last) / 1000));
    last = nowMs;
    // the time bar runs on the clock, like every other game's
    const spent = (nowMs - t0) / 1000;
    if (held === inhale) {
      wrong = 0;
      p += dt;
      if (p >= cfg.half) turn();
    } else wrong += dt;
    if (over) return;
    if (spent >= cfg.time) return finish(false);
    const f = inhale ? p / cfg.half : 1 - p / cfg.half,
      off = wrong > grace;
    ring.style.transform = `scale(${0.45 + 0.55 * (0.5 - 0.5 * Math.cos(Math.PI * f))})`;
    put(cue, inhale ? 'Hold' : 'Let go');
    put(
      say,
      off
        ? inhale
          ? 'Press the circle and keep holding'
          : 'Lift your finger off the screen'
        : `${inhale ? 'Breathe in' : 'Breathe out'} · ${Math.ceil(cfg.half - p)}`,
    );
    put(tip, `Breath ${n + 1} of ${cfg.n}`);
    pad.classList.toggle('out', !inhale);
    pad.classList.toggle('off', off);
    if (bar) bar.style.width = 100 * (1 - spent / cfg.time) + '%';
    requestAnimationFrame(frame);
  }
  function finish(win) {
    over = true;
    orb.disabled = true;
    pad.classList.remove('off', 'out', 'held');
    pad.classList.add('end');
    if (!win && bar) bar.style.width = '0%';
    put(cue, win ? 'Calm' : 'Out of time');
    put(say, win ? `${cfg.n} slow breaths` : `${n} of ${cfg.n} breaths`);
    put(tip, win ? '' : 'Hold until it is big, then let go until it is small.');
    setTimeout(() => done(win, { calm: true }), win ? 1000 : 2000);
  }
}

// Lore riddle: riddles and fantasy trivia, four answers each.
const RIDDLES = {
  easy: [
    ['What has to be broken before you can use it?', 'An egg', 'A box', 'A stick', 'A loaf'],
    ['I have hands but I cannot clap. What am I?', 'A clock', 'A glove', 'A tree', 'A statue'],
    ['What has a head and a tail but no body?', 'A coin', 'A snake', 'A comet', 'A kite'],
    ['Which creature breathes fire in many stories?', 'A dragon', 'A unicorn', 'A mermaid', 'A gnome'],
    ['What gets wetter the more it dries?', 'A towel', 'A sponge', 'Rain', 'Soap'],
    ['What has keys but cannot open a lock?', 'A piano', 'A door', 'A map', 'A ring'],
    ['What has one eye but cannot see?', 'A needle', 'A fish', 'A cyclops', 'A coin'],
    ['What does a wizard often wave to cast a spell?', 'A wand', 'A fork', 'A ladder', 'A shovel'],
    ['What goes up but never comes down?', 'Your age', 'A ball', 'A bird', 'Rain'],
    ['What has many teeth but cannot bite?', 'A comb', 'A shark', 'A dog', 'A dragon'],
    ['What runs but never walks?', 'A river', 'A rock', 'A chair', 'A book'],
    ['A unicorn has one...', 'Horn', 'Wing', 'Eye', 'Leg'],
    ['What can you catch but not throw?', 'A cold', 'A ball', 'A fish', 'A frisbee'],
    ['What has a neck but no head?', 'A bottle', 'A snake', 'A horse', 'A lamp'],
    ['Where does a dragon keep its gold?', 'In its lair', 'In a bakery', 'In a library', 'On a boat'],
    ['What is full of holes but still holds water?', 'A sponge', 'A net', 'A sieve', 'A fence'],
    ['I am tall when I am young and short when I am old. What am I?', 'A candle', 'A tree', 'A giant', 'A ladder'],
    ['What do knights ride into battle?', 'Horses', 'Cows', 'Goats', 'Pigs'],
  ],
  medium: [
    ['What month has 28 days?', 'All of them', 'February', 'June', 'March'],
    ['The more you take, the more you leave behind. What are they?', 'Footsteps', 'Coins', 'Cookies', 'Apples'],
    ['What can travel around the world while staying in a corner?', 'A stamp', 'A spider', 'A map', 'A ghost'],
    [
      'What has cities but no houses, forests but no trees, and water but no fish?',
      'A map',
      'A painting',
      'A dream',
      'A snow globe',
    ],
    ['What belongs to you, but others use it more than you do?', 'Your name', 'Your shoes', 'Your bed', 'Your coat'],
    ['A griffin is a mix of which two animals?', 'Eagle and lion', 'Horse and fish', 'Bat and wolf', 'Owl and bear'],
    ['Which bird is said to rise again from its own ashes?', 'The phoenix', 'The raven', 'The harpy', 'The roc'],
    ['A centaur is half human and half...', 'Horse', 'Goat', 'Bull', 'Eagle'],
    ['What is a group of wolves called?', 'A pack', 'A herd', 'A flock', 'A school'],
    ['What gets bigger the more you take away from it?', 'A hole', 'A pile', 'A cake', 'A shadow'],
    ['What has words but never speaks?', 'A book', 'A parrot', 'A bell', 'A drum'],
    ['What can fill a room but takes up no space?', 'Light', 'Water', 'Air in a jar', 'Furniture'],
    ['What armor is made of many tiny linked rings?', 'Chain mail', 'Plate', 'Leather', 'Silk'],
    ['I speak without a mouth and hear without ears. What am I?', 'An echo', 'A ghost', 'A letter', 'A shell'],
    ['What has thirteen hearts but no other organs?', 'A deck of cards', 'A dragon', 'A hydra', 'A cabbage'],
    ['What does a blacksmith hammer hot metal on?', 'An anvil', 'A table', 'A barrel', 'A boulder'],
    ['What can you keep after giving it to someone?', 'Your word', 'Your gold', 'Your sword', 'Your bread'],
    ['What is always in front of you but cannot be seen?', 'The future', 'Your nose', 'The wind', 'A mirror'],
  ],
  hard: [
    ['In Greek myth, who flew too close to the sun on wings of wax?', 'Icarus', 'Hercules', 'Perseus', 'Jason'],
    ['Which Norse god carries a hammer and rules thunder?', 'Thor', 'Odin', 'Loki', 'Freyr'],
    ['Which metal was said to harm werewolves?', 'Silver', 'Iron', 'Copper', 'Tin'],
    ['Which gorgon turned people to stone with a glance?', 'Medusa', 'Circe', 'Athena', 'Echo'],
    ['Excalibur is the sword of which legendary king?', 'Arthur', 'Richard', 'Alfred', 'Charlemagne'],
    [
      'What comes once in a minute, twice in a moment, and never in a thousand years?',
      'The letter M',
      'A heartbeat',
      'Midnight',
      'A blink',
    ],
    ['Forward I am heavy, backward I am not. What am I?', 'A ton', 'A rock', 'A sack', 'An anvil'],
    ['What disappears as soon as you say its name?', 'Silence', 'A secret', 'A shadow', 'A dream'],
    ['In Norse myth, what is the great world tree called?', 'Yggdrasil', 'Asgard', 'Valhalla', 'Midgard'],
    ["Which creature has a lion's body and a human head?", 'A sphinx', 'A manticore', 'A chimera', 'A minotaur'],
    ['Which legendary island city sank beneath the sea?', 'Atlantis', 'Avalon', 'Camelot', 'Troy'],
    ['The basilisk is called the king of...', 'Serpents', 'Birds', 'Wolves', 'Fish'],
    ['What can be broken without ever being touched?', 'A promise', 'A glass', 'A twig', 'A bone'],
    [
      'Alchemists hunted for a stone that turned lead into gold. What was it called?',
      "The philosopher's stone",
      'The moonstone',
      'The heartstone',
      'The runestone',
    ],
    ['A minotaur has the head of a...', 'Bull', 'Lion', 'Goat', 'Boar'],
    ['What has a bed but never sleeps, and a mouth but never eats?', 'A river', 'A giant', 'A cave', 'A ship'],
    ['The more of me there is, the less you see. What am I?', 'Darkness', 'Fog', 'Smoke', 'Water'],
    ["In legend, what was the name of King Arthur's castle?", 'Camelot', 'Avalon', 'Tintagel', 'Lyonesse'],
  ],
};
function mgRiddle(el, lv, done) {
  // half the rounds use one of the family's riddles, when they have any; of the rest, half are the riddles below
  // and half are made up fresh by mgQuiz (mgbank.js): odd one out, what comes next, opposites, rhymes
  const famR = MG_FAM.riddles();
  const [q, ans, ...wrong] =
    famR.length && mgRand(2) === 0
      ? mgPick(famR, 'famriddle')
      : mgRand(2)
        ? mgPick(RIDDLES[lv], 'riddle' + lv)
        : mgFresh('quiz' + lv, () => mgQuiz(lv), 300).r;
  el.innerHTML = `${mgHead('owl', 'Lore riddle', 'Choose the answer')}<div class="mgtime"><i></i></div><p class="mgriddle">${q}</p><div class="mgopts txt">${mgShuffle(
    [ans, ...wrong],
  )
    .map(w => `<button data-v="${w.replace(/"/g, '&quot;')}">${w}</button>`)
    .join('')}</div>`;
  const stop = mgTimer(el, { easy: 25, medium: 22, hard: 22 }[lv], () => finish(false));
  let over = false;
  function finish(win, btn) {
    if (over) return;
    over = true;
    stop();
    el.querySelectorAll('.mgopts button').forEach(b => {
      b.disabled = true;
      if (b.dataset.v === ans) b.classList.add('right');
    });
    if (btn && !win) btn.classList.add('wrong');
    setTimeout(() => done(win), win ? 700 : 1300);
  }
  el.querySelectorAll('.mgopts button').forEach(b => (b.onclick = () => finish(b.dataset.v === ans, b)));
  mgHint(el, b => b.dataset.v === ans);
}
MINIGAMES.push(mgWord, mgPath, mgRhythm, mgCalm, mgRiddle);
