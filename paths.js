// Home Quests: Paths (docs/plans/28-paths.md). Behind flag('paths'); class paths also need flag('classes').
// Iron Path-style chapters for every class and profession. A class chapter is the key to class level 10, 20
// and 30 (combat.js holds the level through paths-rules.js classPath); a profession chapter ends in the rank
// trial and raises the skill cap like the trial did. board.js draws pathsBlock(), kid.js pathsKid(), hero.js
// pathProfCard(k) in place of the trial card, and the Trainer's Hall lists every path with the trainer's lines.
import { esc } from './util.js';
import { award, feature, flag, isKid, loaded, profile, quoteShow, starTag, stars, state, toast } from './core.js';
import { stateDefaults } from './rules.js';
import { CLASS_ORDER } from './class-rules.js';
import { openQuest, qRow } from './board.js';
import { shopExtra } from './town.js';
import {
  CLASS_GATES,
  CLASS_PATHS,
  PROF_PATHS,
  chapterFor,
  chapterState,
  classPath,
  pathRec,
  profChapter,
} from './paths-rules.js';

const on_ = () => !!loaded && flag('paths') && !!state.paths;
const PROFS = Object.keys(PROF_PATHS);
const BOSS_COL = '#e05656';

// every chapter open now for the hero playing: { id, kind, P, ch, C, rec, st }
function openChapters() {
  if (!on_()) return [];
  const kid = isKid(),
    out = [];
  if (flag('classes'))
    for (const k of CLASS_ORDER) {
      const cp = classPath(k, state.cls?.[k], { paths: state.paths, iron: profile.iron ? state.iron : null, kid });
      if (cp.open < 0) continue;
      const P = CLASS_PATHS[k];
      const C = chapterFor(P, cp.open, kid);
      const rec = pathRec(state.paths, k, cp.open);
      out.push({ id: k, kind: 'class', P, ch: cp.open, C, rec, st: chapterState(C, rec.done), name: pathName(k) });
    }
  for (const k of PROFS) {
    const ch = profChapter(state.skill[k], state.cap[k]);
    if (ch < 0) continue;
    const P = PROF_PATHS[k];
    const C = chapterFor(P, ch, kid, PROF[k].trial[ch]);
    const rec = pathRec(state.paths, k, ch);
    out.push({ id: k, kind: 'prof', P, ch, C, rec, st: chapterState(C, rec.done), name: pathName(k) });
  }
  return out;
}
const pathName = k => {
  const P = CLASS_PATHS[k] || PROF_PATHS[k];
  return isKid() && P.kidN ? P.kidN : P.n;
};
// the chapter's title: a class chapter has its own name, a profession chapter is the rank it leads to
const chTitle = o => (o.kind === 'class' ? o.C.n : `To ${RANKS[o.ch + 1]}`);
const colOf = o => (o.kind === 'class' ? PROF[CLASS_PATHS[o.id].prof]?.c || '#ff8a2a' : PROF[o.id].c);
const iconOf = o => (o.kind === 'class' ? CLASS_PATHS[o.id].ic : o.id);
const what = o =>
  o.kind === 'class'
    ? `opens ${CLASS_PATHS[o.id].n.replace("'s Path", '')} level ${CLASS_GATES[o.ch]}`
    : `skill cap goes to ${state.cap[o.id] + 25}`;

// ---------- the grown-up board ----------
function chapterCard(o) {
  const { C, st } = o;
  const col = colOf(o);
  const sessions = st.left
    .map(i => {
      const s = C.s[i];
      return qRow({
        icon: iconOf(o),
        col,
        nm: esc(s.t),
        meta: `${s.min} min · about ${quoteShow(s.min, { allObj: 1 })} XP${starTag('path')}`,
        btn: `<button class="qb" data-pathgo="${o.id}:${i}">Start</button>`,
      });
    })
    .join('');
  const boss = qRow({
    icon: 'boss',
    col: BOSS_COL,
    nm: 'Boss: ' + esc(C.b.n),
    meta: st.bossReady
      ? `${quoteShow(C.b.min, { boss: 1 })} XP · ${what(o)}${starTag('path-boss')}`
      : 'Unlocks when every session in this chapter is done',
    cls: st.bossReady ? '' : 'lock',
    btn: st.bossReady ? `<button class="qb" data-pathboss="${o.id}">Fight</button>` : '',
  });
  return `<div class="card chaincard pathcard" style="--pc:${col}"><header><h3>${esc(o.name)}: ${esc(chTitle(o))}</h3><span class="ptag">Chapter ${o.ch + 1} of ${o.P.chapters.length}</span></header><div class="body">
 <p class="sub pathsay">“${esc(C.open)}”</p>
 <div class="steps">${C.s.map((s, i) => `<i class="${st.left.includes(i) ? '' : 'f'}" title="${esc(s.t)}"></i>`).join('')}<i class="b" title="Boss"></i></div>
 ${sessions}${boss}</div></div>`;
}
// the Paths section on the board; '' while the switch is off or no chapter is open
export function pathsBlock() {
  const list = openChapters();
  return list.length ? `<div class="sect">Paths</div>${list.map(chapterCard).join('')}` : '';
}

// ---------- the kid board ----------
export function pathsKid() {
  return openChapters()
    .map(o => {
      const next = o.st.left[0];
      const s = next == null ? null : o.C.s[next];
      const nm = s ? s.t : 'Boss: ' + o.C.b.n;
      const data = s ? `data-pathgo="${o.id}:${next}"` : `data-pathboss="${o.id}"`;
      return `<button type="button" class="krow" ${data}><span class="kidpic kemo" aria-hidden="true">${s ? '🗺️' : '🏆'}</span><span class="kt"><span class="kn">${esc(nm)}</span><span class="km">${esc(o.name)} · ${o.st.doneN} of ${o.C.s.length} done${s ? '' : ' · boss time!'}</span></span><span class="kbtn" aria-hidden="true">›</span></button>`;
    })
    .join('');
}

// ---------- a profession's page (hero.js): the chapter in place of the trial card ----------
export function pathProfCard(k) {
  if (!on_() || !PROF_PATHS[k]) return null;
  const o = openChapters().find(x => x.id === k);
  if (!o) {
    const cap = state.cap[k];
    return cap >= 100
      ? '<p class="sub">Mastered</p>'
      : `<p class="sub">The ${esc(pathName(k))} opens its next chapter at skill ${cap - 5}.</p>`;
  }
  return `<div class="ptrialcard"><div class="nm">${esc(o.name)}: ${esc(chTitle(o))}</div><div class="sub">${o.st.doneN} of ${o.C.s.length} sessions done · boss: ${esc(o.C.b.n)} · ${what(o)}</div>${
    o.st.bossReady
      ? `<button class="big" data-pathboss="${k}">Fight the boss</button>`
      : `<button class="big" data-pathgo="${k}:${o.st.left[0]}">Next: ${esc(o.C.s[o.st.left[0]].t)}</button>`
  }</div>`;
}

// ---------- the Trainer's Hall ----------
function trainerHtml() {
  if (!on_()) return '';
  const kid = isKid();
  const open = openChapters();
  const rows = [];
  if (flag('classes'))
    for (const k of CLASS_ORDER) {
      const cp = classPath(k, state.cls?.[k], { paths: state.paths, iron: profile.iron ? state.iron : null, kid });
      const P = CLASS_PATHS[k];
      const o = open.find(x => x.id === k);
      const line = cp.useIron
        ? `Your Knight's Path is the Iron Path: ${cp.keys} of 3 keys.`
        : o
          ? `“${o.C.open}”`
          : cp.keys >= 3
            ? `“${P.chapters[2].done}”`
            : `Chapter ${cp.keys + 1} opens at ${P.n.replace("'s Path", '')} level ${CLASS_GATES[cp.keys] - 2}.`;
      rows.push([pathName(k), `${P.theme} · ${Math.min(cp.keys, 3)} of 3 chapters`, line]);
    }
  for (const k of PROFS) {
    const o = open.find(x => x.id === k);
    const P = PROF_PATHS[k];
    const ri = Math.min(3, Math.floor((state.cap[k] - 1) / 25));
    const line = o
      ? `“${o.C.open}”`
      : ri >= 3
        ? `“${P.chapters[2].done}”`
        : `Next chapter at ${PROF[k].n} skill ${state.cap[k] - 5}.`;
    rows.push([pathName(k), `${PROF[k].n} · ${RANKS[ri]}`, line]);
  }
  return `<div class="sect">Paths</div><p class="sub">Every class and skill has a path. When a chapter opens it shows on your quest board.</p>${rows
    .map(
      ([n, sub, line]) =>
        `<div class="srow"><div class="si"><b>${esc(n)}</b><span>${esc(sub)}</span><span>${esc(line)}</span></div></div>`,
    )
    .join('')}`;
}

// ---------- doing a session or the boss ----------
function findOpen(id) {
  return openChapters().find(x => x.id === id) || null;
}
function profOf(o) {
  return o.kind === 'class' ? CLASS_PATHS[o.id].prof : o.id;
}
function goSession(id, i) {
  const o = findOpen(id);
  const s = o?.C.s[i];
  if (!s || !o.st.left.includes(i)) return;
  const ch = o.ch;
  openQuest({
    title: s.t,
    icon: iconOf(o),
    col: colOf(o),
    sections: [[`${o.name}: ${chTitle(o)}`, s.steps]],
    min: s.min,
    onDone: r => {
      const rec = pathRec(state.paths, id, ch);
      if (!rec.done.includes(i)) rec.done.push(i);
      state.paths[id] = rec;
      const prof = profOf(o);
      award({
        xp: r.xp,
        prof,
        st: o.kind === 'class' ? CLASS_PATHS[id].st : undefined,
        diff: o.kind === 'prof' ? state.skill[id] : undefined,
        txt: `${o.name}: ${s.t}`,
        party: r.p,
        stars: stars('path'),
      });
    },
  });
}
function goBoss(id) {
  const o = findOpen(id);
  if (!o || !o.st.bossReady) return;
  const ch = o.ch;
  openQuest({
    title: 'Boss: ' + o.C.b.n,
    icon: 'boss',
    col: BOSS_COL,
    sections: [['Objectives', o.C.b.obj.map(x => [x])]],
    min: o.C.b.min,
    boss: 1,
    onDone: r => {
      state.paths[id] = { ch: ch + 1, done: [] };
      let txt;
      if (o.kind === 'prof') {
        state.cap[id] += 25;
        txt = `${PROF[id].n}: reached ${RANKS[ch + 1]}`;
      } else txt = `${o.name}: ${o.C.n} complete`;
      award({
        xp: r.xp,
        prof: profOf(o),
        st: o.kind === 'class' ? CLASS_PATHS[id].st : undefined,
        diff: o.kind === 'prof' ? state.skill[id] : undefined,
        txt: `Boss defeated: ${o.C.b.n}`,
        party: r.p,
        boss: true,
        stars: stars('path-boss'),
      });
      setTimeout(() => toast(`“${o.C.done}” ${txt}.`), 2500);
    },
  });
}

export function init() {
  stateDefaults({ paths: {} });
  feature('paths', 'Paths: story chapters for every class and skill; a class chapter opens its next tier (plan 28)');
  shopExtra('trainer', trainerHtml);
  document.addEventListener('click', e => {
    const t = e.target.closest('button');
    if (!t || !on_()) return;
    const D = t.dataset;
    if (D.pathgo) {
      const [id, i] = D.pathgo.split(':');
      goSession(id, +i);
    } else if (D.pathboss) goBoss(D.pathboss);
  });
}
