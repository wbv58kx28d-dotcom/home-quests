// Home Quests: the hero's own views: Professions, Character and My quests.
import { renderQkMine } from './questkit.js';
import { lvlFrom, lvlLine, showLv, color, liveSteps, stepsLeft } from './rules.js';
import { $, esc } from './util.js';
import {
  CNAME,
  castToday,
  feature,
  flag,
  houseQuests,
  isOwner,
  liveQuests,
  me,
  myQuests,
  onRender,
  profile,
  rankBadge,
  starTag,
  stars,
  state,
  statIco,
  statInfo,
} from './core.js';
import { coin, ico } from './town.js';
import { gearSummary } from './gear.js';
import { eatBtn } from './craft.js';
import { canEditQuest } from './board.js';
import { pathProfCard } from './paths.js';

// Professions (docs/UI-STYLE.md "Professions"): a 2x3 grid of rings, and a detail card for the chosen one
let profPick = '';
const STAT_NAME = Object.fromEntries(STATS);
function profRing(k, P, sk, cap) {
  const r = 27,
    c = 2 * Math.PI * r;
  return `<span class="pring"><svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true"><circle cx="32" cy="32" r="${r}" fill="none" stroke="#3b3741" stroke-width="5"/><circle cx="32" cy="32" r="${r}" fill="none" stroke="${P.c}" stroke-width="5" stroke-linecap="round" stroke-dasharray="${((c * sk) / 100).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 32 32)"/></svg><span>${spr(k, 30, P.c)}</span></span>`;
}
function renderProfs() {
  const ks = Object.keys(PROF).filter(k => k !== 'iron');
  if (!ks.includes(profPick)) profPick = ks[0];
  const grid = ks
    .map(k => {
      const P = PROF[k],
        sk = state.skill[k],
        cap = state.cap[k],
        atCap = sk >= cap && cap < 100;
      return `<button class="ptile${profPick === k ? ' on' : ''}" style="--pc:${P.c}" data-prof="${k}" aria-pressed="${profPick === k}">${atCap ? '<span class="ptrial">Trial!</span>' : ''}${profRing(k, P, sk, cap)}<span class="pn">${P.n}</span><span class="pnum">${sk} / ${cap}</span></button>`;
    })
    .join('');
  const k = profPick,
    P = PROF[k],
    sk = state.skill[k],
    cap = state.cap[k];
  const atCap = sk >= cap && cap < 100;
  const ri = Math.min(3, Math.floor((cap - 1) / 25));
  const grows = Object.keys(P.st || {})
    .map(x => STAT_NAME[x])
    .filter(Boolean)
    .join(' and ');
  const qs = [...myQuests(), ...houseQuests()].filter(q => q.prof === k);
  const ladder = RANKS.map(
    (n, i) => `<span class="rung${i < ri ? ' past' : i === ri ? ' now' : ''}"><i aria-hidden="true"></i>${n}</span>`,
  ).join('');
  const detail = `<div class="card pdetail" style="--pc:${P.c}"><div class="body">
   <div class="pdtop">${spr(k, 40, P.c)}<div><h2 class="pdname">${P.n}</h2><div class="sub">Skill ${sk} of ${cap}${grows ? ` · grows ${grows}` : ''}</div></div></div>
   <div class="ladder" aria-label="Rank: ${RANKS[ri]}">${ladder}</div>
   ${
     pathProfCard(k) ??
     (atCap
       ? `<div class="ptrialcard"><div class="nm">Rank trial: ${esc(P.trial[ri])}</div><div class="sub">150 XP · skill cap goes to ${cap + 25}${starTag('trial')}</div><button class="big" data-trial="${k}">Trial done</button></div>`
       : `<p class="sub">${cap < 100 ? `Trial at ${cap}: ${esc(P.trial[ri] || '')}` : 'Mastered'}</p>`)
   }
   <div class="sect">Quests</div>${
     qs
       .map(q => {
         const live = liveSteps(q),
           left = stepsLeft(q, state.prog[q.id]),
           d = live.length - left.length;
         const diff = (left[0] || live[live.length - 1])?.s.diff || 1;
         const [c] = color(diff, sk);
         return `<div class="pq"><span class="dot c-${c}" role="img" aria-label="${CNAME[c]} skill-up"></span><span class="nm">${esc(q.n)}</span><span class="sub">${q.type === 'repeat' ? `done ${state.reps[q.id] || 0}×` : q.type === 'daily' ? 'daily' : `${d}/${live.length}`}</span></div>`;
       })
       .join('') ||
     (k === 'lore' ? '<p class="sub">Add books on the Quest board.</p>' : '<p class="sub">No quests yet.</p>')
   }
   <p class="sub plegend">${[
     ['or', '+3'],
     ['ye', '+2'],
     ['gr', '+1'],
     ['gy', 'XP only'],
   ]
     .map(r => `<span class="dot c-${r[0]}" role="img" aria-label="${CNAME[r[0]]}"></span>${r[1]}`)
     .join(' ')}</p>
  </div></div>`;
  $('profs').innerHTML = `<div class="pgrid">${grid}</div>${detail}`;
}
// stat colours (docs/UI-STYLE.md "Hero"), in STATS order, and what grows each stat
const STAT_C = { STR: '#ff8a6b', END: '#62c96d', FLX: '#8fc8ff', INT: '#c49bff', CRE: '#f4c34f', CHA: '#ff6b7a' };
const STAT_FROM = {
  STR: 'strength quests',
  END: 'walks and chores',
  FLX: 'yoga and stretching',
  INT: 'reading and tinkering',
  CRE: 'music, tinkering and cooking',
  CHA: 'family quests',
};
let meTab = 'bars';
function setMeTab(t) {
  meTab = t;
  document.querySelectorAll('[data-mepane]').forEach(el => (el.hidden = el.dataset.mepane !== t));
  document.querySelectorAll('[data-metab]').forEach(b => {
    const on = b.dataset.metab === t;
    b.classList.toggle('on', on);
    b.setAttribute('aria-selected', String(on));
  });
}
// the level ring, name, title and XP to go under the hero scene
function meTop() {
  const L = lvlFrom(state.xp),
    f = L.into / L.need,
    r = 27,
    c = 2 * Math.PI * r;
  const TL = TITLES.filter(t => L.c >= t[0]).pop();
  const label = `Level ${L.l}${L.cap ? ', the top level for now' : `, ${Math.round(100 * f)}% of the way to level ${L.l + 1}`}`;
  // with the year-long levels on, the ring holds the badge of her rank (a new one every ten levels)
  const R = 35,
    C = 2 * Math.PI * R;
  const ring = flag('levels')
    ? `<div class="lvring ranked" role="img" aria-label="${label}"><svg viewBox="0 0 76 76" width="76" height="76" aria-hidden="true"><circle cx="38" cy="38" r="${R}" fill="none" stroke="#3b3741" stroke-width="5"/><circle cx="38" cy="38" r="${R}" fill="none" stroke="#62c96d" stroke-width="5" stroke-linecap="round" stroke-dasharray="${(C * f).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 38 38)"/></svg>${rankBadge(L.l)}</div>`
    : '';
  if (ring)
    return `${ring}
 <div><div class="mename">${esc(profile.name)}</div><div class="metitle">Level ${L.l}${TL ? ` · ${esc(TL[1])}` : ''}</div><div class="sub">${lvlLine(L)} · ${state.xp.toLocaleString()} XP in all</div></div>`;
  return `<div class="lvring" role="img" aria-label="Level ${L.l}${L.cap ? ', the top level for now' : `, ${Math.round(100 * f)}% of the way to level ${L.l + 1}`}"><svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true"><circle cx="32" cy="32" r="${r}" fill="none" stroke="#3b3741" stroke-width="6"/><circle cx="32" cy="32" r="${r}" fill="none" stroke="#62c96d" stroke-width="6" stroke-linecap="round" stroke-dasharray="${(c * f).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 32 32)"/></svg><span><b>${L.l}</b><small>LEVEL</small></span></div>
 <div><div class="mename">${esc(profile.name)}</div><div class="metitle">Level ${L.l}${TL ? ` · ${esc(TL[1])}` : ''}</div><div class="sub">${lvlLine(L)} · ${state.xp.toLocaleString()} XP in all</div></div>`;
}
function renderChar() {
  $('meTop').innerHTML = meTop();
  if (!document.querySelector('[data-metab].on')) setMeTab(meTab);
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
        ? `<div class="mats">${mats.map(([k, n]) => `<span title="${esc(MATS[k] || k)}">${ico(matIc(k), 32)}<b>${n}</b>${esc(MATS[k] || k)}${eatBtn(k)}</span>`).join('')}</div>`
        : '<p class="sub">Defeated monsters drop materials for crafting.</p>');
    $('gearBox').innerHTML = g;
  }
  const L = lvlFrom(state.xp).l,
    Lc = lvlFrom(state.xp).c; // titles are written in content levels; level rewards are the hero's own levels
  // each stat: what real life earned, plus the part of her gear's points that counts (core.js statInfo)
  const info = STATS.map(([k]) => statInfo(k));
  const vals = info.map(x => x.total);
  const top = Math.max(10, ...vals);
  $('statBars').innerHTML =
    STATS.map(
      ([k, n], i) =>
        `<div class="statbar${statIco(k) ? ' pics' : ''}" style="--sc:${STAT_C[k]}"><span class="sn">${statIco(k, 18)}${n}</span><div class="bar"><i style="width:${(100 * info[i].real) / top}%"></i>${info[i].used ? `<i class="sgear" style="width:${(100 * info[i].used) / top}%"></i>` : ''}</div><b aria-label="${n} ${info[i].real}${info[i].used ? ` plus ${info[i].used} from gear` : ''}">${info[i].real}${info[i].used ? `<span class="sg"> + ${info[i].used}</span>` : ''}</b></div>`,
    ).join('') +
    `<p class="note">${STATS.map(([k, n]) => `${n} grows from ${STAT_FROM[k]}`).join('. ')}.${info.some(x => x.gear) ? ' The blue part comes from gear, and counts up to half of your own.' : ''}</p>`;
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
    // with the stat pictures on, the corner is the picture and the number; else the three-letter code
    const pics = !!statIco(st[0]);
    if (pics)
      s += `<image href="art/icons/stat_${st[0].toLowerCase()}.png" x="${lx - 24}" y="${ly - 10}" width="20" height="20" style="image-rendering:pixelated"/>`;
    s += `<text x="${pics ? lx + 10 : lx}" y="${ly + 5}" text-anchor="middle" fill="${STAT_C[st[0]]}" font-family="HQ Digits,Pixelify Sans,monospace" font-size="15">${pics ? '' : st[0] + ' '}${vals[i]}</text>`;
  });
  s += `<polygon points="${vals.map((v, i) => pt(i, (R * v) / mx).join(',')).join(' ')}" fill="rgba(255,138,42,.35)" stroke="#ff8a2a" stroke-width="2"/>`;
  // the real-life shape inside the total, when gear adds anything
  if (info.some(x => x.used))
    s += `<polygon points="${info.map((x, i) => pt(i, (R * x.real) / mx).join(',')).join(' ')}" fill="none" stroke="#ffd9b0" stroke-width="1" stroke-dasharray="3 3"/>`;
  $('radar').innerHTML = s;
  const best = STATS[vals.indexOf(Math.max(...vals))][1];
  $('radar').nextElementSibling.textContent =
    `Your best stat is ${best}. ${STATS.map(([k, n]) => `${n} grows from ${STAT_FROM[k]}`).join('. ')}.`;
  const t = [
    ...TITLES.map(t => [`Level ${showLv(t[0])}`, t[1], Lc >= t[0]]),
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
            `<div class="q lvrow${L >= r.lvl ? ' got' : ''}"><span class="lvnum">${L >= r.lvl ? '✓' : r.lvl}</span><div><div class="nm">${esc(r.t)}</div><div class="mt">${L >= r.lvl ? 'Got it' : 'Level ' + r.lvl}</div></div>${L >= r.lvl ? '' : `<button class="ghost mini" data-rwdel="${esc(r.id)}">Remove</button>`}</div>`,
        )
        .join('')
    : '<p class="empty rwself">Set treats for yourself at level milestones. You\'ll be told when you earn one.</p>';
  if (document.activeElement?.id !== 'pfName') $('pfName').value = profile.name;
  $('pfIron').checked = profile.iron;
  $('importCard').hidden = state.xp > 0 && !isOwner;
}
function renderMine() {
  $('planBox').hidden = !isOwner;
  if (flag('questkit')) return renderQkMine();
  // your own quests; with quest editing on, a grown-up sees (and can edit) everyone's
  const m = liveQuests().filter(q => q.uid === me.uid || canEditQuest(q));
  $('mine').innerHTML = m.length
    ? m
        .map(
          q =>
            `<div class="q">${spr(q.prof, 28, PROF[q.prof].c)}<div><div class="nm">${esc(q.n)}</div><div class="mt">${PROF[q.prof].n} · ${esc(q.type)} · ${{ me: q.uid === me.uid ? 'just you' : 'just them', offer: 'offered to family', house: 'household board' }[q.scope] || ''}${q.uid !== me.uid && q.by ? ' · by ' + esc(q.by) : ''}${flag('questedit') && stars(q.id) ? ` · ★ ${stars(q.id)}` : ''}</div></div><span class="qbtns">${canEditQuest(q) ? `<button class="ghost mini" data-editq="${esc(q.id)}">Edit</button>` : ''}<button class="ghost mini" data-retire="${esc(q.id)}">Retire</button></span></div>`,
        )
        .join('')
    : '<p class="empty">Quests you create show up here and on the Quest board.</p>';
  $('planBox').hidden = !isOwner;
}

// side effects (event listeners, first draw), run by app.js in the original order
export function init() {
  feature('levels', 'Levels: the one-year curve to level 60 (docs/plans/00-leveling.md)');
  onRender(renderProfs, { view: 'professions' });
  $('profs').addEventListener('click', e => {
    const b = e.target.closest('[data-prof]');
    if (!b) return;
    profPick = b.dataset.prof;
    renderProfs();
    document.querySelector(`[data-prof="${profPick}"]`)?.focus();
  });
  onRender(renderChar, { view: 'character' });
  $('meTabs').addEventListener('click', e => {
    const b = e.target.closest('[data-metab]');
    if (b) setMeTab(b.dataset.metab);
  });
  onRender(renderMine, { view: 'creator' });
}
