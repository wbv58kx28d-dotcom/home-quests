// Home Quests: routines (docs/plans/24-real-life-bridges.md). Behind flag('routines').
// "Morning routine" and "Evening routine" are dailies (and, behind flag('goodday'), the good-day groups of
// docs/plans/36-good-day-dailies.md: "Healthy body", "Family time" and the rest) whose objectives are picture tick boxes. board.js adds
// them to the day's list (routineDailies) and opens one as a tick list; a grown-up picks what is in each, per
// hero, on the Admin card. The picks live on the hero's chars document (routines: {morning, evening}).
import { doc, updateDoc } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
import { esc } from './util.js';
import { stateDefaults } from './rules.js';
import { active, adminCard, chars, feature, flag, fs, isOwner, render, settingDefaults, toast } from './core.js';
import { ROUTINES, allItems, ROUTINE_MAX, routineIds, routinePic, routineSave, routinesFor } from './routines-rules.js';

// today's routines for the hero being played, as dailies; none while the switch is off
export const routineDailies = () => routinesFor(chars[active], f => flag(f));
// the tick boxes of one routine, as the quest box's objectives: words, and the item's picture (openQuest o[3])
// an item with no picture yet shows its emoji in front of its words
export const routineObjectives = d =>
  d.routine.map(([id, words, emoji]) => [routinePic(id) ? words : `${emoji} ${words}`, '', '', routinePic(id)]);
// read fresh each time: a family can add its own ticks and lists (plan 48)
const ITEM_OF = new Proxy({}, { get: (_, id) => allItems().find(i => i[0] === id) });
const ITEMS = new Proxy({}, { get: (_, id) => ROUTINES.find(r => r.id === id)?.icon });
const pic = (id, px = 20, emoji = ITEMS[id] || '') =>
  routinePic(id)
    ? `<img class="pix songsm" src="${routinePic(id)}" alt="" width="${px}" height="${px}">`
    : `<span class="songsm" aria-hidden="true">${emoji}</span>`;
// the lists whose switch is on
const shownLists = () => ROUTINES.filter(r => flag(r.flag));

// the heroes whose lists are open on the Admin card, so a save (which redraws) doesn't fold them shut
const openFor = new Set();
function routineAdmin(body) {
  if (!shownLists().length) {
    body.innerHTML =
      '<p class="sub">Turn on "Routines" or "Good-day dailies" under Features to give a hero tick lists.</p>';
    return;
  }
  if (body.contains(document.activeElement)) return;
  body.innerHTML =
    `<p class="sub">Tick what belongs in each list, up to ${ROUTINE_MAX}. A list with nothing ticked is off for that hero. A kid's hero starts with the routines, Healthy body and Share your day; a grown-up's with Take care of you, Family time and Home and head. Its Stars land when every box is ticked.</p>` +
    Object.entries(chars)
      .map(([id, c]) => {
        const nm = esc(c.name || id);
        return `<details class="rtadmin" data-rthero="${esc(id)}"${openFor.has(id) ? ' open' : ''}><summary><b>${nm}</b> <span class="sub">${shownLists()
          .map(r => `${r.n.split(' ')[0]} ${routineIds(c, r.k).length}`)
          .join(' · ')}</span></summary>${shownLists()
          .map(r => {
            const has = routineIds(c, r.k);
            const full = has.length >= ROUTINE_MAX;
            return `<div class="sect">${pic(r.id, 24)}${esc(r.n)}</div><div class="rtpick">${r.items
              .map(item => ITEM_OF[item])
              .map(
                ([item, words, emoji]) =>
                  `<label><input type="checkbox" data-rtset="${esc(id)}:${r.k}:${item}" ${has.includes(item) ? 'checked' : full ? 'disabled' : ''}> ${pic(item, 20, emoji)}${esc(words)}</label>`,
              )
              .join('')}</div>`;
          })
          .join('')}</details>`;
      })
      .join('');
}
function routineToggle(t) {
  const [id, k, item] = t.dataset.rtset.split(':');
  const c = chars[id];
  if (!c || !isOwner) return;
  const next = routineSave(c, k, item, t.checked);
  c.routines = next; // drawn at once; the chars listener brings the saved copy back
  t.blur();
  render();
  updateDoc(doc(fs, 'chars', id), { routines: next })
    .then(() => toast('Saved'))
    .catch(err => toast('Could not save: ' + (err.code || 'error')));
}

export function init() {
  feature('routines', 'Routines: a morning and an evening routine with picture tick boxes, set per hero');
  feature(
    'goodday',
    'Good-day dailies: tick lists for a baseline good day (Healthy body, Family time...), ticked a few at a time, Stars when all are done',
  );
  settingDefaults({ rtItems: [], rtLists: [] }); // a family's own ticks and tick lists (plan 48)
  stateDefaults({ good: { last: '', run: 0 } }); // the Good Day streak (plan 36, STATE_V 18)
  adminCard('aRoutines', 'Routines and good-day dailies', routineAdmin);
  document.addEventListener('change', e => {
    if (e.target.dataset?.rtset) routineToggle(e.target);
  });
  // 'toggle' doesn't bubble: listen on the way down
  document.addEventListener(
    'toggle',
    e => {
      const id = e.target.dataset?.rthero;
      if (!id) return;
      if (e.target.open) openFor.add(id);
      else openFor.delete(id);
    },
    true,
  );
}
