// Home Quests: routines (docs/plans/24-real-life-bridges.md). Behind flag('routines').
// "Morning routine" and "Evening routine" are dailies whose objectives are picture tick boxes. board.js adds
// them to the day's list (routineDailies) and opens one as a tick list; a grown-up picks what is in each, per
// hero, on the Admin card. The picks live on the hero's chars document (routines: {morning, evening}).
import { doc, updateDoc } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
import { esc } from './util.js';
import { active, adminCard, chars, feature, flag, fs, isOwner, render, toast } from './core.js';
import {
  ROUTINES,
  ROUTINE_ITEMS,
  ROUTINE_MAX,
  routineIds,
  routinePic,
  routineSave,
  routinesFor,
} from './routines-rules.js';

// today's routines for the hero being played, as dailies; none while the switch is off
export const routineDailies = () => (flag('routines') ? routinesFor(chars[active]) : []);
// the tick boxes of one routine, as the quest box's objectives: words, and the item's picture (openQuest o[3])
export const routineObjectives = d => d.routine.map(([id, words]) => [words, '', '', routinePic(id)]);
const pic = (id, px = 20) => `<img class="pix songsm" src="${routinePic(id)}" alt="" width="${px}" height="${px}">`;

// the heroes whose lists are open on the Admin card, so a save (which redraws) doesn't fold them shut
const openFor = new Set();
function routineAdmin(body) {
  if (!flag('routines')) {
    body.innerHTML =
      '<p class="sub">Turn on "Routines" under Features to give a hero a morning and an evening routine.</p>';
    return;
  }
  if (body.contains(document.activeElement)) return;
  body.innerHTML =
    `<p class="sub">Tick what belongs in each routine, up to ${ROUTINE_MAX}. A routine with nothing ticked is off for that hero. A kid's hero starts with a short list; a grown-up's starts empty.</p>` +
    Object.entries(chars)
      .map(([id, c]) => {
        const nm = esc(c.name || id);
        return `<details class="rtadmin" data-rthero="${esc(id)}"${openFor.has(id) ? ' open' : ''}><summary><b>${nm}</b> <span class="sub">${ROUTINES.map(r => `${r.n.split(' ')[0]} ${routineIds(c, r.k).length}`).join(' · ')}</span></summary>${ROUTINES.map(
          r => {
            const has = routineIds(c, r.k);
            const full = has.length >= ROUTINE_MAX;
            return `<div class="sect">${pic(r.id, 24)}${esc(r.n)}</div><div class="rtpick">${ROUTINE_ITEMS.map(
              ([item, words]) =>
                `<label><input type="checkbox" data-rtset="${esc(id)}:${r.k}:${item}" ${has.includes(item) ? 'checked' : full ? 'disabled' : ''}> ${pic(item)}${esc(words)}</label>`,
            ).join('')}</div>`;
          },
        ).join('')}</details>`;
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
  adminCard('aRoutines', 'Routines', routineAdmin);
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
