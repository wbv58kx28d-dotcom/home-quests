// Home Quests: The quest board and the other per-hero views, the quest modal, and quest actions.
import { lvlFrom, color } from './rules.js';
import { signOut } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import {
  doc,
  addDoc,
  collection,
  arrayUnion,
  arrayRemove,
  updateDoc,
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
import { $, dkey, esc } from './util.js';
import {
  CNAME,
  ROMAN,
  STARTER_OFFER,
  active,
  auth,
  award,
  castToday,
  chars,
  findQuest,
  fs,
  gameDay,
  houseQuests,
  ironAvail,
  ironObj,
  ironSeq,
  isOwner,
  lab,
  liveQuests,
  loaded,
  me,
  merge,
  myQuests,
  offers,
  others,
  partyMul,
  playable,
  profile,
  quote,
  rested,
  save,
  setState,
  setUnsubs,
  settings,
  shift,
  starTag,
  stars,
  state,
  titleFor,
  toast,
  unsubs,
  weekStart,
  withUndo,
} from './core.js';
import { renderLooks } from './creator.js';
import { hourName, renderAdmin } from './admin.js';
import { AP, apf, earnAP, renderMap } from './travel.js';
import { buyReward, renderShopAdmin, renderTreasure } from './treasure.js';
import { coin, ico, renderTown, townId } from './town.js';
import { renderMonsters, spawnEncounters } from './combat.js';
import { renderLab } from './lab.js';

// ---------- render ----------
// render() is guarded: an error shows a banner instead of silently freezing the page
function render() {
  if (!loaded) return;
  try {
    renderAll();
    $('broke').hidden = true;
  } catch (e) {
    console.error(e);
    $('broke').hidden = false;
  }
}
function renderAll() {
  if (townId) queueMicrotask(renderTown);
  if (spawnEncounters()) save();
  const L = lvlFrom(state.xp);
  $('heroSpr').innerHTML = heroSvg(profile.look, 108, true);
  $('name').textContent = profile.name;
  const pl = Object.entries(chars).filter(([, c]) => playable(c));
  $('switchBox').hidden = pl.length < 2 || !!lab;
  $('switchSel').innerHTML = pl
    .map(
      ([id, c]) =>
        `<option value="${esc(id)}" ${id === active ? 'selected' : ''}>${esc(c.name)}${c.email ? '' : ' (no login)'}</option>`,
    )
    .join('');
  $('lv').textContent = L.l;
  $('xpbar').style.width = (100 * L.into) / L.need + '%';
  $('xptxt').textContent =
    `${L.into} / ${L.need} XP to level ${L.l + 1} · ${state.xp} total · ${state.gold.toLocaleString()} gold · ${apf(state.map.ap)} AP · ${(state.stars || 0).toLocaleString()} ★`;
  $('title').textContent = titleFor(L.l);
  $('chips').innerHTML =
    `<span>${L.into} / ${L.need} XP</span><span class="g">◆ ${state.gold.toLocaleString()}</span><span class="a">➤ ${apf(state.map.ap)} AP</span><span class="s">★ ${(state.stars || 0).toLocaleString()}</span>`;
  $('rest').innerHTML = rested() ? '<span class="badge rest">Rested: next quest 2× XP</span>' : '';
  $('stats').innerHTML = STATS.map(
    ([k, n]) => `<div class="stat"><b>${1 + Math.floor(state.statXP[k] / 150)}</b><span>${k} · ${n}</span></div>`,
  ).join('');
  renderBoard();
  renderMonsters();
  renderProfs();
  renderChar();
  renderMine();
  renderLog();
  renderFamily();
  renderTreasure();
  renderAdmin();
  renderShopAdmin();
  renderLooks();
  renderMap();
  renderLab();
}
// Background re-renders (any family member's save) skip a container while someone is typing in it,
// and catch up when they leave the field. Returns true when the HTML was replaced.
function setHTML(id, html) {
  const el = $(id),
    a = document.activeElement;
  if (
    a &&
    a !== document.body &&
    el.contains(a) &&
    /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) &&
    a.type !== 'checkbox' &&
    a.type !== 'submit'
  ) {
    el.dataset.stale = '1';
    return false;
  }
  el.innerHTML = html;
  delete el.dataset.stale;
  return true;
}

const qRow = ({ icon, col, nm, meta, btn, cls = '' }) =>
  `<div class="q ${cls}">${spr(icon, 28, col)}<div><div class="nm">${nm}</div><div class="mt">${meta}</div></div>${btn}</div>`;
function renderBoard() {
  $('resetBadge').textContent = 'Resets ' + hourName(+settings.resetHour || 0);
  const day = gameDay();
  if (state.daily.day !== day) state.daily = { day, done: [] };
  const road = state.map.to
    ? [
        {
          id: 'd-road',
          prof: 'iron',
          st: 'END',
          n: `Road quest: march toward ${PLACE[state.map.to].n}`,
          min: 20,
          road: 1,
        },
      ]
    : [];
  const dl = [
    ...road,
    ...(profile.iron ? DAILY : DAILY.filter(d => !d.walk)),
    ...[...myQuests(), ...houseQuests()]
      .filter(q => q.type === 'daily')
      .map(q => ({
        id: q.id,
        prof: q.prof,
        n: q.n,
        min: q.steps[0]?.min || 15,
        diff: q.steps[0]?.diff || 1,
        party: q.party,
        q,
      })),
  ];
  const ws = weekStart();
  const wk = Object.keys(state.days).filter(d => d >= ws).length;
  setHTML(
    'dailies',
    dl
      .map(d => {
        const done = state.daily.done.includes(d.id);
        const meta = d.road
          ? `+${apf(AP.road())} AP on the road · ${quote(d.min, { allObj: 1 })} XP`
          : d.walk
            ? `Walk ${state.walkGoal} miles · ${d.min * 2}+ XP · Endurance`
            : `${d.min} min · ${quote(d.min, { allObj: 1 })} XP · ${PROF[d.prof].n}`;
        const sm = starTag(d.id);
        return qRow({
          icon: d.road ? 'boot' : d.walk ? 'walk' : d.id === 'd-dish' ? 'dish' : d.prof,
          col: PROF[d.prof].c,
          nm: esc(d.n),
          meta: meta + sm,
          cls: done ? 'done' : '',
          btn: done ? '<span class="badge">Done today</span>' : `<button data-daily="${esc(d.id)}">Complete</button>`,
        });
      })
      .join('') +
      `<div class="note">Weekly cache: active on ${Math.min(wk, 5)} of 5 days this week${state.cacheWk === ws ? ' · claimed' : ''}. ${wk >= 5 && state.cacheWk !== ws ? '<button class="go mini" data-cache>Open cache +100 XP</button>' : ''}</div>` +
      (profile.iron
        ? `<div class="row" style="margin-top:8px"><label style="flex:0 1 180px">Daily walk goal (miles)<input id="walkGoal" type="number" step="0.1" min="0.2" value="${state.walkGoal}"></label></div>`
        : ''),
  );
  $('ironCard').hidden = !profile.iron;
  if (profile.iron) {
    const ch = IRONCH[state.iron.ch],
      seq = ironSeq(),
      done = new Set(state.iron.done),
      av = ironAvail();
    $('ironTier').textContent = 'Iron Path ' + ROMAN[Math.min(7, state.iron.tier - 1)];
    $('iron').innerHTML =
      `<div class="chapters">${IRONCH.map((c, i) => `<div class="${i === state.iron.ch ? 'on' : i < state.iron.ch ? 'ok' : ''}">${i + 1}. ${c.n}<br>${c.circ} circuit${c.circ > 1 ? 's' : ''}</div>`).join('')}</div>
  <p class="sub">${ch.n}: ${PHASES[ch.ph].eff} ${done.size} of ${seq.length} quests done.</p>
  <div class="steps">${seq.map(s => `<i class="${done.has(s.i) ? 'f' : ''}" title="${esc(s.p.t)}"></i>`).join('')}${ch.boss ? '<i class="b" title="Boss"></i>' : ''}</div>
  ${av.map(s => qRow({ icon: 'iron', col: s.p.k === 'str' ? '#ff8a2a' : s.p.k === 'walk' ? '#e3b35b' : '#62c96d', nm: esc(s.p.t), meta: `${s.p.f} · ${s.p.min} min · about ${quote(s.p.min, { allObj: 1 })} XP · circuit ${s.circ}${starTag('iron')}`, btn: `<button class="go" data-iron="${s.i}">Start</button>` })).join('')}
  ${ch.boss ? qRow({ icon: 'boss', col: '#e05656', nm: 'Boss: ' + ch.boss.n, meta: av.length ? 'Unlocks when every quest in this chapter is done' : `150 XP · chapter finale${starTag('iron-boss')}`, cls: av.length ? 'lock' : '', btn: av.length ? '' : '<button class="go" data-ironboss>Face the boss</button>' }) : av.length ? '' : `<button class="go" data-ironnext>Finish Deload and start Iron Path ${ROMAN[Math.min(7, state.iron.tier)]}</button>`}`;
  }
  const mq = myQuests().filter(q => q.type !== 'daily');
  const chains = mq
    .filter(q => q.type === 'chain' || q.type === 'once')
    .filter(q => (state.prog[q.id] || []).length < q.steps.length);
  const reps = mq.filter(q => q.type === 'repeat');
  setHTML(
    'profq',
    `${chains.map(chainBlock).join('') || '<p class="empty">No open quest chains. Accept an offer below or make one in the Quest Creator.</p>'}
  ${reps.length ? `<div class="sect">Repeatable</div>${reps.map(repRow).join('')}` : ''}
  <div class="sect">Lore: reading</div>${bookBlock()}${doneBlock(mq)}`,
  );
  $('house').innerHTML =
    houseQuests()
      .filter(q => q.type !== 'daily')
      .map(q => (q.type === 'repeat' ? repRow(q) : chainBlock(q)))
      .join('') || '<p class="empty">No household quests yet.</p>';
  const of = offers();
  $('offers').innerHTML = of.length
    ? of
        .map(q =>
          qRow({
            icon: q.prof,
            col: PROF[q.prof].c,
            nm: esc(q.n),
            meta: `${PROF[q.prof].n} · ${q.steps.length} step${q.steps.length > 1 ? 's' : ''}${q.by ? ' · from ' + esc(q.by) : ''}`,
            btn: `<button data-accept="${esc(q.id)}">Accept</button>`,
          }),
        )
        .join('')
    : '<p class="empty">No new offers.</p>';
}
function repRow(q) {
  const st = q.steps[0];
  const [c] = color(st.diff, state.skill[q.prof]);
  return qRow({
    icon: q.prof,
    col: PROF[q.prof].c,
    nm: `<span class="dot c-${c}" title="${CNAME[c]} skill-up" role="img" aria-label="${CNAME[c]} skill-up"></span>${esc(q.n)}`,
    meta: `${PROF[q.prof].n} · ${st.min} min · ${quote(st.min, { allObj: 1, party: q.party })} XP${q.party ? ' · party' : ''}${starTag(q.id)} · you've done it ${state.reps[q.id] || 0}×`,
    btn: `<button data-rep="${esc(q.id)}">Complete</button>`,
  });
}
function chainAvail(q) {
  const d = new Set(state.prog[q.id] || []);
  const open = q.steps.map((s, i) => ({ s, i })).filter(x => !d.has(x.i));
  const nonBoss = open.filter(x => !x.s.boss);
  return { nonBoss, next: nonBoss.slice(0, 3), boss: open.find(x => x.s.boss), d };
}
// Two-tap buttons for things that are hard to undo (remove a book, drop a quest): the first tap arms it
let qArm = '';

const armBtn = (key, label, sure) =>
  `<button class="ghost mini${qArm === key ? ' danger' : ''}" data-arm="${esc(key)}">${qArm === key ? sure : label}</button>`;
function chainBlock(q) {
  const { next, boss, nonBoss, d } = chainAvail(q);
  const P = PROF[q.prof];
  const dropable = state.accepted.includes(q.id);
  return `<div class="card" style="margin:10px 0;background:#211f25"><header>${spr(q.prof, 22, P.c)}<h3>${esc(q.n)}</h3><span class="badge">${P.n}</span>${dropable ? armBtn('drop:' + q.id, 'Drop', 'Tap again to drop') : ''}</header><div class="body">
 <div class="steps">${q.steps.map((s, i) => `<i class="${s.boss ? 'b ' : ''}${d.has(i) ? 'f' : ''}" title="${esc(s.n)}"></i>`).join('')}</div>
 ${next
   .map(x => {
     const [c] = color(x.s.diff, state.skill[q.prof]);
     return qRow({
       icon: q.prof,
       col: P.c,
       nm: `<span class="dot c-${c}" title="${CNAME[c]} skill-up" role="img" aria-label="${CNAME[c]} skill-up"></span>${esc(x.s.n)}`,
       meta: `${x.s.min} min · ${quote(x.s.min, { allObj: 1, party: q.party })} XP · difficulty ${x.s.diff}${starTag(q.id)}`,
       btn: `<button data-step="${esc(q.id)}:${x.i}">Complete</button>`,
     });
   })
   .join('')}
 ${boss ? qRow({ icon: 'boss', col: '#e05656', nm: 'Boss: ' + esc(boss.s.n), meta: nonBoss.length ? 'Unlocks when the other steps are done' : `150 XP · ${boss.s.min} min${starTag(q.id)}`, cls: nonBoss.length ? 'lock' : '', btn: nonBoss.length ? '' : `<button class="go" data-step="${esc(q.id)}:${boss.i}">Face the boss</button>` }) : ''}
 </div></div>`;
}
// finished chains stay findable, and a chain (not a one-time quest) can be run again from the start
function doneBlock(mq) {
  const done = mq.filter(
    q => (q.type === 'chain' || q.type === 'once') && (state.prog[q.id] || []).length >= q.steps.length,
  );
  if (!done.length) return '';
  return `<details class="shelf"><summary>Completed quests: ${done.length}</summary>${done.map(q => qRow({ icon: q.prof, col: PROF[q.prof].c, nm: esc(q.n), meta: `${PROF[q.prof].n} · ${q.steps.length} step${q.steps.length > 1 ? 's' : ''} done`, btn: q.type === 'chain' ? `<button class="mini" data-rerun="${esc(q.id)}">Run it again</button>` : '' })).join('')}</details>`;
}
function bookBlock() {
  return (
    state.books
      .filter(b => !b.done)
      .map(b => {
        const diff = Math.min(100, Math.max(1, Math.round(b.pages / 5)));
        const [c] = color(diff, state.skill.lore);
        const pct = Math.round((100 * b.read) / b.pages);
        return `<div class="q">${spr('lore', 28, PROF.lore.c)}<div><div class="nm"><span class="dot c-${c}" role="img" aria-label="${CNAME[c]} skill-up"></span>${esc(b.t)}</div><div class="mt">${b.read} of ${b.pages} pages · ${pct}%${(n => (n ? ` · ${n} ★ a session` : ''))(stars('book'))}</div><div class="bar" style="margin-top:4px;height:8px"><i style="width:${pct}%;background:${PROF.lore.c}"></i></div></div><div style="display:grid;gap:6px"><button data-book="${esc(b.id)}">Log pages</button>${armBtn('bookdel:' + b.id, 'Remove', 'Tap again to remove')}</div></div>`;
      })
      .join('') +
    (() => {
      const shelf = state.books.filter(b => b.done);
      return shelf.length
        ? `<details class="shelf"><summary>Bookshelf: ${shelf.length} finished</summary>${shelf.map(b => `<div class="mt" style="padding:4px 0">${esc(b.t)} · ${b.pages} pages</div>`).join('')}</details>`
        : '';
    })() +
    `<form id="bookForm" class="row" style="margin-top:8px"><label style="flex:3 1 180px">Add a book<input id="bkT" placeholder="Title" required></label><label style="flex:1 1 90px">Pages<input id="bkP" type="number" min="10" value="300" required></label><button>Add book</button></form>`
  );
}
function renderProfs() {
  $('profs').innerHTML =
    Object.entries(PROF)
      .filter(([k]) => k !== 'iron')
      .map(([k, P]) => {
        const sk = state.skill[k],
          cap = state.cap[k];
        const atCap = sk >= cap && cap < 100;
        const ri = Math.min(3, Math.floor((cap - 1) / 25));
        const qs = [...myQuests(), ...houseQuests()].filter(q => q.prof === k);
        return `<div class="card" style="--pc:${P.c}"><header>${spr(k, 32, P.c)}<h2>${P.n}</h2><span class="badge">${RANKS[ri]}</span></header><div class="body">
   <div class="skill"><b class="px" style="font-size:22px">${sk}</b><div class="bar"><i style="width:${sk}%"></i></div><span class="sub">/ ${cap}</span></div>
   ${atCap ? qRow({ icon: 'boss', col: P.c, nm: 'Rank trial: ' + esc(P.trial[ri]), meta: `Unlocks ${RANKS[ri + 1]} (cap ${cap + 25}) · 150 XP${starTag('trial')}`, btn: `<button class="go" data-trial="${k}">Complete trial</button>` }) : `<p class="sub">Next rank trial at skill ${cap}: ${esc(P.trial[ri] || 'Mastered')}</p>`}
   <div class="sect">Quests</div>${
     qs
       .map(q => {
         const d = (state.prog[q.id] || []).length;
         const diff = q.steps[Math.min(d, q.steps.length - 1)]?.diff || 1;
         const [c] = color(diff, sk);
         return `<div class="mt" style="padding:4px 0"><span class="dot c-${c}" role="img" aria-label="${CNAME[c]} skill-up"></span>${esc(q.n)} · ${q.type === 'repeat' ? `done ${state.reps[q.id] || 0}×` : q.type === 'daily' ? 'daily' : `${d}/${q.steps.length} steps`}</div>`;
       })
       .join('') ||
     (k === 'lore' ? '<p class="sub">Add books on the Quest board.</p>' : '<p class="sub">No quests yet.</p>')
   }
  </div></div>`;
      })
      .join('') +
    `<div class="card"><header><h2>Skill-up colours</h2></header><div class="body"><p class="sub" style="margin-bottom:8px">A quest's colour compares its difficulty to your skill.</p>${[
      ['or', 'At or above your skill', '+3 skill'],
      ['ye', 'A bit below your skill', '+2 skill'],
      ['gr', 'Comfortable', '+1 skill'],
      ['gy', 'Too easy now', 'No skill, XP still counts'],
    ]
      .map(
        r =>
          `<div class="mt" style="padding:4px 0"><span class="dot c-${r[0]}" role="img" aria-label="${CNAME[r[0]]} skill-up"></span><b>${CNAME[r[0]]}</b> · ${r[1]} · ${r[2]}</div>`,
      )
      .join('')}</div></div>`;
}
function renderChar() {
  {
    const ct = castToday();
    let g = `<p>${coin(state.gold)} <span class="sub">Every quest pays 1 gold per ${GOLD_XP} XP. Spend it in town shops.</span></p><p class="starline"><b>★ ${(state.stars || 0).toLocaleString()} Stars</b> <span class="sub">Only real-life quests pay Stars, never battles or games. Save them for real rewards.</span></p><div class="gear">`;
    for (const sl in SLOTS) {
      const it = ITEMS[state.equip[sl]];
      g += `<div class="gslot${it ? '' : ' empty'}">${it ? ico(it.ic, 40) : '<span class="gnone"></span>'}<div><span class="sub">${SLOTS[sl]}</span><b>${it ? esc(it.n) : 'Empty'}</b>${it ? `<span class="sub">${esc(fxText(it.fx))}</span>` : ''}</div></div>`;
    }
    g += '</div>';
    const pk = state.perks.map(id => PERKS[id]).filter(Boolean);
    g += `<p class="sub" style="margin-top:10px">${ct ? `Spell today: <b>${esc(ct.n)}</b> (${esc(fxText(ct.fx))}). ` : ''}${pk.length ? 'Perks: ' + pk.map(p => esc(p.n)).join(', ') + '.' : 'No perks yet. The Trainer’s Hall teaches them.'}</p>`;
    const pack = [...new Set(state.inv)].filter(id => ITEMS[id] && !Object.values(state.equip).includes(id));
    if (pack.length)
      g +=
        `<div class="sect">Your pack</div>` +
        pack
          .map(id => {
            const it = ITEMS[id];
            return `<div class="q">${ico(it.ic, 36)}<div><div class="nm">${esc(it.n)}</div><div class="mt">${esc(SLOTS[it.slot])} · ${esc(fxText(it.fx))}</div></div><button data-pequip="${id}">Equip</button></div>`;
          })
          .join('');
    const mats = Object.entries(state.mats || {}).filter(([, n]) => n > 0);
    g +=
      `<div class="sect">Materials</div>` +
      (mats.length
        ? `<div class="mats">${mats.map(([k, n]) => `<span title="${esc(MATS[k] || k)}">${ico(k, 32)}<b>${n}</b>${esc(MATS[k] || k)}</span>`).join('')}</div>`
        : '<p class="sub">Defeated monsters drop materials for crafting.</p>');
    $('gearBox').innerHTML = g;
  }
  const L = lvlFrom(state.xp).l;
  const vals = STATS.map(([k]) => 1 + Math.floor(state.statXP[k] / 150));
  const mx = Math.max(5, ...vals);
  const cx = 160,
    cy = 150,
    R = 110;
  const pt = (i, r) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / 6;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  };
  let s = '';
  [1, 0.66, 0.33].forEach(
    f =>
      (s += `<polygon points="${STATS.map((_, i) => pt(i, R * f).join(',')).join(' ')}" fill="none" stroke="#3b3741"/>`),
  );
  STATS.forEach((st, i) => {
    const [x, y] = pt(i, R);
    s += `<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="#3b3741"/>`;
    const [lx, ly] = pt(i, R + 22);
    s += `<text x="${lx}" y="${ly + 5}" text-anchor="middle" fill="#efe8dd" font-family="HQ Digits,Pixelify Sans,monospace" font-size="15">${st[0]} ${vals[i]}</text>`;
  });
  s += `<polygon points="${vals.map((v, i) => pt(i, (R * v) / mx).join(',')).join(' ')}" fill="rgba(255,138,42,.35)" stroke="#ff8a2a" stroke-width="2"/>`;
  $('radar').innerHTML = s;
  const t = [
    ...TITLES.map(t => [`Level ${t[0]}`, t[1], L >= t[0]]),
    ['Re-entry chapter', 'Iron Initiate', state.iron.ch > 0 || state.iron.tier > 1],
    ['First book finished', 'Bookworm', state.books.some(b => b.done)],
    ['First party quest', 'Good Company', state.log.some(l => l.party)],
    ['Visit 5 places', 'Wayfarer', state.map.visited.length >= 5],
    ['Visit every place', 'Cartographer', state.map.visited.length >= PLACES.length],
  ];
  $('titles').innerHTML = t
    .map(x => `<span class="${x[2] ? 'got' : ''}" title="${esc(x[0])}">${esc(x[1])}</span>`)
    .join('');
  $('rewards').innerHTML = state.rewards.length
    ? state.rewards
        .slice()
        .sort((a, b) => a.lvl - b.lvl)
        .map(
          r =>
            `<div class="q"><span class="badge">Lv ${r.lvl}</span><div class="nm">${esc(r.t)}</div>${L >= r.lvl ? '<span class="badge" style="color:var(--gold)">Earned</span>' : `<button class="ghost mini" data-rwdel="${esc(r.id)}">Remove</button>`}</div>`,
        )
        .join('')
    : '<p class="empty">Set treats for yourself at level milestones. You\'ll be told when you earn one.</p>';
  if (document.activeElement?.id !== 'pfName') $('pfName').value = profile.name;
  $('pfIron').checked = profile.iron;
  $('importCard').hidden = state.xp > 0 && !isOwner;
}
function renderMine() {
  const m = liveQuests().filter(q => q.uid === me.uid);
  $('mine').innerHTML = m.length
    ? m
        .map(
          q =>
            `<div class="q">${spr(q.prof, 28, PROF[q.prof].c)}<div><div class="nm">${esc(q.n)}</div><div class="mt">${PROF[q.prof].n} · ${esc(q.type)} · ${{ me: 'just you', offer: 'offered to family', house: 'household board' }[q.scope] || ''}</div></div><button class="ghost mini" data-retire="${esc(q.id)}">Retire</button></div>`,
        )
        .join('')
    : '<p class="empty">Quests you create show up here and on the Quest board.</p>';
  $('planBox').hidden = !isOwner;
}
function renderLog() {
  const ws = weekStart();
  const wkXP = state.log.filter(l => dkey(new Date(l.ts - shift())) >= ws).reduce((a, l) => a + l.xp, 0);
  $('logSum').textContent = `${wkXP} XP this week`;
  $('logList').innerHTML = state.log.length
    ? state.log
        .slice(0, 80)
        .map(l => {
          const d = new Date(l.ts);
          return `<li>${spr(l.prof || 'board', 22, PROF[l.prof]?.c)}<div><div class="nm">${esc(l.t)}</div><div class="mt">${d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })} ${d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}</div></div><span class="xp">+${l.xp}${l.stars ? ` <span class="st">+${l.stars} ★</span>` : ''}</span></li>`;
        })
        .join('')
    : '<li><span></span><div class="empty">Your finished quests will be recorded here.</div><span></span></li>';
}
function renderFamily() {
  if (!loaded) return;
  const list = Object.entries(chars).sort((a, b) => (b[1].xp || 0) - (a[1].xp || 0));
  $('party').innerHTML =
    list
      .map(
        ([id, m]) =>
          `<div class="member">${heroSvg(m.look, 30)}<div><div class="nm">${esc(m.name)}${id === active ? ' (playing)' : ''}${m.email ? '' : ' · no login'}</div><div class="mt">${esc(titleFor(m.level))} · ${Number(m.xp) || 0} XP</div></div><span class="lvb">Lv ${Number(m.level) || 1}</span></div>`,
      )
      .join('') || '<p class="empty">No one here yet.</p>';
}
function renderFeed(items) {
  $('feed').innerHTML = items.length
    ? items
        .map(f => {
          const d = new Date(f.ts);
          return `<li>${heroSvg(f.look, 20)}<div><div class="nm">${esc(f.name)} ${f.xp ? 'finished' : ''} ${esc(f.t)}</div><div class="mt">${d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })} ${d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}</div></div><span class="xp">${f.xp ? '+' + Number(f.xp) : ''}</span></li>`;
        })
        .join('')
    : '<li><span></span><div class="empty">Family quests will show up here.</div><span></span></li>';
}
// ---------- quest modal ----------
const ov = $('ov'),
  mo = $('mo');
// askPages: the most pages that can be logged (pages left in the book)
function openQuest({ title, icon, col, sections, min, boss, onDone, party, askMiles, askPages, noAP }) {
  const pagesIn = () => Math.min(askPages, Math.max(1, Math.round(+($('moPages').value || 0))));
  mo.innerHTML = `<header>${spr(icon, 32, col)}<h2>${esc(title)}</h2><button class="ghost" data-close>Close</button></header><div class="body">
  ${sections.map(([h, list]) => `<div class="sect">${esc(h)}</div>${list.map(o => `<label class="obj"><input type="checkbox" data-o><div><div><b>${esc(o[0])}</b> <span class="rx">${esc(o[1] || '')}</span></div>${o[2] ? `<div class="cue">${esc(o[2])}</div>` : ''}</div></label>`).join('')}`).join('')}
  ${askMiles ? `<label style="margin-top:12px">Miles walked<input id="moMiles" type="number" step="0.1" min="0" value="${state.walkGoal}"></label>` : ''}
  ${askPages ? `<label style="margin-top:12px">Pages read this session (${askPages} left)<input id="moPages" type="number" min="1" max="${askPages}" value="${Math.min(20, askPages)}"></label>` : ''}
  <label style="margin-top:12px">Who joined you? (${party ? 'party quest' : 'optional'}, +${Math.round((partyMul() - 1) * 100)}% XP)<select id="moParty"><option value="">Just me</option>${others()
    .map(([, m]) => `<option>${esc(m.name)}</option>`)
    .join('')}<option ${party ? 'selected' : ''}>Someone else</option></select></label>
 </div><div class="foot"><span class="gain" id="moGain"></span><button class="go" id="moDone">Complete quest</button></div>`;
  const upd = () => {
    if (!$('moParty')) return; // the dialog box is shared: ignore typing in a later dialog
    const all = [...mo.querySelectorAll('[data-o]')].every(c => c.checked);
    const p = $('moParty').value;
    const xp = askPages
      ? Math.round(pagesIn() * 3 * (rested() ? 2 : 1) * (p ? partyMul() : 1))
      : quote(min, { allObj: all, boss, party: p });
    const ap = noAP ? 0 : askPages ? pagesIn() / AP.pages : min / AP.min() + (boss ? AP.boss : 0);
    $('moGain').textContent =
      `+${xp} XP${rested() ? ' (rested 2×)' : ''}${ap ? ` · +${apf(Math.min(ap, AP.questLeft()))} AP` : ''}`;
    return { xp, all, p, ap, pages: askPages ? pagesIn() : 0 };
  };
  mo.oninput = upd;
  upd();
  ov.classList.add('on');
  $('moDone').focus();
  $('moDone').onclick = () => {
    const r = upd();
    ov.classList.remove('on');
    withUndo(() => {
      onDone(r);
      if (r.ap) earnAP(r.ap, 'quest', true);
    });
  };
}

// ---------- actions ----------

// side effects (event listeners, first draw), run by app.js in the original order
export function init() {
  document.addEventListener('focusout', e => {
    const s = e.target.closest?.('[data-stale]');
    if (s)
      setTimeout(() => {
        if (!s.contains(document.activeElement)) render();
      }, 0);
  });
  document.addEventListener('click', e => {
    if (qArm && !e.target.closest('[data-arm]')) {
      qArm = '';
      render();
    }
  });
  ov.addEventListener('click', e => {
    if (e.target === ov || e.target.closest('[data-close]')) ov.classList.remove('on');
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') ov.classList.remove('on');
  });
  document.addEventListener('click', async e => {
    const t = e.target.closest('button');
    if (!t || !loaded) return;
    const D = t.dataset;
    if (D.iron !== undefined) {
      const i = +D.iron;
      const p = PLAN[i % 7];
      openQuest({
        title: p.t,
        icon: 'iron',
        col: '#ff8a2a',
        sections: ironObj(p),
        min: p.min,
        onDone: r => {
          state.iron.done.push(i);
          award({ xp: r.xp, prof: 'iron', st: p.st, txt: `Iron Path: ${p.t}`, party: r.p, stars: stars('iron') });
        },
      });
    } else if (D.ironboss !== undefined) {
      const ch = IRONCH[state.iron.ch];
      openQuest({
        title: 'Boss: ' + ch.boss.n,
        icon: 'boss',
        col: '#e05656',
        sections: [['Objectives', ch.boss.obj.map(o => [o])]],
        min: ch.boss.min,
        boss: 1,
        onDone: r => {
          state.iron.ch++;
          state.iron.done = [];
          award({
            xp: r.xp,
            prof: 'iron',
            st: 'STR',
            txt: `Boss defeated: ${ch.boss.n}`,
            boss: true,
            stars: stars('iron-boss'),
          });
        },
      });
    } else if (D.ironnext !== undefined) {
      state.iron = { tier: state.iron.tier + 1, ch: 0, done: [] };
      toast(`Iron Path ${ROMAN[Math.min(7, state.iron.tier - 1)]} begins. Go a little heavier.`);
      save();
      render();
    } else if (D.daily === 'd-road') {
      const dest = PLACE[state.map.to];
      if (!dest) return;
      openQuest({
        title: 'Road quest: march toward ' + dest.n,
        icon: 'boot',
        col: '#e3b35b',
        sections: [
          [
            'Objective',
            [
              [
                'Spend 20 minutes moving: a walk, a hike, the treadmill or active chores',
                '20 min',
                'Without a step tracker, this is how you travel.',
              ],
            ],
          ],
        ],
        min: 20,
        noAP: 1,
        onDone: r => {
          state.daily.done.push('d-road');
          award({
            xp: r.xp,
            prof: 'iron',
            st: 'END',
            txt: 'Road quest: marched toward ' + dest.n,
            party: r.p,
            stars: stars('d-road'),
          });
          earnAP(AP.road(), 'road', true);
        },
      });
    } else if (D.daily) {
      const base = DAILY.find(x => x.id === D.daily);
      const q = base ? null : findQuest(D.daily);
      const d = base || { id: q.id, prof: q.prof, n: q.n, min: q.steps[0].min, diff: q.steps[0].diff };
      openQuest({
        title: d.n,
        icon: d.walk ? 'walk' : d.id === 'd-dish' ? 'dish' : d.prof,
        col: PROF[d.prof].c,
        sections: [['Objective', [[d.walk ? `Walk ${state.walkGoal} miles` : d.n, d.min + ' min']]]],
        min: d.min,
        askMiles: d.walk,
        party: d.q?.party,
        onDone: r => {
          state.daily.done.push(d.id);
          const txt = d.walk ? `Daily walk: ${+($('moMiles')?.value || 0)} mi` : d.n;
          award({ xp: r.xp, prof: d.prof, st: d.st, diff: d.diff, txt, party: r.p, stars: stars(d.id) });
        },
      });
    } else if (D.cache !== undefined) {
      state.cacheWk = weekStart();
      award({ xp: 100, prof: null, txt: 'Weekly cache opened' });
    } else if (D.rep) {
      const q = findQuest(D.rep);
      const st = q.steps[0];
      openQuest({
        title: q.n,
        icon: q.prof,
        col: PROF[q.prof].c,
        sections: [['Objective', [[st.n, st.min + ' min']]]],
        min: st.min,
        party: q.party,
        onDone: r => {
          state.reps[q.id] = (state.reps[q.id] || 0) + 1;
          award({ xp: r.xp, prof: q.prof, diff: st.diff, txt: q.n, party: r.p, stars: stars(q.id) });
        },
      });
    } else if (D.step) {
      const [id, ix] = D.step.split(':');
      const q = findQuest(id);
      const st = q.steps[+ix];
      openQuest({
        title: (st.boss ? 'Boss: ' : '') + st.n,
        icon: st.boss ? 'boss' : q.prof,
        col: st.boss ? '#e05656' : PROF[q.prof].c,
        sections: [[q.n, [[st.n, st.min + ' min', 'Difficulty ' + st.diff]]]],
        min: st.min,
        boss: st.boss,
        party: q.party,
        onDone: r => {
          (state.prog[id] = state.prog[id] || []).push(+ix);
          const fin = state.prog[id].length >= q.steps.length;
          award({
            xp: r.xp,
            prof: q.prof,
            diff: st.diff,
            txt: (st.boss ? 'Boss defeated: ' : '') + st.n + (fin ? ` (${q.n} complete)` : ''),
            party: r.p,
            boss: !!st.boss,
            stars: stars(q.id),
          });
        },
      });
    } else if (D.trial) {
      const k = D.trial,
        ri = Math.min(3, Math.floor((state.cap[k] - 1) / 25));
      openQuest({
        title: 'Rank trial: ' + PROF[k].trial[ri],
        icon: 'boss',
        col: PROF[k].c,
        sections: [['Trial', [[PROF[k].trial[ri]]]]],
        min: 30,
        boss: 1,
        onDone: r => {
          state.cap[k] += 25;
          award({
            xp: r.xp,
            prof: k,
            txt: `${PROF[k].n}: reached ${RANKS[ri + 1]}`,
            boss: true,
            stars: stars('trial'),
          });
        },
      });
    } else if (D.book) {
      const b = state.books.find(x => x.id === D.book);
      const diff = Math.min(100, Math.max(1, Math.round(b.pages / 5)));
      openQuest({
        title: b.t,
        icon: 'lore',
        col: PROF.lore.c,
        sections: [['Reading session', [['Read', '', 'Log the pages you read below.']]]],
        min: 0,
        askPages: Math.max(1, b.pages - b.read),
        onDone: r => {
          const pg = r.pages;
          b.read = Math.min(b.pages, b.read + pg);
          let xp = r.xp,
            txt = `Read ${pg} pages of ${b.t}`;
          if (b.read >= b.pages) {
            b.done = true;
            xp += 150 * (rested() ? 2 : 1);
            txt = `Boss defeated: finished ${b.t}`;
          }
          award({
            xp,
            prof: 'lore',
            diff,
            txt,
            party: r.p,
            boss: b.done,
            stars: stars('book') + (b.done ? stars('book-done') : 0),
          });
        },
      });
    } else if (D.accept) {
      state.accepted.push(D.accept);
      toast('Quest accepted');
      save();
      render();
    } else if (D.arm) {
      const k = D.arm;
      if (qArm !== k) {
        qArm = k;
        render();
        return;
      }
      qArm = '';
      const [kind, id] = [k.slice(0, k.indexOf(':')), k.slice(k.indexOf(':') + 1)];
      if (kind === 'bookdel') {
        const b = state.books.find(x => x.id === id);
        state.books = state.books.filter(x => x.id !== id);
        toast(b ? `Removed ${b.t}. Pages already logged keep their XP.` : 'Removed');
      } else if (kind === 'buy') {
        buyReward(id);
        return;
      } else if (kind === 'drop') {
        state.accepted = state.accepted.filter(x => x !== id);
        delete state.prog[id];
        toast('Quest dropped. It is back on the offers list.');
      }
      save();
      render();
    } else if (D.rerun) {
      delete state.prog[D.rerun];
      const q = findQuest(D.rerun);
      toast(`${q ? q.n : 'Quest'} is ready to run again`);
      save();
      render();
    } else if (D.rwdel) {
      state.rewards = state.rewards.filter(r => r.id !== D.rwdel);
      save();
      render();
    } else if (D.retire) {
      updateDoc(doc(fs, 'quests', D.retire), { gone: true }).catch(err =>
        toast('Could not retire: ' + (err.code || 'error')),
      );
    } else if (D.unallow) {
      updateDoc(doc(fs, 'meta', 'allow'), { emails: arrayRemove(D.unallow) }).catch(err =>
        toast('Could not remove: ' + (err.code || 'error')),
      );
    }
  });
  document.addEventListener('change', e => {
    if (e.target.id === 'walkGoal') {
      const v = +e.target.value;
      if (v > 0) {
        state.walkGoal = Math.round(v * 10) / 10;
        save();
        render();
      }
    }
  });
  document.addEventListener('submit', e => {
    const f = e.target;
    if (f.id === 'bookForm') {
      e.preventDefault();
      document.activeElement?.blur();
      state.books.push({
        id: 'b' + Date.now(),
        t: $('bkT').value.trim(),
        pages: Math.max(10, +$('bkP').value || 300),
        read: 0,
      });
      save();
      render();
    } else if (f.id === 'rwForm') {
      e.preventDefault();
      const t = $('rwTxt').value.trim();
      if (!t) return;
      state.rewards.push({ id: 'r' + Date.now(), lvl: Math.max(2, +$('rwLvl').value || 5), t });
      $('rwTxt').value = '';
      save();
      render();
    } else if (f.id === 'profForm') {
      e.preventDefault();
      profile.name = $('pfName').value.trim() || profile.name;
      profile.iron = $('pfIron').checked;
      toast('Profile saved');
      save();
      render();
    } else if (f.id === 'allowForm') {
      e.preventDefault();
      const em = $('allowEmail').value.trim().toLowerCase();
      if (!em) return;
      updateDoc(doc(fs, 'meta', 'allow'), { emails: arrayUnion(em) })
        .then(() => {
          $('allowEmail').value = '';
          toast('Added ' + em);
        })
        .catch(err => toast('Could not add: ' + (err.code || 'error')));
    }
  });
  $('signOut').onclick = () => {
    unsubs.forEach(f => f());
    setUnsubs([]);
    signOut(auth);
  };
  $('impGo').onclick = async () => {
    let s;
    try {
      s = JSON.parse($('impTxt').value);
      if (!s || typeof s.xp !== 'number') throw 0;
    } catch (e) {
      $('impMsg').textContent = "That doesn't look like a save.";
      return;
    }
    const old =
      !lab && Array.isArray(s.custom)
        ? s.custom.filter(c => c && !c.gone && PROF[c.prof] && Array.isArray(c.steps))
        : [];
    delete s.custom;
    setState(merge(s));
    // the prototype showed every starter chain, so accept the ones with progress
    STARTER_OFFER.forEach(q => {
      if ((state.prog[q.id] || []).length && !state.accepted.includes(q.id)) state.accepted.push(q.id);
    });
    // bring custom quests over as your own, keeping their progress
    for (const c of old) {
      try {
        const ref = await addDoc(collection(fs, 'quests'), {
          uid: me.uid,
          cid: active,
          by: profile.name,
          prof: c.prof,
          type: c.type,
          n: String(c.n).slice(0, 120),
          scope: 'me',
          steps: c.steps.slice(0, 12),
          party: c.party ? 1 : 0,
          gone: false,
          at: Date.now(),
        });
        if (state.prog[c.id]) {
          state.prog[ref.id] = state.prog[c.id];
          delete state.prog[c.id];
        }
        if (state.reps[c.id]) {
          state.reps[ref.id] = state.reps[c.id];
          delete state.reps[c.id];
        }
      } catch (e) {}
    }
    $('impMsg').textContent = 'Imported.';
    $('impTxt').value = '';
    save();
    render();
  };
}

export { armBtn, mo, ov, qRow, render, renderFeed, setHTML };
