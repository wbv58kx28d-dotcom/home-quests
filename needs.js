// Home Quests: what places, gathering spots and monsters ask for (economy G4, docs/plans/63-requirements.md).
// Behind flag('needs'). The check is meets() in req-rules.js: the real-life stat only, gear never counts. This file
// reads the hero and draws what is missing and which real-life quests raise it. Real-life quests never ask for
// anything: nothing here is called by award() or the board.
import { feature, flag, isKid, labAct, labCard, settings, state } from './core.js';
import { showLv } from './rules.js';
import { esc } from './util.js';
import { STAT_KEYS, heroFrom, meets, needOrder, needWords, scaleReq } from './req-rules.js';
import { setting } from './combat-rules.js';
import { avgIlvl } from './gear-rules.js';

export const needsOn = () => flag('needs');
const profN = k => PROF[k]?.n || k;

// Does this hero have what `req` asks for? Always yes with the switch off or no req.
export function needCheck(req) {
  if (!needsOn() || !req) return { ok: true, met: [], missing: [] };
  return meets(heroFrom(state, { ilvl: avgIlvl(state, ITEMS) }), scaleReq(req, setting(settings, 'needPct')));
}
const amount = (e, k) => (e.k === 'lv' ? showLv(e[k]) : e[k]);

// In one line, for a toast: the need she is furthest from
export function needTxt(r) {
  const e = needOrder(r.missing)[0];
  if (!e) return '';
  const w = needWords(e, profN);
  return `Needs ${w.n} ${amount(e, 'need')}. You have ${amount(e, 'have')}. ${w.how}`;
}
// Shorter still, for a row: "needs Endurance 25"
export function needShort(r) {
  const e = needOrder(r.missing)[0];
  return e ? `needs ${needWords(e, profN).n} ${amount(e, 'need')}` : '';
}
// The "what you need" list: each need with its bar and how to raise it. A kid sees one need at a time.
export function needHtml(r) {
  const list = needOrder(r.missing);
  if (!list.length) return '';
  const kid = isKid();
  return `<div class="needs">${(kid ? list.slice(0, 1) : list)
    .map(e => {
      const w = needWords(e, profN),
        pic =
          e.k === 'st'
            ? `<img class="pix" src="art/icons/stat_${e.key.toLowerCase()}.png" alt="" width="32" height="32">`
            : '';
      return `<div class="need">${pic}<div><b>${esc(w.n)} ${amount(e, 'have')} of ${amount(e, 'need')}</b><div class="bar"><i style="width:${Math.min(100, (100 * e.have) / e.need)}%"></i></div><span class="sub">${esc(w.how)}</span></div></div>`;
    })
    .join('')}</div>`;
}

export function init() {
  feature('needs', 'Places, gathering spots and the toughest monsters ask for a real-life stat (plan 63)');
  labCard(
    'What places ask for',
    `<p class="sub">Set all six real-life stats at once to see a place, spot or monster open and close.</p>
    <div class="row"><button class="ghost" data-labact="needLow">Stats to 1</button><button class="ghost" data-labact="needHigh">Stats to 200</button></div>`,
  );
  const setAll = n => labDo =>
    labDo(() => STAT_KEYS.forEach(k => (state.statXP[k] = (n - 1) * 150)), `All real-life stats are ${n}`);
  labAct('needLow', setAll(1));
  labAct('needHigh', setAll(200));
}
