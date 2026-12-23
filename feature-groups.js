// Feature switch groups for Admin > Features and the Test lab's "Features in this tab".
// Each group folds open and has one tick box that turns its whole group on or off.
// A new feature(name, label) call that isn't listed here lands in "Other" until it is added to a group.
// Pure data and HTML strings, no DOM: tests/feature-groups.test.js checks it.

export const FEATURE_GROUPS = [
  {
    key: 'setup',
    label: 'Setup and speed',
    flags: [
      'fastdraw',
      'offline',
      'installable',
      'levels',
      'purse',
      'onemenu',
      'herostart',
      'tour',
      'kid',
      'kidsplit',
      'dofirst',
      'pace',
      'starsize',
      'starcap',
    ],
  },
  {
    key: 'quests',
    label: 'Quests, chores and routines',
    flags: [
      'questedit',
      'questkit',
      'chorelib',
      'builds',
      'questboards',
      'questtypes',
      'lean',
      'questtabs',
      'templates',
      'nextquest',
      'dailyoff',
      'routines',
      'boardticks',
      'goodday',
      'houseboard',
      'together',
      'questpal',
      'playtime',
      'chmon',
    ],
  },
  {
    key: 'learning',
    label: 'Reading, lessons and practice',
    flags: ['readtime', 'library', 'lessons', 'wordlists', 'songbook'],
  },
  {
    key: 'treasure',
    label: 'Treasure and rewards',
    flags: [
      'recap',
      'cheer',
      'chest3d',
      'wishes',
      'kidgoals',
      'levelgifts',
      'repeatprice',
      'growntreasure',
      'grownrewards',
    ],
  },
  {
    key: 'family',
    label: 'Family',
    flags: [
      'thanks',
      'reactions',
      'weeksum',
      'lifestats',
      'rewards',
      'storybook',
      'activedays',
      'printables',
      'cards',
      'raid',
      'pot',
    ],
  },
  {
    key: 'cooking',
    label: 'Recipe book',
    flags: ['recipes', 'shoplist', 'cookmode', 'kitchenhelp'],
  },
  {
    key: 'world',
    label: 'Story and map',
    flags: ['story', 'paths', 'places', 'routes', 'placefog', 'ferry', 'needs', 'livemap', 'map3d', 'seasons'],
  },
  {
    key: 'battles',
    label: 'Battles and pets',
    flags: ['classes', 'battlehub', 'scenedepth', 'tower', 'runes', 'ranks', 'firstweapon', 'bestiary', 'pets'],
  },
  {
    key: 'gear',
    label: 'Gear, crafting and home',
    flags: [
      'gearstats',
      'sets',
      'legendary',
      'gather',
      'tools',
      'craft',
      'gems',
      'shopsigns',
      'villages',
      'matuse',
      'stylist',
      'home',
      'nursery',
    ],
  },
];

// features: [{name, label}] as feature() registered them. Returns the groups that have at least one
// registered feature, in FEATURE_GROUPS order (features in the order listed there), then "Other".
export function groupFeatures(features) {
  const by = new Map(features.map(f => [f.name, f]));
  const used = new Set();
  const out = [];
  for (const g of FEATURE_GROUPS) {
    const items = g.flags.filter(n => by.has(n) && !used.has(n)).map(n => by.get(n));
    items.forEach(f => used.add(f.name));
    if (items.length) out.push({ key: g.key, label: g.label, items });
  }
  const rest = features.filter(f => !used.has(f.name));
  if (rest.length) out.push({ key: 'other', label: 'Other', items: rest });
  return out;
}

// HTML for the grouped switches. isOn(name) says whether a feature is on; open is a Set of group keys
// that are folded open; disabled greys every box (the lab outside test mode). esc escapes text.
export function featureGroupsHtml(features, { isOn, open, disabled = false, esc }) {
  const dis = disabled ? 'disabled' : '';
  return groupFeatures(features)
    .map(g => {
      const on = g.items.filter(f => isOn(f.name)).length;
      const all = on === g.items.length;
      const some = on > 0 && !all;
      return (
        `<details class="fgroup" data-fgkey="${esc(g.key)}" ${open.has(g.key) ? 'open' : ''}>` +
        `<summary><input type="checkbox" class="fgall" data-fgroup="${esc(g.key)}" aria-label="Turn all of ${esc(g.label)} on or off" ${all ? 'checked' : ''} ${some ? 'data-some="1"' : ''} ${dis}>` +
        `<span class="fgname">${esc(g.label)}</span><span class="fgcount">${on} of ${g.items.length} on</span></summary>` +
        `<div class="fgbody">` +
        g.items
          .map(
            f =>
              `<label class="check"><input type="checkbox" data-flag="${esc(f.name)}" ${isOn(f.name) ? 'checked' : ''} ${dis}> ${esc(f.label)}</label>`,
          )
          .join('') +
        `</div></details>`
      );
    })
    .join('');
}

// the feature names in one group, as drawn (so "other" works too)
export const groupFlagNames = (features, key) =>
  (groupFeatures(features).find(g => g.key === key)?.items || []).map(f => f.name);

// after drawing: half-on groups show a dash in their tick box (indeterminate has no HTML attribute)
export function markHalfOn(box) {
  box.querySelectorAll('input[data-fgroup]').forEach(i => (i.indeterminate = i.dataset.some === '1'));
}

// keep fold state across redraws: call once per box id with the Set passed to featureGroupsHtml
export function trackOpen(boxSelector, open) {
  document.addEventListener(
    'toggle',
    e => {
      const d = e.target;
      if (!d.matches?.('details.fgroup') || !d.closest(boxSelector)) return;
      if (d.open) open.add(d.dataset.fgkey);
      else open.delete(d.dataset.fgkey);
    },
    true,
  );
}
