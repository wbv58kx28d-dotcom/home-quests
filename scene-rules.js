// Pure rules for the hero scene behind the player on every screen (the strip at the top, the Me tab, the Gear
// doll, the Family party): which picture it shows and how the hour lights it. No DOM, no Firebase, no globals.
// scene.js draws it; tests/scene.test.js checks it.
//
// The picture follows where the hero is, most specific first:
//   1. the Cloudclimb Tower page: the tower hall of the floor she has reached (the same picture as its fights)
//   2. standing in a town that has its own picture: that town (art/town/<id>.png)
//   3. anywhere else, and on the road: the region's battle picture (art/battle/<region>.png)
// A landmark or camp with its own scene picture later only needs an entry in PLACE_ART.
import { towerBackdrop } from './tower-rules.js';

// towns with their own art/town picture (a town added in the Map editor without one shows its region)
export const TOWN_ART = ['hearth', 'moss', 'brine', 'cross', 'anvil', 'cinder'];
// places with their own hero-scene picture: id -> file under art/ (docs/ART-REQUESTS-SCENES.md, twelfth Pixel Lab pass).
// Checked before the town picture, so brine and cinder here show a street-level version with dry ground to stand on.
export const PLACE_ART = {
  mill: 'scene/mill.png',
  bramble: 'scene/bramble.png',
  moon: 'scene/moon.png',
  tide: 'scene/tide.png',
  stones: 'scene/stones.png',
  tooth: 'scene/tooth.png',
  rift: 'scene/rift.png',
  sky: 'scene/sky.png',
  gearlockpa: 'scene/gearlockpa.png',
  deepveinmi: 'scene/deepveinmi.png',
  stormwatch: 'scene/stormwatch.png',
  giantsstai: 'scene/giantsstai.png',
  cinderford: 'scene/cinderford.png',
  glasswalk: 'scene/glasswalk.png',
  ashfallcam: 'scene/ashfallcam.png',
  sleepingca: 'scene/sleepingca.png',
  frostgate: 'scene/frostgate.png',
  stargazers: 'scene/stargazers.png',
  gullwingsa: 'scene/gullwingsa.png',
  smugglersc: 'scene/smugglersc.png',
  windmillro: 'scene/windmillro.png',
  wayfarersr: 'scene/wayfarersr.png',
  brine: 'scene/brine.png',
  cinder: 'scene/cinder.png',
};
export const REGION_FALLBACK = 'vale';

// place: the PLACE entry she stands at (or null); onRoad: walking between places; view: the screen showing;
// towerFloor: the tower floor to show on the tower page (her best, at least 1); towerOn: the tower switch.
// Returns {src, kind, indoor}.
export function sceneArt({ place, onRoad = false, view = '', towerOn = false, towerFloor = 0, regions = null }) {
  if (towerOn && view === 'tower')
    return { src: `art/battle/${towerBackdrop(Math.max(1, towerFloor || 0))}.png`, kind: 'tower', indoor: true };
  if (place && !onRoad) {
    if (PLACE_ART[place.id]) return { src: `art/${PLACE_ART[place.id]}`, kind: 'place', indoor: false };
    if (place.k === 'town') {
      const t = TOWN_ART.includes(place.id) ? place.id : TOWN_ART.includes(place.scene) ? place.scene : '';
      if (t) return { src: `art/town/${t}.png`, kind: 'town', indoor: false };
    }
  }
  const r = place?.r && (!regions || regions[place.r]) ? place.r : REGION_FALLBACK;
  return { src: `art/battle/${r}.png`, kind: 'region', indoor: false };
}

// The light of the hour over the scene, from sky-rules dayPhase ({phase, dark 0..1, warm 0..1}).
// tint: a colour the picture is multiplied by (white = untouched). glow: how strong the warm lantern light
// around the hero is (0 by day, up to 1 at night), so she stays easy to see. Indoors (the tower hall) the
// torches keep it lighter: half the darkness, and the glow is the torches' warmth instead.
const DAY = [255, 255, 255],
  NIGHT = [84, 100, 166],
  DUSK = [255, 168, 118];
const mix = (a, b, t) => a.map((v, k) => Math.round(v + (b[k] - v) * t));
export function sceneLight(ph, indoor = false) {
  const dark = Math.max(0, Math.min(1, +ph?.dark || 0)) * (indoor ? 0.45 : 0.9),
    warm = Math.max(0, Math.min(1, +ph?.warm || 0));
  let c = mix(DAY, NIGHT, dark);
  if (warm) c = mix(c, DUSK, warm * 0.5);
  const glow = Math.round(Math.min(1, dark / 0.9) * 100) / 100;
  return { phase: ph?.phase || 'day', tint: `rgb(${c.join(',')})`, glow, rgb: c };
}
