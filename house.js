// Home Quests: the shared household board (roadmap 2.2, docs/plans/22-shared-board.md). Behind flag('houseboard').
// house/{questId} records who did each house quest today and which steps of a house chain the family has done.
// The board asks through its plug-ins (questGuard, questExtra, sharedSteps); a finish arrives as `questDone`.
import {
  collection,
  doc,
  runTransaction,
  setDoc,
} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
import { esc } from './util.js';
import {
  active,
  chars,
  feature,
  findQuest,
  flag,
  fs,
  gameDay,
  houseQuests,
  isKid,
  isOwner,
  lab,
  later,
  listen,
  on,
  render,
  toast,
} from './core.js';
import { questExtra, questGuard, questTools, sharedSteps } from './board.js';
import { houseFull, houseLine, houseRecord, houseSteps, limitOk, stepBy } from './house-rules.js';

let house = {}; // questId -> house document
const on_ = () => flag('houseboard');
// the starter chores are house quests by copy (core.js STARTER_HOUSE_ALL), so ask the board's own list
const isHouse = q => !!q && (q.scope === 'house' || houseQuests().some(h => h.id === q.id));
const dayName = ts => (ts ? new Date(ts).toLocaleDateString(undefined, { weekday: 'short' }) : 'before');
const nameOf = () => chars[active]?.name || 'Someone';

// `who` and `day` are taken when she finishes; the write waits out the Undo window (Undo drops it), so a
// finish that is taken back never counts against the chore's limit or closes a house chain step for everyone
function record(id, step) {
  if (lab) return; // the Test lab never writes the family's data
  const who = { cid: active, name: nameOf(), ts: Date.now() },
    day = gameDay(),
    ref = doc(fs, 'house', id);
  later(() =>
    runTransaction(fs, async tx => {
      const cur = await tx.get(ref);
      const next = houseRecord(cur.exists() ? cur.data() : null, who, day, step);
      if (cur.exists()) tx.update(ref, next);
      else tx.set(ref, next);
    }).catch(e => console.warn('Could not record the household quest', e)),
  );
}

export function init() {
  feature('houseboard', 'Shared household board: who did each chore today, daily limits, shared house chains');
  listen(
    'the household board',
    () => collection(fs, 'house'),
    s => {
      house = {};
      s.docs.forEach(d => (house[d.id] = d.data()));
      if (on_()) render();
    },
  );
  questGuard(q => {
    if (!on_() || !isHouse(q) || q.type !== 'repeat') return '';
    const f = houseFull(house[q.id], gameDay());
    return f ? `Done ${f.n} of ${f.limit} today` : '';
  });
  questExtra(q => {
    if (!on_() || !isHouse(q)) return '';
    const h = house[q.id];
    if (q.type === 'repeat') return houseLine(h, gameDay(), dayName);
    // a house chain: who did the steps
    const by = [
      ...new Set(
        houseSteps(h)
          .map(i => stepBy(h, i)?.name)
          .filter(Boolean),
      ),
    ];
    return by.length ? `Steps done by ${by.join(', ')}` : '';
  });
  sharedSteps(q => (on_() && isHouse(q) ? houseSteps(house[q.id]) : []));
  on('questDone', ({ id, step, kind }) => {
    const q = findQuest(id);
    if (!on_() || !isHouse(q)) return;
    record(id, kind === 'step' ? step : null);
  });
  // a grown-up sets a daily limit on a chore: a small box under each repeatable on the Household board
  document.addEventListener('change', e => {
    const id = e.target.dataset?.hlimit;
    if (!id || !isOwner || isKid() || lab) return;
    const n = limitOk(e.target.value);
    setDoc(doc(fs, 'house', id), { limit: n }, { merge: true })
      .then(() => toast(n ? `At most ${n} a day` : 'No daily limit'))
      .catch(err => toast('Could not save: ' + (err.code || 'error')));
  });
  questTools(q => {
    if (!on_() || !isHouse(q) || q.type !== 'repeat' || !isOwner || isKid() || lab) return '';
    const lim = limitOk(house[q.id]?.limit);
    return `<label class="hlim">A day<select data-hlimit="${esc(q.id)}" aria-label="Daily limit for ${esc(q.n)}">${[0, 1, 2, 3, 4, 5].map(n => `<option value="${n}" ${n === lim ? 'selected' : ''}>${n || 'any'}</option>`).join('')}</select></label>`;
  });
}
