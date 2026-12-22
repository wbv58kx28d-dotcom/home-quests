// Home Quests: Legendary gear and the real-life feat behind it (docs/plans/64-ranks-legendary.md). Behind
// flag('legendary'); of use with 'sets' and 'craft' on. A grown-up picks the feat per hero in Admin (`feat` on the
// character), its progress is read from the save (feats-rules.js), and a card on the Gear pane shows it. When it is
// reached she picks the region's set it opens. The improving itself is sets.js at the workshops.
// Saved in state.craft: the step's id in `known` and the feats used in `feats`, so there is no new save key.
import { $, esc } from './util.js';
import {
  active,
  afterAward,
  chars,
  feature,
  flag,
  gameDay,
  isKid,
  labAct,
  labCard,
  loaded,
  onRender,
  profile,
  render,
  save,
  state,
  toast,
  withUndo,
} from './core.js';
import { featChoices, featCounts, featOf, featProgress, featUse, featWords, featsUsed } from './feats-rules.js';
import { SET, SET_REGIONS, setId } from './sets-rules.js';
import { CLASS_GATES, ironKeys } from './paths-rules.js';
import { CLASS_ORDER } from './class-rules.js';
import { ico } from './town.js';

const on_ = () => flag('legendary') && flag('sets') && flag('craft');
// class paths she has finished: all three chapters, or all three Iron Path bosses for a grown-up Knight
const pathsDone = () =>
  CLASS_ORDER.filter(
    c =>
      (c === 'knight' && !isKid() && profile.iron ? ironKeys(state.iron) : +state.paths?.[c]?.ch || 0) >=
      CLASS_GATES.length,
  ).length;
const counts = () => featCounts(state, pathsDone());
const progress = () => featProgress(featOf(chars[active]), counts(), featsUsed(state));
const told = () => state.map?.story?.done || [];
const known = () => state.craft?.known || [];
const allOpen = () => SET_REGIONS.every(s => known().includes(`up-${s.id}-4`));

// why a Legendary step is still shut, for the workshop's rows
export function featShort() {
  const f = progress();
  return f.done
    ? 'Your real-life feat is done! Pick the set it opens on the Me tab, under Gear.'
    : `Opened by a real-life feat: ${f.have.toLocaleString('en-US')} of ${featWords(f)}`;
}

function cardHtml() {
  const f = progress(),
    used = featsUsed(state),
    picks = featChoices(told(), known());
  const list = used.length
    ? `<p class="sub">Legendary so far: ${used.map(u => `<b>${esc(SET[u.set]?.n || u.set)}</b> (${esc(featWords(u))})`).join(', ')}.</p>`
    : '';
  if (allOpen()) return `<p>Every set can be made Legendary.</p>${list}`;
  if (f.done)
    return `<p><b>You did it: ${esc(featWords(f))}!</b> ${
      picks.length
        ? `Pick the set that can become Legendary.${used.length ? '' : ' Your Epic weapons can too.'}`
        : 'Finish another region’s story on the map, then pick its set here.'
    }</p>${
      picks.length
        ? `<div class="featpicks">${picks.map(s => `<button type="button" data-featset="${s.id}" style="--rc:${s.c}">${ico(setId(s.id, 'metal', 'chest'), 32)}<span><b>${esc(s.n)}</b><br><span class="sub">${esc(REGION[s.id].n)}</span></span></button>`).join('')}</div>`
        : ''
    }${list}`;
  return `<div class="featrow">${`<img class="pix" src="art/icons/laurel.png" alt="" width="40" height="40">`}<div><b>${esc(featWords(f))}</b><div class="bar"><i style="width:${(100 * f.have) / f.n}%"></i></div><span class="sub">${f.have.toLocaleString('en-US')} so far. When it is done you pick a set that can become Legendary, the best gear there is.</span></div></div>${list}`;
}
function renderFeat() {
  let card = $('featCard');
  if (!on_() || !loaded) return card?.remove();
  if (!card) {
    const host = $('meSide') || $('v-character');
    if (!host) return;
    card = document.createElement('div');
    card.className = 'card featcard';
    card.id = 'featCard';
    card.innerHTML =
      '<header><h2>Legendary feat</h2><span class="badge">Real life</span></header><div class="body" id="featBody"></div>';
    card.dataset.mepane = 'gear'; // hero.js setMeTab shows and hides it
    card.hidden = !document.querySelector('[data-metab="gear"].on');
    host.append(card);
  }
  $('featBody').innerHTML = cardHtml();
}
function pick(region) {
  if (!on_()) return;
  const craft = featUse(state.craft, region, { progress: progress(), counts: counts(), told: told(), day: gameDay() });
  if (!craft) return;
  withUndo(() => {
    state.craft = craft;
    state.log.unshift({ t: `Legendary feat: opened the ${SET[region].n} set`, xp: 0, prof: null, ts: Date.now() });
    toast(`The ${SET[region].n} set can become Legendary`);
    save();
    render();
  });
}

export function init() {
  feature('legendary', 'Legendary gear: opened by a year-sized real-life feat you pick per hero in Admin (plan 64)');
  onRender(renderFeat, { view: 'character' });
  // the reward that finishes the feat says so, once (runs after life.js has counted it)
  let was = null; // {id, done}: the hero it was read for
  afterAward(ctx => {
    if (!on_()) return;
    const done = progress().done;
    if (done && was?.id === active && !was.done && !allOpen())
      ctx.notes.push('Your Legendary feat is done! See Gear on the Me tab');
    was = { id: active, done };
  });
  onRender(() => {
    if (loaded && on_() && was?.id !== active) was = { id: active, done: progress().done };
  });
  document.addEventListener('click', e => {
    const b = loaded && e.target.closest('[data-featset]');
    if (b) pick(b.dataset.featset);
  });
  labCard(
    'Legendary feat',
    `<p class="sub">Needs the legendary, sets and craft switches. The feat is set per hero in Admin.</p>
    <div class="row"><button class="ghost" data-labact="ftDone">Finish the feat</button><button class="ghost" data-labact="ftGear">Epic set and weapon, skill 70</button></div>`,
  );
  labAct('ftDone', labDo =>
    labDo(() => {
      const f = progress(),
        add = f.n - f.have;
      const put = (o, k) => (o[k] = (+o[k] || 0) + add);
      if (f.k === 'days') put(state.life.days, 'lab');
      else if (f.k === 'quests') put(state.life.q, 'lore');
      else if (f.k === 'steps') put(state.life.steps, 'lab');
      else if (f.k === 'books')
        for (let i = 0; i < add; i++) state.books.push({ id: 'lab' + i, t: 'A test book', done: true });
      else state.paths = { ...state.paths, ...Object.fromEntries(CLASS_ORDER.map(c => [c, { ch: 3, done: [] }])) };
    }, 'The feat is done'),
  );
  labAct('ftGear', labDo =>
    labDo(() => {
      const mk = (id, ilvl) => state.inv.push({ uid: `${id}#lab${state.inv.length}`, id, r: 3, ilvl });
      for (const sl of ['head', 'chest', 'hands', 'feet']) mk(setId('peaks', 'metal', sl), 25);
      mk('greatsword', 12);
      for (const k of ['tink', 'fellow', 'hearth']) state.skill[k] = Math.max(70, +state.skill[k] || 0);
      state.map.story = { ...state.map.story, done: [...new Set([...told(), 'peaks'])] };
    }, 'Four Epic Starfall pieces and an Epic greatsword'),
  );
}
