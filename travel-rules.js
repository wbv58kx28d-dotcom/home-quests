// Travel maths (stream D). Pure: no DOM, no Firebase, no globals.
import { meets } from './req-rules.js';

// The level a place needs: its own (map review M1, set in the Map editor) or its region's, whichever is higher.
export const placeLv = (place, regionLv) => Math.max(+regionLv || 1, +(place && place.lv) || 0);

// Can this hero go there? Today only the level counts; G4 adds place req (stats) through the same meets().
export const enterCheck = (hero, place, regionLv) => meets(hero, { lv: placeLv(place, regionLv) });
