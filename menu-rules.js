// The menu's rules (docs/plans/74-one-menu.md, switch `onemenu`): every screen has one home. Pure: no DOM.
//
// A main tab with screens of its own shows them as a row of picture buttons at its top (menu.js); the family's
// screens and the grown-ups' tools are picture tiles in More. A new screen (addView) needs a line in ROWS or in
// MORE; until it has one, it lands with the grown-up tools (tests/plan74.test.js names the ones that are missing).

// main tab: [screen, label, picture under art/]
export const ROWS = {
  map: [
    ['map', 'Map', 'icons/compass.png'],
    ['battlehub', 'Battle', 'kid/qt-battle.png'],
    ['tower', 'Tower', 'icons/cloudclimb.png'],
  ],
  pets: [
    ['pets', 'Pets', 'icons/heart.png'],
    ['home', 'My home', 'icons/home.png'],
    ['plants', 'Plants', 'icons/watering_can.png'],
  ],
  character: [
    ['character', 'Hero', 'icons/shield.png'],
    ['professions', 'Skills', 'icons/lute.png'],
    ['log', 'Log', 'icons/scroll.png'],
    ['book', 'Story', 'kid/storybook.png'],
  ],
};
export const MORE = [
  [
    'Family',
    [
      ['family', 'Family', 'icons/mugs.png'],
      ['treasure', 'Treasure', 'icons/star.png'],
      ['recipes', 'Recipe book', 'kid/recipebook.png'],
    ],
  ],
  [
    'Grown-up tools',
    [
      ['boards', 'Quest boards', 'kid/board.png'],
      ['creator', 'Quest Creator', 'icons/feather.png'],
      ['print', 'Printables', 'icons/note.png'],
      ['admin', 'Admin', 'icons/gear.png'],
      ['help', 'How it works', 'icons/book.png'],
      ['lab', 'Test lab', 'icons/potion.png'],
      ['mapedit', 'Map editor', 'icons/route_flag.png'],
    ],
  ],
];
const OTHER_PIC = 'icons/pouch.png';

// the main tab a screen belongs to. Without pets there is no Pets tab, so the home and plants go with the hero.
export function tabOf(id, pets = true) {
  for (const [tab, row] of Object.entries(ROWS))
    if (row.some(x => x[0] === id)) return tab === 'pets' && !pets ? 'character' : tab;
  return id;
}
// the row of a main tab: only the screens that are open to this hero; a row of one is no row
export function rowOf(tab, { pets = true, can = () => true } = {}) {
  const row = [...(ROWS[tab] || []), ...(tab === 'character' && !pets ? ROWS.pets.slice(1) : [])].filter(x =>
    can(x[0]),
  );
  return row.length > 1 ? row : [];
}
// More's groups. links: [{id, label, n}] as the menu has them now (hidden ones left out); tabs: the ids in the bar.
export function moreGroups(links, tabs = []) {
  const left = new Map(links.filter(l => !tabs.includes(l.id) && !ROWS[tabOf(l.id)]).map(l => [l.id, l]));
  const out = MORE.map(([name, list]) => [
    name,
    list
      .filter(([id]) => left.has(id))
      .map(([id, label, pic]) => {
        const n = left.get(id).n || 0;
        left.delete(id);
        return { id, label, pic, n };
      }),
  ]);
  for (const l of left.values()) out[out.length - 1][1].push({ id: l.id, label: l.label, pic: OTHER_PIC, n: l.n || 0 });
  return out.filter(g => g[1].length);
}
// "Treasure (2)" in the menu: the name and the number waiting
export function linkCount(text) {
  const m = String(text || '').match(/^(.*?)\s*\((\d+)\)$/);
  return m ? { label: m[1], n: +m[2] } : { label: String(text || ''), n: 0 };
}

// The Me tab: which cards each tab shows (data-mepane). Five tabs with the switch on; Profile is the gear button.
export const ME_PANES = {
  off: { profile: ['levels', 'profile'] },
  on: { bars: ['bars', 'radar'], record: ['levels', 'life', 'rewards'] },
};
// the tab that holds a pane, for a tap that asks for one by its old name
export const meTabOf = (t, on) =>
  on ? { radar: 'bars', life: 'record', rewards: 'record', levels: 'record' }[t] || t : t === 'record' ? 'bars' : t;
export const mePanes = (t, on) => ME_PANES[on ? 'on' : 'off'][t] || [t];
