// Home Quests: Cloudclimb Tower's own page (docs/plans/40-tower.md, switch `tower`, needs `classes`).
// The tower card on the Battle screen opens it. The whole tower is drawn from the ground to the stars, one row a
// floor: the same stone section stacked a hundred times against the sky, with the floor numbers on a runner
// beside it (lit as far as she has climbed, bigger on the Guardian floors), her hero at the floor she climbs
// next, and floors far above in mist. Tapping a floor shows who waits there, what its chest holds and
// the button to fight. The fight itself is combat.js's (any [data-tower] button starts one); the rules are
// tower-rules.js.
import { $, esc } from './util.js';
import { addView, flag, gameDay, loaded, onRender, profile, settings, state } from './core.js';
import {
  CLASSES,
  ELEMENTS,
  MONSTER_ELEMENT,
  MONSTER_PART,
  armourMul,
  strongAgainst,
  weaponMul,
} from './class-rules.js';
import { wornPieces } from './gear-rules.js';
import { myClass, myClassLv } from './combat.js';
import { myLevel } from './travel.js';
import {
  LEVEL_FLOORS,
  TOWER_NAME,
  TOWER_TOP,
  TROPHY,
  TROPHY_FLOOR,
  chestGold,
  chestLoot,
  chestParts,
  chestRecipeTier,
  chestTrophies,
  floorFoes,
  floorLock,
  floorLv,
  isGuardian,
  towerSecArt,
  nextFloor,
  paidLeft,
  towerBest,
  towerSet,
} from './tower-rules.js';

export const towerPageOn = () => !!loaded && flag('tower') && flag('classes') && !!state.map;
// the ten parts of the tower, ten floors each, from the ground up
export const ZONES = [
  'Meadow Gate',
  'Lantern Halls',
  'Windy Stairs',
  'Bell Loft',
  'Cloud Bridge',
  'Thunder Gallery',
  'Sunset Terrace',
  'Moonlit Spire',
  'Star Walk',
  'The Crown',
];
export const zoneOf = n => Math.max(0, Math.min(ZONES.length - 1, Math.floor((n - 1) / 10)));
// floors more than this far above the next one are hidden in mist: who waits there is a surprise
export const SEE_AHEAD = 5;
export const inMist = (n, best) => n > Math.min(TOWER_TOP, best + 1) + SEE_AHEAD;

let view,
  sel = 0, // the floor whose card is open; 0 = follow the floor she climbs next
  seenBest = -1,
  wasOpen = false;

const cap = () => towerSet(settings, 'towerDaily');
const elIc = (k, px = 18) => `<img class="pix elic" src="art/icons/el_${k}.png" alt="" width="${px}" height="${px}">`;
const GUARD_IMG = '<img class="pix" src="art/icons/tower_guard.png" alt="" width="20" height="20">';
const mon = (id, px, cls = '') =>
  `<img class="pix ${cls}" src="art/mon/${id}.png" alt="" width="${px}" height="${px}" loading="lazy">`;

// One floor of the tower: one stone section, stacked on the one below. The floor's number stands beside it on a
// runner that links every number, lit as far as she has climbed. Every fifth floor (a Guardian's) has a bigger
// number on a gold plate, and every tenth a banner with its part's name.
function floorRow(n, best, next) {
  const guard = isGuardian(n),
    ten = n % 10 === 0,
    done = n <= best,
    here = n === next,
    mist = inMist(n, best);
  const label = `Floor ${n}${guard ? ', a Guardian floor' : ''}${done ? ', cleared' : here ? ', your next floor' : mist ? ', hidden in mist' : ''}`;
  const on = n === selFloor(best, next);
  return `<li class="twrow z${zoneOf(n)}${guard ? ' guard' : ` v${n % 3}`}${ten ? ' ten' : ''}${done ? ' done' : ''}${here ? ' here' : ''}${mist ? ' mist' : ''}${on ? ' sel' : ''}" id="twf${n}">
 <button type="button" class="twblock" data-twsel="${n}" aria-label="${label}" aria-pressed="${on}">
  <span class="twleft"></span>
  <span class="twsec" aria-hidden="true"><img class="pix" src="${towerSecArt(n)}" alt="" width="128" height="76" loading="lazy">${guard ? `<span class="twcrest">${GUARD_IMG}</span>` : ''}</span>
  <span class="twrun" aria-hidden="true"><i></i></span>
  <span class="twnum">${guard ? GUARD_IMG : ''}<b>${n}</b>${ten ? `<em>${esc(ZONES[zoneOf(n)])}</em>` : ''}${done ? '<span class="twtick" aria-hidden="true">✓</span>' : ''}${here ? '<span class="twhere">You</span>' : ''}</span>
 </button>
</li>`;
}
const selFloor = (best, next) => (sel >= 1 && sel <= TOWER_TOP ? sel : next || best || 1);

// the open floor's card: who waits there, the chest, and the button
function detail(n, best, next) {
  const t = state.tower,
    day = gameDay(),
    foes = floorFoes(n),
    guard = isGuardian(n),
    done = n <= best,
    mist = inMist(n, best),
    lock = floorLock(n, t, day, cap()),
    left = paidLeft(t, day, cap()),
    cls = myClass(),
    lv = myClassLv(),
    flv = floorLv(n),
    lead = MONSTERS[foes[0].m];
  const rows = mist
    ? `<p class="sub">Mist hides this floor. Climb closer to see who waits here.</p>`
    : foes
        .map(f => {
          const M = MONSTERS[f.m],
            el = ELEMENTS[MONSTER_ELEMENT[f.m]],
            strong = ELEMENTS[strongAgainst(el.id)];
          return `<div class="twfoe">${mon(f.m, 48)}<div><b>${guard ? 'Guardian ' : ''}${esc(M.n)}</b><span>${elIc(el.id)}${el.n} · ${elIc(strong.id)}${strong.n} is strong against it</span><span>${f.max} health · hits for ${f.atk}</span></div></div>`;
        })
        .join('');
  const chest = [
    `${chestGold(n, towerSet(settings, 'towerGoldPct'))} gold`,
    mist ? 'loot' : `${chestLoot(n)} loot`,
    chestParts(n) && !mist ? `${chestParts(n)} ${MATS[MONSTER_PART[lead.id]]}` : '',
    chestTrophies(n) ? `${chestTrophies(n)} ${MATS[TROPHY]}` : '',
    chestRecipeTier(n) && flag('craft') ? 'a crafting recipe' : '',
  ].filter(Boolean);
  const chestLine = done
    ? `<p class="twchestline open">Chest opened. ${left ? 'Fighting it again pays a small reward.' : 'Fighting it again is practice for today.'}</p>`
    : `<p class="twchestline"><img class="pix" src="art/icons/${guard ? 'tower_chest_guard' : 'tower_chest'}.png" alt="" width="20" height="20">Chest: ${esc(chest.join(', '))}</p>`;
  const soft =
    flv > lv
      ? `<p class="sub">These monsters are level ${flv} and your ${esc(CLASSES[cls].n)} is level ${lv}, so your hits land softer.</p>`
      : '';
  const btn = lock
    ? `<p class="twlock">${/tomorrow/.test(lock) ? '<img class="pix" src="art/icons/tower_stairs.png" alt="" width="32" height="32">' : ''}${esc(lock)}.</p>`
    : `<button type="button" class="go" data-tower="${n}">${done ? 'Fight again' : n === next ? `Climb floor ${n}` : 'Fight'}</button>`;
  return `<div class="twdhead"><div><div class="twdzone">${esc(ZONES[zoneOf(n)])}</div><h3>Floor ${n}${guard ? ' <span class="badge tg"><img class="pix" src="art/icons/tower_guard.png" alt="" width="16" height="16">Guardian</span>' : ''}</h3></div><span class="badge">${done ? 'Cleared' : n === next ? 'Next' : 'Locked'}</span></div>
 <div class="twfoes">${rows}</div><p class="sub">Monsters of level ${flv}${foes.length > 1 && !mist ? `, ${foes.length} at once` : ''}.</p>${chestLine}${soft}${btn}`;
}

// the next floors with something special in their chests
function goals(best) {
  const out = [];
  const find = fn => {
    for (let n = best + 1; n <= TOWER_TOP; n++) if (fn(n)) return n;
    return 0;
  };
  const g = find(isGuardian),
    tr = find(n => chestTrophies(n) > 0),
    rc = flag('craft') ? find(n => chestRecipeTier(n) > 0) : 0;
  if (g) out.push([GUARD_IMG, `Next Guardian: floor ${g}`]);
  if (tr)
    out.push([
      '<img class="pix" src="art/icons/trophy.png" alt="" width="20" height="20">',
      `Next ${MATS[TROPHY]}: floor ${tr}`,
    ]);
  if (rc) out.push(['✎', `Next crafting recipe: floor ${rc}`]);
  return out.map(([i, t]) => `<li><span aria-hidden="true">${i}</span>${esc(t)}</li>`).join('');
}

function draw() {
  const on = towerPageOn();
  document.querySelectorAll('#nav a[href="#tower"]').forEach(a => (a.hidden = true)); // opened from its card, never a tab
  if (!on) {
    if (view.innerHTML) view.innerHTML = '';
    wasOpen = false;
    return;
  }
  const t = state.tower,
    best = towerBest(t),
    next = nextFloor(t),
    left = paidLeft(t, gameDay(), cap());
  // a new floor cleared: follow her up
  if (best !== seenBest) {
    if (seenBest >= 0) sel = 0;
    seenBest = best;
  }
  const s = selFloor(best, next);
  const worn = wornPieces(state, ITEMS),
    gd = Math.round((weaponMul(worn.weapon?.r) - 1) * 100),
    gh = Math.round((armourMul(worn, myLevel()) - 1) * 100),
    cls = myClass();
  const floors = Array.from({ length: TOWER_TOP }, (_, i) => floorRow(TOWER_TOP - i, best, next)).join('');
  const keep = view.querySelector('.twscroll')?.scrollTop;
  view.innerHTML = `<div class="twpage">
 <div class="twtop"><a class="twback" href="#battlehub">‹ Battle</a><img class="pix twpic" src="art/kid/tower.png" alt="" width="56" height="56"><div><h2>${TOWER_NAME}</h2><p class="sub">${best ? `Floor ${best} of ${TOWER_TOP} cleared` : 'Unclimbed'} · ${!cap() ? 'practice only today' : left ? `${left} of ${cap()} rewards left today` : 'today’s rewards are won'}</p></div></div>
 <div class="twbar" role="img" aria-label="Floor ${best} of ${TOWER_TOP}"><i style="width:${(100 * best) / TOWER_TOP}%"></i><span style="left:${(100 * LEVEL_FLOORS) / TOWER_TOP}%"></span></div>
 <div class="twcols">
  <div class="twscroll" id="twScroll"><ol class="twr" reversed>
   <li class="twroof" aria-hidden="true"><span><img class="pix" src="art/tower/roof.png" alt="" width="160" height="144"></span></li>
   ${floors}
   <li class="twdoor" aria-hidden="true"><span><img class="pix" src="art/tower/base.png" alt="" width="160" height="72"></span></li>
  </ol></div>
  <div class="twside">
   <div class="card twdetail" id="twDetail"><div class="body">${detail(s, best, next)}</div></div>
   <div class="card twinfo"><div class="body">
    <p class="twme"><img class="pix" src="art/icons/class_${cls}.png" alt="" width="24" height="24"><b>${esc(CLASSES[cls].n)} level ${myClassLv()}</b></p>
    <p class="sub">Your gear: hits ${gd ? `+${gd}%` : 'as normal'}, health ${gh ? `+${gh}%` : 'as normal'}. A rarer weapon hits harder and rarer armour adds health.</p>
    <ul class="twgoals">${goals(best)}</ul>
    <p class="sub">${state.mats?.[TROPHY] ? `You hold ${state.mats[TROPHY]} ${esc(MATS[TROPHY])}${state.mats[TROPHY] === 1 ? '' : 's'}. ` : ''}Guardians from floor ${TROPHY_FLOOR} up hold the trophy that makes Rare armour Epic. Fights here are free and never pay Stars.</p>
   </div></div>
  </div>
 </div>
</div>`;
  const sc = $('twScroll');
  if (!sc) return;
  // keep her place while she looks about; on opening the page (or after a climb) bring her floor into view
  const open = document.body.dataset.view === 'tower';
  if (open && wasOpen && keep !== undefined && sel) sc.scrollTop = keep;
  else centre(s);
  wasOpen = open;
}
function centre(n) {
  const sc = $('twScroll'),
    row = $('twf' + n);
  if (!sc || !row) return;
  sc.scrollTop = row.offsetTop - sc.clientHeight / 2 + row.offsetHeight / 2;
}

export function init() {
  view = addView('tower', 'Tower');
  onRender(draw);
  window.addEventListener('hashchange', () => {
    if (location.hash !== '#tower') return (wasOpen = false);
    sel = 0;
    wasOpen = false;
    window.scrollTo(0, 0);
    requestAnimationFrame(() => centre(selFloor(towerBest(state.tower), nextFloor(state.tower))));
  });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-twsel]');
    if (!b || !towerPageOn()) return;
    sel = +b.dataset.twsel || 0;
    const best = towerBest(state.tower),
      next = nextFloor(state.tower);
    view.querySelectorAll('.twrow.sel').forEach(r => r.classList.remove('sel'));
    view.querySelectorAll('[data-twsel]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    b.closest('.twrow')?.classList.add('sel');
    const d = $('twDetail');
    if (d) d.querySelector('.body').innerHTML = detail(selFloor(best, next), best, next);
  });
}
