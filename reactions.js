// Home Quests: feed reactions (roadmap 2.7, docs/plans/17-bestiary-words-reactions.md). Behind flag('reactions').
// Three fixed reactions under each line of the family feed, one per hero per line, kept on the feed document
// as re: {heroId: 'cheer'}. firestore.rules lets a family member change that field and nothing else.
import { deleteField, doc, updateDoc } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
import { esc } from './util.js';
import { active, chars, feature, flag, fs, lab, toast } from './core.js';
import { feedExtra } from './family.js';
import { reactSummary, reactTap } from './feed-rules.js';

const on_ = () => flag('reactions') && !lab; // the Test lab's copy never writes to the feed
const names = () => Object.fromEntries(Object.entries(chars).map(([id, c]) => [id, c.name]));
const lines = new Map(); // feed id -> the line as last drawn

function row(f) {
  if (!on_() || !f.id) return '';
  lines.set(f.id, f);
  const own = f.cid === active || !!f.with?.includes?.(active),
    sum = reactSummary(f.re, active, names());
  if (own && !sum.some(s => s.n)) return '';
  return `<div class="freact">${sum
    .filter(s => !own || s.n)
    .map(
      s =>
        `<button class="frb${s.mine ? ' on' : ''}" data-react="${s.k}" data-fid="${esc(f.id)}" ${own ? 'disabled' : ''} aria-pressed="${s.mine}" aria-label="${esc(s.label)}${s.n ? `: ${esc(s.who.join(', ') || String(s.n))}` : ''}" title="${esc(s.who.join(', '))}"><span aria-hidden="true">${s.icon}</span>${s.n ? `<b>${s.n}</b>` : ''}</button>`,
    )
    .join('')}</div>`;
}
function tap(id, kind) {
  const f = lines.get(id),
    what = reactTap(f, active, kind);
  if (!on_() || !what) return;
  updateDoc(doc(fs, 'feed', id), { ['re.' + active]: what === 'set' ? kind : deleteField() }).catch(err =>
    toast('Could not save that: ' + err.message),
  );
}

export function init() {
  feature('reactions', 'Feed reactions: cheer, strong and heart on the family feed');
  feedExtra(row);
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-react]');
    if (b && !b.disabled) tap(b.dataset.fid, b.dataset.react);
  });
}
