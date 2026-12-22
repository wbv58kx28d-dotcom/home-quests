// Home Quests: Treasure Shop: real rewards bought with Stars, the grown-ups' inbox, savings goal.
import {
  GOAL_SIZES,
  GROWN_STARTER,
  goalAccept,
  goalCheck,
  GOAL_PICS,
  GROWN_GOAL_PICS,
  GROWN_WISH_PICS,
  grownWishItem,
  REWARD_PICS,
  WISH_PICS,
  goalPicFile,
  jarFor,
  rewardPicOk,
  wishCheck,
  wishItem,
  SHOP_STARTER,
  priceNow,
  starterUpdate,
  REPEAT_BUMP,
  LIMIT_TEXT,
  askStatus,
  canBuy,
  grownToSeed,
  settleAsks,
  goalProgress,
  lvlFrom,
} from './rules.js';
import { withBuys } from './asks-rules.js';
import {
  doc,
  setDoc,
  addDoc,
  deleteDoc,
  collection,
  updateDoc,
  query,
  orderBy,
  limit,
} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
import { $, esc } from './util.js';
import {
  because,
  active,
  afterAward,
  beforeAward,
  chars,
  emit,
  feature,
  feed,
  flag,
  fs,
  gameDay,
  headerChip,
  isKid,
  checkFor,
  onTick,
  isOwner,
  lab,
  labAct,
  later,
  listen,
  loaded,
  me,
  now,
  onLoadChar,
  onRender,
  profile,
  render,
  save,
  sceneActors,
  setHTML,
  stars as starsFor,
  settings,
  shift,
  state,
  toast,
  weekStart,
} from './core.js';
import { armBtn, dailyList } from './board.js';
import { armed, setArmed } from './admin.js';
import { startFromGoal } from './creator.js';
import { kidLocked } from './kid.js';
import { potWaits } from './pot.js';

// ---------- Treasure Shop: real rewards bought with Stars (kid reward loop step 2) ----------
// shop/{id} rewards a grown-up sets; asks/{id} requests. Buying holds the Stars (they leave state.stars at once);
// a grown-up marks the request given (Stars spent) or not now (settleAsks gives them back on the child's game).
let shop = {},
  asks = {},
  labAsks = {},
  shopSeen = false,
  seeding = false;
const dayStartMs = k => {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(y, m - 1, d).getTime() + shift();
};
const sinceNow = () => ({ day: dayStartMs(gameDay()), week: dayStartMs(weekStart()) });
// level gifts (plan 18): with the switch on, canBuy hears the hero's level
const lvNow = () => (flag('levelgifts') ? lvlFrom(state.xp).l : undefined);
const allAsks = () => Object.values(lab ? { ...asks, ...labAsks } : asks);
// the same, with what this hero bought before the requests in sight (level gifts, repeat prices)
const buyAsks = () => withBuys(state, allAsks(), active);
// a reward's price for the hero playing now, repeat bump included ({cost, base, heat})
// (switch `repeatprice`; off, every reward costs its set price)
const bumpOn = () => flag('repeatprice');
const priceOf = it =>
  bumpOn()
    ? priceNow(it, buyAsks(), active, now())
    : { base: +it.cost || 0, heat: 0, cost: Math.max(0, Math.round(+it.cost || 0)) };
const bumpAt = () => (bumpOn() ? now() : undefined);
const shopFor = cid =>
  Object.values(shop)
    .filter(i => i.active !== false && (!i.for || i.for === 'all' || i.for === cid))
    .sort((a, b) => (+a.cost || 0) - (+b.cost || 0));
const askAge = t => {
  const m = Math.round((now() - (+t || 0)) / 6e4);
  return m < 1
    ? 'just now'
    : m < 60
      ? m + ' min ago'
      : m < 1440
        ? Math.round(m / 60) + ' h ago'
        : Math.round(m / 1440) + ' d ago';
};
function seedShop() {
  if (!isOwner || seeding || settings.shopSeeded || Object.keys(shop).length) return;
  seeding = true;
  Promise.all(SHOP_STARTER.map(i => addDoc(collection(fs, 'shop'), { ...i, for: 'all', active: true, at: Date.now() })))
    .then(() => setDoc(doc(fs, 'meta', 'settings'), { ...settings, shopSeeded: true }))
    .catch(e => console.warn('Could not seed the Treasure Shop', e))
    .finally(() => {
      seeding = false;
    });
}
// Grown-up rewards: each grown-up hero gets a starter shelf of their own, once, for the owner to edit in Admin
const grownOn = () => flag('grownrewards');
const grownDone = {};
function seedGrown() {
  if (!isOwner || seeding || lab || !grownOn() || !shopSeen) return;
  // grownDone: seeded in this visit, in case the settings snapshot is slower than the next tick
  const todo = grownToSeed(chars, { ...(settings.grownSeeded || {}), ...grownDone });
  if (!todo.length) return;
  seeding = true;
  todo.forEach(c => (grownDone[c] = true));
  Promise.all(
    todo.flatMap(cid =>
      GROWN_STARTER.map(i => addDoc(collection(fs, 'shop'), { ...i, for: cid, active: true, at: Date.now() })),
    ),
  )
    .then(() =>
      setDoc(doc(fs, 'meta', 'settings'), {
        ...settings,
        grownSeeded: { ...(settings.grownSeeded || {}), ...Object.fromEntries(todo.map(c => [c, true])) },
      }),
    )
    .catch(e => {
      console.warn('Could not add the grown-up rewards', e);
      todo.forEach(c => delete grownDone[c]);
    })
    .finally(() => {
      seeding = false;
    });
}
function processAsks() {
  // a kid's let-go request for a pet (kind 'release') is settled by pets.js
  const all = settleAsks(state, allAsks(), active),
    out = all.filter(a => a.kind !== 'release');
  if (!out.length) return all.length ? save() : undefined;
  const sum = l => l.reduce((s, a) => s + (+a.stars || 0), 0);
  const wish = out.filter(a => a.kind === 'wish'),
    goal = out.filter(a => a.kind === 'goal'),
    buy = out.filter(a => a.kind !== 'check' && a.kind !== 'wish' && a.kind !== 'goal'),
    chk = out.filter(a => a.kind === 'check');
  // a wish a grown-up priced is on her shelf now; with no goal yet, it becomes what she's saving for
  const wOk = wish.filter(a => a.status === 'given'),
    wNo = wish.filter(a => a.status !== 'given');
  if (!state.goal && wOk[0]?.shopId) state.goal = wOk[0].shopId;
  // a goal she proposed that a grown-up turned into a quest goes on her board
  const gOk = goal.filter(a => a.status === 'given'),
    gNo = goal.filter(a => a.status !== 'given');
  gOk.forEach(a => goalAccept(state, a));
  const back = buy.filter(a => a.status === 'declined'),
    got = buy.filter(a => a.status === 'given'),
    ok = chk.filter(a => a.status === 'given'),
    no = chk.filter(a => a.status !== 'given');
  if (back.length) because(`Stars back: ${back.map(a => a.name).join(', ')}`, 'treasure');
  toast(
    [
      got.length ? `Enjoy: ${got.map(a => a.name).join(', ')}!` : '',
      back.length ? `Not now: ${back.map(a => a.name).join(', ')}. Your ${sum(back)} ★ came back.` : '',
      ok.length ? `A grown-up checked ${ok.map(a => a.name).join(', ')}: +${sum(ok)} ★!` : '',
      no.length ? `Not checked off yet: ${no.map(a => a.name).join(', ')}.` : '',
      wOk.length ? `Your wish is in the shop: ${wOk.map(a => a.name).join(', ')}! Start saving.` : '',
      wNo.length ? `Not this one: ${wNo.map(a => a.name).join(', ')}. Wish for something else any time.` : '',
      gOk.length ? `Your goal is on your board: ${gOk.map(a => a.name).join(', ')}!` : '',
      gNo.length ? `Not right now: ${gNo.map(a => a.name).join(', ')}. Talk it over with a grown-up.` : '',
    ]
      .filter(Boolean)
      .join(' '),
  );
  // the home (plan 23 H4): a reward handed over fills a reward frame; checked Stars count toward the star shelf
  got.forEach(a => emit('claim', { item: a.name, pic: a.pic || '', icon: a.icon || '' }));
  if (ok.length) emit('starsIn', { n: sum(ok) });
  for (const a of ok)
    state.log.unshift({ t: 'Checked: ' + a.name, xp: 0, prof: a.prof || 'hearth', ts: now(), stars: +a.stars || 0 });
  save();
  render();
}
function buyReward(id) {
  const it = shop[id];
  const c = canBuy(it, {
    stars: state.stars,
    asks: buyAsks(),
    cid: active,
    since: sinceNow(),
    level: lvNow(),
    at: bumpAt(),
  });
  if (!c.ok) {
    toast(c.why);
    return;
  }
  const cost = priceOf(it).cost;
  const a = {
    uid: me.uid,
    cid: active,
    by: profile.name,
    kind: 'buy',
    ref: id,
    name: String(it.name).slice(0, 80),
    icon: String(it.icon || '').slice(0, 8),
    ...(rewardPicOk(it.pic) ? { pic: it.pic } : {}),
    stars: cost,
    status: 'asked',
    at: lab ? now() : Date.now(),
  };
  // a grown-up claims their own reward: nobody has to hand it over
  const self = grownOn() && !isKid();
  if (self) a.self = true;
  state.stars -= cost;
  because(`Treasure: ${a.name}`, 'treasure');
  if (state.goal === id) state.goal = '';
  if (self) emit('claim', { item: a.name, pic: a.pic || '', icon: a.icon || '' });
  save();
  if (lab) {
    const lid = 'lab' + Date.now();
    labAsks[lid] = { ...a, id: lid };
    render();
    toast(
      self
        ? `Enjoy: ${a.name}! ${cost} ★ spent (test mode).`
        : `Asked for ${a.name}. ${cost} ★ are held until a grown-up answers (test mode).`,
    );
    return;
  }
  render();
  toast(
    self ? `Enjoy: ${a.name}! ${cost} ★ spent.` : `Asked for ${a.name}. ${cost} ★ are held until a grown-up says yes.`,
  );
  feed(`${self ? 'cashed in' : 'asked for'} ${[a.icon, a.name].filter(Boolean).join(' ')} (${cost} ★)`, 0);
  addDoc(collection(fs, 'asks'), a).catch(err => {
    state.stars += cost;
    because(`Stars back: ${a.name}`, 'treasure');
    save();
    render();
    toast('Could not send the request: ' + (err.code || 'error') + '. Your Stars are back.');
  });
}
// a kid's real-life quest: its Stars wait in a check request until a grown-up approves it
const CHECK_ICON = { hearth: '🧹', lore: '📚', bard: '🎵', cook: '🍳', tink: '🔧', fellow: '🤝', iron: '💪' };
function fileCheck(txt, n, prof) {
  const a = {
    uid: me.uid,
    cid: active,
    by: profile.name,
    kind: 'check',
    ref: '',
    prof: PROF[prof] ? prof : '',
    name: String(txt).slice(0, 80),
    icon: CHECK_ICON[prof] || '⭐',
    stars: n,
    status: 'asked',
    at: lab ? now() : Date.now(),
  };
  if (lab) {
    const lid = 'lab' + Date.now() + Math.random().toString(36).slice(2, 5);
    labAsks[lid] = { ...a, id: lid };
    render();
    return;
  }
  addDoc(collection(fs, 'asks'), a).catch(err => toast('Could not ask for a check: ' + (err.code || 'error')));
}
// ---------- pictures ----------
// A reward's picture: its Pixel Lab picture (art/reward/<pic>.png) when it has one, else its emoji.
// mark = a small picture laid on the corner (the ticket on a reward she has bought and is waiting for).
const kidImg = (name, px) => `<img class="pix" src="art/kid/${name}.png" alt="" width="${px}" height="${px}">`;
function rewardPic(x, { cls = 'sic', fb = '🎁', mark = '' } = {}) {
  const m = mark ? `<img class="pix smark" src="art/reward/${mark}.png" alt="">` : '';
  return rewardPicOk(x?.pic)
    ? `<span class="${cls} spic" aria-hidden="true"><img class="pix" src="art/reward/${x.pic}.png" alt="">${m}</span>`
    : `<span class="${cls}" aria-hidden="true">${esc(x?.icon || fb)}${m}</span>`;
}
// A request's picture: a goal's own picture, the opened gift for a wish that was granted, else the reward's
function askPic(a, mine) {
  if (a.kind === 'goal') return `<span class="sic spic" aria-hidden="true">${kidImg(goalPicFile(a.pic), 36)}</span>`;
  if (a.kind === 'wish' && mine && a.status === 'given')
    return `<span class="sic spic" aria-hidden="true">${kidImg('wish-yes', 36)}</span>`;
  const waiting = mine && a.kind === 'buy' && askStatus(a) === 'asked';
  return rewardPic(a, { fb: a.kind === 'check' ? '🧹' : '🎁', mark: waiting ? 'ticket' : '' });
}
// the star jar for a savings goal: four fills, swapped as she saves
const jar = (pct, px = 64) =>
  `<img class="pix jar" src="art/reward/jar_${jarFor(pct)}.png" alt="" width="${px}" height="${px}">`;
// ---------- wish list ----------
const wishOn = () => flag('wishes');
let wishIcon = WISH_PICS[0];
function makeWish(text) {
  const c = wishCheck(text, wishIcon, allAsks(), active);
  if (!c.ok) return toast(c.why);
  const a = {
    uid: me.uid,
    cid: active,
    by: profile.name,
    kind: 'wish',
    ref: '',
    name: c.name,
    icon: c.icon,
    ...(c.pic ? { pic: c.pic } : {}),
    stars: 0,
    status: 'asked',
    at: lab ? now() : Date.now(),
  };
  const done = () => {
    const i = $('wishText');
    if (i) i.value = '';
    render();
    toast(`Wish sent: ${c.name}. A grown-up will have a look.`);
  };
  if (lab) {
    const lid = 'lab' + Date.now();
    labAsks[lid] = { ...a, id: lid };
    return done();
  }
  addDoc(collection(fs, 'asks'), a)
    .then(done)
    .catch(err => toast('Could not send the wish: ' + (err.code || 'error')));
}
// a grown-up prices a wish: it goes on that hero's shelf and the wish is answered
function priceWish(id, cost) {
  const a = labAsks[id] || asks[id];
  if (!a || a.kind !== 'wish' || a.status !== 'asked' || !isOwner || kidLocked()) return;
  const it = wishItem(a, cost, Date.now());
  if (!it) return toast('Set a price from 1 to 999 Stars first');
  if (labAsks[id]) {
    const sid = 'labwish' + Date.now();
    shop[sid] = { ...it, id: sid };
    Object.assign(a, { status: 'given', shopId: sid });
    processAsks();
    return render();
  }
  addDoc(collection(fs, 'shop'), it)
    .then(ref =>
      updateDoc(doc(fs, 'asks', id), {
        status: 'given',
        shopId: ref.id,
        answeredBy: profile.name,
        answeredAt: Date.now(),
      }),
    )
    .then(() => toast(`${a.name} is on ${a.by || 'their'}${a.by ? "'s" : ''} shelf for ${it.cost} ★`))
    .catch(err => toast('Could not add it: ' + (err.code || 'error')));
}
// ---------- Treasure for grown-ups (switch growntreasure, docs/plans/34-grown-treasure.md) ----------
// A grown-up's hero on a grown-up's device: the wish card adds a treat to their own shelf at their own price, and
// "My goal" opens the Quest Creator for them. Her hero, and kid mode, keep the ask-a-grown-up cards.
const grownTreasure = () => flag('growntreasure') && !isKid() && isOwner && !kidLocked();
let treatPic = GROWN_WISH_PICS[0];
function addTreat(text, cost) {
  const c = grownWishItem(text, treatPic, cost, active, Date.now());
  if (!c.ok) return toast(c.why);
  const done = id => {
    if (!state.goal) {
      state.goal = id;
      save();
    }
    const i = $('treatText');
    if (i) i.value = '';
    render();
    toast(`${c.item.name} is on your shelf for ${c.item.cost} ★`);
  };
  if (lab) {
    const sid = 'labtreat' + Date.now();
    shop[sid] = { ...c.item, id: sid };
    return done(sid);
  }
  addDoc(collection(fs, 'shop'), c.item)
    .then(ref => done(ref.id))
    .catch(err => toast('Could not add it: ' + (err.code || 'error')));
}
function treatCard() {
  return `<div class="card wishcard"><header>${kidImg('wish', 40)}<h2>Treat myself to…</h2></header><div class="body"><p class="sub">Something you'd like that isn't on your shelf? Name it and set its Star price. It goes straight on your shelf to save for.</p>
  <div class="wishicons" role="radiogroup" aria-label="Pick a picture">${GROWN_WISH_PICS.map(i => `<button type="button" role="radio" aria-checked="${i === treatPic}" aria-label="${i}" class="wishic${i === treatPic ? ' on' : ''}" data-treaticon="${i}"><img class="pix" src="art/reward/${i}.png" alt="" width="40" height="40"></button>`).join('')}</div>
  <form data-treatform><input id="treatText" maxlength="60" placeholder="Concert tickets, a new book…" aria-label="What treat?"><div class="row"><span class="starin">★<input id="treatCost" type="number" min="1" max="999" value="50" aria-label="Price in Stars"></span><button class="go">Add to my shelf</button></div></form></div></div>`;
}
function wishCard() {
  if (!wishOn()) return '';
  if (grownTreasure()) return treatCard();
  const open = allAsks().filter(a => a.cid === active && a.kind === 'wish' && a.status === 'asked').length;
  return `<div class="card wishcard"><header>${kidImg('wish', 40)}<h2>I wish for…</h2>${open ? `<span class="badge">${open} waiting</span>` : ''}</header><div class="body"><p class="sub">Is there something you'd love that isn't in the shop? Tell a grown-up here. If they say yes, it gets a Star price and you can save for it.</p>
  <div class="wishicons" role="radiogroup" aria-label="Pick a picture">${WISH_PICS.map(i => `<button type="button" role="radio" aria-checked="${i === wishIcon}" aria-label="${i}" class="wishic${i === wishIcon ? ' on' : ''}" data-wishicon="${i}"><img class="pix" src="art/reward/${i}.png" alt="" width="40" height="40"></button>`).join('')}</div>
  <form class="row" data-wishform><input id="wishText" maxlength="60" placeholder="A kite, a trip to the pool…" aria-label="What do you wish for?"><button class="go">Send my wish</button></form></div></div>`;
}
// ---------- goals she proposes ----------
const goalsOn = () => flag('kidgoals');
// the Iron Path has its own ladder and the Quest Creator makes no Iron quests, so it isn't offered
const GOAL_PROFS = () => Object.keys(PROF).filter(k => k !== 'iron');
let goalProf = '',
  goalSize = 'small',
  goalPic = '';
// tapping a goal picture picks its kind and writes its words, unless she has typed her own
const goalPics = () => (grownTreasure() ? GROWN_GOAL_PICS : GOAL_PICS);
const GOAL_WORDS = [...GOAL_PICS, ...GROWN_GOAL_PICS].map(g => g[1]);
function pickGoalPic(id) {
  const g = goalPics().find(x => x[0] === id),
    box = $('goalText');
  goalPic = g ? id : '';
  if (g) goalProf = g[2];
  if (box && (!box.value.trim() || GOAL_WORDS.includes(box.value))) box.value = g ? g[1] : '';
  // redraw only the two rows of buttons, so what she has typed (here or in the wish box) stays
  const mark = (sel, on) =>
    document.querySelectorAll(sel).forEach(b => {
      b.classList.toggle('on', on(b));
      b.setAttribute('aria-checked', String(on(b)));
    });
  mark('[data-goalpic]', b => b.dataset.goalpic === goalPic);
  mark('[data-goalprof]', b => b.dataset.goalprof === goalProf);
  if (!g) $('goalText')?.focus();
}
function makeGoal(text) {
  const c = goalCheck(text, goalProf, goalSize, allAsks(), active, PROF, goalPic);
  if (!c.ok) return toast(c.why);
  // a grown-up's own goal: straight into the Quest Creator as a quest for them, no request
  if (grownTreasure()) {
    startFromGoal({ id: '', by: profile.name, name: c.name, prof: c.prof, size: c.size, self: true });
    const i = $('goalText');
    if (i) i.value = '';
    goalProf = '';
    goalPic = '';
    return;
  }
  const a = {
    uid: me.uid,
    cid: active,
    by: profile.name,
    kind: 'goal',
    ref: '',
    name: c.name,
    icon: '🎯',
    ...(c.pic ? { pic: c.pic } : {}),
    prof: c.prof,
    size: c.size,
    stars: 0,
    status: 'asked',
    at: lab ? now() : Date.now(),
  };
  const done = () => {
    const i = $('goalText');
    if (i) i.value = '';
    goalProf = '';
    goalPic = '';
    render();
    toast(`Goal sent: ${c.name}. A grown-up will help you plan it.`);
  };
  if (lab) {
    const lid = 'lab' + Date.now();
    labAsks[lid] = { ...a, id: lid };
    return done();
  }
  addDoc(collection(fs, 'asks'), a)
    .then(done)
    .catch(err => toast('Could not send the goal: ' + (err.code || 'error')));
}
function goalFormCard() {
  if (!goalsOn()) return '';
  const open = allAsks().filter(a => a.cid === active && a.kind === 'goal' && a.status === 'asked').length,
    grown = grownTreasure();
  return `<div class="card wishcard"><header>${kidImg('mygoal', 40)}<h2>My goal</h2>${open ? `<span class="badge">${open} waiting</span>` : ''}</header><div class="body"><p class="sub">${grown ? 'Something you want to do or get better at? Make it a quest for yourself: real-life quests pay Stars.' : "Something you want to learn or do? Send it to a grown-up and they'll turn it into a quest with you."}</p>
  <form data-goalform><div class="goalpics" role="radiogroup" aria-label="Pick a goal">${[
    ...goalPics(),
    ['', 'Something else'],
  ]
    .map(
      ([id, words]) =>
        `<button type="button" role="radio" aria-checked="${id === goalPic}" class="goalpic${id === goalPic ? ' on' : ''}" data-goalpic="${id}">${kidImg(goalPicFile(id), 48)}<span>${esc(words)}</span></button>`,
    )
    .join(
      '',
    )}</div><input id="goalText" maxlength="80" placeholder="${grown ? 'Run a 5K by spring' : 'Ride my bike with no training wheels'}" aria-label="What is your goal?">
  <div class="goalprofs" role="radiogroup" aria-label="What kind of goal">${GOAL_PROFS()
    .map(
      k =>
        `<button type="button" role="radio" aria-checked="${k === goalProf}" class="goalprof${k === goalProf ? ' on' : ''}" data-goalprof="${k}">${spr(k, 22, PROF[k].c)}<span>${esc(PROF[k].n)}</span></button>`,
    )
    .join('')}</div>
  <div class="row"><div class="segtabs" role="radiogroup" aria-label="How big">${Object.entries(GOAL_SIZES)
    .map(
      ([k, l]) =>
        `<button type="button" role="radio" aria-checked="${k === goalSize}" class="${k === goalSize ? 'on' : ''}" data-goalsize="${k}">${l}</button>`,
    )
    .join('')}</div><button class="go">${grown ? 'Make it a quest' : 'Send my goal'}</button></div></form></div></div>`;
}
// the grown-up made the quest in the Quest Creator: answer the goal with it
function goalMade(id, quest) {
  const a = labAsks[id] || asks[id];
  if (!a || a.kind !== 'goal' || a.status !== 'asked') return;
  if (labAsks[id]) {
    Object.assign(a, { status: 'given', questId: quest });
    processAsks();
    return render();
  }
  updateDoc(doc(fs, 'asks', id), {
    status: 'given',
    questId: quest,
    answeredBy: profile.name,
    answeredAt: Date.now(),
  }).catch(err => toast('The quest is made, but the goal could not be answered: ' + (err.code || 'error')));
}
function answerAsk(id, status) {
  const a = labAsks[id] || asks[id];
  if (!a || a.self || a.status !== 'asked' || !isOwner || kidLocked()) return;
  if (labAsks[id]) {
    a.status = status;
    processAsks();
    render();
    return;
  }
  updateDoc(doc(fs, 'asks', id), { status, answeredBy: profile.name, answeredAt: Date.now() })
    .then(() =>
      toast(
        a.kind === 'check'
          ? status === 'given'
            ? `Checked: ${a.name}. ${a.by || 'They'} get${a.by ? 's' : ''} ${a.stars} ★.`
            : `Not checked off: ${a.name}`
          : a.kind === 'wish'
            ? `Not this one: ${a.name}`
            : a.kind === 'goal'
              ? `Not right now: ${a.name}`
              : a.kind === 'release'
                ? status === 'given'
                  ? `OK: ${a.by || 'they'} can let the pet go`
                  : `The pet stays with ${a.by || 'them'}`
                : status === 'given'
                  ? `Marked given: ${a.name}`
                  : `Not now: ${a.name}. ${a.by || 'They'} get${a.by ? 's' : ''} the Stars back.`,
      ),
    )
    .catch(err => toast('Could not answer: ' + (err.code || 'error')));
}
function goalBlock(st) {
  const it = state.goal && shop[state.goal];
  if (!it || it.active === false)
    return '<p class="sub goalhint">Tip: pick a reward in the shop and tap <b>Save for this</b> to see how close you are.</p>';
  const cost = priceOf(it).cost,
    g = goalProgress(st, cost);
  return `<div class="goal">${rewardPic(it)}<div><div class="nm">Saving for ${esc(it.name)}</div><div class="bar goalbar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${g.pct}" aria-label="Savings goal"><i style="width:${g.pct}%"></i></div><div class="mt">★ ${Math.min(st, cost)} of ${cost} · ${g.ready ? '<b class="cost">Ready to buy!</b>' : `${g.left} more to go`}</div></div>${jar(g.pct, 48)}</div>`;
}
// the Treasure screen's goal card (docs/UI-STYLE.md "Treasure"): picture, name, one block per Star of the
// price, and the pet naming a real-life quest that gets her closer
function goalCard(st) {
  const it = state.goal && shop[state.goal];
  if (!it || it.active === false)
    return '<div class="card tgoal"><div class="body"><p class="sub">Pick a reward below and tap <b>Save for this</b> to see how close you are.</p></div></div>';
  const cost = priceOf(it).cost,
    have = Math.min(st, cost),
    g = goalProgress(st, cost);
  const n = Math.min(20, cost),
    f = cost ? Math.floor((have / cost) * n) : 0;
  const next = dailyList().find(d => !state.daily.done.includes(d.id) && starsFor(d.id) > 0);
  const pet = sceneActors(56);
  const say = g.ready
    ? 'You did it! Ask a grown-up for it.'
    : `${g.left} more star${g.left > 1 ? 's' : ''}!${next ? ` ${next.walk ? 'Go for your walk' : `Do “${esc(next.n)}”`} today and you'll earn one.` : ''}`;
  return `<div class="card tgoal"><div class="body"><div class="tgtop">${rewardPic(it, { cls: 'tgpic' })}<div class="tgwords"><div class="sub">Saving for</div><div class="tgname">${esc(it.name)}</div><div class="tgnum">★ ${have} <small>of ${cost}</small></div></div>${jar(g.pct)}</div>
  <div class="segbar tgbar" role="progressbar" aria-valuemin="0" aria-valuemax="${cost}" aria-valuenow="${have}" aria-label="Savings for ${esc(it.name)}">${Array.from({ length: n }, (_, i) => `<i class="${i < f ? 'wait' : ''}"></i>`).join('')}</div>
  <div class="tgsay">${pet ? `<span class="tgpet">${pet}</span>` : ''}<p class="bubble">${say}</p></div></div></div>`;
}
// kid mode's savings bar: Stars, the goal (if still on sale) and Stars waiting on a chore check
function kidGoalInfo() {
  const st = state.stars || 0,
    it = state.goal && shop[state.goal],
    item = it && it.active !== false ? it : null;
  const checks = allAsks().filter(a => a.cid === active && a.status === 'asked' && a.kind === 'check');
  const checkN = checks.reduce((s, a) => s + (+a.stars || 0), 0);
  // the quests waiting for a check, by name (the kid board shows those rows as waiting).
  // Today's only: a check nobody answered must not hold the same quest's tile on a later day.
  const today = dayStartMs(gameDay());
  const checkNames = checks.filter(a => (+a.at || 0) >= today).map(a => String(a.name || ''));
  const cost = item ? priceOf(item).cost : 0;
  return { stars: st, item, cost, checkN, checkNames, ...goalProgress(st, cost) };
}
function renderTreasure() {
  const st = state.stars || 0,
    mine = allAsks()
      .filter(a => a.cid === active)
      .sort((a, b) => (+b.at || 0) - (+a.at || 0));
  const held = mine.filter(
      a => askStatus(a) === 'asked' && a.kind !== 'check' && a.kind !== 'wish' && a.kind !== 'goal',
    ),
    heldN = held.reduce((s, a) => s + (+a.stars || 0), 0);
  const chk = mine.filter(a => a.status === 'asked' && a.kind === 'check'),
    chkN = chk.reduce((s, a) => s + (+a.stars || 0), 0);
  // a kid's hero on a grown-up's device: the inbox waits for the PIN (kid mode)
  const pend =
    isOwner && !kidLocked()
      ? allAsks()
          .filter(a => askStatus(a) === 'asked')
          .sort((a, b) => (+a.at || 0) - (+b.at || 0))
      : [];
  // a full family pot waits for a grown-up too (pot.js)
  const potRow = potWaits(),
    pendN = pend.length + (potRow ? 1 : 0);
  $('navTreasure').textContent = pendN ? `Treasure (${pendN})` : 'Treasure';
  // the grown-up board's "Waiting on you" card: chores to check, with the same buttons as the inbox
  const chores = pend.filter(a => a.kind === 'check');
  $('waitCard').hidden = $('famWait').hidden = !chores.length && !potRow;
  $('waitList').innerHTML = $('famWaitList').innerHTML =
    potRow +
    chores
      .map(
        a =>
          `<div class="q">${askPic(a)}<div><div class="nm">${esc(a.by || 'Someone')} did ${esc(a.name)}</div><div class="mt">★ ${+a.stars || 0} when you approve · ${askAge(a.at)}${labAsks[a.id] ? ' · test mode' : ''}</div></div><div class="qbs"><button class="qb" data-askgive="${esc(a.id)}">Approve</button><button class="qb ghost" data-asknot="${esc(a.id)}">Not done</button></div></div>`,
      )
      .join('');
  $('treasureSum').innerHTML =
    `<div class="tsum"><b>★ ${st.toLocaleString()}</b><span class="sub">${[held.length ? `${heldN} ★ held for ${held.length} request${held.length > 1 ? 's' : ''}` : '', chk.length ? `${chkN} ★ coming after ${chk.length} grown-up check${chk.length > 1 ? 's' : ''}` : ''].filter(Boolean).join(' · ') || 'Stars to spend on real rewards'}${pend.length ? ` · <b>${pend.length} request${pend.length > 1 ? 's' : ''} for you</b>` : ''}</span></div>${goalBlock(st)}<a class="btnlink" href="#treasure">Open the Treasure Shop</a>`;
  $('shopGoal').innerHTML = goalCard(st);
  setHTML('wishBox', wishCard() + goalFormCard());
  const gt = grownTreasure();
  $('shopSub').textContent = gt
    ? 'Your shelf: real rewards for real effort. Only real-life quests pay Stars.'
    : 'Real rewards for real effort. Only real-life quests pay Stars. Buying asks a grown-up, and your Stars wait safely until they answer.';
  $('myAsksTitle').textContent = gt ? 'My rewards' : 'Waiting on a grown-up';
  $('shopStars').textContent = `★ ${st.toLocaleString()}`;
  const items = shopFor(active),
    since = sinceNow();
  setHTML(
    'shopList',
    items.length
      ? items
          .map(it => {
            const c = canBuy(it, { stars: st, asks: buyAsks(), cid: active, since, level: lvNow(), at: bumpAt() });
            const p = priceOf(it),
              cost = p.cost,
              pct = cost ? Math.min(100, (100 * st) / cost) : 100;
            return `<div class="shopit${c.ok ? '' : ' no'}">${rewardPic(it)}<div><div class="nm">${esc(it.name)} <b class="cost">★ ${cost}</b>${p.heat ? ` <s class="sub">★ ${p.base}</s>` : ''}</div><div class="spbar${st >= cost ? ' ok' : ''}" aria-hidden="true"><i style="width:${pct}%"></i></div><div class="mt">${p.heat ? '<span>Got it recently, so it costs more for now</span>' : ''}${LIMIT_TEXT[it.limit || ''] ? `<span>${LIMIT_TEXT[it.limit]}</span>` : ''}${state.goal === it.id ? '<button class="linkish on" data-goal="">Your goal ✓</button>' : `<button class="linkish" data-goal="${esc(it.id)}">Save for this</button>`}</div></div>${c.ok ? (grownOn() && !isKid() ? armBtn('buy:' + it.id, 'Get it', 'Tap again to spend') : armBtn('buy:' + it.id, 'Ask', 'Tap again to ask')) : `<span class="smore">${esc(c.short ? `${cost - st} more` : c.why)}</span>`}</div>`;
          })
          .join('')
      : `<p class="empty">${isOwner ? 'No rewards yet. Add some in Admin.' : 'No rewards yet. Ask a grown-up to add some.'}</p>`,
  );
  $('myAsks').innerHTML = mine.length
    ? mine
        .slice(0, 12)
        .map(
          a =>
            `<div class="q${askStatus(a) === 'asked' ? ' waitrow' : ''}">${askPic(a, true)}<div><div class="nm">${esc(a.name)}</div><div class="mt">${a.kind === 'wish' ? 'A wish' : a.kind === 'goal' ? 'A goal' : `★ ${+a.stars || 0}${askStatus(a) === 'asked' && a.kind !== 'check' ? ' held' : ''}`} · ${askAge(a.at)}</div></div><span class="badge ${askStatus(a)}">${a.self ? 'Yours ✓' : a.kind === 'wish' ? { asked: 'A grown-up will look', given: 'In the shop ✓', declined: 'Not this one' }[a.status] || '' : a.kind === 'goal' ? { asked: 'A grown-up will look', given: 'On your board ✓', declined: 'Not right now' }[a.status] || '' : (a.kind === 'check' ? { asked: 'Waiting for a check', given: 'Checked ✓', declined: 'Not checked' } : { asked: 'Waiting', given: 'Given', declined: 'Not now, Stars back' })[a.status] || ''}</span></div>`,
        )
        .join('')
    : `<p class="empty">${grownOn() && !isKid() ? 'Rewards you cash in show up here.' : 'Rewards you buy show up here until a grown-up hands them over.'}</p>`;
  $('inboxCard').hidden = !isOwner || kidLocked();
  if (isOwner && !kidLocked())
    setHTML(
      'inbox',
      pendN
        ? potRow +
            pend
              .map(a =>
                a.kind === 'goal'
                  ? `<div class="q">${askPic(a)}<div><div class="nm">${esc(a.by || 'Someone')} has a goal: ${esc(a.name)}</div><div class="mt">${esc(PROF[a.prof]?.n || '')} · ${a.size === 'big' ? 'big' : 'small'} · ${askAge(a.at)}${labAsks[a.id] ? ' · test mode' : ''}</div></div><div class="row" style="gap:6px"><button class="go mini" data-goalplan="${esc(a.id)}">Make the quest</button><button class="ghost mini" data-asknot="${esc(a.id)}">Not now</button></div></div>`
                  : a.kind === 'wish'
                    ? `<div class="q">${askPic(a)}<div><div class="nm">${esc(a.by || 'Someone')} wishes for ${esc(a.name)}</div><div class="mt">Set a Star price to put it on their shelf · ${askAge(a.at)}${labAsks[a.id] ? ' · test mode' : ''}</div></div><div class="row" style="gap:6px"><span class="starin">★<input type="number" min="1" max="999" value="20" data-wishcost="${esc(a.id)}" aria-label="Price in Stars"></span><button class="go mini" data-wishadd="${esc(a.id)}">Add</button><button class="ghost mini" data-asknot="${esc(a.id)}">Not this one</button></div></div>`
                    : `<div class="q">${askPic(a)}<div><div class="nm">${esc(a.by || 'Someone')} ${a.kind === 'check' ? 'did' : 'wants'} ${esc(a.name)}</div><div class="mt">${a.kind === 'release' ? 'A pet from their stable' : `★ ${+a.stars || 0} ${a.kind === 'check' ? 'when you approve' : 'held'}`} · ${askAge(a.at)}${labAsks[a.id] ? ' · test mode' : ''}</div></div><div class="row" style="gap:6px"><button class="go mini" data-askgive="${esc(a.id)}">${a.kind === 'check' ? 'Approve' : a.kind === 'release' ? 'Let go' : 'Given'}</button><button class="ghost mini" data-asknot="${esc(a.id)}">${a.kind === 'check' ? 'Not done' : a.kind === 'release' ? 'Keep' : 'Not now'}</button></div></div>`,
              )
              .join('') +
            (n =>
              n > 1
                ? `<div class="row" style="margin-top:8px"><button class="go mini" data-askall>Approve all ${n} checks</button></div>`
                : '')(pend.filter(a => a.kind === 'check').length)
        : '<p class="empty">No requests waiting.</p>',
    );
}

// Admin: edit the shop
// the reward whose picture grid is open in Admin
let picOpen = '';
function renderShopAdmin() {
  if (!isOwner) return;
  const opts = [['all', 'Everyone'], ...Object.entries(chars).map(([id, c]) => [id, c.name || id])];
  setHTML(
    'aShop',
    Object.values(shop)
      .sort((a, b) => (+a.cost || 0) - (+b.cost || 0))
      .map(
        it => `<div class="shoprow${it.active === false ? ' lock' : ''}">
  <span class="sicwrap">${
    rewardPicOk(it.pic)
      ? `<button type="button" class="spicbtn" data-shoppic="${esc(it.id)}" aria-label="Change the picture" aria-expanded="${picOpen === it.id}"><img class="pix" src="art/reward/${it.pic}.png" alt="" width="40" height="40"></button>`
      : `<input data-shop="${esc(it.id)}:icon" value="${esc(it.icon || '')}" maxlength="8" aria-label="Icon" class="sicin">`
  }</span>
  <input data-shop="${esc(it.id)}:name" value="${esc(it.name || '')}" maxlength="80" aria-label="Reward">
  <span class="starin">★<input type="number" min="0" max="999" data-shop="${esc(it.id)}:cost" value="${+it.cost || 0}" aria-label="Price in Stars"></span>
  <div class="shopopts"><label class="lvin">Every<input type="number" min="0" max="365" data-shop="${esc(it.id)}:every" value="${+it.every || 0}" aria-label="Days between uses (0: no repeat bump)" title="Days between uses. Buying sooner costs ${REPEAT_BUMP}% more each time (0: no bump)">days</label><select data-shop="${esc(it.id)}:limit" aria-label="How often">${Object.entries(
    {
      '': 'Any time',
      day: 'Once a day',
      week: 'Once a week',
    },
  )
    .map(([v, l]) => `<option value="${v}" ${(it.limit || '') === v ? 'selected' : ''}>${l}</option>`)
    .join('')}</select>
  <select data-shop="${esc(it.id)}:for" aria-label="For">${opts.map(([v, l]) => `<option value="${esc(v)}" ${(it.for || 'all') === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>
  ${flag('levelgifts') ? `<label class="lvin">Level<input type="number" min="0" max="60" data-shop="${esc(it.id)}:lvl" value="${+it.lvl || 0}" aria-label="Unlocks at level (0: any time)" title="Unlocks at this level (0: any time)"></label>` : ''}
  <label class="check"><input type="checkbox" data-shop="${esc(it.id)}:active" ${it.active === false ? '' : 'checked'}> On sale</label>
  ${rewardPicOk(it.pic) ? '' : `<button type="button" class="ghost mini" data-shoppic="${esc(it.id)}" aria-expanded="${picOpen === it.id}">Picture</button>`}
  ${armed === 'shopdel:' + it.id ? `<button class="mini danger" data-shopdel="${esc(it.id)}">Confirm</button>` : `<button class="ghost mini" data-shopdel="${esc(it.id)}">Delete</button>`}</div>${
    picOpen === it.id
      ? `<div class="spicgrid" role="group" aria-label="Pick a picture for ${esc(it.name || 'this reward')}">${REWARD_PICS.map(n => `<button type="button" class="wishic${it.pic === n ? ' on' : ''}" data-shoppick="${esc(it.id)}:${n}" aria-label="${n}" aria-pressed="${it.pic === n}"><img class="pix" src="art/reward/${n}.png" alt="" width="40" height="40"></button>`).join('')}<button type="button" class="ghost mini" data-shoppick="${esc(it.id)}:">No picture</button></div>`
      : ''
  }</div>`,
      )
      .join('') || '<p class="empty">No rewards yet.</p>',
  );
}

// other modules change these through setters (an imported binding is read-only)
const setShop = x => (shop = x);
const setAsks = x => (asks = x);
const setLabAsks = x => (labAsks = x);
const setShopSeen = x => (shopSeen = x);

// side effects (event listeners, first draw), run by app.js in the original order
export function init() {
  headerChip(
    () => `<span class="s">★ ${(state.stars || 0).toLocaleString()}</span>`,
    () => `${(state.stars || 0).toLocaleString()} ★`,
  );
  feature('kidgoals', 'My goal: propose a goal for a grown-up to turn into a quest');
  document.addEventListener('click', e => {
    const gp = e.target.closest('[data-goalpic]');
    if (gp) return pickGoalPic(gp.dataset.goalpic);
    const p = e.target.closest('[data-goalprof],[data-goalsize]');
    if (p) {
      if (p.dataset.goalprof) goalProf = p.dataset.goalprof;
      else goalSize = p.dataset.goalsize;
      const grp = p.parentElement;
      grp.querySelectorAll('button').forEach(b => {
        b.classList.toggle('on', b === p);
        b.setAttribute('aria-checked', String(b === p));
      });
      return;
    }
    const g = e.target.closest('[data-goalplan]');
    if (g && loaded && isOwner && !kidLocked()) startFromGoal(labAsks[g.dataset.goalplan] || asks[g.dataset.goalplan]);
  });
  document.addEventListener('submit', e => {
    if (!e.target.closest('[data-goalform]')) return;
    e.preventDefault();
    if (loaded) makeGoal($('goalText')?.value);
  });
  document.addEventListener('hq-goalmade', e => goalMade(e.detail.ask, e.detail.quest));
  feature('wishes', 'Wish list: ask for a reward that is not in the shop');
  document.addEventListener('click', e => {
    const ic = e.target.closest('[data-wishicon]');
    if (ic) {
      wishIcon = ic.dataset.wishicon;
      document.querySelectorAll('[data-wishicon]').forEach(b => {
        b.classList.toggle('on', b === ic);
        b.setAttribute('aria-checked', String(b === ic));
      });
      return;
    }
    const ad = e.target.closest('[data-wishadd]');
    if (ad && loaded)
      priceWish(ad.dataset.wishadd, document.querySelector(`[data-wishcost="${ad.dataset.wishadd}"]`)?.value);
  });
  document.addEventListener('submit', e => {
    if (!e.target.closest('[data-wishform]')) return;
    e.preventDefault();
    if (loaded) makeWish($('wishText')?.value);
  });
  feature('repeatprice', 'Treasures cost 25% more each time they are bought sooner than their "every N days"');
  feature('growntreasure', 'Treasure for grown-ups: treat yourself and set your own goals, no asking');
  document.addEventListener('click', e => {
    const ic = e.target.closest('[data-treaticon]');
    if (!ic) return;
    treatPic = ic.dataset.treaticon;
    document.querySelectorAll('[data-treaticon]').forEach(b => {
      b.classList.toggle('on', b === ic);
      b.setAttribute('aria-checked', String(b === ic));
    });
  });
  document.addEventListener('submit', e => {
    if (!e.target.closest('[data-treatform]')) return;
    e.preventDefault();
    if (loaded && grownTreasure()) addTreat($('treatText')?.value, $('treatCost')?.value);
  });
  feature('grownrewards', 'Grown-up rewards: a shelf for each grown-up, claimed by themselves');
  // a grown-up hero added later, or the switch turned on later, still gets the starter shelf
  onTick(() => {
    seedGrown();
  });
  onRender(renderTreasure);
  // a kid's real-life Stars (the skills Admin picked) wait for a grown-up's check. Quiet awards are skipped:
  // a thank-you or a kitchen-helper note was sent by a grown-up already. The check is filed after the award,
  // so a pet's bonus Star (pets.js, a later hook) rides along in it.
  beforeAward(ctx => {
    if (!ctx.stars || ctx.quiet || ctx.nocheck || !checkFor(ctx.prof)) return;
    ctx.check = { txt: ctx.txt, prof: ctx.prof, stars: ctx.stars };
    ctx.stars = 0;
  });
  afterAward(ctx => {
    const c = ctx.check;
    if (!c?.stars) return;
    later(() => fileCheck(c.txt, c.stars, c.prof));
    ctx.notes.push(`${c.stars} ★ after a grown-up checks`);
  });
  listen(
    'the Treasure Shop',
    () => collection(fs, 'shop'),
    s => {
      shop = {};
      s.docs.forEach(d => {
        shop[d.id] = { ...d.data(), id: d.id };
      });
      if (!shopSeen) {
        shopSeen = true;
        seedShop();
      }
      seedGrown();
      render();
    },
  );
  listen(
    'reward requests',
    () => query(collection(fs, 'asks'), orderBy('at', 'desc'), limit(300)),
    s => {
      asks = {};
      s.docs.forEach(d => {
        asks[d.id] = { ...d.data(), id: d.id };
      });
      if (!lab) processAsks();
      render();
    },
  );
  onLoadChar(() => {
    if (!lab) processAsks();
  });
  labAct('kidtoggle', labDo =>
    labDo(
      () => {
        const c = chars[active];
        if (c) c.kid = !c.kid;
      },
      () =>
        chars[active]?.kid ? 'This hero is a kid in this tab: chores now wait for a check' : 'Kid flag off in this tab',
    ),
  );
  onRender(renderShopAdmin, { view: 'admin' });
  labAct('stars10', labDo =>
    labDo(() => {
      state.stars = (state.stars || 0) + 10;
    }, '+10 Stars'),
  );
  labAct('stars0', labDo =>
    labDo(() => {
      state.stars = 0;
    }, 'Stars cleared'),
  );
  labAct('goalnear', labDo =>
    labDo(
      () => {
        const it = shop[state.goal];
        if (it) state.stars = Math.max(0, priceOf(it).cost - 1);
      },
      () => (shop[state.goal] ? 'One Star short of the goal' : 'Pick a goal in the Treasure Shop first'),
    ),
  );
  labAct('asksclear', labDo =>
    labDo(() => {
      labAsks = {};
    }, 'Test requests cleared'),
  );
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-goal]');
    if (!b || !loaded) return;
    state.goal = b.dataset.goal;
    save();
    render();
    toast(state.goal ? `Saving for ${shop[state.goal]?.name || 'it'}. Watch the bar fill up!` : 'Goal cleared');
  });
  document.addEventListener('click', e => {
    if (!e.target.closest('[data-askall]') || !loaded || !isOwner || kidLocked()) return;
    allAsks()
      .filter(a => a.status === 'asked' && a.kind === 'check')
      .forEach(a => answerAsk(a.id, 'given'));
  });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-askgive],[data-asknot]');
    if (!b || !loaded) return;
    answerAsk(b.dataset.askgive || b.dataset.asknot, b.dataset.askgive ? 'given' : 'declined');
  });
  document.addEventListener('change', e => {
    const t = e.target;
    if (!t.dataset?.shop || !isOwner) return;
    const [id, f] = t.dataset.shop.split(':');
    let v =
      f === 'active'
        ? t.checked
        : f === 'cost'
          ? Math.max(0, Math.min(999, Math.round(+t.value) || 0))
          : f === 'lvl'
            ? Math.max(0, Math.min(60, Math.round(+t.value) || 0))
            : f === 'every'
              ? Math.max(0, Math.min(365, Math.round(+t.value) || 0))
              : String(t.value).slice(0, f === 'icon' ? 8 : 80);
    if (f === 'name' && !v.trim()) {
      toast('A reward needs a name');
      renderShopAdmin();
      return;
    }
    updateDoc(doc(fs, 'shop', id), { [f]: v })
      .then(() => toast('Saved'))
      .catch(err => toast('Could not save: ' + (err.code || 'error')));
  });
  document.addEventListener('click', e => {
    const pp = e.target.closest('[data-shoppic],[data-shoppick]');
    if (pp && isOwner) {
      if (pp.dataset.shoppic) picOpen = picOpen === pp.dataset.shoppic ? '' : pp.dataset.shoppic;
      else {
        const [id, pic] = pp.dataset.shoppick.split(':');
        picOpen = '';
        if (shop[id] && (pic === '' || rewardPicOk(pic)))
          updateDoc(doc(fs, 'shop', id), { pic })
            .then(() => toast('Saved'))
            .catch(err => toast('Could not save: ' + (err.code || 'error')));
      }
      return renderShopAdmin();
    }
    const b = e.target.closest('[data-shopdel],#aShopAdd,#aShopStarter');
    if (!b || !isOwner) return;
    if (b.id === 'aShopStarter') {
      if (armed !== 'shopstarter') {
        setArmed('shopstarter');
        b.textContent = 'Tap again to update';
        return;
      }
      setArmed('');
      // the family shelf, then each grown-up's own shelf (only those that got their starter shelf)
      const all = Object.values(shop);
      const shelves = [
        ['all', all.filter(i => !i.for || i.for === 'all'), SHOP_STARTER],
        ...Object.keys(settings.grownSeeded || {})
          .filter(cid => chars[cid] && !chars[cid].kid)
          .map(cid => [cid, all.filter(i => i.for === cid), GROWN_STARTER]),
      ];
      let updates = [],
        adds = [];
      for (const [who, items, starters] of shelves) {
        const r = starterUpdate(items, starters);
        updates = updates.concat(r.updates);
        adds = adds.concat(r.adds.map(i => ({ ...i, for: who })));
      }
      Promise.all([
        ...updates.map(u => updateDoc(doc(fs, 'shop', u.id), u.patch)),
        ...adds.map(i => addDoc(collection(fs, 'shop'), { ...i, active: true, at: Date.now() })),
      ])
        .then(() =>
          toast(
            updates.length || adds.length
              ? `Starter treasures updated: ${updates.length} repriced, ${adds.length} added`
              : 'Starter treasures are already up to date',
          ),
        )
        .catch(err => toast('Could not update: ' + (err.code || 'error')))
        .finally(renderShopAdmin);
      return;
    }
    if (b.id === 'aShopAdd') {
      addDoc(collection(fs, 'shop'), {
        icon: '🎁',
        name: 'New reward',
        cost: 10,
        limit: '',
        for: 'all',
        active: true,
        at: Date.now(),
      })
        .then(() => toast('Added. Rename it and set its price.'))
        .catch(err => toast('Could not add: ' + (err.code || 'error')));
      return;
    }
    const id = b.dataset.shopdel;
    if (armed !== 'shopdel:' + id) {
      setArmed('shopdel:' + id);
      renderShopAdmin();
      return;
    }
    setArmed('');
    deleteDoc(doc(fs, 'shop', id))
      .then(() => toast('Reward removed'))
      .catch(err => toast('Could not delete: ' + (err.code || 'error')));
  });
}

export { buyReward, jar, kidGoalInfo, rewardPic, setLabAsks, shopFor };
