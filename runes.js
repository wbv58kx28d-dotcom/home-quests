// The rune board (docs/plans/50-rune-board.md, switch `runes`): a class battle played on one board of element
// runes that lasts the whole fight. This file draws the board in the battle box and runs a turn: the drag, the
// hit, the monsters' answer and what the tougher ones do to the board. The rules are in rune-rules.js; combat.js
// owns the fight (bt, the scene, the rewards) and hands this file what it needs in `api`.
import { $, esc } from './util.js';
import { CRIT, ELEMENTS, GLANCE, PIP_MAX, SOLID, strongAgainst, windsUp } from './class-rules.js';
import {
  ABILITY,
  ASH,
  CRIT_AT,
  KINDS,
  POWERS,
  RANK_NAME,
  WILD,
  abilitiesOf,
  abilityDue,
  boardKinds,
  canLink,
  canPower,
  castAbility,
  chainKind,
  clearChain,
  focusGain,
  gradeOf,
  hexDamage,
  isDull,
  newBoard,
  parTurns,
  rankAtk,
  reshuffleIfStuck,
  runeDamage,
  runeMonsterHit,
  shockDamage,
  swapCells,
  tickMarks,
  transmute,
  validChain,
} from './rune-rules.js';

const GRADE = ['Glancing', 'Solid', 'Critical'];
// each stone is its own picture (art/runes/, docs/ART-REQUESTS-RUNES.md), drawn by runes.css from the cell's
// classes: e-<element> picks the stone, on the lit one, m-<mark> lays its mark over it
const RUNE_NAME = { [WILD]: 'Spark', [ASH]: 'Ash' };
const POW_PIC = { knight: 'whirl', ranger: 'swap', mage: 'transmute' };
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// The pictures the board only shows later (lit stones, the Spark, ash, marks), fetched as the fight starts. Left
// to the stylesheet, each was first asked for when a rune was linked, and the linked runes went blank until it
// came. Kept here so the browser holds on to them.
const held = new Map();
function preload(kinds) {
  if (typeof Image === 'undefined') return;
  const names = [...kinds, ...kinds.map(k => k + '_on'), 'spark', 'spark_on', 'ash'];
  for (const n of [...names, 'm_weak', 'm_hex', 'm_frost', 'm_shock', 'm_glare']) {
    if (held.has(n)) continue;
    const im = new Image();
    im.onerror = () => held.delete(n); // no signal: the next fight asks again
    im.src = `art/runes/${n}.png`;
    held.set(n, im);
  }
}

// Start a rune fight on bt (the fight combat.js just made). api: what this file may use of the battle screen.
export function runeStart(bt, api) {
  const c = bt.cls;
  const kinds = boardKinds(bt.foes.map(api.foeEl), KINDS[api.challenge()] || KINDS.medium, c.lv);
  preload(kinds);
  bt.rune = {
    B: newBoard(kinds),
    rank: bt.foes.map(api.rankOf),
    par: parTurns(
      bt.foes.reduce((s, f) => s + Math.max(0, f.hp), 0),
      c.pow,
      bt.foes.length,
    ),
    turns: 0,
    crits: 0,
    chain: [],
    mode: '', // '', 'whirl' (armed), 'swap' or 'transmute' (waiting for a tap)
    sel: -1,
    busy: false,
  };
}
// the bonus lines of a rune win, for combat.js: was it a quick win, and how many ranked monsters fell
export const runeResult = bt =>
  bt?.rune
    ? {
        quick: bt.rune.turns > 0 && bt.rune.turns <= bt.rune.par,
        turns: bt.rune.turns,
        par: bt.rune.par,
        ranked: bt.rune.rank.filter(Boolean).length,
      }
    : null;

// ---------- drawing ----------
const cellHtml = (B, i, lv) => {
  const k = B.g[i],
    m = B.h[i];
  const name = m?.k === 'glare' ? 'Hidden rune' : RUNE_NAME[k] || ELEMENTS[k]?.n || k;
  const mark = m?.k === 'hex' ? `<span class="rnmk hex${m.n === 1 ? ' last' : ''}">${m.n}</span>` : '';
  const lock = k !== WILD && k !== ASH && isDull(k, lv) ? '<span class="rnlock" aria-hidden="true"></span>' : '';
  return `<span class="rnname">${esc(name)}</span>` + mark + lock;
};
function cellClass(R, i, weak, kind, lv) {
  const B = R.B,
    k = B.g[i],
    m = B.h[i],
    on = R.chain.includes(i) || i === R.sel;
  return (
    `rnc e-${m?.k === 'glare' ? 'glare' : k}` +
    (on ? ' on' : '') +
    (m ? ' m-' + m.k : '') +
    (k !== WILD && k !== ASH && isDull(k, lv) ? ' dull' : '') +
    (!on && k === weak && !m && !isDull(k, lv) ? ' weak' : '') +
    (R.chain.length && !on && kind && k !== kind && k !== WILD ? ' dim' : '')
  );
}
// the line under the runes: it shows only in the gaps, so every symbol stays clear
function drawLine(R) {
  const wrap = $('rnWrap'),
    grid = $('rnGrid');
  if (!wrap || !grid) return;
  const box = wrap.getBoundingClientRect();
  const pts = R.chain
    .map(i => {
      const r = grid.children[i].getBoundingClientRect();
      return `${r.left - box.left + r.width / 2},${r.top - box.top + r.height / 2}`;
    })
    .join(' ');
  const kind = chainKind(R.B, R.chain);
  wrap.querySelectorAll('polyline').forEach(p => p.setAttribute('points', pts));
  wrap.style.setProperty('--lc', kind ? `var(--rn-${kind})` : '#fff3d6');
}
function sayHtml(bt, api) {
  const R = bt.rune,
    c = bt.cls,
    n = R.chain.length,
    t = bt.foes[c.tgt];
  if (R.mode === 'swap')
    return `<b class="g1">Quick Swap</b><span>${R.sel < 0 ? 'Tap the first rune.' : 'Tap the rune to swap it with.'}</span>`;
  if (R.mode === 'transmute')
    return '<b class="g1">Transmute</b><span>Tap a rune. The four beside it turn into it.</span>';
  if (n < 2 || !t) {
    const ab = abilitiesOf(R.rank[c.tgt], api.foeEl(t || bt.foes[0]));
    return `<span>${
      ab.length
        ? `${RANK_NAME[R.rank[c.tgt]]}: ${ab.map(a => `${ABILITY[a].n} ${ABILITY[a].what}`).join(', and ')}.`
        : 'Drag through touching runes of one kind. Any direction.'
    }</span>`;
  }
  const kind = chainKind(R.B, R.chain) || strongAgainst(api.foeEl(t)),
    g = gradeOf(n),
    d = hitFor(bt, api, t, kind, n);
  const mu = isDull(kind, c.lv) ? 0 : ELEMENTS[kind]?.beats === api.foeEl(t) ? 1 : kind === api.foeEl(t) ? -1 : 0;
  return `<b class="g${g}">${n} ${esc(ELEMENTS[kind]?.n || '')} · ${GRADE[g]}</b><span>${
    R.mode === 'whirl'
      ? 'Whirl hits every monster'
      : `${d} to the ${esc(api.monName(t))}${mu > 0 ? ', strong' : mu < 0 ? ', weak' : ''}`
  }${g < CRIT ? ` · ${CRIT_AT - n} more for a critical` : ''}</span>`;
}
const hitFor = (bt, api, f, kind, n) =>
  runeDamage({
    pow: bt.cls.pow,
    n,
    cls: bt.cls.c,
    att: kind,
    monEl: api.foeEl(f),
    lv: bt.cls.lv,
    monLv: api.foeLv(f),
    wx: api.wxMul(kind),
  });
// Draw (or redraw) the board. `fresh`: cells that just changed, which drop in.
export function runeDraw(bt, api, fresh) {
  const R = bt?.rune,
    box = $('mgBox');
  if (!R || !box || bt.over) return;
  const c = bt.cls,
    P = POWERS[c.c],
    t = bt.foes[c.tgt] || bt.foes[0],
    weak = t && t.hp > 0 ? strongAgainst(api.foeEl(t)) : '',
    kind = chainKind(R.B, R.chain),
    lead = bt.foes.find(f => f.hp > 0);
  if (!$('rnGrid')) {
    box.innerHTML = `<div class="rn"><p class="rnwarn" id="rnWarn"></p><div class="rnsay" id="rnSay"></div>
      <div class="rnwrap" id="rnWrap"><svg class="rnline" aria-hidden="true"><polyline class="o"/><polyline class="i"/></svg><div class="rngrid" id="rnGrid" role="group" aria-label="Rune board">${'<div class="rnc"></div>'.repeat(R.B.g.length)}</div></div>
      <div class="rnbar"><button type="button" class="rnpow" id="rnPow" data-rnpow></button><span class="rnpar num" id="rnPar"></span></div></div>`;
    bindDrag(bt, api);
  }
  const big = lead && windsUp(c.turn + 1);
  $('rnWarn').hidden = !big;
  if (big)
    $('rnWarn').innerHTML =
      `<img class="pix" src="art/icons/windup.png" alt="" width="24" height="24">The ${esc(api.monName(lead))} is winding up a big hit! A solid chain halves it, a critical blocks it.`;
  $('rnSay').innerHTML = sayHtml(bt, api);
  [...$('rnGrid').children].forEach((d, i) => {
    d.dataset.i = i;
    d.className = cellClass(R, i, weak, kind, c.lv) + (fresh?.has(i) && !calm() ? ' drop' : '');
    const m = R.B.h[i],
      key = R.B.g[i] + ':' + (m ? m.k + m.n : '') + ':' + (isDull(R.B.g[i], c.lv) ? 'd' : '');
    if (d.dataset.k !== key) {
      d.dataset.k = key;
      d.innerHTML = cellHtml(R.B, i, c.lv);
    }
  });
  const pow = $('rnPow'),
    can = canPower(c.c, c.pips);
  pow.className = 'rnpow' + (R.mode ? ' armed' : can ? ' ready' : '');
  pow.disabled = !R.mode && !can;
  pow.innerHTML = R.mode
    ? `<b>${esc(P.n)} is on</b><span>Tap here to cancel.</span>`
    : `<b>${esc(P.n)} · ${P.cost} Focus</b><span>${esc(P.what)}</span>`;
  if (POW_PIC[c.c])
    pow.insertAdjacentHTML('afterbegin', `<img class="pix rnpowic" src="art/icons/pow_${POW_PIC[c.c]}.png" alt="">`);
  $('rnPar').textContent = `Turn ${R.turns + 1} · par ${R.par}`;
  drawLine(R);
  rankTags(bt, api);
}
// a Tough or Elite tag over its monster in the scene
function rankTags(bt, api) {
  bt.foes.forEach((f, i) => {
    const b = $(api.foeId(i)),
      r = bt.rune.rank[i];
    if (!b || !r || b.querySelector('.rntag')) return;
    b.insertAdjacentHTML(
      'beforeend',
      `<span class="rntag ${r}"><img class="pix" src="art/icons/rank_${r}.png" alt="">${RANK_NAME[r]}</span>`,
    );
  });
}

// ---------- feel ----------
function buzz(pattern) {
  try {
    navigator.vibrate?.(pattern); // Android phones; iPhones give web pages no vibration
  } catch (e) {
    /* not allowed here */
  }
}
function shake(level) {
  const w = document.querySelector('#battle .bw');
  if (!w || calm()) return;
  w.classList.remove('rnsh1', 'rnsh2', 'rnsh3');
  void w.offsetWidth;
  w.classList.add('rnsh' + level);
}
function flash(kind) {
  const w = document.querySelector('#battle .bw');
  if (!w || calm()) return;
  const f = document.createElement('i');
  f.className = 'rnflash ' + kind;
  w.append(f);
  setTimeout(() => f.remove(), 500);
}
// a spark of the chain's colour flies from its last rune to the monster, then the hit lands
function bolt(fromCell, toId, kind, then) {
  const a = $('rnGrid')?.children[fromCell],
    z = $(toId);
  if (!a || !z || calm()) return then();
  const p = a.getBoundingClientRect(),
    q = z.getBoundingClientRect(),
    b = document.createElement('i');
  b.className = 'rnbolt';
  b.style.cssText = `left:${p.left + p.width / 2 - 7}px;top:${p.top + p.height / 2 - 7}px;--c:var(--rn-${kind || 'wild'})`;
  document.body.append(b);
  void b.offsetWidth;
  b.style.left = q.left + q.width / 2 - 7 + 'px';
  b.style.top = q.top + q.height / 2 - 7 + 'px';
  setTimeout(() => {
    b.remove();
    then();
  }, 170);
}
// each new link ticks a little higher, and the sixth (the critical) rings
function linkFeel(api, n, back) {
  if (back) return api.tone(300, 0.05, 0.05, 'triangle');
  api.tone(330 * Math.pow(1.122, Math.min(n, 12)) * 2, 0.09, 0.09, 'triangle');
  if (n === CRIT_AT) {
    api.tone(2640, 0.25, 0.08);
    buzz([18, 30, 18]);
  } else buzz(8);
}

// ---------- the drag ----------
function cellAt(x, y) {
  const t = document.elementFromPoint(x, y)?.closest?.('#rnGrid > .rnc');
  return t ? +t.dataset.i : -1;
}
function extend(bt, api, i) {
  const R = bt.rune,
    ch = R.chain;
  if (i < 0) return;
  if (ch.length > 1 && i === ch[ch.length - 2]) {
    ch.pop();
    linkFeel(api, ch.length, true);
  } else if (canLink(R.B, ch, i)) {
    ch.push(i);
    linkFeel(api, ch.length, false);
  } else return;
  runeDraw(bt, api);
}
function bindDrag(bt, api) {
  const wrap = $('rnWrap');
  let dragging = false;
  const stop = commit => {
    if (!dragging) return;
    dragging = false;
    const R = bt.rune;
    if (commit && R.chain.length >= 2 && !bt.over) return resolve(bt, api);
    R.chain = [];
    runeDraw(bt, api);
  };
  wrap.addEventListener('pointerdown', e => {
    const R = bt.rune;
    if (bt.over || R.busy || bt.cls.phase !== 'pick') return;
    e.preventDefault();
    const i = cellAt(e.clientX, e.clientY);
    if (R.mode === 'swap' || R.mode === 'transmute') return tapPower(bt, api, i);
    dragging = true;
    R.chain = [];
    try {
      wrap.setPointerCapture(e.pointerId);
    } catch (err) {
      /* an old browser: the drag still works while the finger stays on the board */
    }
    extend(bt, api, i);
  });
  wrap.addEventListener('pointermove', e => dragging && extend(bt, api, cellAt(e.clientX, e.clientY)));
  wrap.addEventListener('pointerup', () => stop(true));
  wrap.addEventListener('pointercancel', () => stop(false));
}

// ---------- class powers ----------
// the power button: arm it, or cancel it. Whirl waits for the next chain; the other two wait for a tap.
export function runePower(bt, api) {
  const R = bt?.rune,
    c = bt?.cls;
  if (!R || bt.over || R.busy || c.phase !== 'pick') return;
  if (R.mode) {
    R.mode = '';
    R.sel = -1;
  } else if (canPower(c.c, c.pips)) R.mode = POWERS[c.c].id;
  runeDraw(bt, api);
}
function spend(bt, api) {
  const c = bt.cls;
  c.pips = Math.max(0, c.pips - POWERS[c.c].cost);
  bt.rune.mode = '';
  bt.rune.sel = -1;
  api.bars();
}
function tapPower(bt, api, i) {
  const R = bt.rune;
  if (i < 0) return;
  if (R.mode === 'swap') {
    if (R.sel < 0) {
      R.sel = i;
      buzz(8);
      return runeDraw(bt, api);
    }
    const a = R.sel;
    if (!swapCells(R.B, a, i)) {
      R.sel = -1;
      return runeDraw(bt, api);
    }
    spend(bt, api);
    api.tone(1040, 0.15, 0.09, 'triangle');
    buzz(15);
    return runeDraw(bt, api, new Set([a, i]));
  }
  const cells = transmute(R.B, i);
  if (!cells) return;
  spend(bt, api);
  api.tone(800, 0.3, 0.09);
  buzz(15);
  runeDraw(bt, api, new Set(cells));
}

// ---------- a turn ----------
// Her chain is down: it hits, the board clears and refills, then every monster still standing answers (the
// chain's grade is her block against a big hit), marks count down, and the tougher monsters spoil the board.
function resolve(bt, api) {
  const R = bt.rune,
    c = bt.cls,
    chain = R.chain;
  if (!validChain(R.B, chain)) {
    R.chain = [];
    return runeDraw(bt, api);
  }
  const tok = bt,
    ok = () => bt === tok && !tok.over && api.live() === tok,
    n = chain.length,
    g = gradeOf(n),
    whirl = R.mode === 'whirl',
    last = chain[n - 1];
  if (!(bt.foes[c.tgt]?.hp > 0)) c.tgt = bt.foes.findIndex(f => f.hp > 0);
  const kind = chainKind(R.B, chain) || strongAgainst(api.foeEl(bt.foes[c.tgt]));
  const hits = whirl ? bt.foes.map((f, i) => i).filter(i => bt.foes[i].hp > 0) : [c.tgt];
  R.busy = true;
  c.phase = 'hit';
  R.turns++;
  if (g === CRIT) R.crits++;
  bt.res = [...(bt.res || []), g > GLANCE];
  if (whirl) c.pips = Math.max(0, c.pips - POWERS.knight.cost);
  else c.pips = Math.min(PIP_MAX, c.pips + focusGain(g));
  R.mode = '';
  const dealt = hits.map(i => {
    const f = bt.foes[i],
      d = Math.min(f.hp, hitFor(bt, api, f, kind, n));
    f.hp -= d;
    return [i, d];
  });
  const total = dealt.reduce((s, x) => s + x[1], 0);
  const res = clearChain(R.B, chain);
  R.chain = [];
  const mu = isDull(kind, c.lv)
    ? 0
    : ELEMENTS[kind]?.beats === api.foeEl(bt.foes[hits[0]])
      ? 1
      : kind === api.foeEl(bt.foes[hits[0]])
        ? -1
        : 0;
  $('rnSay').innerHTML =
    `<b class="g${g}">${GRADE[g]}${g === CRIT ? '!' : ''} ${whirl ? `Whirl for ${total}` : `${total} damage`}</b><span>${
      !whirl && mu > 0
        ? 'Strong element.'
        : !whirl && mu < 0
          ? 'It shrugs it off.'
          : g === GLANCE
            ? 'Three or more runes hit much harder.'
            : ''
    }</span>`;
  $('rnWrap')
    .querySelectorAll('polyline')
    .forEach(p => p.setAttribute('points', ''));
  // her hit
  bolt(last, api.foeId(hits[0]), kind, () => {
    if (!ok()) return;
    dealt.forEach(([i, d], k) => {
      api.pop(api.foeId(i), `${g === CRIT ? 'CRIT ' : ''}−${d}`, g === CRIT || mu > 0 ? 'crit' : '');
      if (ELEMENTS[kind]) api.fx('fx_' + kind, api.foeId(i), { delay: k * 80 });
    });
    api.bars();
    if (g === CRIT) {
      shake(2);
      flash('gold');
      api.tone(220, 0.4, 0.14, 'sawtooth');
      api.tone(1760, 0.3, 0.07);
      buzz([40, 30, 80]);
    } else if (g === SOLID) {
      shake(1);
      api.tone(320, 0.18, 0.09, 'square');
      buzz(25);
    } else {
      api.tone(440, 0.1, 0.05, 'square');
      buzz(12);
    }
  });
  runeDraw(bt, api, res.fresh);
  const live = bt.foes.filter(f => f.hp > 0);
  if (!live.length) return setTimeout(() => ok() && api.win(), calm() ? 200 : 750);
  // their answer
  const big = windsUp(++c.turn),
    lead = live[0],
    leadAtk = rankAtk(api.foeAtk(lead), R.rank[bt.foes.indexOf(lead)]);
  setTimeout(
    () => {
      if (!ok()) return;
      c.phase = 'foes';
      let hurt = false;
      live.forEach((f, k) => {
        const atk = rankAtk(api.foeAtk(f), R.rank[bt.foes.indexOf(f)]);
        const before = bt.hp;
        api.take(runeMonsterHit(atk, c.c, big && k === 0, g), f);
        hurt = hurt || bt.hp < before;
      });
      // shock runes she chained sting, and hexes left too long burst
      const t = tickMarks(R.B);
      const extra = res.shocks * shockDamage(leadAtk) + t.burst.length * hexDamage(leadAtk);
      if (extra > 0) {
        const before = bt.hp;
        api.take(extra, lead);
        hurt = hurt || bt.hp < before;
      }
      if (hurt) {
        shake(3);
        flash('red');
        api.tone(180, 0.25, 0.12, 'sawtooth');
        buzz(big ? [60, 40, 60] : 35);
      }
      // the tougher monsters spoil the board
      const spoiled = new Set(t.changed);
      const used = [];
      live.forEach(f => {
        const el = api.foeEl(f),
          a = abilityDue(R.rank[bt.foes.indexOf(f)], el, R.turns);
        if (!a) return;
        castAbility(R.B, a, el).forEach(i => spoiled.add(i));
        used.push(`The ${api.monName(f)} uses ${ABILITY[a].n}!`);
      });
      const dealtAgain = reshuffleIfStuck(R.B);
      api.bars();
      if (bt.hp <= 0) return api.lose();
      api.save();
      setTimeout(
        () => {
          if (!ok()) return;
          R.busy = false;
          c.phase = 'pick';
          if (!(bt.foes[c.tgt]?.hp > 0)) c.tgt = bt.foes.findIndex(f => f.hp > 0);
          runeDraw(bt, api, dealtAgain ? new Set(R.B.g.keys()) : spoiled);
          const note = [
            res.shocks ? 'The charged runes sting.' : '',
            t.burst.length ? 'A hex bursts!' : '',
            ...used,
            dealtAgain ? 'The runes are dealt again.' : '',
          ]
            .filter(Boolean)
            .join(' ');
          if (note) $('rnSay').innerHTML = `<b class="g0">Their turn</b><span>${esc(note)}</span>`;
          if (used.length) api.tone(280, 0.3, 0.06, 'sawtooth');
          api.bars();
          api.assist();
        },
        calm() ? 100 : 420,
      );
    },
    calm() ? 200 : 620,
  );
}
// her turn starts (the first one, or after the monsters'): the board is ready for a chain
export function runeTurn(bt, api) {
  const R = bt?.rune;
  if (!R || bt.over) return;
  R.busy = false;
  runeDraw(bt, api);
}
