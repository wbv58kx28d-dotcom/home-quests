// Home Quests: Quest Creator and character creator.
import { lvlFrom } from './rules.js';
import { addDoc, collection } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
import { $, esc } from './util.js';
import {
  active,
  fs,
  lab,
  loadChar,
  loaded,
  me,
  onProfile,
  onRender,
  profile,
  render,
  save,
  settings,
  state,
  toast,
} from './core.js';
import { aDraft, setADraft } from './admin.js';
import { qRow } from './board.js';

// ---------- Quest Creator ----------

const stepLi = (s = { n: '', min: 20, diff: 5, boss: false }) =>
  `<li><input aria-label="Step" placeholder="Step" value="${esc(s.n)}"><input aria-label="Minutes" type="number" min="5" value="${Number(s.min) || 20}" title="Minutes"><input aria-label="Difficulty" type="number" min="1" max="100" value="${Number(s.diff) || 5}" title="Difficulty"><label class="bx"><input type="checkbox" ${s.boss ? 'checked' : ''}>Boss</label><button type="button" class="ghost mini" data-rm aria-label="Remove step">✕</button></li>`;
const setSteps = a => {
  $('cfSteps').innerHTML = a.map(stepLi).join('');
  preview();
};
// the live preview (docs/UI-STYLE.md "Quest Creator"): the quest card as the board draws it, and a one-line
// summary on each folded section
function formSteps() {
  return [...$('cfSteps').children].map(li => {
    const [n, min, diff] = li.querySelectorAll('input');
    return {
      n: n.value.trim(),
      min: +min.value || 0,
      diff: +diff.value || 0,
      boss: li.querySelector('.bx input').checked,
    };
  });
}
const TYPE_N = { chain: 'Chain', once: 'One-off', repeat: 'Repeat', daily: 'Daily' };
const SCOPE_N = { me: 'Just me', offer: 'Offered to the family', house: 'Household board' };
function preview() {
  const P = PROF[$('cfProf').value] || PROF.tink,
    k = $('cfProf').value,
    name = $('cfName').value.trim() || 'Your quest',
    steps = formSteps().filter(x => x.n),
    first = steps.find(x => !x.boss) || steps[0];
  $('cfPrev').innerHTML =
    `<div class="card chaincard" style="--pc:${P.c}"><header>${spr(k, 22, P.c)}<h3>${esc(name)}</h3><span class="ptag">${esc(P.n)}</span></header><div class="body">
  <div class="steps">${steps.map(x => `<i class="${x.boss ? 'b' : ''}"></i>`).join('') || '<i></i>'}</div>
  ${first ? qRow({ icon: k, col: P.c, nm: esc(first.n), meta: `${first.min} min · difficulty ${first.diff}`, btn: '<span class="qb" aria-hidden="true">Start</span>' }) : '<p class="sub">Add a step to see it here.</p>'}</div></div>`;
  const nm = $('cfName').value.trim();
  $('cfSumBasics').innerHTML = nm ? `${esc(P.n)} · ${TYPE_N[$('cfType').value]} <b class="ok">✓</b>` : '';
  $('cfSumSteps').innerHTML = steps.length
    ? `${steps.length} step${steps.length > 1 ? 's' : ''} <b class="ok">✓</b>`
    : '';
  $('cfSumShare').textContent = SCOPE_N[$('cfScope').value] + ($('cfParty').value ? ' · party' : '');
}

// Plan with Claude (owner): copy a prompt, paste Claude's JSON answer back
const planPrompt = goal =>
  `Plan this goal as an RPG-style quest chain for my family quest board. Break it into 3 to 10 ordered steps, each one sitting of 10 to 90 minutes, with clear concrete first steps. The last step is the "boss": a milestone that proves the goal is done. Difficulty is 1 to 100 on a profession skill scale where 1 is a total beginner task and 100 is master level; a beginner's first project mostly sits between 1 and 25 and rises step by step. Professions: bard (music), tink (electronics, microcontrollers, making things), cook, hearth (household chores), lore (reading and learning), fellow (activities with family). Goal: ${JSON.stringify(goal)}. Reply with JSON only: {"prof":"one of the profession keys","steps":[{"n":"short step name","min":number,"diff":number,"boss":boolean}]}`;

// ---------- character creator ----------
// draft look being edited: for your active character, or for another one from the admin tab
let draft = null,
  draftFor = '';
function looksHtml(look, lvl, admin) {
  return LOOK_SLOTS.map(
    ([slot, label]) =>
      `<div class="lslot"><div class="sect">${label}</div><div class="lopts">${LOOK[slot]
        .filter(o => slot !== 'skin' || skinOk(o, look.race || 'human'))
        .map(([id, name, need, val]) => {
          const locked = !admin && !settings.unlockAll && lvl < need && !(state.looks || []).includes(slot + ':' + id);
          const on = look[slot] === id;
          const sw =
            typeof val === 'string'
              ? `<span class="sw" style="background:${val}"></span>`
              : heroSvg({ ...look, [slot]: id }, 40);
          return `<button type="button" class="lopt ${on ? 'on' : ''}" ${locked ? 'disabled' : ''} data-look="${slot}:${id}" title="${esc(name)}${locked ? ' · unlocks at level ' + need : ''}">${sw}<span>${locked ? 'Lv ' + need : esc(name)}</span></button>`;
        })
        .join('')}</div></div>`,
  ).join('');
}
function renderLooks() {
  if (!loaded) return;
  if (draftFor !== active || !draft) {
    draft = { ...profile.look };
    draftFor = active;
  }
  $('lkPrev').innerHTML = heroSvg(draft, 144, false);
  $('lkOpts').innerHTML = looksHtml(draft, lvlFrom(state.xp).l, false);
  const changed = JSON.stringify(draft) !== JSON.stringify(profile.look);
  $('lkSave').disabled = !changed;
  $('lkUndo').disabled = !changed;
  const next = LOOK_SLOTS.flatMap(([slot]) => LOOK[slot].filter(o => o[2] > lvlFrom(state.xp).l)).sort(
    (a, b) => a[2] - b[2],
  )[0];
  $('lkNext').textContent = settings.unlockAll
    ? 'Everything is unlocked.'
    : next
      ? `Next unlock at level ${next[2]}: ${next[1]}.`
      : 'You have unlocked every look.';
}

// other modules change these through setters (an imported binding is read-only)
const setDraft = x => (draft = x);

// side effects (event listeners, first draw), run by app.js in the original order
export function init() {
  // the admin renamed or re-dressed this hero: start the look editor again from theirs
  onProfile(() => setDraft(null));
  onRender(renderLooks);
  $('cfProf').innerHTML = Object.entries(PROF)
    .filter(([k]) => k !== 'iron')
    .map(([k, P]) => `<option value="${k}">${P.n}</option>`)
    .join('');
  setSteps([{}].map(() => ({ n: '', min: 20, diff: 5 })));
  $('cfAdd').onclick = () => {
    $('cfSteps').insertAdjacentHTML('beforeend', stepLi());
    preview();
  };
  $('cf').addEventListener('input', preview);
  $('cf').addEventListener('change', preview);
  // one folding section open at a time
  document.querySelectorAll('.cfold').forEach(d =>
    d.addEventListener('toggle', () => {
      if (d.open) document.querySelectorAll('.cfold').forEach(o => o !== d && (o.open = false));
    }),
  );
  $('cfSteps').addEventListener('click', e => {
    if (e.target.closest('[data-rm]') && $('cfSteps').children.length > 1) {
      e.target.closest('li').remove();
      preview();
    }
  });
  $('cf').addEventListener('submit', async e => {
    e.preventDefault();
    if (lab) {
      toast(
        'Test mode: new quests would reach the whole family, so the Quest Creator is paused. Exit test mode to make one.',
      );
      return;
    }
    const steps = [...$('cfSteps').children]
      .map(li => {
        const i = li.querySelectorAll('input');
        return {
          n: i[0].value.trim().slice(0, 120),
          min: Math.max(5, Math.min(240, +i[1].value || 20)),
          diff: Math.min(100, Math.max(1, +i[2].value || 5)),
          boss: i[3].checked,
        };
      })
      .filter(s => s.n);
    const type = $('cfType').value,
      n = $('cfName').value.trim().slice(0, 120);
    if (!n) {
      // the goal sits in the Basics section, which may be folded
      $('cfName').closest('details').open = true;
      $('cfName').focus();
      toast('Give the quest a goal first.');
      return;
    }
    if (!steps.length) steps.push({ n, min: 20, diff: 5, boss: false });
    const scope = $('cfScope').value;
    const q = {
      uid: me.uid,
      cid: active,
      by: profile.name,
      prof: $('cfProf').value,
      type,
      n,
      scope,
      steps: type === 'chain' ? steps : [steps[0]],
      party: $('cfParty').value ? 1 : 0,
      gone: false,
      at: Date.now(),
    };
    try {
      const ref = await addDoc(collection(fs, 'quests'), q);
      if (scope === 'me' || scope === 'offer') {
        if (scope === 'offer') {
          state.accepted.push(ref.id);
          save();
        }
      }
      $('cf').reset();
      setSteps([{ n: '', min: 20, diff: 5 }]);
      toast('Quest created: ' + n);
      location.hash = 'board';
    } catch (err) {
      toast('Could not create: ' + (err.code || 'error'));
    }
  });
  $('cfCopy').onclick = async () => {
    const g = $('cfName').value.trim();
    if (!g) {
      $('cfCopyMsg').textContent = 'Type a goal first.';
      return;
    }
    try {
      await navigator.clipboard.writeText(planPrompt(g));
      $('cfCopyMsg').textContent = 'Copied. Paste it to Claude, then paste the answer below.';
    } catch (e) {
      $('cfPaste').value = planPrompt(g);
      $('cfCopyMsg').textContent = 'Copy the prompt from the box below.';
    }
  };
  $('cfImport').onclick = () => {
    try {
      const raw = $('cfPaste').value;
      const r = JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1));
      if (!Array.isArray(r.steps) || !r.steps.length) throw 0;
      setSteps(
        r.steps.slice(0, 12).map(s => ({
          n: String(s.n || '').slice(0, 120),
          min: Math.max(5, Math.min(240, +s.min || 20)),
          diff: Math.max(1, Math.min(100, +s.diff || 5)),
          boss: !!s.boss,
        })),
      );
      if (PROF[r.prof] && r.prof !== 'iron') $('cfProf').value = r.prof;
      $('cfType').value = 'chain';
      $('cfPaste').value = '';
      $('cfCopyMsg').textContent = 'Plan loaded. Edit anything, then create.';
    } catch (e) {
      $('cfCopyMsg').textContent = "Couldn't read that answer. Paste only Claude's JSON.";
    }
  };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-look]');
    if (!b || b.disabled) return;
    const [slot, id] = b.dataset.look.split(':');
    if (b.closest('#mo')) {
      aDraft[slot] = id;
      setADraft(normLook(aDraft));
      $('aPrev').innerHTML = heroSvg(aDraft, 96, false);
      $('aOpts').innerHTML = looksHtml(aDraft, 99, true);
      return;
    }
    draft[slot] = id;
    draft = normLook(draft);
    renderLooks();
  });
  document.addEventListener('hq-heroes', () => {
    if (!loaded) return;
    render();
    if (aDraft && $('aPrev')) {
      $('aPrev').innerHTML = heroSvg(aDraft, 96, false);
      $('aOpts').innerHTML = looksHtml(aDraft, 99, true);
    }
  });
  $('lkSave').onclick = () => {
    profile.look = { ...draft };
    save();
    toast('Look saved');
    render();
  };
  $('lkUndo').onclick = () => {
    draft = { ...profile.look };
    renderLooks();
  };
  $('lkRandom').onclick = () => {
    const l = lvlFrom(state.xp).l;
    LOOK_SLOTS.forEach(([slot]) => {
      const ok = LOOK[slot].filter(o => settings.unlockAll || o[2] <= l);
      if (slot === 'skin') ok.splice(0, ok.length, ...ok.filter(o => skinOk(o, draft.race)));
      draft[slot] = ok[Math.floor(Math.random() * ok.length)][0];
    });
    draft = normLook(draft);
    renderLooks();
  };
  $('switchSel').onchange = e => {
    if (lab) return;
    loadChar(e.target.value);
    draft = null;
    toast('Now playing as ' + profile.name);
    render();
  };
}

export { draft, looksHtml, setDraft };
