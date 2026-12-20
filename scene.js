// Home Quests: the scene behind the hero on every screen (the strip at the top, the Me tab, the Gear doll, the
// Family party). The picture follows where she is (her town, her region, the Cloudclimb Tower page) and, with
// the `livemap` switch on, the real hour lights it: warm at dawn and dusk, deep blue at night with a lantern
// glow around the hero. Rules: scene-rules.js.
import { $ } from './util.js';
import { flag, loaded, onRender, state } from './core.js';
import { phaseNow } from './livemap.js';
import { sceneArt, sceneLight } from './scene-rules.js';
import { towerBest } from './tower-rules.js';

const viewNow = () => document.body.dataset.view || location.hash.slice(1) || '';
// the picture for where the hero is right now
export function heroScene() {
  const m = state?.map || {},
    place = (typeof PLACE !== 'undefined' && m.at && PLACE[m.at]) || null;
  return sceneArt({
    place,
    onRoad: !!m.to,
    view: viewNow(),
    towerOn: flag('tower') && flag('classes'),
    towerFloor: towerBest(state?.tower),
    regions: typeof REGION !== 'undefined' ? REGION : null,
  });
}
// the light of the hour, or null by day and with `livemap` off
export function heroLight(indoor) {
  if (!flag('livemap')) return null;
  const L = sceneLight(phaseNow(), indoor);
  return L.phase === 'day' ? null : L;
}
const lightVars = L => (L ? `--tint:${L.tint};--glow:${L.glow}` : '');
// for a screen's own scene box: the inline style (picture) and the light layer to put first inside it
export const sceneStyle = (s = heroScene()) => `background-image:url(${s.src})`;
export const sceneLightHtml = (s = heroScene()) => {
  const L = heroLight(s.indoor);
  return L ? `<i class="scenelight" data-phase="${L.phase}" style="${lightVars(L)}" aria-hidden="true"></i>` : '';
};

// the strip at the top: only touched when something changed, so the picture doesn't flicker
let last = '';
export function paintScene() {
  const el = $('scene');
  if (!el || !loaded) return;
  const s = heroScene(),
    L = heroLight(s.indoor),
    key = s.src + '|' + (L ? L.tint + L.glow : '');
  if (key === last) return;
  last = key;
  el.style.backgroundImage = `url(${s.src})`;
  el.dataset.scene = s.kind;
  let lay = el.querySelector(':scope > .scenelight');
  if (!L) return lay?.remove();
  if (!lay) {
    lay = document.createElement('i');
    lay.className = 'scenelight';
    lay.setAttribute('aria-hidden', 'true');
    el.prepend(lay);
  }
  lay.dataset.phase = L.phase;
  lay.style.cssText = lightVars(L);
}

export function init() {
  onRender(paintScene);
  window.addEventListener('hashchange', () => requestAnimationFrame(paintScene));
  window.addEventListener('hq-sky', () => ((last = ''), paintScene()));
  // the hour moves on
  setInterval(paintScene, 5 * 60 * 1000);
}
