// Home Quests: story quests (roadmap 3.2, docs/plans/15-story-quests.md). Behind flag('story').
// One tale per region, five steps that alternate the map and real life; she follows one at a time.
// The rules are in story-rules.js; this file draws the card and the ending and listens for what happens.
// The save is state.map.story (inside map, so older code keeps it and STATE_V stays).
import { doc, setDoc } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
import { esc } from './util.js';
import {
  onLeave,
  adminCard,
  afterAward,
  award,
  emit,
  feature,
  feed,
  flag,
  fs,
  isKid,
  isOwner,
  labAct,
  labCard,
  loaded,
  on,
  render,
  save,
  sceneBubble,
  setSettings,
  settingDefaults,
  settings,
  state,
  toast,
  difEarn,
} from './core.js';
import { lvlFrom } from './rules.js';
import { ico } from './town.js';
import { nextRecipe } from './craft-rules.js';
import {
  STORIES,
  STORY_DEFAULTS,
  isRealQuest,
  storyEvent,
  storyOpen,
  storyPick,
  storyPos,
  storyState,
  storySteps,
  storyXp,
} from './story-rules.js';

const on_ = () => flag('story');
// regions with a story picture (art/story/<region>.png, docs/ART-REQUESTS.md); a new region shows none until drawn
const STORY_PICS = new Set(['vale', 'wood', 'plains', 'coast', 'crag', 'peaks', 'ash']);
const num = k => (+settings[k] >= 0 && settings[k] !== '' && settings[k] != null ? +settings[k] : STORY_DEFAULTS[k]);
const lv = () => lvlFrom(state.xp).c;
// the saved record, tidied once per load (a save from before the switch has none)
function S() {
  const m = state.map;
  if (!m.story || !m.story.at || !m.story.done) m.story = storyState(m.story);
  return m.story;
}
const steps = id => storySteps(id, REGIONS, PLACES, { places: flag('places') });
// the story she follows now, with its places filled in; null when none is open
const current = () => {
  const id = storyPick(S(), REGIONS, lv());
  return id ? steps(id) : null;
};
const need = st => (st.n > 1 ? ` ${st.k === 'real' ? 'real-life quests' : 'fights'}` : '');
const STEP_IC = { go: 'compass', act: 'compass', real: 'star', fight: 'fang' };

// ---------- what happened ----------
// Feed one event to the story she follows. Returns the lines to show (a toast, or notes on a reward).
function tell(ev) {
  if (!loaded || !on_()) return [];
  const st = current();
  if (!st) return [];
  const r = storyEvent(S(), st, ev);
  if (!r) return [];
  if (r.done) return [finish(st)];
  if (!r.stepDone) {
    const p = storyPos(S(), st);
    return [`${st.n}: ${p.n} of ${p.step.n}`];
  }
  // a go step she is already standing at is done on the spot
  const again = here();
  return [`${st.n}: step done! Next: ${r.next.t}`, ...again];
}
// she may already be where a go step sends her (the story opened while she was in town)
function here() {
  const m = state.map;
  return m.to ? [] : tell({ k: 'arrive', place: m.at });
}
// the end of a story: pay, teach a recipe, tell the family, show the ending
function finish(st) {
  const R = REGION[st.id];
  const gold = difEarn(num('storyGold'));
  state.gold += gold;
  const msg = award({ xp: storyXp(settings, flag('levels')), txt: `Story: ${st.n}`, nohit: true, quiet: true });
  let recipe = '';
  if (flag('craft') && state.craft) {
    // the next recipe she doesn't know from the workshops of this region's town (any town's, where it has none)
    const town = PLACES.find(p => p.r === st.id && p.k === 'town');
    const ws = (town && WORKSHOP_AT[town.id]) || Object.keys(WORKSHOPS);
    const known = state.craft.known || (state.craft.known = []);
    const r =
      Object.values(CRAFT)
        .filter(c => c.how === 'boss' && ws.includes(c.ws) && !known.includes(c.id))
        .sort((a, b) => a.tier - b.tier)[0] || nextRecipe(R.bonus, CRAFT, known);
    if (r) {
      known.push(r.id);
      recipe = r.n;
    }
  }
  feed(`finished the story of ${R.n}: ${st.n}`, 0);
  save();
  // listeners may add lines for the ending (the armour set a story teaches)
  const notes = [];
  emit('storyDone', { region: st.id, notes });
  ending(st, { gold, msg, recipe, notes });
  return `${st.n}: the end!`;
}

// show what moved and keep it (the events that call this have already saved their own part)
function say(lines) {
  if (!lines.length) return;
  toast(lines.join(' · '));
  save();
}
// A go step she is already standing at when the card is drawn (the story opened while she was in town): count it
// once the drawing is over, not during it.
let syncing = false;
function syncHere(st) {
  const p = storyPos(S(), st),
    m = state.map;
  if (syncing || m.to || !p.step || p.step.k !== 'go' || p.step.at !== m.at) return;
  syncing = true;
  queueMicrotask(() => {
    syncing = false;
    if (!loaded || !on_()) return;
    const lines = here();
    if (lines.length) {
      say(lines);
      render();
    }
  });
}

// ---------- the card on the Map screen ----------
function dots(st, p) {
  return `<span class="sdots" role="img" aria-label="Step ${Math.min(p.i + 1, st.steps.length)} of ${st.steps.length}">${st.steps
    .map((_, i) => `<i class="${i < p.i ? 'on' : i === p.i ? 'now' : ''}"></i>`)
    .join('')}</span>`;
}
export function storyCard() {
  if (!loaded || !on_()) return '';
  const s = S(),
    st = current();
  const done = REGIONS.filter(r => s.done.includes(r.id) && STORIES[r.id]);
  const others = REGIONS.filter(r => (!st || r.id !== st.id) && storyOpen(s, r.id, REGIONS, lv()) === 'open');
  if (!st && !done.length) return '';
  let h = `<div class="card scard${isKid() ? ' kid' : ''}"><header>${ico('book', 22)}<h2>${st ? esc(st.n) : 'Stories'}</h2>${st ? `<span class="badge">${esc(REGION[st.id].n)}</span>` : ''}</header><div class="body">`;
  if (st) {
    syncHere(st);
    const p = storyPos(s, st),
      step = p.step;
    if (STORY_PICS.has(st.id))
      h += `<img class="pix spic" src="art/story/${st.id}.png" alt="" width="96" height="96" onerror="this.remove()">`;
    if (p.i === 0 && !p.n) h += `<p class="sintro">${esc(st.intro)}</p>`;
    h += `${dots(st, p)}<div class="sstep">${ico(STEP_IC[step.k] || 'star', 28)}<div><b>${esc(step.t)}</b>`;
    if (step.n > 1)
      h += `<div class="sbar"><i style="width:${Math.round((p.n / step.n) * 100)}%"></i></div><span class="sub">${p.n} of ${step.n}${need(step)}${step.k === 'real' && PROF[st.bonus] ? ` · ${esc(PROF[st.bonus].n)} quests count double` : ''}</span>`;
    else if (step.at && PLACE[step.at])
      h += `<span class="sub">${step.k === 'act' ? 'Travel there and play its game' : 'Travel there on the map'}: <b>${esc(PLACE[step.at].n)}</b></span>`;
    h += `</div></div>`;
  } else
    h += `<p class="sub">${REGIONS.some(r => STORIES[r.id] && !s.done.includes(r.id)) ? 'The next story opens when you reach its region.' : 'Every story is told. The whole land knows your name.'}</p>`;
  if (others.length)
    h += `<div class="sothers">${others.map(r => `<button class="ghost" data-sfollow="${r.id}">Follow: ${esc(STORIES[r.id].n)}</button>`).join('')}</div>`;
  if (done.length)
    h += `<p class="sdone">${done.map(r => `<span title="${esc(REGION[r.id].n)}">✓ ${esc(STORIES[r.id].n)}</span>`).join(' ')}</p>`;
  return h + '</div></div>';
}

// ---------- the ending, full screen ----------
let ov = null;
function ending(st, pay) {
  if (typeof document === 'undefined') return;
  if (!ov) {
    ov = document.createElement('div');
    ov.id = 'storyOv';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    document.body.append(ov);
  }
  // the story's own picture (art/story/<region>.png); the landmark's activity picture if a region has none
  const mark = st.steps[st.steps.length - 1]?.at;
  const pic = STORY_PICS.has(st.id) ? `art/story/${st.id}.png` : mark ? `art/place/${esc(mark)}.png` : '';
  ov.innerHTML = `<div class="sw"><div class="triplabel">${esc(REGION[st.id].n)}</div><h1>${esc(st.n)}</h1>
    ${pic ? `<img class="pix send" src="${pic}" alt="" onerror="this.remove()">` : ''}
    <p class="sendtxt">${esc(st.end)}</p>
    <p class="spay">${esc(pay.msg || '')}${pay.gold ? ` · +${pay.gold} bonus gold` : ''}</p>
    ${pay.recipe ? `<p class="spay">New recipe: <b>${esc(pay.recipe)}</b></p>` : ''}
    ${(pay.notes || []).map(n => `<p class="spay">${esc(n)}</p>`).join('')}
    <div class="row"><button class="big" data-sclose>The end</button></div></div>`;
  ov.hidden = false;
  ov.querySelector('[data-sclose]').focus();
}
function closeOv() {
  if (ov) ov.hidden = true;
  render();
}

// ---------- Admin ----------
const FIELDS = [
  ['storyXp', 'XP for finishing a story (cut by the battle XP share)', 0, 1000, 10],
  ['storyGold', 'Gold for finishing a story', 0, 500, 5],
];
function renderAdmin(body) {
  if (body.dataset.drawn) {
    FIELDS.forEach(([k]) => {
      const i = body.querySelector(`[data-storyset="${k}"]`);
      if (i && document.activeElement !== i) i.value = num(k);
    });
    return;
  }
  body.dataset.drawn = '1';
  body.innerHTML = `<p class="sub">One story per region: map steps and real-life quests in turn, ending at the landmark. Stories pay no Stars.</p>
    ${FIELDS.map(([k, t, lo, hi, st]) => `<label class="row">${esc(t)} <input type="number" min="${lo}" max="${hi}" step="${st}" data-storyset="${k}" value="${num(k)}"></label>`).join('')}`;
}

// side effects (event listeners), run by app.js in order
export function init() {
  onLeave(() => ov && !ov.hidden && closeOv());
  feature('story', 'Story quests: a tale for every region');
  settingDefaults({ ...STORY_DEFAULTS });
  adminCard('aStory', 'Story quests', renderAdmin);
  on('arrive', ({ place }) => say(tell({ k: 'arrive', place })));
  on('placeAct', ({ place, rest }) => !rest && say(tell({ k: 'act', place })));
  on('battleWin', ({ region }) => say(tell({ k: 'fight', region })));
  afterAward(ctx => {
    if (isRealQuest(ctx)) ctx.notes.push(...tell({ k: 'real', prof: ctx.prof }));
  });
  sceneBubble(() => {
    if (!loaded || !on_()) return '';
    const st = current();
    return st ? storyPos(S(), st).step.t : '';
  });
  document.addEventListener('click', e => {
    if (!loaded) return;
    const b = e.target.closest('[data-sfollow]');
    if (b && on_()) {
      S().cur = b.dataset.sfollow;
      save();
      say(here());
      return render();
    }
    if (e.target.closest('[data-sclose]')) closeOv();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && ov && !ov.hidden) closeOv();
  });
  document.addEventListener('change', e => {
    const k = e.target.dataset?.storyset;
    if (!k || !isOwner) return;
    const f = FIELDS.find(x => x[0] === k);
    const v = Math.max(f[2], Math.min(f[3], Math.round((+e.target.value || 0) / f[4]) * f[4]));
    e.target.value = v;
    setSettings({ ...settings, [k]: v });
    setDoc(doc(fs, 'meta', 'settings'), settings).catch(err => toast('Could not save: ' + err.message));
  });
  labCard(
    'Story quests',
    `<p class="sub">Turn on "Story quests" under Features in this tab first. The card is on the Map screen.</p>
    <div class="row"><button class="ghost" data-labact="sStep">Finish this step</button><button class="ghost" data-labact="sReset">Start every story over</button></div>`,
  );
  labAct('sStep', labDo =>
    labDo(
      () => {
        const st = current();
        if (!st) return;
        const p = storyPos(S(), st),
          k = p.step.k;
        const ev =
          k === 'real'
            ? { k, prof: '' }
            : k === 'fight'
              ? { k, region: st.id }
              : { k: k === 'act' ? 'act' : 'arrive', place: p.step.at };
        for (let i = p.n; i < p.step.n; i++) say(tell(ev));
      },
      () => {
        const st = current();
        return st ? `${st.n}: step ${storyPos(S(), st).i + 1} of ${st.steps.length}` : 'No story open';
      },
    ),
  );
  labAct('sReset', labDo =>
    labDo(
      () => {
        state.map.story = storyState(null);
      },
      () => 'Stories start over',
    ),
  );
}
