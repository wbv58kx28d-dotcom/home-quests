// Home Quests: the rewards table shown when a quest is finished (docs/plans/55-quest-recap.md). Behind flag('recap').
// A quest box ends in a popup: one row per thing earned, then what else happened. A single tick of a routine keeps
// the small message at the bottom, with the same icons instead of a sentence. With the switch off, the old toast.
import { recapView } from './recap-rules.js';
import { $, esc } from './util.js';
import { feature, flag, setRecapView, state } from './core.js';
import { ico } from './town.js';

const num = n => (+n || 0).toLocaleString();
// [icon, name, what comes after the number in the small message]
const KIND = {
  stars: ['rw_star', 'Stars', '★'],
  held: ['rw_star', 'Stars', '★ to check'],
  xp: ['rw_xp', 'XP', 'XP'],
  gold: ['rw_gold', 'Gold', 'gold'],
  ap: ['rw_ap', 'AP', 'AP'],
  heart: ['heart_full', '', ''],
};
const iconOf = (r, px) =>
  r.k === 'skill' ? spr(r.id, px, PROF[r.id]?.c) : ico(r.k === 'mat' ? matIc(r.id) : KIND[r.k][0], px);
const nameOf = r => (r.k === 'skill' ? PROF[r.id]?.n : r.k === 'mat' ? MATS[r.id] : KIND[r.k][1]) || r.id;
const subOf = r => (r.k === 'held' ? 'Yours after a grown-up checks' : r.sub);

const rowHtml = r => {
  const sub = subOf(r);
  return `<tr class="rc-${r.k}"><td class="rcic">${iconOf(r, 32)}</td><th scope="row">${esc(nameOf(r))}${sub ? `<small>${esc(sub)}</small>` : ''}</th><td class="rcn">+${num(r.n)}</td><td class="rch">${r.have === undefined ? '' : num(r.have)}</td></tr>`;
};
export function recapHtml(v, { head, level, undo }) {
  return `<header class="rchead"><div><h2>${esc(head)}</h2>${v.name ? `<p>${esc(v.name)}</p>` : ''}</div></header><div class="body">
  ${level ? `<p class="rclevel"><b>Level ${level.l}!</b>${level.rewards.length ? ` Reward earned: ${esc(level.rewards.join(', '))}` : ''}</p>` : ''}
  ${v.rows.length ? `<table class="rctab"><thead><tr><td></td><td></td><th scope="col">Earned</th><th scope="col">You have</th></tr></thead><tbody>${v.rows.map(rowHtml).join('')}</tbody></table>` : ''}
  ${v.notes.length ? `<ul class="rcnotes" aria-label="Also">${v.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}
 </div><div class="foot">${undo ? '<button type="button" class="ghost" id="rcUndo">Undo</button>' : '<span></span>'}<button type="button" class="go" id="rcOk" data-close>Nice!</button></div>`;
}
const chipsHtml = (v, level) =>
  `<span class="rcchips">${level ? `<b>Level ${level.l}!</b>` : ''}${v.rows
    .map(r => `<span>${iconOf(r, 22)}+${num(r.n)} ${esc(KIND[r.k] ? KIND[r.k][2] : nameOf(r))}</span>`)
    .join('')}</span>${v.notes.length ? `<span class="rcmore">${v.notes.map(esc).join('<br>')}</span>` : ''}`;

let shownAt = 0;
// true: the popup is up. A string: the small message to put in the toast. false: leave the toast as it is.
function show(rec, { how, level, undo }) {
  if (!flag('recap') || !rec.awards.length) return false;
  const v = recapView(rec, state);
  if (how === 'chips') return chipsHtml(v, level);
  const ov = $('ov'),
    mo = $('mo');
  // something else is on the screen (a reward that arrives by itself must not wipe a box being filled in)
  if (ov.classList.contains('on') || !$('town').hidden || !$('battle').hidden) return chipsHtml(v, level);
  mo.oninput = null;
  mo.innerHTML = recapHtml(v, { head: v.boss ? 'Boss defeated!' : how, level, undo: !!undo });
  mo.scrollTop = 0;
  if (undo)
    $('rcUndo').onclick = () => {
      ov.classList.remove('on');
      undo();
    };
  shownAt = Date.now();
  ov.classList.add('on');
  $('rcOk').focus({ preventScroll: true });
  return true;
}

export function init() {
  feature('recap', 'Finished quests show a table of what you earned instead of one long line (plan 55)');
  setRecapView(show);
  // the popup opens right where "Complete quest" was: a double tap must not close it unseen
  $('ov').addEventListener(
    'click',
    e => {
      if ($('rcOk') && Date.now() - shownAt < 450) {
        e.stopPropagation();
        e.preventDefault();
      }
    },
    true,
  );
}
