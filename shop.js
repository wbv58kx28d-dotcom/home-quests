// Towns and their shops. Gold: every quest pays 1 gold per GOLD_XP experience (Josh, Dec 14).
// Effects (fx): a profession id, 'all', 'boss' or 'party' = percent more XP; 'ap' = percent more Action Points;
// 'early' = flat XP for quests finished before 9 AM; 'rested' = the rested bonus applies today;
// 'wind' = 2× XP on the next v real-life quests today (Second Wind; the count is the windQuests setting, combat.js).
const GOLD_XP = 5;
const ARMOUR_TYPE = {
  jerkin: 'cloth',
  chain: 'metal',
  dragon: 'metal',
  boots: 'leather',
  wingboots: 'leather',
  cap: 'leather',
  hood: 'cloth',
  helm: 'metal',
  gloves: 'leather',
  mitts: 'cloth',
  gauntlets: 'metal',
};
// items that one shop sells when two shops list the same slot (SHOPS keys)
const SOLD_AT = { cap: 'outfit', hood: 'outfit', gloves: 'outfit', mitts: 'outfit', helm: 'smith', gauntlets: 'smith' };
function armourLook(id, slot) {
  return { type: ARMOUR_TYPE[id], look: `${ARMOUR_TYPE[id]}_${slot}` };
}
// The slots the shops and the Character tab show. The Armoury (gear.js) has all nine (GEAR_SLOTS in gear-rules.js);
// the old 'armor' slot is 'chest' since the gear model (G3a), and mergeState() moves old saves over.
const SLOTS = { weapon: 'Weapon', offhand: 'Shield', chest: 'Chest', trinket: 'Trinket', feet: 'Boots' };
// slots that only the Armoury brings (flag 'gearstats'): shops list them under `more`
const MORE_SLOTS = { head: 'Head', hands: 'Hands' };
// slots that only gathering brings (flag 'gather', economy G1): shops list them under `gather`. A pack holds `pack` units.
const GATHER_SLOTS = { pack: 'Pack' };
// [id, name, slot, icon, price, level, tier, fx]. Gear model (ECONOMY.md G3a): rarity r = tier - 1 (Normal,
// Uncommon, Rare) and item level = level. Armour also has a type (cloth, leather, metal) and a look id, unused
// until there is armour art for the hero.
const ITEMS = Object.fromEntries(
  [
    ['sword', 'Iron short sword', 'weapon', 'sword', 120, 1, 1, { iron: 5 }],
    ['longsword', 'Steel longsword', 'weapon', 'longsword', 420, 6, 2, { iron: 10 }],
    ['greatsword', 'Runed greatsword', 'weapon', 'greatsword', 1200, 12, 3, { iron: 15 }],
    ['shield', 'Oak round shield', 'offhand', 'shield', 90, 1, 1, { boss: 10 }],
    ['kite', 'Lion kite shield', 'offhand', 'kite', 360, 6, 2, { boss: 20 }],
    ['tower', 'Iron tower shield', 'offhand', 'tower', 1000, 12, 3, { boss: 30 }],
    ['jerkin', 'Padded jerkin', 'chest', 'jerkin', 100, 1, 1, { hearth: 5 }],
    ['chain', 'Chainmail shirt', 'chest', 'chain', 600, 8, 2, { all: 3 }],
    ['dragon', 'Dragonscale mail', 'chest', 'dragon', 2500, 18, 3, { all: 6 }],
    ['boots', 'Traveler’s boots', 'feet', 'boots', 80, 1, 1, { ap: 5 }],
    ['wingboots', 'Winged boots', 'feet', 'wingboots', 450, 8, 2, { ap: 10 }],
    ['ring', 'Blue-stone ring', 'trinket', 'ring', 100, 1, 1, { fellow: 8 }],
    ['pouch', 'Herb pouch', 'trinket', 'pouch', 100, 1, 1, { cook: 8 }],
    ['lute', 'Golden lute charm', 'trinket', 'lute', 300, 4, 2, { bard: 10 }],
    ['goggles', 'Tinker’s goggles', 'trinket', 'goggles', 300, 4, 2, { tink: 10 }],
    ['amulet', 'Hearthfire amulet', 'trinket', 'amulet', 1500, 12, 3, { all: 5 }],
    // head and hands (G3a): sold only while the Armoury is on (flag 'gearstats'; SHOPS' more slots)
    ['cap', 'Leather cap', 'head', 'cap', 60, 1, 1, { hearth: 4 }],
    ['hood', 'Scholar’s hood', 'head', 'hood', 70, 1, 1, { lore: 5 }],
    ['helm', 'Iron helm', 'head', 'helm', 380, 6, 2, { boss: 10 }],
    ['gloves', 'Work gloves', 'hands', 'gloves', 60, 1, 1, { tink: 5 }],
    ['mitts', 'Kitchen mitts', 'hands', 'mitts', 70, 1, 1, { cook: 5 }],
    ['gauntlets', 'Iron gauntlets', 'hands', 'gauntlets', 400, 6, 2, { iron: 10 }],
    // packs (G1): sold only while gathering is on (flag 'gather'; SHOPS' gather slots)
    ['trailpack', 'Trail pack', 'pack', 'trailpack', 150, 1, 1, {}],
    ['explorerpack', 'Explorer’s pack', 'pack', 'explorerpack', 600, 6, 2, {}],
  ].map(([id, n, slot, ic, price, lv, tier, fx]) => [
    id,
    {
      id,
      n,
      slot,
      ic,
      price,
      lv,
      tier,
      fx,
      r: tier - 1,
      ...(ARMOUR_TYPE[id] ? armourLook(id, slot) : {}),
      ...(SOLD_AT[id] ? { at: SOLD_AT[id] } : {}),
    },
  ]),
);
ITEMS.trailpack.pack = 30;
ITEMS.explorerpack.pack = 45;
// spells: learn once, then cast one a day; it lasts until the daily reset
const SPELLS = Object.fromEntries(
  [
    ['hearthfire', 'Hearthfire', 'flame', 150, 1, 1, { hearth: 15 }],
    ['kindle', 'Kindle', 'pot', 150, 1, 1, { cook: 15 }],
    ['quickstep', 'Quickstep', 'feather', 150, 1, 1, { ap: 20 }],
    ['muse', 'Muse', 'note', 300, 4, 2, { bard: 15 }],
    ['clockwork', 'Clockwork Mind', 'gear', 300, 4, 2, { tink: 15 }],
    ['lamp', 'Scholar’s Lamp', 'lamp', 300, 4, 2, { lore: 15 }],
    ['kinship', 'Kinship', 'heart', 500, 8, 2, { party: 25 }],
    ['wind', 'Second Wind', 'wind', 800, 12, 3, { wind: 3 }], // balance pass: was { rested: 1 }
  ].map(([id, n, ic, price, lv, tier, fx]) => [id, { id, n, ic, price, lv, tier, fx }]),
);
// perks: permanent, learned at the Trainer's Hall
const PERKS = Object.fromEntries(
  [
    ['early', 'Early Riser', 'sun', 200, 1, 1, { early: 15 }],
    ['company', 'Good Company', 'mugs', 250, 1, 1, { party: 10 }],
    ['pathfinder', 'Pathfinder', 'compass', 200, 1, 1, { ap: 5 }],
    ['bookworm', 'Bookworm', 'book', 400, 4, 2, { lore: 10 }],
    ['ironwill', 'Iron Will', 'fist', 400, 6, 2, { boss: 15 }],
    ['veteran', 'Veteran', 'laurel', 1500, 12, 3, { all: 5 }],
  ].map(([id, n, ic, price, lv, tier, fx]) => [id, { id, n, ic, price, lv, tier, fx }]),
);
const SHOPS = {
  smith: {
    n: 'Blacksmith',
    sub: 'Weapons, shields and armor',
    ic: 'sword',
    scene: 'smithy',
    kind: 'items',
    slots: ['weapon', 'offhand', 'chest'],
    more: ['head', 'hands'],
  },
  outfit: {
    n: 'Outfitter',
    sub: 'Trinkets, boots and looks',
    ic: 'hat',
    scene: 'outfit',
    kind: 'items',
    slots: ['trinket', 'feet'],
    more: ['head', 'hands'],
    gather: ['pack'],
    looks: true,
  },
  mage: { n: 'Mage Tower', sub: 'Learn spells', ic: 'scroll', scene: 'mage', kind: 'spells' },
  trainer: { n: 'Trainer’s Hall', sub: 'Perks and rank training', ic: 'book', scene: 'trainer', kind: 'perks' },
  // pets (stream I, P3): pets.js draws the sheet through shopExtra('stable'); the sign shows only while flag('pets') is on
  stable: { n: 'Stable', sub: 'Your pets: swap, colours', ic: 'heart', scene: 'stable', kind: 'stable', flag: 'pets' },
};
// each town: its scene, tier (it sells everything up to that tier) and shopkeepers
const TOWNS = {
  hearth: {
    tier: 1,
    keep: {
      smith: 'Brannoc’s Forge',
      outfit: 'Wren’s Wardrobe',
      mage: 'Madame Vey',
      trainer: 'Master Odile',
      stable: 'Hollyhock Stables',
    },
  },
  moss: {
    tier: 1,
    keep: {
      smith: 'Rootfire Smithy',
      outfit: 'Lanternleaf Outfitters',
      mage: 'The Glowcap',
      trainer: 'Warden Ash',
      stable: 'The Fernlight Roost',
    },
  },
  brine: {
    tier: 2,
    keep: {
      smith: 'Anchor & Anvil',
      outfit: 'Saltwind Tailor',
      mage: 'Tidecaller Nessa',
      trainer: 'Captain Hale',
      stable: 'Driftwood Stables',
    },
  },
  cross: {
    tier: 2,
    keep: {
      smith: 'Kingsroad Armory',
      outfit: 'The Market Loom',
      mage: 'Archmage Corvin',
      trainer: 'Guildmaster Pell',
      stable: 'The King’s Mews',
    },
  },
  anvil: {
    tier: 3,
    keep: {
      smith: 'The Great Forge',
      outfit: 'Gearwright Goods',
      mage: 'Runesmith Durn',
      trainer: 'Thane Brega',
      stable: 'Stonehoof Stables',
    },
  },
  cinder: {
    tier: 3,
    keep: {
      smith: 'Obsidian Arms',
      outfit: 'Emberweave',
      mage: 'The Ashen Sage',
      trainer: 'Marshal Kael',
      stable: 'The Cinder Roost',
    },
  },
};
// towns added in the Map editor: shop tier from the region's level (or the place's own tier), and a borrowed scene until they get their own art
PLACES.filter(p => p.k === 'town' && !TOWNS[p.id]).forEach(p => {
  const lv = (REGIONS.find(r => r.id === p.r) || { lv: 1 }).lv;
  TOWNS[p.id] = {
    tier: +p.tier || (lv >= 12 ? 3 : lv >= 6 ? 2 : 1),
    scene: p.scene || 'hearth',
    keep: {
      smith: `${p.n} Smithy`,
      outfit: `${p.n} Outfitters`,
      mage: `${p.n} Mage Tower`,
      trainer: `${p.n} Training Hall`,
      stable: `${p.n} Stables`,
    },
  };
});
const LOOK_PRICE = 25; // gold per unlock level, to buy a look option early at the Outfitter
const FX_NAMES = {
  iron: 'Iron Path',
  hearth: 'Hearthkeeping',
  cook: 'Cooking',
  bard: 'Bardcraft',
  tink: 'Tinkering',
  lore: 'Lore',
  fellow: 'Fellowship',
};
function fxText(fx) {
  return Object.entries(fx)
    .map(([k, v]) =>
      k === 'all'
        ? `+${v}% XP on everything`
        : k === 'boss'
          ? `+${v}% boss and rank-trial XP`
          : k === 'party'
            ? `+${v}% XP on party quests`
            : k === 'ap'
              ? `+${v}% Action Points`
              : k === 'early'
                ? `+${v} XP for quests done before 9 AM`
                : k === 'rested'
                  ? 'Rested 2× XP for the rest of today'
                  : k === 'wind'
                    ? `2× XP on your next ${v} quests today`
                    : `+${v}% ${FX_NAMES[k] || k} XP`,
    )
    .join(' · ');
}
