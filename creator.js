// Home Quests: Quest Creator and character creator.
import { STAR_MAX, applyEdit, goalDraft, liveSteps, lvlFrom, showLv, templateFrom } from './rules.js';
import {
  addDoc,
  collection,
  doc,
  setDoc,
  updateDoc,
} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
import { $, esc } from './util.js';
import {
  active,
  feature,
  findQuest,
  flag,
  fs,
  isKid,
  isOwner,
  lab,
  liveQuests,
  loadChar,
  loaded,
  me,
  onProfile,
  onRender,
  profile,
  render,
  save,
  setSettings,
  settings,
  stars,
  state,
  toast,
} from './core.js';
import { aDraft, setADraft } from './admin.js';
import { canEditQuest, qRow } from './board.js';
import { shopExtra } from './town.js';

// ---------- Quest Creator ----------

// data-i: the step's stored position when editing a quest (progress is saved by position; see applyEdit)
const stepLi = (s = { n: '', min: 20, diff: 5, boss: false }) =>
  `<li${Number.isInteger(s.i) ? ` data-i="${s.i}"` : ''}><input aria-label="Step" placeholder="Step" value="${esc(s.n)}"><input aria-label="Minutes" type="number" min="5" value="${Number(s.min) || 20}" title="Minutes"><input aria-label="Difficulty" type="number" min="1" max="100" value="${Number(s.diff) || 5}" title="Difficulty"><label class="bx"><input type="checkbox" ${s.boss ? 'checked' : ''}>Boss</label><span class="pmv"><button type="button" class="ghost mini pmvb" data-up aria-label="Move step up">▲</button><button type="button" class="ghost mini pmvb" data-dn aria-label="Move step down">▼</button><button type="button" class="ghost mini" data-rm aria-label="Remove step">✕</button></span></li>`;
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
      ...(li.dataset.i !== undefined ? { i: +li.dataset.i } : {}),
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
  ${first ? qRow({ icon: k, col: P.c, nm: esc(first.n), meta: `${first.min} min · difficulty ${first.diff}${starsShown() && starsIn() > 0 ? ` · ★ ${starsIn()}` : ''}`, btn: '<span class="qb" aria-hidden="true">Start</span>' }) : '<p class="sub">Add a step to see it here.</p>'}</div></div>`;
  const nm = $('cfName').value.trim();
  $('cfSumBasics').innerHTML = nm ? `${esc(P.n)} · ${TYPE_N[$('cfType').value]} <b class="ok">✓</b>` : '';
  $('cfSumSteps').innerHTML = steps.length
    ? `${steps.length} step${steps.length > 1 ? 's' : ''} <b class="ok">✓</b>`
    : '';
  $('cfSumShare').textContent =
    SCOPE_N[$('cfScope').value] + ($('cfParty').value ? ' · party' : '') + (starsShown() ? ` · ★ ${starsIn()}` : '');
}

// ---------- editing a quest, and its Stars (docs/plans/02-edit-quest-stars.md) ----------
let editId = ''; // the quest being edited, '' when making a new one
const grownUp = () => isOwner && !isKid();
const starsShown = () => flag('questedit') && grownUp();
const starsIn = () => Math.max(0, Math.min(STAR_MAX, Math.round(+$('cfStars').value) || 0));
const BLANK = [{ n: '', min: 20, diff: 5 }];
// Stars live in meta/settings.stars (the same place Admin writes), so there is one source
function saveStars(id, n) {
  if (stars(id) === n) return Promise.resolve();
  setSettings({ ...settings, stars: { ...(settings.stars || {}), [id]: n } });
  return setDoc(doc(fs, 'meta', 'settings'), settings);
}
// a goal a hero proposed (docs/plans/08c-kid-goals.md): {id, by} while the form is being filled in from it
let goalFrom = null;
function startFromGoal(ask) {
  if (!ask || !grownUp()) return;
  stopEdit();
  const d = goalDraft(ask);
  goalFrom = { id: ask.id, by: ask.by || 'their' };
  $('cfName').value = d.n;
  $('cfProf').value = d.prof;
  $('cfType').value = d.type;
  $('cfScope').value = d.scope;
  formMode();
  document.querySelectorAll('#cf .cfold').forEach(x => (x.open = true));
  location.hash = 'creator';
  $('cfEditBar').scrollIntoView({ block: 'nearest' });
}
function formMode() {
  const q = editId && liveQuests().find(x => x.id === editId);
  if (editId && !q) editId = '';
  $('cfEditBar').hidden = !editId && !goalFrom;
  $('cfEditName').textContent = q
    ? 'Editing: ' + q.n
    : goalFrom
      ? `${goalFrom.by}'s goal: set the steps${starsShown() ? ' and Stars' : ''}, then create it`
      : '';
  $('cfGo').textContent = editId ? 'Save changes' : 'Create quest';
  // the type can't change: each type keeps its progress in a different place
  $('cfType').disabled = !!editId;
  $('cfType').title = editId ? 'Make a new quest to change the type' : '';
  $('planBox').classList.toggle('editing', !!editId);
  $('cfStarsLbl').hidden = $('cfStarsNote').hidden = !starsShown();
  $('cf').classList.toggle('qedit', flag('questedit')); // the move buttons on each step
}
function startEdit(id) {
  const q = liveQuests().find(x => x.id === id);
  if (!q || !canEditQuest(q)) return;
  editId = id;
  $('cfName').value = q.n;
  $('cfProf').value = q.prof;
  $('cfType').value = q.type;
  $('cfScope').value = q.scope || 'me';
  $('cfParty').value = q.party ? '1' : '';
  $('cfStars').value = stars(id);
  formMode();
  setSteps(liveSteps(q).map(({ s, i }) => ({ ...s, i })));
  document.querySelectorAll('#cf .cfold').forEach((d, n) => (d.open = n === 1));
  location.hash = 'creator';
  $('cfEditBar').scrollIntoView({ block: 'nearest' });
}
// "Make one like it" (plan 18): a finished quest copied into the form as a new quest, steps raised to her skill
function startFromTemplate(id) {
  const q = findQuest(id);
  if (!q || !flag('templates') || isKid() || !PROF[q.prof]) return;
  stopEdit();
  const t = templateFrom(q, state.skill[q.prof]);
  $('cfName').value = t.n;
  $('cfProf').value = t.prof;
  $('cfType').value = t.type;
  $('cfScope').value = t.scope || 'me';
  $('cfParty').value = t.party ? '1' : '';
  setSteps(t.steps);
  formMode();
  preview();
  document.querySelectorAll('#cf .cfold').forEach(d => (d.open = true));
  location.hash = 'creator';
  $('cfName').focus();
  $('cfName').select();
  toast('Give it a new name, check the steps, then create it');
}
function stopEdit() {
  editId = '';
  goalFrom = null;
  $('cf').reset();
  $('cfStars').value = 1;
  formMode();
  setSteps(BLANK);
}
function renderCreator() {
  formMode();
}
async function saveEdit(n) {
  const q = liveQuests().find(x => x.id === editId);
  if (!q || !canEditQuest(q)) {
    stopEdit();
    return toast('That quest is gone.');
  }
  let rows = formSteps().filter(s => s.n);
  if (!rows.length) rows = [{ n, min: 20, diff: 5, boss: false }];
  // a one-off, repeat or daily quest has one step, and it keeps its place
  if (q.type !== 'chain') rows = [{ ...rows[0], i: liveSteps(q)[0]?.i }];
  const r = applyEdit(q.steps, rows);
  if (r.error) return toast(r.error);
  try {
    await updateDoc(doc(fs, 'quests', q.id), {
      n,
      prof: $('cfProf').value,
      scope: $('cfScope').value,
      party: $('cfParty').value ? 1 : 0,
      steps: r.steps,
      edited: Date.now(),
    });
  } catch (err) {
    return toast('Could not save: ' + (err.code || 'error'));
  }
  if (starsShown())
    await saveStars(q.id, starsIn()).catch(() => toast('Quest saved, but not its Stars. Set them in Admin.'));
  stopEdit();
  toast('Quest saved: ' + n);
  location.hash = 'board';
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
          return `<button type="button" class="lopt ${on ? 'on' : ''}" ${locked ? 'disabled' : ''} data-look="${slot}:${id}" title="${esc(name)}${locked ? ' · unlocks at level ' + showLv(need) : ''}">${sw}<span>${locked ? 'Lv ' + showLv(need) : esc(name)}</span></button>`;
        })
        .join('')}</div></div>`,
  ).join('');
}
// switch 'stylist': looks are tried on anywhere but kept at the stylist in a town's Outfitter, for a small fee
const STYLE_FEE = 15;
function ensureDraft() {
  if (draftFor !== active || !draft) {
    draft = { ...profile.look };
    draftFor = active;
  }
}
function renderLooks() {
  if (!loaded) return;
  ensureDraft();
  $('lkPrev').innerHTML = heroSvg(draft, 144, false);
  $('lkOpts').innerHTML = looksHtml(draft, lvlFrom(state.xp).c, false);
  const changed = JSON.stringify(draft) !== JSON.stringify(profile.look);
  $('lkSave').disabled = !changed;
  $('lkSave').hidden = flag('stylist');
  $('lkUndo').disabled = !changed;
  const next = LOOK_SLOTS.flatMap(([slot]) => LOOK[slot].filter(o => o[2] > lvlFrom(state.xp).c)).sort(
    (a, b) => a[2] - b[2],
  )[0];
  $('lkNext').textContent = settings.unlockAll
    ? 'Everything is unlocked.'
    : next
      ? `Next unlock at level ${showLv(next[2])}: ${next[1]}.`
      : 'You have unlocked every look.';
  if (flag('stylist'))
    $('lkNext').textContent =
      `Try looks on here. To keep one, visit the stylist at any town's Outfitter (${STYLE_FEE} gold). ` +
      $('lkNext').textContent;
}
// the stylist's chair at the end of the Outfitter's sheet
function stylistHtml() {
  if (!flag('stylist')) return '';
  ensureDraft();
  const changed = JSON.stringify(draft) !== JSON.stringify(profile.look);
  const short = state.gold < STYLE_FEE;
  return `<div class="sect">Stylist</div><p class="sub">Pick a new look and keep it for ${STYLE_FEE} gold. Looks you tried on from the Me tab are already here.</p>
  <div class="lookgrid"><div class="lprev">${heroSvg(draft, 120, false)}</div><div>${looksHtml(draft, lvlFrom(state.xp).c, false)}</div></div>
  <div class="row" style="margin-top:10px"><button type="button" class="go" data-stylekeep ${!changed || short ? 'disabled' : ''}>${changed ? `Keep this look · ${STYLE_FEE} gold` : 'This is your look now'}</button><button type="button" class="ghost" data-styleundo ${changed ? '' : 'disabled'}>Undo</button></div>${changed && short ? '<p class="sub">Not enough gold yet.</p>' : ''}`;
}

// other modules change these through setters (an imported binding is read-only)
const setDraft = x => (draft = x);

// side effects (event listeners, first draw), run by app.js in the original order
export function init() {
  // the admin renamed or re-dressed this hero: start the look editor again from theirs
  onProfile(() => {
    setDraft(null);
    if (editId) stopEdit();
  });
  onRender(renderLooks, { view: 'character' });
  feature('stylist', "Stylist: try looks on anywhere, keep one at a town's Outfitter for a little gold");
  feature('questedit', 'Quest Creator: edit a quest you made, and set its Stars');
  onRender(renderCreator);
  $('cfCancel').onclick = stopEdit;
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-editq]');
    if (b) startEdit(b.dataset.editq);
    const t = e.target.closest('[data-tmpl]');
    if (t) startFromTemplate(t.dataset.tmpl);
  });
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
    const li = e.target.closest('li');
    if (!li) return;
    if (e.target.closest('[data-rm]') && $('cfSteps').children.length > 1) li.remove();
    else if (e.target.closest('[data-up]') && li.previousElementSibling) li.previousElementSibling.before(li);
    else if (e.target.closest('[data-dn]') && li.nextElementSibling) li.nextElementSibling.after(li);
    else return;
    preview();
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
    if (editId) return saveEdit(n);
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
        // a quest made from someone's goal is theirs to take, not the grown-up's who set it up
        if (scope === 'offer' && !goalFrom) {
          state.accepted.push(ref.id);
          save();
        }
      }
      if (goalFrom) {
        document.dispatchEvent(new CustomEvent('hq-goalmade', { detail: { ask: goalFrom.id, quest: ref.id } }));
        goalFrom = null;
      }
      if (starsShown())
        await saveStars(ref.id, starsIn()).catch(() => toast('Quest made, but not its Stars. Set them in Admin.'));
      $('cf').reset();
      $('cfStars').value = 1;
      setSteps(BLANK);
      formMode();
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
    ensureDraft();
    draft[slot] = id;
    draft = normLook(draft);
    renderLooks();
    if (b.closest('#town')) render();
  });
  shopExtra('outfit', stylistHtml);
  document.addEventListener('click', e => {
    if (e.target.closest('[data-styleundo]')) {
      draft = { ...profile.look };
      return render();
    }
    const b = e.target.closest('[data-stylekeep]');
    if (!b || b.disabled || state.gold < STYLE_FEE) return;
    state.gold -= STYLE_FEE;
    state.log.unshift({ t: 'New look at the stylist', xp: 0, prof: null, ts: Date.now(), gold: -STYLE_FEE });
    profile.look = { ...draft };
    save();
    toast('New look kept');
    render();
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
    const l = lvlFrom(state.xp).c;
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

export { draft, looksHtml, setDraft, startFromGoal };
