// Home Quests: the kitchen helper's own reward (docs/plans/L3-recipe-helper.md). Behind flag('kitchenhelp').
// The cook picks a family hero in "Who joined you?". Once the Undo window has passed, a note for that hero goes
// into the `helps` collection. The next time that hero is played, its own game pays the note through award()
// and remembers it in state.helped, so no device ever writes another hero's save.
import {
  addDoc,
  collection,
  limit,
  orderBy,
  query,
} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
import { stateDefaults } from './rules.js';
import { dkey } from './util.js';
import {
  active,
  award,
  chars,
  feature,
  flag,
  fs,
  isKid,
  lab,
  later,
  listen,
  loaded,
  me,
  onLoadChar,
  onReady,
  others,
  profile,
  shift,
  stars,
  state,
  toast,
} from './core.js';
import { AP, earnAP } from './travel.js';
import { PAID_KEEP, heroesIn } from './together-rules.js';
import { helpNote, helpReward, helpStars, helpsDue } from './recipes-rules.js';

// also asked by recipes.js: with it on, a cook's helpers earn this reward, not the whole recipe's
export const kitchenOn = () => flag('kitchenhelp') && flag('recipes');
let notes = [];

// a line on the recipe page, so the cook knows picking a helper does something
export const helpLine = () =>
  kitchenOn() && others().length
    ? `<p class="sub"><img class="pix" src="art/kid/helper.png" alt="" width="16" height="16"> Cooking with someone? Pick them under "Who joined you?" and their hero earns a kitchen helper reward of its own.</p>`
    : '';

// Called by recipes.js when the cook finishes. `who` is the name picked in "Who joined you?".
export function sendHelp(r, who) {
  if (!kitchenOn() || lab || !who || !r) return;
  // "Someone else" is no hero to reward
  heroesIn(who, chars, active).forEach(to => sendTo(r, to));
}
function sendTo(r, to) {
  const who = chars[to].name;
  const note = helpNote(r, {
    from: active,
    by: profile.name,
    to,
    cookKid: isKid(),
    helperKid: !!chars[to].kid,
    ts: Date.now(),
  });
  // after the Undo window (Undo drops it)
  later(() =>
    addDoc(collection(fs, 'helps'), { ...note, uid: me.uid })
      .then(() => toast(`${who} has a kitchen helper reward waiting`))
      .catch(err => toast('Could not save the helper reward: ' + (err.code || 'error'))),
  );
}

// pay the notes the hero being played is owed
function pay() {
  if (!loaded || lab || !kitchenOn() || !active || !Array.isArray(state.helped)) return;
  const due = helpsDue(notes, { to: active, done: state.helped, now: Date.now() });
  for (const h of due) {
    state.helped = [...state.helped, h.id].slice(-PAID_KEEP); // marked first: award() saves and draws
    const rw = helpReward(h);
    const cook = chars[h.from];
    const msg = award({
      xp: rw.xp,
      prof: 'cook',
      diff: rw.diff,
      txt: `Kitchen helper: ${String(h.n || 'a family recipe').slice(0, 80)}`,
      stars: helpStars(stars('recipe-help'), { cookKid: !!cook?.kid, helperKid: isKid() }),
      quiet: true, // the toast below says it in its own words
      joined: dkey(new Date(h.ts - shift())), // the cook's quest already hit the family's raid boss
      real: true, // helping in the kitchen is real life: the pet's heart and a story's steps count it
    });
    toast(
      `You helped ${String(h.by || cook?.name || 'the cook').slice(0, 40)} cook ${String(h.n || 'dinner').slice(0, 80)}! ${msg}`,
    );
    earnAP(rw.min / AP.min(), 'quest', true);
  }
}

export function init() {
  stateDefaults({ helped: [] });
  feature('kitchenhelp', "Recipe book: the kitchen helper's hero earns its own reward");
  listen(
    'the kitchen helper notes',
    () => query(collection(fs, 'helps'), orderBy('ts', 'desc'), limit(50)),
    s => {
      notes = s.docs.map(d => ({ ...d.data(), id: d.id }));
      pay();
    },
  );
  // a hero was just loaded (sign-in, "Playing as"): its notes may have been waiting
  onLoadChar(() => setTimeout(pay, 0));
  onReady(pay);
}
