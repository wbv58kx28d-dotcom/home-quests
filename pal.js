// Home Quests: the "Quest together" button (docs/plans/70-quest-together.md). Behind flag('questpal'), on top of
// flag('together'). When another family hero is in the same town, the town's page and the board offer to set out
// with them; one tap ticks them in the next quest's "Who joined you?". The pay is together.js's, unchanged.
import { $, esc } from './util.js';
import { active, chars, feature, flag, gameDay, lab, loaded, lookOf, now, onRender, render, state } from './core.js';
import { joinPicks } from './board.js';
import { closeTown, townTop } from './town.js';
import { andList } from './together-rules.js';
import { aroundToday, palsLeft, sameTown } from './pal-rules.js';

const on_ = () => flag('questpal') && flag('together');
// The pick stays on this device, so closing the app during a long quest doesn't lose it
const KEY = 'hq-questpal';
let labPick = null; // the Test lab's own
const pick = () => {
  if (lab) return labPick;
  try {
    return JSON.parse(localStorage.getItem(KEY) || 'null');
  } catch (e) {
    return null;
  }
};
function keep(ids) {
  const p = ids.length ? { who: active, day: gameDay(), ts: now(), ids } : null;
  if (lab) labPick = p;
  else
    try {
      if (p) localStorage.setItem(KEY, JSON.stringify(p));
      else localStorage.removeItem(KEY);
    } catch (e) {}
}
const pals = () =>
  on_() && loaded && active ? palsLeft(pick(), { who: active, day: gameDay(), log: state.log, chars }) : [];
const near = () => (on_() && loaded && active ? sameTown(chars, active, state.map, TOWNS) : null);

const nameOf = id => chars[id].name;
const face = id => `<span class="palpic">${heroSvg(lookOf(id, chars[id].look), 40)}</span>`;
const offer = (id, town) =>
  `<div class="knline palline">${face(id)}<span class="knlt">${esc(nameOf(id))} is in ${esc(PLACE[town].n)} too<small>One quest, and you both earn it</small></span><button type="button" class="palgo" data-palgo="${esc(id)}">Quest together</button></div>`;
const going = ids =>
  `<div class="knline palline on">${ids.map(face).join('')}<span class="knlt">Questing with ${esc(andList(ids.map(nameOf)))}<small>Pick a quest to do together</small></span><button type="button" class="ghost" data-palstop>Stop</button></div>`;
const lines = (with_, more, town) => (with_.length ? going(with_) : '') + more.map(id => offer(id, town)).join('');

// for the boards (kid.js and the Quests tab): only heroes who are around today are offered
export function palLine() {
  const with_ = pals(),
    n = near(),
    day = gameDay();
  return lines(with_, n ? n.ids.filter(id => !with_.includes(id) && aroundToday(chars[id], day)) : [], n?.town);
}
// on the town's own page: everyone who is there
function townLine({ town, here }) {
  const n = here ? near() : null;
  if (!n || n.town !== town) return '';
  const with_ = pals(),
    html = lines(
      with_,
      n.ids.filter(id => !with_.includes(id)),
      town,
    );
  return html && `<div class="pals">${html}</div>`;
}

export function init() {
  feature(
    'questpal',
    'Quest together button: when another hero is in the same town, one tap picks them for your next quest (plan 70, needs Quests together)',
  );
  joinPicks(() => pals().map(nameOf));
  townTop(townLine);
  $('waitCard').insertAdjacentHTML('afterend', '<div id="palRow" class="pals"></div>');
  onRender(() => {
    $('palRow').innerHTML = palLine();
  });
  document.addEventListener('click', e => {
    if (!loaded) return;
    const b = e.target.closest('[data-palgo]');
    if (b) {
      if (!chars[b.dataset.palgo]) return;
      keep([...new Set([...pals(), b.dataset.palgo])]);
      // from the town, on to the quests
      if (b.closest('#town')) {
        closeTown();
        location.hash = 'board';
      }
      render();
    } else if (e.target.closest('[data-palstop]')) {
      keep([]);
      render();
    }
  });
}
