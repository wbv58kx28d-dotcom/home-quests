// Home Quests: feed reactions (roadmap 2.7, docs/plans/17-bestiary-words-reactions.md). Pure.
// A feed line carries re: {heroId: 'cheer'}: one reaction per hero per line.
export const REACTIONS = [
  ['cheer', '🎉', 'Cheer'],
  ['strong', '💪', 'Strong'],
  ['heart', '❤️', 'Love it'],
];
const KINDS = REACTIONS.map(r => r[0]);

// What tapping `kind` does for hero `who` on a line: 'set', 'clear' (the same one again) or '' (not allowed:
// an unknown reaction, no hero, or the line is their own, alone or with others).
export function reactTap(line, who, kind) {
  if (!who || !KINDS.includes(kind) || !line || line.cid === who || line.with?.includes?.(who)) return '';
  return (line.re || {})[who] === kind ? 'clear' : 'set';
}
// For drawing: [{k, icon, label, n, who: [names], mine}]. names: heroId -> name; unknown heroes still count.
export function reactSummary(re, who, names = {}) {
  const map = re && typeof re === 'object' ? re : {};
  return REACTIONS.map(([k, icon, label]) => {
    const ids = Object.keys(map).filter(id => map[id] === k);
    return { k, icon, label, n: ids.length, who: ids.map(id => names[id]).filter(Boolean), mine: map[who] === k };
  });
}
