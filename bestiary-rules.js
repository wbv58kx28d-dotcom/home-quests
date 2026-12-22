// Home Quests: bestiary rules (docs/plans/17-bestiary-words-reactions.md). Pure: no DOM, no Firebase, no globals.
// state.bestiary is {monsterId: wins}.
const n0 = v => Math.max(0, Math.floor(+v || 0));

// one more win over this monster: a new map
export const countWin = (b, id) => (id ? { ...(b || {}), [id]: n0((b || {})[id]) + 1 } : { ...(b || {}) });

// a win over several at once (a hunted pack): each one counts, ids not in `monsters` are skipped
export const countWins = (b, ids, monsters) =>
  (ids || []).filter(id => monsters[id]).reduce((acc, id) => countWin(acc, id), { ...(b || {}) });

// how many kinds she has beaten, out of the kinds there are (ids no longer in the game don't count)
export const bestiaryFound = (b, monsters) => Object.keys(monsters).filter(id => n0((b || {})[id]) > 0).length;
export const bestiaryDone = (b, monsters) => {
  const ids = Object.keys(monsters);
  return ids.length > 0 && bestiaryFound(b, monsters) === ids.length;
};

// The book, region by region in map order: [{region, n, mons: [{id, n, wins, seen, weak}]}].
// monsters: {id: {id, n, r, weak}}; regions: [{id, n}]. An unseen monster keeps its name and weakness back.
export function bestiaryRows(b, monsters, regions) {
  return regions
    .map(R => ({
      region: R.id,
      n: R.n,
      mons: Object.values(monsters)
        .filter(M => M.r === R.id)
        .map(M => {
          const wins = n0((b || {})[M.id]);
          return { id: M.id, wins, seen: wins > 0, n: wins ? M.n : '???', weak: wins ? M.weak : '' };
        }),
    }))
    .filter(g => g.mons.length);
}

// the line under a beaten monster. With an element (class battles on): "Stone · weak to Leaf"; without:
// "weak to steps". An element nothing beats just names itself.
export const weakLine = ({ el = '', strong = '', weak = '' } = {}) =>
  el ? (strong ? `${el} · weak to ${strong}` : el) : weak ? `weak to ${weak}` : '';

// The family raid's bosses share the map under keys of their own ({raid_vale: 2}), which the regions' rows and the
// count of kinds never read. bosses: raid-rules.js BOSSES
export const bossKey = id => 'raid_' + id;
export const bossRows = (b, bosses) =>
  bosses.map(boss => {
    const wins = n0((b || {})[bossKey(boss.id)]);
    return { boss, wins, seen: wins > 0, n: wins ? boss.n : '???' };
  });
