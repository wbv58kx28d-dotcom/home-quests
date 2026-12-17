// Home Quests: story quest rules (roadmap 3.2, docs/plans/15-story-quests.md). Pure: no DOM, no Firebase.
// One short tale per region, five steps that alternate the map and real life, ending at the region's landmark.
// She follows one story at a time. The save is state.map.story = {cur, at: {region: [step, count]}, done: [regions]}.

export const STORY_DEFAULTS = { storyXp: 120, storyGold: 25 };

// Real-life quests and fights a step asks for, by the region's place in the map's order (the map grows harder).
const NEED = [
  [3, 2],
  [3, 2],
  [4, 3],
  [4, 3],
  [4, 3],
  [5, 3],
  [5, 3],
];

// The words. {town} {mark} {camp} {skill} are filled in from the map. Step lines are written to be read aloud.
// steps: [kind, line]. kind: go (reach the region's town), real, fight, mark (the landmark).
export const STORIES = {
  vale: {
    n: 'The Mill That Stopped',
    intro: 'The great wheel at {mark} has stopped turning, and nobody in {town} knows why.',
    steps: [
      ['go', 'Go to {town} and ask what happened.'],
      ['real', 'The miller needs helping hands. Finish real-life quests to lend yours.'],
      ['fight', 'Something is scaring travelers on the valley roads. Win fights in the Vale.'],
      ['real', 'The wheel needs a new pin. Finish real-life quests while the smith makes it.'],
      ['mark', 'Carry the pin to {mark} and set the wheel turning.'],
    ],
    end: 'The wheel groans, shudders and turns. Water sings over the paddles, and all of {town} cheers your name.',
  },
  wood: {
    n: 'The Light in the Well',
    intro: 'The silver pool at {mark} has gone dark, and the lanterns of {town} are fading with it.',
    steps: [
      ['go', 'Climb the rope bridges to {town}.'],
      ['real', 'The lantern keepers trade light for learning. Finish real-life quests.'],
      ['fight', 'Shadows have crept in under the trees. Win fights in Whisperwood.'],
      ['real', 'The old songs say how to wake the well. Finish real-life quests to learn them.'],
      ['mark', 'Bring what you learned to {mark}.'],
    ],
    end: 'One star falls into the pool, then a hundred. The well glows silver again, and every lantern in the wood wakes up.',
  },
  coast: {
    n: 'The Lamp That Went Dark',
    intro: 'The lamp at {mark} has gone out, and the fishing boats of {town} dare not sail at night.',
    steps: [
      ['go', 'Follow the gulls down to {town}.'],
      ['real', 'The harbor cook feeds anyone who helps. Finish real-life quests.'],
      ['fight', 'Something keeps stealing the lamp oil. Win fights on the Saltreach Coast.'],
      ['real', 'The keeper needs a steady hand for the wick. Finish real-life quests to steady yours.'],
      ['mark', 'Cross to {mark} at low tide and light the lamp.'],
    ],
    end: 'The lamp catches. Its beam sweeps the water, and one by one the boats turn for home.',
  },
  plains: {
    n: 'The Song of the Stones',
    intro: 'On windy nights {mark} hum a tune, and lately the tune has gone wrong.',
    steps: [
      ['go', 'Take the road to {town}, where every road seems to lead.'],
      ['real', 'The market folk remember pieces of the song. Finish real-life quests to earn them.'],
      ['fight', 'Thieves are hiding in the tall wheat. Win fights in Goldmeadow.'],
      ['real', 'A song needs friends to sing it. Finish real-life quests.'],
      ['mark', 'Stand among {mark} and sing the tune back.'],
    ],
    end: 'The stones answer, deep and warm, and the wheat bows in rings all the way to the hills.',
  },
  crag: {
    n: 'The Tooth of the Mountain',
    intro: 'The forges of {town} are cooling. The miners say {mark} has started to rumble.',
    steps: [
      ['go', 'Climb the long road to {town}.'],
      ['real', 'The smiths respect people who make things. Finish real-life quests.'],
      ['fight', 'Rock-biters are gnawing the mine roads. Win fights in the Highlands.'],
      ['real', 'A climb like this needs strong legs and a clear head. Finish real-life quests.'],
      ['mark', 'Climb {mark} and find out what is rumbling.'],
    ],
    end: 'Under the peak sleeps a very old, very small dragon with a toothache. You help. The mountain goes quiet, and the forges roar.',
  },
  ash: {
    n: 'The Ember Below',
    intro: 'The ground near {mark} glows brighter every night, and {town} keeps one eye on it.',
    steps: [
      ['go', 'Cross the ash to {town}.'],
      ['real', 'The keep trains everyone who comes. Finish real-life quests to keep up.'],
      ['fight', 'Cinder-things are wandering out of the cracks. Win fights in the Ashen Wastes.'],
      ['real', 'Only a calm heart can walk near the fire. Finish real-life quests.'],
      ['mark', 'Walk to the edge of {mark}.'],
    ],
    end: 'Deep in the rift a great ember blinks like an eye, sees you are not afraid, and settles back to sleep.',
  },
  peaks: {
    n: 'The Road to the Sky',
    intro: 'Six stories told, and one road left: the one that climbs past the clouds to {mark}.',
    steps: [
      ['real', 'The gate opens for those who keep their promises. Finish real-life quests.'],
      ['fight', 'Frost-wings guard the high pass. Win fights in the Starfall Peaks.'],
      ['real', 'The last climb is the longest. Finish real-life quests.'],
      ['mark', 'Climb to {mark}.'],
    ],
    end: 'The gates swing wide. Everyone you helped is there: the miller, the lantern keepers, the lamp keeper, the smiths. The whole land can see your light from here.',
  },
};
// the last story: opens only when every other story on the map is done
export const FINALE = 'peaks';

const first = (places, r, k) => places.find(p => p.r === r && p.k === k) || null;

// The region's story with its places filled in: {id, n, intro, end, steps: [{k, n, at, t}]}, or null.
// regions and places are the map's lists (in order). on: which features are switched on ({places}).
// A go step with no town uses a camp; a step with nowhere to go is left out, so a story can always be finished.
export function storySteps(regionId, regions, places, on = {}) {
  const S = STORIES[regionId],
    ri = regions.findIndex(r => r.id === regionId);
  if (!S || ri < 0) return null;
  const town = first(places, regionId, 'town'),
    mark = first(places, regionId, 'mark'),
    camp = first(places, regionId, 'camp');
  const start = town || camp,
    goal = mark || (start === town ? camp : null) || town;
  const [nReal, nFight] = NEED[Math.min(ri, NEED.length - 1)];
  const fill = t =>
    t
      .replaceAll('{town}', (town || camp || mark || {}).n || 'town')
      .replaceAll('{mark}', (goal || {}).n || 'the landmark')
      .replaceAll('{camp}', (camp || town || {}).n || 'camp')
      .replaceAll('{skill}', regions[ri].bonus || '');
  const steps = [];
  for (const [k, t] of S.steps) {
    if (k === 'go') {
      if (start && start !== goal) steps.push({ k, n: 1, at: start.id, t: fill(t) });
    } else if (k === 'mark') {
      if (goal)
        steps.push({ k: on.places && goal.k !== 'town' ? 'act' : 'go', n: 1, at: goal.id, t: fill(t), last: true });
    } else steps.push({ k, n: k === 'real' ? nReal : nFight, t: fill(t) });
  }
  return { id: regionId, n: S.n, intro: fill(S.intro), end: fill(S.end), bonus: regions[ri].bonus, steps };
}

// a clean copy of the saved story record (tolerates none, or one from a build with other regions)
export function storyState(s) {
  const at = {};
  for (const [k, v] of Object.entries((s && s.at) || {}))
    if (STORIES[k] && Array.isArray(v)) at[k] = [Math.max(0, +v[0] || 0), Math.max(0, +v[1] || 0)];
  return {
    cur: s && STORIES[s.cur] ? s.cur : '',
    at,
    done: [...new Set(((s && s.done) || []).filter(k => STORIES[k]))],
  };
}

// 'done', 'open' or 'locked' for one region's story. lv: the hero's content level.
export function storyOpen(s, regionId, regions, lv) {
  const R = regions.find(r => r.id === regionId);
  if (!R || !STORIES[regionId]) return 'locked';
  if (s.done.includes(regionId)) return 'done';
  if ((+lv || 1) < (+R.lv || 1)) return 'locked';
  if (regionId === FINALE && regions.some(r => r.id !== FINALE && STORIES[r.id] && !s.done.includes(r.id)))
    return 'locked';
  return 'open';
}

// The story she follows: her own pick while it is open, else the first open one in the map's order ('' if none).
export function storyPick(s, regions, lv) {
  if (s.cur && storyOpen(s, s.cur, regions, lv) === 'open') return s.cur;
  const r = regions.find(x => storyOpen(s, x.id, regions, lv) === 'open');
  return r ? r.id : '';
}

// Something happened. story: storySteps() of the story she follows. ev:
//   {k: 'arrive', place}   she is at a place (also sent when the card is drawn, for a step she is already at)
//   {k: 'act', place}      a win at a place's activity
//   {k: 'fight', region}   a battle won
//   {k: 'real', prof}      a real-life quest finished (a quest in the region's skill counts 2)
// Changes s. Returns null when nothing moved, else {step: the step it counted for, next: the step now current
// (null at the end), stepDone, done}.
export function storyEvent(s, story, ev) {
  if (!story || s.done.includes(story.id)) return null;
  const pos = (s.at[story.id] ||= [0, 0]);
  const step = story.steps[pos[0]];
  if (!step) return null;
  let add = 0;
  if (step.k === 'go' && ev.k === 'arrive' && ev.place === step.at) add = 1;
  else if (step.k === 'act' && ev.k === 'act' && ev.place === step.at) add = 1;
  else if (step.k === 'fight' && ev.k === 'fight' && ev.region === story.id) add = 1;
  else if (step.k === 'real' && ev.k === 'real') add = ev.prof && ev.prof === story.bonus ? 2 : 1;
  if (!add) return null;
  pos[1] = Math.min(step.n, pos[1] + add);
  const stepDone = pos[1] >= step.n;
  if (stepDone) {
    pos[0]++;
    pos[1] = 0;
  }
  const done = pos[0] >= story.steps.length;
  if (done) {
    s.done.push(story.id);
    delete s.at[story.id];
    if (s.cur === story.id) s.cur = '';
  }
  return { step, next: done ? null : story.steps[pos[0]], stepDone, done };
}

// where she is in a story: {i: step index, n: count so far, step} (step null when the story is done)
export function storyPos(s, story) {
  if (!story) return null;
  if (s.done.includes(story.id)) return { i: story.steps.length, n: 0, step: null };
  const [i, n] = s.at[story.id] || [0, 0];
  const k = Math.min(i, story.steps.length - 1);
  return { i: k, n: k === i ? n : 0, step: story.steps[k] };
}

// A real-life quest, as opposed to a game reward that passes through award(): game rewards are paid quietly.
export const isRealQuest = ctx => !!ctx && (!ctx.quiet || !!ctx.real) && (!!ctx.prof || (+ctx.stars || 0) > 0);

// XP for finishing a story, cut by the battle XP share on the year curve, as other game XP is.
export function storyXp(settings, yearCurve) {
  const v = +settings?.storyXp >= 0 && settings.storyXp !== '' ? +settings.storyXp : STORY_DEFAULTS.storyXp;
  const pct = yearCurve ? Math.max(0, +settings?.battleXpPct >= 0 ? +settings.battleXpPct : 50) / 100 : 1;
  return Math.round(v * pct);
}
