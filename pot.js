// Home Quests: the family pot (docs/plans/52-family-raids.md, step R3). Behind flag('pot').
// One real reward the whole family saves for. A won raid battle adds Stars (raidPot), and any hero may give some of
// their own. Each hero's game writes only that hero's own part into pot/{id}, in a transaction. Rules: pot-rules.js.
import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  setDoc,
  updateDoc,
} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
import { $, esc } from './util.js';
import { REWARD_PICS, stateDefaults } from './rules.js';
import {
  active,
  adminCard,
  because,
  chars,
  emit,
  feature,
  feed,
  flag,
  fs,
  gameDay,
  isKid,
  isOwner,
  lab,
  labAct,
  labCard,
  later,
  loaded,
  onLoadChar,
  onRender,
  profile,
  render,
  save,
  setSettings,
  settingDefaults,
  settings,
  state,
  toast,
  withUndo,
} from './core.js';
import { colourOf } from './family.js';
import { bt } from './combat.js';
import { kidLocked } from './kid.js';
import { jar, rewardPic } from './treasure.js';
import {
  POT_DEFAULTS,
  POT_FIELDS,
  POT_MAX,
  POT_STATE,
  gave,
  giveMax,
  lastPot,
  newPot,
  openPot,
  owed,
  potCheck,
  potFull,
  potLeft,
  potPct,
  potSet,
  potSettle,
  potTotal,
  potUnsent,
  raidStars,
  withMine,
} from './pot-rules.js';

const on_ = () => loaded && flag('pot') && !window.WORLD_TRY;
const grown = () => isOwner && !kidLocked();
const RETRY = 60e3;
let pots = {}, // id -> the shared record, from Firestore
  labPots = {}, // the Test lab's own
  heard = false,
  sub = null,
  busy = false,
  retry = 0,
  held = null, // { id, n } of a gift whose Undo button is still up
  sure = false; // "Handed over" was tapped once

const all = () => (lab ? labPots : pots);
// the open pot with this hero's part in it, sent or not
const potNow = () => withMine(all(), openPot(all()), active, state.pot);
const holding = () => !!held && state.pot?.id === held.id && state.pot.n === held.n;

// ---------- the shared record ----------
function watch() {
  if (sub || lab || !fs || Date.now() < retry) return;
  sub = onSnapshot(
    query(collection(fs, 'pot'), orderBy('no', 'desc'), limit(10)),
    s => {
      pots = {};
      s.docs.forEach(d => (pots[d.id] = { ...d.data(), id: d.id }));
      heard = true;
      sync();
      render();
    },
    e => {
      console.warn('family pot', e);
      sub = null;
      retry = Date.now() + RETRY;
    },
  );
}
function unwatch() {
  sub?.();
  sub = null;
  pots = {};
  heard = false;
}
// Settle this hero's part with what the server has, then send what it is missing
function sync() {
  if (!on_() || lab || !heard || !active || !state.pot || holding()) return;
  const s = potSettle(pots, active, state.pot);
  if (s) {
    state.pot = s.rec;
    if (s.back) {
      state.stars += s.back;
      because('Stars back: the family pot was already handed over', 'treasure');
      toast(`The pot was already full, so your ${s.back} ★ came back.`);
    }
    save();
  }
  const pot = openPot(pots);
  if (potUnsent(pots, pot, active, state.pot)) write(active, pot.id, { ...state.pot });
}
async function write(cid, id, rec) {
  if (busy || Date.now() < retry) return;
  busy = true;
  const ref = doc(fs, 'pot', id);
  try {
    await runTransaction(fs, async tx => {
      const cur = await tx.get(ref);
      if (!cur.exists() || cur.data().done) return; // settled when the listener hears of it
      const pot = { ...cur.data(), id },
        next = withMine({ ...pots, [id]: pot }, pot, cid, rec),
        put = {};
      if ((next.got[cid] || 0) > (pot.got?.[cid] || 0)) put[`got.${cid}`] = next.got[cid];
      for (const k in next.raid) if (!(k in (pot.raid || {}))) put[`raid.${k}`] = next.raid[k];
      if (Object.keys(put).length) tx.update(ref, put);
    });
  } catch (e) {
    console.warn('Could not reach the family pot', e);
    retry = Date.now() + RETRY;
    setTimeout(sync, RETRY + 100);
  } finally {
    busy = false;
  }
}

// ---------- Stars in ----------
// A hero won the raid's finishing battle (raid.js): Stars for the pot, never for the hero. Returns how many.
export function potWin(wk) {
  const n = on_() ? potSet(settings, 'raidPot') : 0;
  if (!n) return 0;
  state.pot = { ...POT_STATE(), ...state.pot, owe: { ...state.pot?.owe, [wk]: n } };
  setTimeout(sync, 0);
  return n;
}
export const potPerWin = () => (on_() ? potSet(settings, 'raidPot') : 0);
const maxNow = pot => giveMax(pot, state.pot, { stars: state.stars, kid: isKid(), today: gameDay(), settings });
function give(n) {
  const pot = potNow();
  if (!on_() || !pot || !(n > 0) || n > maxNow(pot)) return;
  withUndo(() => {
    state.stars -= n;
    state.pot = gave(state.pot, pot, active, n, gameDay());
    held = { id: pot.id, n: state.pot.n };
    because(`Gave to the family pot: ${pot.name}`, 'treasure');
    feed(`gave ${n} ★ to the family pot (${pot.name})`, 0);
    // a gift that is taken back never reaches the pot
    later(() => {
      held = null;
      sync();
      if (lab) render();
    });
    save();
    toast(`${n} ★ in the family pot!`);
  });
  render();
}

// ---------- full: a grown-up hands it over ----------
async function handOver() {
  const pot = openPot(all());
  if (!pot || !grown() || !potFull(potNow())) return;
  if (!sure) {
    sure = true;
    setTimeout(() => {
      if (sure) {
        sure = false;
        render();
      }
    }, 5000);
    return render();
  }
  sure = false;
  if (lab) {
    labPots[pot.id] = { ...potNow(), done: true };
    toast('Handed over (test mode)');
    return render();
  }
  try {
    const ok = await runTransaction(fs, async tx => {
      const ref = doc(fs, 'pot', pot.id),
        cur = await tx.get(ref);
      if (!cur.exists() || !potFull(cur.data())) return false;
      tx.update(ref, { done: true, doneAt: Date.now(), doneBy: profile.name });
      return true;
    });
    if (!ok) return toast('Still on its way: try again in a moment');
    feed(`handed over the family pot: ${pot.name}!`, 0);
    toast(`Enjoy ${pot.name}! Pick the next one in Admin.`);
  } catch (e) {
    toast('Could not save: ' + (e.code || 'error'));
  }
}
const doneBtn = cls =>
  `<button type="button" class="${cls}${sure ? ' danger' : ''}" data-potdone>${sure ? 'Tap again: it’s done' : 'Handed over'}</button>`;
// the line on the grown-ups' "Waiting on you" cards and in their inbox (treasure.js)
export function potWaits() {
  if (!on_() || !grown()) return '';
  const pot = potNow();
  return potFull(pot)
    ? `<div class="q">${rewardPic(pot)}<div><div class="nm">The family pot is full: ${esc(pot.name)}</div><div class="mt">Do it together, then tap Handed over</div></div><div class="qbs">${doneBtn('qb')}</div></div>`
    : '';
}

// ---------- what the family sees ----------
function cardHtml(pot, where) {
  const full = potFull(pot),
    total = potTotal(pot),
    pct = potPct(pot),
    max = maxNow(pot),
    amounts = [1, 3, 5, 10].filter(n => n <= max),
    kidDone = isKid() && !full && state.stars > 0 && !max;
  const who = Object.keys(chars)
    .sort()
    .filter(id => pot.got?.[id] > 0)
    .map(
      id => `<span style="--mc:${colourOf(id)}"><b class="fname">${esc(chars[id].name)}</b> ${pot.got[id]} ★</span>`,
    );
  const wins = raidStars(pot);
  if (wins) who.push(`<span>Raid wins ${wins} ★</span>`);
  if (pot.start) who.push(`<span>From the last pot ${pot.start} ★</span>`);
  return `<div class="body"><div class="tgtop">${rewardPic(pot, { cls: 'tgpic' })}<div class="tgwords"><div class="sub">The family pot</div><div class="tgname">${esc(pot.name)}</div><div class="tgnum">★ ${total} <small>of ${pot.goal}</small></div></div>${jar(pct)}</div>
 <div class="potbar" role="progressbar" aria-valuemin="0" aria-valuemax="${pot.goal}" aria-valuenow="${Math.min(total, pot.goal)}" aria-label="The family pot"><i style="width:${pct}%"></i></div>
 ${who.length ? `<div class="potwho">${who.join('')}</div>` : ''}
 ${
   full
     ? `<p class="potfull">It’s full! ${grown() ? 'Do it together, then tap Handed over.' : 'Ask a grown-up when it happens.'}</p>${grown() ? `<div class="row">${doneBtn('go')}</div>` : ''}`
     : `${amounts.length ? `<div class="row potgive"><span class="sub">Give your Stars:</span>${amounts.map(n => `<button type="button" class="qb" data-potgive="${n}" aria-label="Give ${n} Stars to the family pot">${n} ★</button>`).join('')}</div>` : ''}
 <p class="sub">${kidDone ? 'You gave all you can today. Thank you!' : `${potLeft(pot)} ★ to go.${flag('raid') && potPerWin() ? ` Everyone who beats the raid boss adds ${potPerWin()} ★.` : ''}`}${where === 'shop' ? '' : ' Stars you give stay in the pot.'}</p>`
 }</div>`;
}
const emptyHtml = () => {
  const wait = Object.keys(chars).reduce(
    (n, id) =>
      n + Object.values(owed(all(), id, id === active ? state.pot : chars[id].state?.pot)).reduce((a, x) => a + x, 0),
    0,
  );
  return `<div class="body"><div class="tgtop">${jar(0)}<div class="tgwords"><div class="tgname">Start a family pot</div><p class="sub">Pick a reward you all save for together, like a movie night.${wait ? ` ${wait} ★ from raid wins are waiting for it.` : ''}</p></div></div><a class="btnlink" href="#admin" data-potadmin>Pick it in Admin</a></div>`;
};
let hailing = false;
function draw() {
  const on = on_() && !!active;
  if (!on && sub) unwatch();
  if (on) watch();
  const pot = on ? potNow() : null,
    ready = on && (lab || heard);
  for (const [id, where] of [
    ['potCard', 'family'],
    ['potShop', 'shop'],
  ]) {
    const box = $(id),
      html = pot ? cardHtml(pot, where) : ready && grown() && where === 'family' ? emptyHtml() : '';
    box.hidden = !html;
    if (box.dataset.html !== html) {
      box.dataset.html = html;
      box.innerHTML = html;
    }
  }
  if (pot && potFull(pot) && !holding() && state.pot?.hail !== pot.id && !hailing && !bt) {
    hailing = true;
    setTimeout(hail, 0); // not inside a draw: it saves
  }
}
function hail() {
  hailing = false;
  const pot = on_() ? potNow() : null;
  if (!potFull(pot) || state.pot?.hail === pot.id || bt) return;
  state.pot = { ...POT_STATE(), ...state.pot, hail: pot.id };
  save();
  emit('cheer', { size: 'win', head: 'The family pot is full!', sub: pot.name, pic: jar(100, 128) });
}

// ---------- Admin ----------
let pic = 'movie';
function renderAdmin(body) {
  const open = openPot(pots),
    last = lastPot(pots),
    key = [flag('pot'), heard, open?.id, open?.name, open?.goal, open?.pic, last?.done].join('|');
  if (body.dataset.key !== key) {
    body.dataset.key = key;
    pic = open?.pic ?? pic;
    const over = !open && last ? Math.max(0, potTotal(last) - last.goal) : 0;
    body.innerHTML = `<p class="sub">One real reward the whole family saves for (switch Family pot). Raid wins and gifts fill it. A monthly treat in the shop is about 150 ★.${over ? ` ${over} ★ left over from the last pot go into this one.` : ''}</p>
  ${
    flag('pot') && heard
      ? `<form data-potform><label>Reward<input id="potName" maxlength="80" placeholder="Movie night" value="${esc(open?.name || '')}"></label>
  <label class="row">Goal <span class="starin">★<input id="potGoal" type="number" min="1" max="${POT_MAX}" value="${open?.goal || 150}" aria-label="Goal in Stars"></span></label>
  <div class="wishicons" role="radiogroup" aria-label="Pick a picture">${REWARD_PICS.map(n => `<button type="button" role="radio" class="wishic${n === pic ? ' on' : ''}" aria-checked="${n === pic}" aria-label="${n}" data-potpic="${n}"><img class="pix" src="art/reward/${n}.png" alt="" width="40" height="40"></button>`).join('')}</div>
  <div class="row"><button class="go">${open ? 'Save the pot' : 'Start the pot'}</button></div></form>`
      : '<p class="sub">Turn the switch on under Features to pick a reward.</p>'
  }
  ${POT_FIELDS.map(([k, t, lo, hi, st]) => `<label class="row">${esc(t)} <input type="number" min="${lo}" max="${hi}" step="${st}" data-potset="${k}"></label>`).join('')}`;
  }
  POT_FIELDS.forEach(([k]) => {
    const i = body.querySelector(`[data-potset="${k}"]`);
    if (document.activeElement !== i) i.value = potSet(settings, k);
  });
}
async function savePot() {
  if (!isOwner || lab || !heard) return;
  const c = potCheck($('potName')?.value, $('potGoal')?.value, pic);
  if (!c.ok) return toast(c.why);
  const { name, goal } = c,
    open = openPot(pots);
  try {
    if (open) await updateDoc(doc(fs, 'pot', open.id), { name, goal, pic: c.pic });
    else {
      const { id, ...pot } = newPot(lastPot(pots), c),
        ref = doc(fs, 'pot', id);
      // two grown-ups at once: the first one's pot stands
      await runTransaction(fs, async tx => {
        if ((await tx.get(ref)).exists()) throw { code: 'someone just started one' };
        tx.set(ref, { ...pot, at: Date.now() });
      });
      feed(`started a family pot: ${name} (${goal} ★)`, 0);
    }
    toast(open ? 'Saved' : `The family is saving for ${name}`);
  } catch (e) {
    toast('Could not save: ' + (e.code || 'error'));
  }
}

// side effects (event listeners, first draw), run by app.js in the original order
export function init() {
  feature('pot', 'Family pot: one reward everyone saves for, filled by raid wins and gifts (plan 52)');
  stateDefaults({ pot: POT_STATE() });
  settingDefaults({ ...POT_DEFAULTS });
  adminCard('aPot', 'Family pot', renderAdmin);
  $('raidCard').insertAdjacentHTML('afterend', '<div class="card potcard" id="potCard" hidden></div>');
  $('shopGoal').insertAdjacentHTML('afterend', '<div class="card potcard" id="potShop" hidden></div>');
  onLoadChar(() => {
    held = null;
    setTimeout(sync, 0);
  });
  onRender(draw);
  addEventListener('online', () => {
    retry = 0;
    if (loaded) {
      watch();
      sync();
    }
  });
  document.addEventListener('click', e => {
    if (!loaded) return;
    const g = e.target.closest('[data-potgive]');
    if (g) return give(+g.dataset.potgive);
    if (e.target.closest('[data-potdone]')) return void handOver();
    const p = e.target.closest('[data-potpic]');
    if (p) {
      pic = p.dataset.potpic;
      document.querySelectorAll('[data-potpic]').forEach(b => {
        b.classList.toggle('on', b === p);
        b.setAttribute('aria-checked', String(b === p));
      });
      return;
    }
    if (e.target.closest('[data-potadmin]'))
      setTimeout(() => {
        const c = $('aPot');
        // folded to its header on a phone (questkit.js): open it
        if (c.classList.contains('qkshut') && matchMedia('(max-width: 700px)').matches)
          c.querySelector('header').click();
        else c.scrollIntoView({ block: 'start' });
      }, 300);
  });
  document.addEventListener('submit', e => {
    if (!e.target.closest('[data-potform]')) return;
    e.preventDefault();
    savePot();
  });
  document.addEventListener('change', e => {
    const f = POT_FIELDS.find(x => x[0] === e.target.dataset?.potset);
    if (!f || !isOwner) return;
    const v = Math.max(f[2], Math.min(f[3], Math.round(+e.target.value || 0)));
    e.target.value = v;
    setSettings({ ...settings, [f[0]]: v });
    setDoc(doc(fs, 'meta', 'settings'), settings).catch(err => toast('Could not save: ' + err.message));
  });
  labCard(
    'Family pot',
    '<p class="sub">Turn the switch on under "Features in this tab". This pot is only in this tab; the family’s own is not touched.</p><div class="row"><button class="ghost" data-labact="potNew">Start a 20 ★ pot</button><button class="ghost" data-labact="potLow">Leave it 1 ★ to go</button></div>',
  );
  labAct('potNew', labDo =>
    labDo(() => {
      const last = lastPot(labPots);
      if (last && !last.done) labPots[last.id] = { ...last, done: true };
      const p = newPot(last, { name: 'Movie night', goal: 20, pic: 'movie' });
      labPots[p.id] = p;
    }, 'A new pot: Movie night'),
  );
  labAct('potLow', labDo =>
    labDo(() => {
      const p = openPot(labPots);
      if (p) p.got.lab = (p.got.lab || 0) + Math.max(0, potLeft(potNow()) - 1);
    }, 'One Star to go'),
  );
}
