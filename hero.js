// Home Quests: the hero's own views: Professions, Character and My quests.
import { lvlFrom, color } from './rules.js';
import { $, esc } from './util.js';
import {
  CNAME,
  castToday,
  flag,
  houseQuests,
  isOwner,
  liveQuests,
  me,
  myQuests,
  onRender,
  profile,
  starTag,
  state,
} from './core.js';
import { qRow } from './board.js';
import { coin, ico } from './town.js';
import { gearSummary } from './gear.js';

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
    let g = `<p>${coin(state.gold)} <span class="sub">Every quest pays 1 gold per ${GOLD_XP} XP. Spend it in town shops.</span></p><p class="starline"><b>★ ${(state.stars || 0).toLocaleString()} Stars</b> <span class="sub">Only real-life quests pay Stars, never battles or games. Save them for real rewards.</span></p>`;
    // the Armoury (gear.js, flag 'gearstats') shows all nine slots, rarity and item level; this is the old view
    const armoury = flag('gearstats');
    if (armoury) g += gearSummary();
    else {
      g += '<div class="gear">';
      for (const sl in SLOTS) {
        const it = ITEMS[state.equip[sl]];
        g += `<div class="gslot${it ? '' : ' empty'}">${it ? ico(it.ic, 40) : '<span class="gnone"></span>'}<div><span class="sub">${SLOTS[sl]}</span><b>${it ? esc(it.n) : 'Empty'}</b>${it ? `<span class="sub">${esc(fxText(it.fx))}</span>` : ''}</div></div>`;
      }
      g += '</div>';
    }
    const pk = state.perks.map(id => PERKS[id]).filter(Boolean);
    g += `<p class="sub" style="margin-top:10px">${ct ? `Spell today: <b>${esc(ct.n)}</b> (${esc(fxText(ct.fx))}). ` : ''}${pk.length ? 'Perks: ' + pk.map(p => esc(p.n)).join(', ') + '.' : 'No perks yet. The Trainer’s Hall teaches them.'}</p>`;
    const pack = [...new Set(state.inv)].filter(id => ITEMS[id] && !Object.values(state.equip).includes(id));
    if (pack.length && !armoury)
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

// side effects (event listeners, first draw), run by app.js in the original order
export function init() {
  onRender(renderProfs);
  onRender(renderChar);
  onRender(renderMine);
}
