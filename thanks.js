// Home Quests: thank-you tokens (docs/plans/24-real-life-bridges.md). Behind flag('thanks').
// Each hero has one thank-you a day for someone else in the family: who, what for, and a line of her own if she
// likes. The note goes into the `thanks` collection and the family feed. The thanked hero's own game pays it the
// next time that hero is played and remembers it in state.thanked, so no device writes another hero's save.
import {
  addDoc,
  collection,
  limit,
  orderBy,
  query,
} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
import { stateDefaults } from './rules.js';
import { esc } from './util.js';
import {
  active,
  award,
  chars,
  feature,
  feed,
  flag,
  fs,
  gameDay,
  lab,
  listen,
  loaded,
  me,
  memberExtra,
  onLoadChar,
  onReady,
  others,
  profile,
  render,
  save,
  stars,
  state,
  toast,
} from './core.js';
import { mo, ov } from './board.js';
import { THANK_WHY, thankNote, thankReward, thankWords, thanksDue, thanksLeft } from './thanks-rules.js';

const on_ = () => flag('thanks');
// pictures (art/kid/thank-<name>.png, docs/ART-REQUESTS-REALLIFE.md section 7): the letter, the letter given, a reason
const pic = (name, cls = 'songic', px = 28) =>
  `<img class="pix ${cls}" src="art/kid/${name}.png" alt="" width="${px}" height="${px}">`;
let notes = [];
let pick = { to: '', why: 'kind' };

const left = () => thanksLeft(notes, { from: active, day: gameDay() });
// the button under each other hero on the Family party list
const memberBtn = id =>
  !on_() || !loaded || id === active
    ? ''
    : `<div class="thankrow">${left() ? `<button type="button" class="ghost mini" data-thank="${esc(id)}">${pic('thank', 'songsm', 20)}Say thank you</button>` : `<span class="sub">${pic('thank-given', 'songsm', 20)}Your thank-you for today is given</span>`}</div>`;
// a row on the kid board; '' when there is nobody to thank or the switch is off
export function thanksKid() {
  if (!on_() || !others().length) return '';
  return left()
    ? `<button type="button" class="krow" data-thank="">${pic('thank', 'kidpic', 64)}<span class="kt"><span class="kn">Say thank you</span><span class="km">One a day, for someone in the family</span></span><span class="kbtn" aria-hidden="true">♥</span></button>`
    : `<div class="krow done">${pic('thank-given', 'kidpic', 64)}<span class="kt"><span class="kn">Say thank you</span><span class="km">Given today. Another one tomorrow!</span></span><span class="kbtn" aria-label="Done">✓</span></div>`;
}

function draw() {
  const who = others();
  mo.innerHTML = `<header>${pic('thank')}<h2>Say thank you</h2><button class="ghost" data-close>Close</button></header><div class="body thankbox">
  <div class="sect">Who to?</div><div class="thankwho" role="radiogroup" aria-label="Who to">${who
    .map(
      ([id, c]) =>
        `<button type="button" class="pkind${pick.to === id ? ' on' : ''}" role="radio" aria-checked="${pick.to === id}" data-thankto="${esc(id)}">${heroSvg(c.look, 56, false)}<b>${esc(c.name)}</b></button>`,
    )
    .join('')}</div>
  <div class="sect">What for?</div><div class="thankwhy" role="radiogroup" aria-label="What for">${Object.entries(
    THANK_WHY,
  )
    .map(
      ([k, [, words]]) =>
        `<button type="button" class="${pick.why === k ? 'on' : ''}" role="radio" aria-checked="${pick.why === k}" data-thankwhy="${k}">${pic('thank-' + k, 'thankpic', 40)}<span>${esc(words)}</span></button>`,
    )
    .join('')}</div>
  <label style="margin-top:12px">Your own words (if you like)<input id="thankNote" maxlength="80" placeholder="for reading me two stories"></label>
 </div><div class="foot"><span class="gain">One thank-you a day</span><button class="go" id="thankSend"${pick.to ? '' : ' disabled'}>Send it</button></div>`;
}
function open(to) {
  if (!left()) return toast('Your thank-you for today is given. Another one tomorrow!');
  const who = others();
  if (!who.length) return;
  pick = { to: chars[to] && to !== active ? to : who.length === 1 ? who[0][0] : '', why: 'kind' };
  draw();
  ov.classList.add('on');
}
function send() {
  if (!pick.to || !chars[pick.to] || !left()) return;
  const note = thankNote({
    from: active,
    by: profile.name,
    to: pick.to,
    why: pick.why,
    note: mo.querySelector('#thankNote')?.value,
    day: gameDay(),
    ts: Date.now(),
  });
  if (!note) return;
  ov.classList.remove('on');
  const name = chars[pick.to].name;
  if (lab) return toast(`Test lab: a thank-you for ${name} would be sent (nothing leaves the lab)`);
  // not waited for: with no signal the write sits in the device's queue, and the family list above already
  // counts it, so today's thank-you is spent either way
  addDoc(collection(fs, 'thanks'), { ...note, uid: me.uid }).catch(err =>
    toast('Could not send it: ' + (err.code || 'error')),
  );
  feed(`thanked ${name} ${thankWords(note)}`, 0);
  toast(`Your thank-you is on its way to ${name} 💌`);
  render();
}

// pay the thank-yous the hero being played is owed
function pay() {
  if (!loaded || lab || !on_() || !active || !Array.isArray(state.thanked)) return;
  const due = thanksDue(notes, { to: active, done: state.thanked, now: Date.now() });
  for (const n of due) {
    state.thanked = [...state.thanked, n.id].slice(-100); // marked first: award() saves and draws
    const giver = chars[n.from];
    const by = String(giver?.name || n.by || 'Someone').slice(0, 40);
    const rw = thankReward(stars('thanks'), { giverKid: !giver || !!giver.kid });
    const last = state.last,
      day = gameDay(),
      dayN = state.days[day];
    const msg = award({
      xp: rw.xp,
      prof: 'fellow',
      txt: `A thank-you from ${by} ${thankWords(n)}`,
      stars: rw.stars,
      quiet: true, // the toast below says it in its own words; not a quest, so no pet heart or story step
      nofeed: true, // the giver's line is already in the family feed
      nohit: true, // kind words don't hurt monsters
    });
    toast(`💌 ${by} says thank you ${thankWords(n)}! ${msg}`);
    // being thanked is not playing: it doesn't use up the rested bonus or stamp an active day
    state.last = last;
    if (dayN) state.days[day] = dayN;
    else delete state.days[day];
    save();
  }
}

export function init() {
  stateDefaults({ thanked: [] });
  feature('thanks', 'Thank-you tokens: one a day to give to someone in the family');
  memberExtra(memberBtn);
  listen(
    'the thank-yous',
    () => query(collection(fs, 'thanks'), orderBy('ts', 'desc'), limit(80)),
    s => {
      notes = s.docs.map(d => ({ ...d.data(), id: d.id }));
      pay();
      render();
    },
  );
  onLoadChar(() => setTimeout(pay, 0));
  onReady(pay);
  document.addEventListener('click', e => {
    if (!loaded || !on_()) return;
    const t = e.target.closest('[data-thank]');
    if (t) return open(t.dataset.thank);
    const to = e.target.closest('[data-thankto]');
    const why = e.target.closest('[data-thankwhy]');
    if (to || why) {
      const words = mo.querySelector('#thankNote')?.value || '';
      if (to) pick.to = to.dataset.thankto;
      if (why) pick.why = why.dataset.thankwhy;
      draw();
      mo.querySelector('#thankNote').value = words;
      return;
    }
    if (e.target.closest('#thankSend')) send();
  });
}
