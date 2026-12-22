// Home Quests: Quest Creator and character creator.
import { STAR_MAX, applyEdit, goalDraft, liveSteps, lvlFrom, showLv, templateFrom } from './rules.js';
import {
  MIN_CHIPS,
  builtinDraft,
  copyDraft,
  diffBand,
  diffPresets,
  whoHero,
  whoOf,
  whoOptions,
  whoSave,
} from './questkit-rules.js';
import {
  addDoc,
  collection,
  doc,
  setDoc,
  updateDoc,
} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
import { buildOptions, buildsOf, buildsTxt } from './builds-rules.js';
import { DAY_LETTER, DAY_NAME, cleanDays } from './chorelib-rules.js';
import { $, esc } from './util.js';
import {
  active,
  chars,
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
  leave,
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
// with the questkit switch: each step on its own little card, with labelled minutes and Easy/Medium/Hard chips
// (docs/plans/27-easy-quest-editing.md). The inputs keep their order (name, minutes, difficulty, Boss) for formSteps.
const qkStepLi = (s = { n: '', min: 20, diff: 5, boss: false }) =>
  `<li class="qkstep"${Number.isInteger(s.i) ? ` data-i="${s.i}"` : ''}><input aria-label="Step" placeholder="Step name" value="${esc(s.n)}">
  <div class="qkrow"><span class="qklbl">Minutes</span><span class="qkchips">${MIN_CHIPS.map(m => `<button type="button" class="chip" data-qkmin="${m}">${m}</button>`).join('')}</span><input class="qknum" aria-label="Minutes" type="number" min="5" max="240" value="${Number(s.min) || 20}"></div>
  <div class="qkrow"><span class="qklbl">Difficulty</span><span class="qkchips">${[
    ['easy', 'Easy'],
    ['med', 'Medium'],
    ['hard', 'Hard'],
  ]
    .map(([k, l]) => `<button type="button" class="chip" data-qkdiff="${k}">${l}</button>`)
    .join(
      '',
    )}</span><input class="qknum" aria-label="Difficulty" type="number" min="1" max="100" value="${Number(s.diff) || 5}"></div>
  <div class="qkrow qkfoot"><label class="bx"><input type="checkbox" ${s.boss ? 'checked' : ''}>Boss step</label><span class="pmv"><button type="button" class="ghost mini pmvb" data-up aria-label="Move step up">▲</button><button type="button" class="ghost mini pmvb" data-dn aria-label="Move step down">▼</button><button type="button" class="ghost mini" data-rm aria-label="Remove step">✕</button></span></div></li>`;
const stepHtml = s => (flag('questkit') ? qkStepLi(s) : stepLi(s));
const setSteps = a => {
  $('cfSteps').innerHTML = a.map(stepHtml).join('');
  $('cfSteps').dataset.qk = flag('questkit') ? '1' : '';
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
    ($('cfScope').selectedOptions[0]?.textContent || SCOPE_N[$('cfScope').value] || '') +
    ($('cfParty').value ? ' · party' : '') +
    (starsShown() ? ` · ★ ${starsIn()}` : '');
  qkChips();
}
// the skill the Easy/Medium/Hard chips are measured against: the hero the quest is for, in its profession
function qkSkill() {
  const id = whoHero($('cfScope').value, active),
    k = $('cfProf').value;
  const sk = id === active ? state.skill : chars[id]?.state?.skill;
  return { skill: +sk?.[k] || 1, name: id === active ? 'your' : `${chars[id]?.name || 'their'}'s` };
}
function qkChips() {
  const on = flag('questkit');
  $('cf').classList.toggle('qksingle', on && $('cfType').value !== 'chain');
  $('cfDiffFor').hidden = !on;
  if (!on) return;
  const { skill, name } = qkSkill();
  const P = PROF[$('cfProf').value]?.n || '';
  const p = diffPresets(skill);
  $('cfDiffFor').textContent =
    diffBand(p.easy, skill) === 'hard'
      ? `${name[0].toUpperCase() + name.slice(1)} ${P} skill is ${skill}, so every step counts as Hard for now (the most skill gain).`
      : `Easy, Medium and Hard are for ${name} ${P} skill (${skill}).`;
  for (const li of $('cfSteps').children) {
    const [, min, diff] = li.querySelectorAll('input');
    if (!diff) continue;
    const band = diffBand(diff.value, skill);
    li.querySelectorAll('[data-qkmin]').forEach(b => b.classList.toggle('on', +b.dataset.qkmin === +min.value));
    li.querySelectorAll('[data-qkdiff]').forEach(b => b.classList.toggle('on', b.dataset.qkdiff === band));
  }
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
  goalFrom = { id: ask.id, by: ask.by || 'their', self: !!ask.self };
  $('cfName').value = d.n;
  $('cfProf').value = d.prof;
  $('cfType').value = d.type;
  $('cfScope').value = d.scope;
  formMode();
  document.querySelectorAll('#cf .cfold').forEach(x => (x.open = true));
  location.hash = 'creator';
  $('cfEditBar').scrollIntoView({ block: 'nearest' });
}
// "Who it's for": with the questkit switch a grown-up can also pick one hero (Just Mia); otherwise the
// three original choices, kept from index.html
let scopeHtml = '';
function whoMenu() {
  const qk = flag('questkit') && grownUp();
  const want = qk ? whoOptions(chars, active) : null;
  const key = qk ? JSON.stringify(want) : '';
  if ($('cfScope').dataset.qk === key) return;
  const v = $('cfScope').value;
  $('cfScope').innerHTML = qk
    ? want.map(([val, l]) => `<option value="${esc(val)}">${esc(l)}</option>`).join('')
    : scopeHtml;
  $('cfScope').dataset.qk = key;
  $('cfScope').value = v;
  if (!$('cfScope').value) $('cfScope').value = 'me';
}
// ---------- which days (chore library, switch `chorelib`): a daily or repeatable can show on set weekdays only
let formDays = [];
const daysOn = () => flag('chorelib') && ['daily', 'repeat'].includes($('cfType').value);
function drawDays() {
  const box = $('cfDays');
  if (!box) return;
  box.hidden = !daysOn();
  if (box.hidden) return;
  const key = formDays.join();
  if (box.dataset.k === key && box.childElementCount) return;
  box.dataset.k = key;
  box.innerHTML = `<span class="cldayslbl">Which days</span>${DAY_LETTER.map(
    (l, i) =>
      `<button type="button" class="clday${formDays.includes(i) ? ' on' : ''}" data-cfday="${i}" aria-pressed="${formDays.includes(i)}" aria-label="${DAY_NAME[i]}">${l}</button>`,
  ).join('')}<span class="sub">${formDays.length ? 'Shows on these days only' : 'Every day'}</span>`;
}
// ---------- what it builds (docs/plans/72-gentle-strength.md, switch `builds`): the profession's own stat, or others
const buildsOn = () => flag('builds') && !isKid();
function drawBuild() {
  $('cfBuildLbl').hidden = !buildsOn();
  const own = buildsTxt(Object.keys(PROF[$('cfProf').value]?.st || {}).join()),
    v = $('cfBuild').value;
  if ($('cfBuild').dataset.own === own) return;
  $('cfBuild').innerHTML = buildOptions(own)
    .map(([k, l]) => `<option value="${k}">${esc(l)}</option>`)
    .join('');
  $('cfBuild').dataset.own = own;
  $('cfBuild').value = v;
}
const setBuild = st => {
  drawBuild();
  $('cfBuild').value = st || '';
  if ($('cfBuild').selectedIndex < 0) $('cfBuild').value = '';
};
const setFormDays = d => {
  formDays = cleanDays(d);
  drawDays();
};
function formMode() {
  whoMenu();
  drawDays();
  drawBuild();
  // the switch changed since the steps were drawn: draw them again in the other layout, keeping what's typed
  if (($('cfSteps').dataset.qk || '') !== (flag('questkit') ? '1' : '')) setSteps(formSteps());
  const q = editId && liveQuests().find(x => x.id === editId);
  if (editId && !q) editId = '';
  $('cfEditBar').hidden = !editId && !goalFrom && !copyNote;
  $('cfEditName').textContent = q
    ? 'Editing: ' + q.n
    : goalFrom
      ? `${goalFrom.self ? 'Your' : goalFrom.by + "'s"} goal: set the steps${starsShown() ? ' and Stars' : ''}, then create it`
      : copyNote;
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
  stopEdit();
  editId = id;
  $('cfName').value = q.n;
  $('cfProf').value = q.prof;
  $('cfType').value = q.type;
  whoMenu();
  editWho = flag('questkit') && grownUp() ? whoOf(q, active) : q.scope || 'me';
  $('cfScope').value = editWho;
  $('cfParty').value = q.party ? '1' : '';
  $('cfStars').value = stars(id);
  formDays = cleanDays(q.days);
  setBuild(buildsOf(q));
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
  setBuild(buildsOf(q));
  setSteps(t.steps);
  formMode();
  preview();
  document.querySelectorAll('#cf .cfold').forEach(d => (d.open = true));
  location.hash = 'creator';
  $('cfName').focus();
  $('cfName').select();
  toast('Give it a new name, check the steps, then create it');
}
// a copy being filled in (plan 27): the words on the bar, and the built-in to hide once the copy is made
let copyNote = '',
  copyOf = '',
  editWho = '';
// fill the form from a draft {n, prof, type, who, party, steps, stars} as a new quest
function startDraft(d, note, builtin = '') {
  if (!d || !flag('questkit') || !grownUp()) return;
  stopEdit();
  copyNote = note;
  copyOf = builtin;
  $('cfName').value = d.n;
  $('cfProf').value = d.prof;
  $('cfType').value = d.type;
  whoMenu();
  $('cfScope').value = d.who;
  if (!$('cfScope').value) $('cfScope').value = 'me';
  $('cfParty').value = d.party ? '1' : '';
  if (d.stars !== undefined) $('cfStars').value = d.stars;
  formDays = cleanDays(d.days);
  setBuild(d.st);
  setSteps(d.steps.length ? d.steps : BLANK);
  formMode();
  document.querySelectorAll('#cf .cfold').forEach(x => (x.open = true));
  location.hash = 'creator';
  $('cfEditBar').scrollIntoView({ block: 'nearest' });
  $('cfName').focus();
}
export function startCopy(id) {
  const q = liveQuests().find(x => x.id === id);
  if (q) startDraft({ ...copyDraft(q, active), stars: stars(q.id) }, 'Copy of: ' + q.n);
}
export function startBuiltin(id) {
  const q = STARTER.find(x => x.id === id) || KID_STARTER.find(x => x.id === id);
  if (!q) return;
  const kid = KID_STARTER.includes(q);
  const kidId = Object.keys(chars).find(c => chars[c]?.kid);
  startDraft(
    builtinDraft(q, { kid, kidId, stars: stars(q.id) }),
    `Your copy of the built-in "${q.n}". The built-in is hidden once you create this.`,
    q.id,
  );
}
// "+ New" on the board: an empty form, already set to who it's for
export function startNew(who) {
  if (!grownUp()) return void (location.hash = 'creator');
  stopEdit();
  whoMenu();
  if (who) $('cfScope').value = who;
  if (!$('cfScope').value) $('cfScope').value = 'me';
  preview();
  document.querySelectorAll('#cf .cfold').forEach((x, n) => (x.open = n === 0));
  location.hash = 'creator';
  $('cfName').focus();
}
function stopEdit() {
  editId = '';
  editWho = '';
  copyNote = '';
  copyOf = '';
  goalFrom = null;
  formDays = [];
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
  // with the hero picker, who it's for is written only when it changed (an old quest may have no cid)
  const who =
    flag('questkit') && grownUp()
      ? $('cfScope').value !== editWho
        ? whoSave($('cfScope').value, active)
        : {}
      : { scope: $('cfScope').value };
  try {
    await updateDoc(doc(fs, 'quests', q.id), {
      n,
      prof: $('cfProf').value,
      ...who,
      party: $('cfParty').value ? 1 : 0,
      steps: r.steps,
      ...(daysOn() ? { days: formDays } : {}),
      ...(buildsOn() ? { st: $('cfBuild').value } : {}),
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
// Josh's call: below this hero level the Me tab still saves looks for free, even with the stylist on
const STYLE_FREE_BELOW = 10;
const stylistNow = () => flag('stylist') && lvlFrom(state.xp).l >= STYLE_FREE_BELOW;
const styleFee = () => (stylistNow() ? STYLE_FEE : 0);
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
  $('lkSave').hidden = stylistNow();
  $('lkUndo').disabled = !changed;
  const next = LOOK_SLOTS.flatMap(([slot]) => LOOK[slot].filter(o => o[2] > lvlFrom(state.xp).c)).sort(
    (a, b) => a[2] - b[2],
  )[0];
  $('lkNext').textContent = settings.unlockAll
    ? 'Everything is unlocked.'
    : next
      ? `Next unlock at level ${showLv(next[2])}: ${next[1]}.`
      : 'You have unlocked every look.';
  if (stylistNow())
    $('lkNext').textContent =
      (changed ? 'Not kept yet! ' : '') +
      `Try looks on here. To keep one, visit the stylist at any town's Outfitter (${STYLE_FEE} gold). ` +
      $('lkNext').textContent;
  else if (flag('stylist'))
    $('lkNext').textContent =
      `Looks are free to change here until level ${STYLE_FREE_BELOW}. After that, keep new ones at a town's Outfitter. ` +
      $('lkNext').textContent;
  $('lkNext').classList.toggle('lkwarn', stylistNow() && changed);
}
// the stylist's chair at the end of the Outfitter's sheet
function stylistHtml() {
  if (!flag('stylist')) return '';
  ensureDraft();
  const changed = JSON.stringify(draft) !== JSON.stringify(profile.look);
  const fee = styleFee(),
    short = state.gold < fee;
  return `<div class="sect">Stylist</div><p class="sub">${fee ? `Pick a new look and keep it for ${fee} gold.` : `Free until level ${STYLE_FREE_BELOW}: pick a new look and keep it.`} Looks you tried on from the Me tab are already here.</p>
  <div class="lookgrid"><div class="lprev">${heroSvg(draft, 120, false)}</div><div>${looksHtml(draft, lvlFrom(state.xp).c, false)}</div></div>
  <div class="row" style="margin-top:10px"><button type="button" class="go" data-stylekeep ${!changed || short ? 'disabled' : ''}>${changed ? `Keep this look · ${fee ? fee + ' gold' : 'free'}` : 'This is your look now'}</button><button type="button" class="ghost" data-styleundo ${changed ? '' : 'disabled'}>Undo</button></div>${changed && short ? '<p class="sub">Not enough gold yet.</p>' : ''}`;
}

// other modules change these through setters (an imported binding is read-only)
const setDraft = x => (draft = x);

// side effects (event listeners, first draw), run by app.js in the original order
export function init() {
  // the admin renamed or re-dressed this hero: start the look editor again from theirs
  // "Save profile" sits right under the look picker: it keeps a look the player changed but didn't Save on its own
  // (runs before board.js's form handler, which saves). With the stylist's paid rule in force it stays a try-on.
  $('profForm').addEventListener('submit', () => {
    if (!loaded || stylistNow() || !draft || draftFor !== active) return;
    if (JSON.stringify(draft) !== JSON.stringify(profile.look)) profile.look = { ...draft };
  });
  onProfile(() => {
    setDraft(null);
    if (editId) stopEdit();
  });
  onRender(renderLooks, { view: 'character' });
  feature(
    'stylist',
    "Stylist: from level 10, try looks on anywhere and keep one at a town's Outfitter for a little gold",
  );
  feature(
    'builds',
    'Gentle Strength: yoga, calm, dance and heavy chores build Strength, and a grown-up picks what any quest builds',
  );
  feature('questedit', 'Quest Creator: edit a quest you made, and set its Stars');
  onRender(renderCreator);
  $('cfCancel').onclick = stopEdit;
  scopeHtml = $('cfScope').innerHTML;
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-editq]');
    if (b) startEdit(b.dataset.editq);
    const c = e.target.closest('[data-qkcopy]');
    if (c) startCopy(c.dataset.qkcopy);
    const bi = e.target.closest('[data-qkbuilt]');
    if (bi) startBuiltin(bi.dataset.qkbuilt);
    const nw = e.target.closest('[data-qknew]');
    if (nw) startNew(nw.dataset.qknew);
    const t = e.target.closest('[data-tmpl]');
    if (t) startFromTemplate(t.dataset.tmpl);
  });
  $('cfProf').innerHTML = Object.entries(PROF)
    .filter(([k]) => k !== 'iron')
    .map(([k, P]) => `<option value="${k}">${P.n}</option>`)
    .join('');
  setSteps([{}].map(() => ({ n: '', min: 20, diff: 5 })));
  $('cfAdd').onclick = () => {
    $('cfSteps').insertAdjacentHTML('beforeend', stepHtml());
    preview();
  };
  $('cf').addEventListener('input', preview);
  $('cf').addEventListener('change', preview);
  $('cfProf').addEventListener('change', drawBuild);
  $('cf').addEventListener('change', drawDays);
  $('cf').addEventListener('click', e => {
    const b = e.target.closest('[data-cfday]');
    if (!b) return;
    const i = +b.dataset.cfday;
    setFormDays(formDays.includes(i) ? formDays.filter(x => x !== i) : [...formDays, i]);
  });
  // one folding section open at a time
  document.querySelectorAll('.cfold').forEach(d =>
    d.addEventListener('toggle', () => {
      if (d.open) document.querySelectorAll('.cfold').forEach(o => o !== d && (o.open = false));
    }),
  );
  $('cfSteps').addEventListener('click', e => {
    const li = e.target.closest('li');
    if (!li) return;
    const [, min, diff] = li.querySelectorAll('input');
    const mc = e.target.closest('[data-qkmin]'),
      dc = e.target.closest('[data-qkdiff]');
    if (mc) min.value = mc.dataset.qkmin;
    else if (dc) diff.value = diffPresets(qkSkill().skill)[dc.dataset.qkdiff];
    else if (e.target.closest('[data-rm]') && $('cfSteps').children.length > 1) li.remove();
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
    const who = flag('questkit') && grownUp() ? whoSave($('cfScope').value, active) : { scope: $('cfScope').value };
    const scope = who.scope;
    const q = {
      uid: me.uid,
      cid: who.cid || active,
      by: profile.name,
      prof: $('cfProf').value,
      type,
      n,
      scope,
      steps: type === 'chain' ? steps : [steps[0]],
      party: $('cfParty').value ? 1 : 0,
      ...(daysOn() && formDays.length ? { days: formDays } : {}),
      ...(buildsOn() && $('cfBuild').value ? { st: $('cfBuild').value } : {}),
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
      // a copy of a built-in takes its place: the built-in is hidden (tick it again in Admin to bring it back)
      const hid = copyOf;
      if (hid && isOwner && !(settings.hideStarters || []).includes(hid)) {
        setSettings({ ...settings, hideStarters: [...(settings.hideStarters || []), hid] });
        await setDoc(doc(fs, 'meta', 'settings'), settings).catch(() => {});
      }
      copyNote = copyOf = '';
      formDays = [];
      $('cf').reset();
      $('cfStars').value = 1;
      setSteps(BLANK);
      formMode();
      toast('Quest created: ' + n + (hid ? '. The built-in is hidden now.' : ''));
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
    if (!b || b.disabled || b.closest('.hsmake')) return; // the Make your hero card (herostart.js) keeps its own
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
    const fee = styleFee();
    if (!b || b.disabled || state.gold < fee) return;
    if (fee) {
      state.gold -= fee;
      state.log.unshift({ t: 'New look at the stylist', xp: 0, prof: null, ts: Date.now(), gold: -fee });
    }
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
    leave(); // nothing of the last hero's (a town, a battle, a dialog) stays open
    loadChar(e.target.value);
    draft = null;
    toast('Now playing as ' + profile.name);
    render();
  };
}

export { draft, looksHtml, setDraft, startFromGoal };
