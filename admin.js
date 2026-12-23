// Home Quests: Admin (owner only): family, settings, Stars per quest.
import { FEATS, featNum, featOf } from './feats-rules.js';
import { playCfg } from './playtime-rules.js';
import { readCfg } from './reading-rules.js';
import {
  CHECK_PROFS,
  capCfg,
  DIF_NAME,
  DIFS,
  difDefault,
  difPct,
  fresh,
  paceCfg,
  LEAN,
  leanCfg,
  RESET_GROUPS,
  resetState,
  STAR_MAX,
} from './rules.js';
import {
  doc,
  setDoc,
  addDoc,
  deleteDoc,
  collection,
  getDocs,
  query,
  where,
  increment,
  serverTimestamp,
  arrayUnion,
  updateDoc,
} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
import { $, esc } from './util.js';
import { GAMES, GAMES_DEFAULT, GAMES_NAME } from './rune-rules.js';
import { featureGroupsHtml, groupFlagNames, markHalfOn, trackOpen } from './feature-groups.js';
import {
  FEATURES,
  GRANT_DAYS,
  active,
  adminCard,
  allow,
  chars,
  flag,
  fs,
  isOwner,
  lab,
  listen,
  loaded,
  myEmail,
  onRender,
  ownCid,
  pendingGrants,
  profile,
  quests,
  setAllow,
  setHTML,
  setSettings,
  settings,
  shown,
  stars,
  toast,
  lookOf,
} from './core.js';
import { mo, ov } from './board.js';
import { looksHtml, setDraft } from './creator.js';
import { renderQkAdmin } from './questkit.js';

// ---------- admin (owner only) ----------
const openFeatureGroups = new Set(); // Features card groups folded open, kept across redraws
let aDraft = null,
  armed = '';
const STAR_BUILTIN = [
  ['d-dish', 'Dishes (daily)'],
  ['d-walk', 'Daily walk'],
  ['d-road', 'Road quest'],
  ['d-plants-real', 'Water the real plants (plant shelf, ticked heroes)'],
  ['iron', 'Iron Path workout'],
  ['iron-boss', 'Iron Path boss'],
  ['path', 'Path session'],
  ['path-boss', 'Path boss'],
  ['book', 'Reading session'],
  ['book-done', 'Finishing a book (extra)'],
  ['recipe', 'Cooking a recipe from the book'],
  ['recipe-help', 'Helping cook a recipe (the kitchen helper)'],
  ['d-morning', 'Morning routine'],
  ['d-evening', 'Evening routine'],
  ['d-body', 'Healthy body (good day, all ticked)'],
  ['d-mind', 'Share your day (good day, all ticked)'],
  ['d-self', 'Take care of you (good day, all ticked)'],
  ['d-family', 'Family time (good day, all ticked)'],
  ['d-home', 'Home and head (good day, all ticked)'],
  ['song', "Song practice (the day's first)"],
  ['song-done', 'Performing a song (the boss)'],
  ['thanks', "A grown-up's thank-you"],
  ['trial', 'Rank trial'],
  ['lesson', 'Passing a lesson test (once a day per subject)'],
];
const starInput = (k, label, bare) =>
  `<span class="starin${bare ? ' bare' : ''}">★<input type="number" min="0" max="${STAR_MAX}" step="1" data-astars="${esc(k)}" value="${stars(k)}" aria-label="Stars for ${esc(label)}"></span>`;
function renderAdmin() {
  if (!isOwner || !loaded) return;
  $('aChars').innerHTML = Object.entries(chars)
    .sort((a, b) => (a[1].name || '').localeCompare(b[1].name || ''))
    .map(
      ([id, c]) =>
        `<div class="member">${heroSvg(lookOf(id, c.look), 30)}<div><div class="nm">${esc(c.name)}</div><div class="mt">${c.email ? esc(c.email) : 'No login: anyone in the family can play'} · Lv ${Number(c.level) || 1} · ${Number(c.xp) || 0} XP${(p => (p ? ` · ${p > 0 ? '+' : ''}${p} XP waiting until they next play` : ''))(pendingGrants(c))}</div></div><button class="mini" data-aedit="${esc(id)}">Edit</button></div>`,
    )
    .join('');
  $('allowList').innerHTML = (allow.emails || [])
    .map(
      e =>
        `<div class="q"><span></span><div class="nm">${esc(e)}${e === allow.owner ? ' (you)' : ''}</div>${e === allow.owner ? '' : `<button class="ghost mini" data-unallow="${esc(e)}">Remove</button>`}</div>`,
    )
    .join('');
  if (flag('questkit')) renderQkAdmin();
  else renderQuestsOld();
  if (!document.activeElement?.closest('#aStarsBuiltin'))
    $('aStarsBuiltin').innerHTML = STAR_BUILTIN.map(([k, l]) => `<label>${l}${starInput(k, l, 1)}</label>`).join('');
  if (document.activeElement?.closest('#aSettings')) return;
  $('aReset').value = settings.resetHour;
  $('aRested').checked = settings.rested !== false;
  const chk = Array.isArray(settings.checkProfs) ? settings.checkProfs : CHECK_PROFS;
  $('aChecks').innerHTML = CHECK_PROFS.map(
    k =>
      `<label class="check"><input type="checkbox" data-acheck="${k}" ${chk.includes(k) ? 'checked' : ''}> ${esc(PROF[k]?.n || k)}</label>`,
  ).join('');
  $('aParty').value = settings.partyPct;
  $('aStarCap').value = capCfg(settings).cap;
  $('aStarCapXP').value = capCfg(settings).xp;
  $('aStarCapGold').value = capCfg(settings).gold;
  $('aPaceXP').value = paceCfg(settings).xp;
  $('aPaceStars').value = paceCfg(settings).stars;
  $('aPacePct').value = paceCfg(settings).pct;
  for (const [k, l] of Object.entries(leanCfg(settings))) l.forEach((v, i) => ($(`aLean_${k}_${i}`).value = v));
  for (const d of DIFS) $('aDif_' + d).value = difPct(settings, d);
  $('aDifKid').value = difDefault(true, settings);
  $('aDifGrown').value = difDefault(false, settings);
  $('aUnlock').checked = !!settings.unlockAll;
  $('aRoad').value = settings.roadAP ?? 5;
  $('aApSteps').value = settings.apSteps || 1000;
  $('aApMin').value = settings.apMin || 10;
  $('aApOver').value = settings.apOver ?? 50;
  $('aApStr').value = settings.apStr ?? 1;
  $('aMapStyle').value = settings.mapStyle || 'pixel';
  const rc = readCfg(settings);
  const pc = playCfg(settings);
  $('aPlayMin').value = pc.per;
  $('aPlayDay').value = pc.day;
  $('aReadMin').value = rc.starMin;
  $('aReadCh').value = rc.pages.chapter;
  $('aReadGr').value = rc.pages.graphic;
}
// the quest list without the questkit switch (with it, questkit.js draws one list shared with the Quest Creator)
function renderQuestsOld() {
  const all = Object.values(quests);
  setHTML(
    'aQuests',
    all.length
      ? all
          .sort((a, b) => (a.gone ? 1 : 0) - (b.gone ? 1 : 0))
          .map(
            q => `<div class="q ${q.gone || q.bad ? 'lock' : ''}">${spr(PROF[q.prof] ? q.prof : 'boss', 24, PROF[q.prof]?.c)}<div><div class="nm">${esc(String(q.n ?? q.id))}</div><div class="mt">${q.bad ? '<b class="danger">Broken, hidden from the board</b> · ' : ''}${esc(PROF[q.prof]?.n || '')} · ${esc(String(q.type ?? ''))} · by ${esc(String(q.by || '?'))}${q.gone ? ' · retired' : ''}</div>
  <div class="row" style="margin-top:6px;align-items:center"><select data-ascope="${esc(q.id)}" aria-label="Who it's for" style="flex:1 1 140px;width:auto;max-width:260px">${[
    ['me', 'Just the maker'],
    ['offer', 'Offer to the family'],
    ['house', 'Household board'],
  ]
    .map(([v, l]) => `<option value="${v}" ${q.scope === v ? 'selected' : ''}>${l}</option>`)
    .join('')}</select>${starInput(q.id, q.n)}</div></div>
  <div style="display:grid;gap:6px"><button class="ghost mini" data-agone="${esc(q.id)}">${q.gone ? 'Restore' : 'Retire'}</button>${armed === 'qdel:' + q.id ? `<button class="mini danger" data-aqdel="${esc(q.id)}">Confirm delete</button>` : `<button class="ghost mini" data-aqdel="${esc(q.id)}">Delete</button>`}</div></div>`,
          )
          .join('')
      : '<p class="empty">No custom quests yet.</p>',
  );
  setHTML(
    'aStarters',
    STARTER.map(
      q =>
        `<label class="check"><input type="checkbox" data-astarter="${q.id}" ${shown(q) ? 'checked' : ''}> <span>${esc(q.n)} <span class="sub">· ${q.type === 'repeat' ? 'household' : 'offer'}</span></span></label>${starInput(q.id, q.n)}`,
    ).join('') +
      '<div class="sect">For a kid\'s hero</div><p class="sub">A hero ticked "This is a kid" gets these in place of the list above.</p>' +
      KID_STARTER.map(
        q =>
          `<label class="check"><input type="checkbox" data-astarter="${q.id}" ${shown(q) ? 'checked' : ''}> <span>${esc(q.n)} <span class="sub">· ${q.type === 'repeat' ? 'her board' : 'her quest'}</span></span></label>${starInput(q.id, q.n)}${q.type === 'repeat' ? '' : `<label class="sub">Its boss step${starInput(q.id + '-boss', q.n + ' boss')}</label>`}`,
      ).join(''),
  );
}
// a button that needs a second click (armed = the key of the button waiting for it)
const two = (btn, key, label, run) => {
  btn.onclick = async () => {
    if (armed !== key) {
      armed = key;
      btn.textContent = label;
      btn.classList.add('danger');
      return;
    }
    await run();
  };
};
// The reset parts ticked in the open dialog (RESET_GROUPS in rules.js)
const resetTicks = () =>
  `<div><div class="sect">Reset (for re-running the first weeks)</div><p class="sub">Ticked parts go back to a new hero's start. Name, look, kid tick, routines and anything not listed stay.</p>${RESET_GROUPS.map(([g, label, on]) => `<label class="check"><input type="checkbox" data-areset="${g}" ${on ? 'checked' : ''}> ${esc(label)}</label>`).join('')}</div>`;
const tickedResets = () => [...mo.querySelectorAll('[data-areset]')].filter(x => x.checked).map(x => x.dataset.areset);
// Reset the ticked groups of one hero, e.g. back to level 1 to re-run the first weeks.
// Stars also deletes their reward asks (checks, buys, wishes, goals): an approved check would otherwise
// pay its Stars again into the reset save. Family-wide things (quests, shop, house board, feed) stay.
// The save is reset first; clearing the asks comes after and its failure is reported on its own
// (returned as an error code), so a database rule on asks never blocks the level reset.
async function resetHero(id, groups) {
  await updateDoc(doc(fs, 'chars', id), {
    state: resetState(chars[id] && chars[id].state, groups, Date.now()),
    ...(groups.includes('level') ? { xp: 0, level: 1 } : {}),
    adminRev: increment(1),
    stateRev: increment(1),
    rev: increment(1),
  });
  if (!groups.includes('stars')) return '';
  try {
    const mine = await getDocs(query(collection(fs, 'asks'), where('cid', '==', id)));
    await Promise.all(mine.docs.filter(d => d.data().cid === id).map(d => deleteDoc(d.ref)));
    return '';
  } catch (err) {
    console.error('reset: clearing Treasure requests failed', id, err);
    return err.code || 'error';
  }
}
// Every hero in the family at once, with the same ticks (e.g. after the level curve changes)
function adminResetAll() {
  armed = '';
  const n = Object.keys(chars).length;
  mo.innerHTML = `<header><h2>Reset every hero</h2><button class="ghost" data-close>Close</button></header><div class="body" style="display:grid;gap:14px">
  <p class="sub">The ticked parts go back to the start for all ${n} heroes, yours included.</p>
  ${resetTicks()}
  <div class="row"><button class="ghost" id="arAll">Reset ${n} heroes</button></div>
  <div class="err" id="arErr"></div>
 </div>`;
  ov.classList.add('on');
  two($('arAll'), 'resetall', `Click again to reset all ${n}`, async () => {
    const groups = tickedResets();
    if (!groups.length) {
      $('arErr').textContent = 'Tick at least one part to reset.';
      return;
    }
    const ids = Object.keys(chars);
    const bad = [],
      asks = [];
    for (const id of ids) {
      const nm = chars[id]?.name || id;
      await resetHero(id, groups).then(
        a => a && asks.push(`${nm} (${a})`),
        err => bad.push(`${nm} (${err.code || 'error'})`),
      );
    }
    if (bad.length || asks.length) {
      $('arErr').textContent = [
        bad.length ? 'Could not reset: ' + bad.join(', ') + '.' : '',
        asks.length ? 'Reset, but their old Treasure requests could not be cleared: ' + asks.join(', ') + '.' : '',
        'If it says permission-denied, the live database rules are older than the game: publish firestore.rules.',
      ]
        .filter(Boolean)
        .join(' ');
      return;
    }
    ov.classList.remove('on');
    toast(
      groups.includes('level')
        ? `All ${ids.length} heroes are back to level 1`
        : `Reset done for all ${ids.length} heroes`,
    );
  });
}
// the feat's two fields; picking another kind of feat puts its usual number in
function featField(c) {
  const f = featOf(c);
  return `<div class="row"><label style="flex:2 1 200px">Legendary gear: the real-life feat that opens it<select id="aeFeat">${Object.values(
    FEATS,
  )
    .map(
      F =>
        `<option value="${F.id}" ${F.id === f.k ? 'selected' : ''}>${F.many[0].toUpperCase() + F.many.slice(1)}</option>`,
    )
    .join(
      '',
    )}</select></label><label>How many<input id="aeFeatN" type="number" min="1" max="${FEATS[f.k].max}" value="${f.n}"></label></div>`;
}
const featRead = () => {
  const k = $('aeFeat')?.value;
  return FEATS[k] ? { feat: { k, n: featNum(k, $('aeFeatN').value) } } : null;
};
function adminEdit(id) {
  const c = chars[id];
  if (!c) return;
  aDraft = normLook(c.look);
  armed = '';
  mo.innerHTML = `<header>${heroSvg(c.look, 32)}<h2>Edit ${esc(c.name)}</h2><button class="ghost" data-close>Close</button></header><div class="body" style="display:grid;gap:14px">
  <label>Name<input id="aeName" maxlength="30" value="${esc(c.name)}"></label>
  <label>Login email (leave empty for a character without a login)<input id="aeEmail" type="email" value="${esc(c.email || '')}" ${c.email === myEmail ? 'disabled' : ''}></label>
  <label class="check"><input type="checkbox" id="aeIron" ${c.iron ? 'checked' : ''}> Iron Path workouts</label>
  <label class="check"><input type="checkbox" id="aeKid" ${c.kid ? 'checked' : ''}> This is a kid: real-life Stars wait for a grown-up's check (pick which skills in Game settings)</label>
  <label>Difficulty: how much XP and gold they earn<select id="aeDif"><option value="">Default (${DIF_NAME[difDefault(!!c.kid, settings)]} for a ${c.kid ? 'kid' : 'grown-up'})</option>${DIFS.map(d => `<option value="${d}" ${c.dif === d ? 'selected' : ''}>${DIF_NAME[d]} (${difPct(settings, d)}%)</option>`).join('')}</select></label>
  ${flag('runes') ? `<label>Battle games: how they fight<select id="aeGames"><option value="">Default (${GAMES_NAME[c.kid ? GAMES_DEFAULT.kid : GAMES_DEFAULT.grown]} for a ${c.kid ? 'kid' : 'grown-up'})</option>${GAMES.map(g => `<option value="${g}" ${c.games === g ? 'selected' : ''}>${GAMES_NAME[g]}</option>`).join('')}</select></label>` : ''}
  ${flag('legendary') ? featField(c) : ''}
  <div class="row"><label>Give or take XP<input id="aeXP" type="number" value="0" step="10"></label><label style="flex:2 1 200px">Reason (shows in their log)<input id="aeWhy" placeholder="Bonus for helping out"></label></div>
  <div><div class="sect">Look</div><div class="lookgrid"><div class="lprev" id="aPrev">${heroSvg(aDraft, 96, false)}</div><div id="aOpts">${looksHtml(aDraft, 99, true)}</div></div></div>
  ${resetTicks()}
  <div class="row"><button class="ghost" id="aeReset">Reset ticked parts</button><button class="ghost danger" id="aeDel" ${id === ownCid ? 'disabled' : ''}>Delete character</button></div>
  <div class="err" id="aeErr"></div>
 </div><div class="foot"><span class="sub">Changes reach them right away.</span><button class="go" id="aeSave">Save changes</button></div>`;
  ov.classList.add('on');
  // "This is a kid" clears the workout plan, so what is saved is what the form shows
  const kidTick = () => {
    if ($('aeKid').checked) $('aeIron').checked = false;
    $('aeIron').disabled = $('aeKid').checked;
  };
  $('aeKid').onchange = kidTick;
  kidTick();
  if ($('aeFeat'))
    $('aeFeat').onchange = () => {
      const F = FEATS[$('aeFeat').value];
      $('aeFeatN').max = F.max;
      $('aeFeatN').value = F.def;
    };
  $('aeSave').onclick = async () => {
    // re-read: the dialog may have been open while they played
    const c = chars[id];
    if (!c) {
      $('aeErr').textContent = 'That character was removed.';
      return;
    }
    const dx = Math.round(+$('aeXP').value || 0);
    const em = $('aeEmail').value.trim().toLowerCase();
    if (em && Object.entries(chars).some(([k, v]) => k !== id && v.email === em)) {
      $('aeErr').textContent = 'Another character already uses that email.';
      return;
    }
    const upd = {
      name: $('aeName').value.trim() || c.name,
      // a kid's hero has no workout plan (the tick box is cleared when "This is a kid" is ticked)
      iron: $('aeIron').checked && !$('aeKid').checked,
      kid: $('aeKid').checked,
      dif: $('aeDif').value,
      // the games they fight with (docs/plans/50-rune-board.md); untouched while the switch is off
      ...($('aeGames') ? { games: $('aeGames').value } : {}),
      // the real-life feat behind their Legendary gear (docs/plans/64-ranks-legendary.md)
      ...(featRead() || {}),
      look: { ...aDraft },
      adminRev: increment(1),
    };
    // XP changes are sent as a grant that the hero's own game applies the next time it runs (roadmap 1.2),
    // so the admin never writes their saved progress and can't clobber a live session
    const why = $('aeWhy').value.trim() || 'Adjusted by the admin';
    if (c.email !== myEmail) upd.email = em;
    if (dx) {
      const keep = (c.grants || []).filter(g => Date.now() - g.ts < GRANT_DAYS * 864e5);
      upd.grants = [
        ...keep,
        { id: 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), xp: dx, why, ts: Date.now() },
      ];
    }
    try {
      const ref = doc(fs, 'chars', id);
      await updateDoc(ref, upd);
      if (em && !(allow.emails || []).includes(em))
        await updateDoc(doc(fs, 'meta', 'allow'), { emails: arrayUnion(em) });
      if (id === active && !lab) {
        profile.name = upd.name;
        profile.iron = upd.iron;
        profile.look = upd.look;
        setDraft(null);
      }
      ov.classList.remove('on');
      toast('Saved ' + upd.name);
    } catch (err) {
      $('aeErr').textContent = 'Could not save: ' + (err.code || 'error');
    }
  };
  two($('aeReset'), 'reset:' + id, 'Click again to reset', async () => {
    const groups = tickedResets();
    if (!groups.length) {
      $('aeErr').textContent = 'Tick at least one part to reset.';
      return;
    }
    try {
      const a = await resetHero(id, groups);
      if (a) {
        $('aeErr').textContent = `Reset, but ${c.name}'s old Treasure requests could not be cleared (${a}).`;
        return;
      }
      ov.classList.remove('on');
      toast(groups.includes('level') ? `${c.name} is back to level 1` : `Reset done for ${c.name}`);
    } catch (err) {
      $('aeErr').textContent = 'Could not reset: ' + (err.code || 'error');
    }
  });
  two($('aeDel'), 'del:' + id, 'Click again to delete for good', async () => {
    try {
      await deleteDoc(doc(fs, 'chars', id));
      ov.classList.remove('on');
      toast('Deleted ' + c.name);
    } catch (err) {
      $('aeErr').textContent = 'Could not delete: ' + (err.code || 'error');
    }
  });
}

const hourName = h => (h === 0 ? '12 AM' : h < 12 ? h + ' AM' : h === 12 ? '12 PM' : h - 12 + ' PM');

const siteUrl = location.origin + location.pathname;

// other modules change these through setters (an imported binding is read-only)
const setADraft = x => (aDraft = x);
const setArmed = x => (armed = x);

// side effects (event listeners, first draw), run by app.js in the original order
export function init() {
  // Features: switches for work that has landed but isn't on for the family yet (feature/flag in core.js)
  adminCard('aFeatures', 'Features', body => {
    body.innerHTML = FEATURES.length
      ? `<p class="sub">Switch a new feature on for everyone. Tap a group to open it; its own box turns the whole group on or off. The Test lab can try one in a single tab first.</p>` +
        featureGroupsHtml(FEATURES, { isOn: n => !!settings.flags?.[n], open: openFeatureGroups, esc })
      : '<p class="sub">No features are waiting to be switched on.</p>';
    markHalfOn(body);
  });
  trackOpen('#aFeatures', openFeatureGroups);
  const saveFlags = (flags, msg) => {
    setSettings({ ...settings, flags });
    setDoc(doc(fs, 'meta', 'settings'), settings)
      .then(() => toast(msg))
      .catch(err => toast('Could not save: ' + (err.code || 'error')));
  };
  document.addEventListener('change', e => {
    if (!isOwner || e.target.closest('#v-lab')) return;
    const k = e.target.dataset?.flag;
    const g = e.target.dataset?.fgroup;
    if (k) {
      saveFlags(
        { ...(settings.flags || {}), [k]: e.target.checked },
        e.target.checked ? 'Switched on for everyone' : 'Switched off',
      );
      renderAdmin();
    } else if (g) {
      const on = e.target.checked;
      const names = groupFlagNames(FEATURES, g);
      saveFlags(
        { ...(settings.flags || {}), ...Object.fromEntries(names.map(n => [n, on])) },
        on ? `Whole group switched on for everyone (${names.length})` : `Whole group switched off (${names.length})`,
      );
      renderAdmin();
    }
  });
  listen(
    'the allow list',
    () => doc(fs, 'meta', 'allow'),
    s => {
      if (s.exists()) {
        setAllow({ emails: [], owner: '', ...s.data() });
        renderAdmin();
      }
    },
    { owner: true },
  );
  onRender(renderAdmin, { view: 'admin' });
  document.addEventListener('click', async e => {
    const b = e.target.closest('button');
    if (!b || !isOwner) return;
    const D = b.dataset;
    if (D.aedit) adminEdit(D.aedit);
    else if (b.id === 'aResetAll') adminResetAll();
    else if (D.agone) {
      const q = quests[D.agone];
      updateDoc(doc(fs, 'quests', q.id), { gone: !q.gone }).catch(err =>
        toast('Could not change: ' + (err.code || 'error')),
      );
    } else if (D.aqdel) {
      if (armed !== 'qdel:' + D.aqdel) {
        armed = 'qdel:' + D.aqdel;
        renderAdmin();
        return;
      }
      deleteDoc(doc(fs, 'quests', D.aqdel)).catch(err => toast('Could not delete: ' + (err.code || 'error')));
    }
  });
  document.addEventListener('change', e => {
    const t = e.target;
    if (!isOwner) return;
    if (t.dataset.ascope)
      updateDoc(doc(fs, 'quests', t.dataset.ascope), { scope: t.value })
        .then(() => toast('Updated'))
        .catch(err => toast('Could not change: ' + (err.code || 'error')));
    if (t.dataset.astars) {
      const k = t.dataset.astars,
        n = Math.max(0, Math.min(STAR_MAX, Math.round(+t.value) || 0));
      t.value = n;
      setSettings({ ...settings, stars: { ...(settings.stars || {}), [k]: n } });
      setDoc(doc(fs, 'meta', 'settings'), settings)
        .then(() => toast(`Pays ${n} ★`))
        .catch(err => toast('Could not save: ' + (err.code || 'error')));
    }
    if (t.dataset.astarter) {
      const id = t.dataset.astarter;
      const h = new Set(settings.hideStarters || []);
      t.checked ? h.delete(id) : h.add(id);
      setDoc(doc(fs, 'meta', 'settings'), { ...settings, hideStarters: [...h] }).catch(err =>
        toast('Could not save: ' + (err.code || 'error')),
      );
    }
  });
  $('aSettings').onsubmit = e => {
    e.preventDefault();
    const ns = {
      ...settings,
      resetHour: Math.max(0, Math.min(23, +$('aReset').value || 0)),
      rested: $('aRested').checked,
      checkProfs: CHECK_PROFS.filter(k => document.querySelector(`[data-acheck="${k}"]`)?.checked),
      partyPct: Math.max(0, Math.min(100, +$('aParty').value || 0)),
      starCap: Math.max(0, Math.min(50, Math.round(+$('aStarCap').value || 0))),
      starCapXP: Math.max(0, Math.min(500, Math.round(+$('aStarCapXP').value || 0))),
      starCapGold: Math.max(0, Math.min(500, Math.round(+$('aStarCapGold').value || 0))),
      paceXP: Math.max(0, Math.min(2000, Math.round(+$('aPaceXP').value || 0))),
      paceStars: Math.max(0, Math.min(50, Math.round(+$('aPaceStars').value || 0))),
      pacePct: Math.max(0, Math.min(100, Math.round(+$('aPacePct').value || 0))),
      difPct: Object.fromEntries(DIFS.map(d => [d, difPct({ difPct: { [d]: $('aDif_' + d).value || undefined } }, d)])),
      lean: leanCfg({
        lean: Object.fromEntries(Object.keys(LEAN).map(k => [k, [0, 1].map(i => $(`aLean_${k}_${i}`).value)])),
      }),
      difKid: $('aDifKid').value,
      difGrown: $('aDifGrown').value,
      unlockAll: $('aUnlock').checked,
      roadAP: Math.max(0, Math.min(50, +$('aRoad').value || 0)),
      apSteps: Math.max(100, Math.min(10000, +$('aApSteps').value || 1000)),
      apMin: Math.max(1, Math.min(120, +$('aApMin').value || 10)),
      apOver: Math.max(0, Math.min(100, Math.round(+$('aApOver').value || 0))),
      apStr: Math.max(0, Math.min(5, +$('aApStr').value || 0)),
      ...(c => ({ playMin: c.per, playDay: c.day }))(
        playCfg({ playMin: $('aPlayMin').value, playDay: $('aPlayDay').value }),
      ),
      mapStyle: $('aMapStyle').value,
      readStarMin: +$('aReadMin').value || 0,
      readPages: { chapter: +$('aReadCh').value || 0, graphic: +$('aReadGr').value || 0 },
    };
    Object.assign(ns, (c => ({ readStarMin: c.starMin, readPages: c.pages }))(readCfg(ns)));
    setDoc(doc(fs, 'meta', 'settings'), ns)
      .then(() => toast('Settings saved'))
      .catch(err => toast('Could not save: ' + (err.code || 'error')));
  };
  $('aNew').onsubmit = async e => {
    e.preventDefault();
    const n = $('anName').value.trim();
    const em = $('anEmail').value.trim().toLowerCase();
    if (!n) return;
    if (em && Object.values(chars).some(v => v.email === em)) {
      toast('A character already uses that email');
      return;
    }
    try {
      await addDoc(collection(fs, 'chars'), {
        name: n.slice(0, 30),
        email: em,
        look: { ...DEFAULT_LOOK },
        iron: false,
        kid: $('anKid').checked,
        level: 1,
        xp: 0,
        state: fresh(),
        adminRev: 0,
        at: serverTimestamp(),
      });
      if (em && !(allow.emails || []).includes(em))
        await updateDoc(doc(fs, 'meta', 'allow'), { emails: arrayUnion(em) });
      $('aNew').reset();
      toast('Created ' + n + (em ? '. They can sign in with ' + em : ''));
    } catch (err) {
      toast('Could not create: ' + (err.code || 'error'));
    }
  };
  $('aReset').innerHTML = Array.from({ length: 24 }, (_, h) => `<option value="${h}">${hourName(h)}</option>`).join('');
  $('invLink').value = siteUrl;
  $('invCopy').onclick = async () => {
    const t = `Join our family quest board! Open ${siteUrl} and sign in with Google, or create an account with your email. Use the email I added for you. Then pick your character's look on the Character tab and start a quest.`;
    try {
      await navigator.clipboard.writeText(t);
      $('invMsg').textContent = 'Copied. Paste it into a text or email.';
    } catch (e) {
      $('invLink').value = t;
      $('invLink').select();
      $('invMsg').textContent = 'Copy the text in the box.';
    }
  };
}

export { STAR_BUILTIN, aDraft, armed, hourName, setADraft, setArmed, siteUrl };
