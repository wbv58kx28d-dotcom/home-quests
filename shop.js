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
// slots that only gathering brings (flag 'gather', economy G1): shops list them under `gather`.
const GATHER_SLOTS = { pack: 'Pack', tool: 'Tools' }; // tools: tools.js, only with flag 'tools' on
// [id, name, slot, icon, price, level, tier, fx]. Gear model (ECONOMY.md G3a): rarity r = tier - 1 (Normal,
// Uncommon, Rare) and item level = level. Armour also has a type (cloth, leather, metal) and a look id, unused
// until there is armour art for the hero.
const ITEMS = Object.fromEntries(
  [
    ['sword', 'Iron short sword', 'weapon', 'sword', 120, 1, 1, { iron: 5 }],
    ['longsword', 'Steel longsword', 'weapon', 'longsword', 420, 6, 2, { iron: 10 }],
    ['greatsword', 'Runed greatsword', 'weapon', 'greatsword', 1200, 12, 3, { iron: 15 }],
    // bows and staffs (class battles, switch `classes`): the weapon's type is the class
    ['bow', 'Ash short bow', 'weapon', 'bow', 120, 1, 1, { hearth: 5 }],
    ['longbow', 'Yew longbow', 'weapon', 'longbow', 420, 6, 2, { hearth: 10 }],
    ['starbow', 'Star-string bow', 'weapon', 'starbow', 1200, 12, 3, { hearth: 15 }],
    ['staff', 'Apprentice staff', 'weapon', 'staff', 120, 1, 1, { lore: 5 }],
    ['oakstaff', 'Carved oak staff', 'weapon', 'oakstaff', 420, 6, 2, { lore: 10 }],
    ['runestaff', 'Runed staff', 'weapon', 'runestaff', 1200, 12, 3, { lore: 15 }],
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
    // packs (G1): food and gear for the road, so more room in the AP pool (materials have no limit).
    // Sold only while gathering is on (flag 'gather'; SHOPS' gather slots)
    ['trailpack', 'Trail pack', 'pack', 'trailpack', 150, 1, 1, { apcap: 3 }],
    ['explorerpack', 'Explorer’s pack', 'pack', 'explorerpack', 600, 6, 2, { apcap: 6 }],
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
// spells: learn once, then cast one a day; it lasts until the daily reset
// sw: the switch an item needs to be sold, found or crafted. st: its own stat instead of the slot's
// (gear-rules.js SLOT_STAT): a bow gives Flexibility and a staff Mind where a sword gives Strength.
for (const [id, st] of [
  ['bow', 'FLX'],
  ['longbow', 'FLX'],
  ['starbow', 'FLX'],
  ['staff', 'INT'],
  ['oakstaff', 'INT'],
  ['runestaff', 'INT'],
])
  Object.assign(ITEMS[id], { sw: 'classes', st: [st] });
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
    gather: ['pack', 'tool'],
    looks: true,
  },
  mage: { n: 'Mage Tower', sub: 'Learn spells', ic: 'scroll', scene: 'mage', kind: 'spells' },
  trainer: { n: 'Trainer’s Hall', sub: 'Perks and rank training', ic: 'book', scene: 'trainer', kind: 'perks' },
  // pets (stream I, P3): pets.js draws the sheet through shopExtra('stable'); the sign shows only while flag('pets') is on
  stable: { n: 'Stable', sub: 'Your pets: swap, colours', ic: 'stable', scene: 'stable', kind: 'stable', flag: 'pets' },
  // the home (stream J, plan 23): home.js draws the sheet through shopExtra('landoffice'). Hearthstead only (`at`);
  // home.js also hides the sign below the teaser level (town.js shopGate)
  landoffice: {
    n: 'Land office',
    sub: 'A home of your own',
    ic: 'home',
    scene: 'landoffice',
    kind: 'home',
    flag: 'home',
    at: ['hearth'],
  },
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
      landoffice: 'Hearthstead Land Office',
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
  frostgate: {
    tier: 3,
    scene: '../scene/frostgate',
    keep: {
      smith: 'The Frozen Anvil',
      outfit: 'Snowdrift Outfitters',
      mage: 'The Aurora Tower',
      trainer: 'Captain Sigrun',
      stable: 'The Icicle Mews',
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
          : k === 'apcap'
            ? `+${v} room in your AP pool`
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

// ---------- crafting (economy G2, stream E; behind flag 'craft') ----------
// Workshop types, the real-life profession each belongs to (its skill gates tier 2 and 3), and its stand-in icon.
const WORKSHOPS = {
  forge: { n: 'Forge', prof: 'tink', ic: 'sword', sub: 'Ingots, weapons, metal armour' },
  kitchen: { n: 'Kitchen', prof: 'cook', ic: 'pot', sub: 'Meals for the road' },
  sawmill: { n: 'Sawmill', prof: 'hearth', ic: 'wood', sub: 'Planks, shields' },
  tannery: { n: 'Tannery', prof: 'hearth', ic: 'hide', sub: 'Leather, boots, packs' },
  tailor: { n: 'Tailor', prof: 'fellow', ic: 'jerkin', sub: 'Cloth armour' },
  herbalist: { n: 'Herbalist', prof: 'lore', ic: 'herb', sub: 'Pouches and remedies' },
  glassworks: { n: 'Glassworks', prof: 'bard', ic: 'crystal', sub: 'Charms and trinkets' },
};
// Which workshops each town has (ECONOMY.md "Towns"). Hearthstead has a small one of each (tier 1 only); a
// speciality town makes every tier. Stream D's town work may replace this with TOWNS `has`.
const WORKSHOP_AT = {
  hearth: Object.keys(WORKSHOPS),
  moss: ['sawmill', 'herbalist'],
  brine: ['kitchen', 'tailor'],
  cross: ['tannery'],
  anvil: ['forge'],
  cinder: ['glassworks'],
};
// Villages (plan 69, switch `villages`, villages.js): camps and landmarks with the workshop for what is gathered nearby.
// place: its workshops. An id that isn't on the map is simply never asked for.
const VILLAGES = {
  mill: ['kitchen'], // grain
  bramble: ['herbalist'], // herbs
  glimmercov: ['glassworks'], // crystal, from Moonwell Ruins one trail away
  timberholl: ['sawmill'], // wood
  gullwingsa: ['kitchen'], // fish
  windmillro: ['kitchen'], // grain
  wayfarersr: ['tannery'], // hide, from the beasts on the road
  giantsstai: ['forge'], // ore, from Deepvein Mine one trail away
  cinderford: ['forge'], // obsidian, from Glasswalk
  stargazers: ['glassworks'], // star shards
};
// Each workshop's scene (art/town/<name>.png, docs/ART-REQUESTS-CRAFT.md section 2). The Workshops sheet shows the
// town's first workshop over the sheet (the market where the market is) and each workshop's scene over its list.
const WORKSHOP_SCENE = {
  forge: 'smithy',
  kitchen: 'kitchen',
  sawmill: 'ws_sawmill',
  tannery: 'ws_tannery',
  tailor: 'ws_tailor',
  herbalist: 'ws_herbalist',
  glassworks: 'ws_glassworks',
};
// the Workshops sign in every town (the sheet comes from craft.js through shopExtra('workshop')); only while flag('craft') is on
SHOPS.workshop = {
  n: 'Workshops',
  sub: 'Craft gear and meals',
  ic: 'gear',
  scene: (town, village) =>
    town === MARKET_AT ? 'ws_market' : WORKSHOP_SCENE[(village || WORKSHOP_AT[town] || [])[0]] || 'smithy',
  kind: 'craft',
  flag: 'craft',
};
for (const id in TOWNS) TOWNS[id].keep.workshop ??= `${PLACE[id]?.n || 'Town'} workshops`;
const MARKET_AT = 'cross'; // buys every material, sells tiers 1 and 2 dear
// One sign per workshop (plan 56, switch `shopsigns`) in place of the one Workshops sign: SHOPS.ws_forge and so on,
// each only in the towns that have it. craft.js draws the sheets and hides the signs the switch leaves out.
// The line under the name says what goes in as well as what comes out, so a hero with hide finds the Tannery.
const WORKSHOP_SIGN = {
  forge: ['ingot', 'Ore into ingots, weapons, metal armor'],
  kitchen: ['pot', 'Fish and grain into meals'],
  sawmill: ['wood', 'Wood into planks, shields, bows'],
  tannery: ['hide', 'Hide into leather, boots, packs'],
  tailor: ['jerkin', 'Leather and herbs into cloth armor'],
  herbalist: ['herb', 'Herbs into pouches and remedies'],
  glassworks: ['crystal', 'Crystal into charms and trinkets'],
};
for (const ws in WORKSHOPS)
  SHOPS['ws_' + ws] = {
    n: WORKSHOPS[ws].n,
    sub: WORKSHOP_SIGN[ws][1],
    ic: WORKSHOP_SIGN[ws][0],
    scene: WORKSHOP_SCENE[ws],
    kind: 'craft',
    flag: 'craft',
    at: Object.keys(WORKSHOP_AT).filter(t => WORKSHOP_AT[t].includes(ws)),
    ws,
  };
SHOPS.market = {
  n: 'Market',
  sub: 'Sell and buy materials',
  ic: 'coin',
  scene: 'ws_market',
  kind: 'craft',
  flag: 'craft',
  at: [MARKET_AT],
};
// the town page's groups with the switch on: [heading, a few words, SHOPS keys]
const SIGN_GROUPS = [
  ['Buy', 'gear and goods for gold', ['smith', 'outfit', 'market']],
  ['Make', 'from what you gather', Object.keys(WORKSHOPS).map(ws => 'ws_' + ws)],
  ['Learn', 'spells, perks and paths', ['mage', 'trainer']],
  ['Pets and home', '', ['stable', 'landoffice']],
];
// Refined goods and meals live in the pack (state.mats) like gathered materials; their names are in MATS (battle.js).
// Meals are eaten from the Character tab (ap: AP once) or at the start of a battle (hp: % more HP for that fight).
const REFINED = ['plank', 'ingot', 'leather', 'ration', 'stew', 'feast'];
const MEALS = { ration: { ap: 2 }, feast: { ap: 5 }, stew: { hp: 25 } };
// Profession skill a recipe tier needs (tier 1 none). Skill only grows from real-life quests.
const CRAFT_SKILL = [0, 0, 20, 45];
// [id, name, workshop, tier, output (a material or an ITEMS id), count, materials, gold fee, how known]
// how: 'start' = known from the start; 'boss' = taught by a boss step of a real-life quest in the workshop's profession
const CRAFT = Object.fromEntries(
  [
    // refining
    ['plank', 'Planks', 'sawmill', 1, 'plank', 1, { wood: 2 }, 2, 'start'],
    ['ingot', 'Iron ingot', 'forge', 1, 'ingot', 1, { ore: 2 }, 3, 'start'],
    ['leather', 'Leather', 'tannery', 1, 'leather', 1, { hide: 2 }, 2, 'start'],
    // meals
    ['ration', 'Trail ration', 'kitchen', 1, 'ration', 1, { fish: 1, grain: 1 }, 2, 'start'],
    ['stew', 'Hearty stew', 'kitchen', 1, 'stew', 1, { fish: 1, herb: 1, grain: 1 }, 3, 'start'],
    ['feast', 'Harbour feast', 'kitchen', 2, 'feast', 1, { fish: 2, grain: 2, herb: 1 }, 6, 'boss'],
    // tier 1 gear (Normal)
    ['c-sword', 'Iron short sword', 'forge', 1, 'sword', 1, { ingot: 2, plank: 1 }, 30, 'start'],
    ['c-shield', 'Oak round shield', 'sawmill', 1, 'shield', 1, { plank: 3 }, 20, 'start'],
    ['c-jerkin', 'Padded jerkin', 'tailor', 1, 'jerkin', 1, { leather: 1, herb: 2 }, 25, 'start'],
    ['c-boots', 'Traveler’s boots', 'tannery', 1, 'boots', 1, { leather: 2 }, 20, 'start'],
    ['c-pouch', 'Herb pouch', 'herbalist', 1, 'pouch', 1, { leather: 1, herb: 3 }, 25, 'start'],
    ['c-ring', 'Blue-stone ring', 'glassworks', 1, 'ring', 1, { crystal: 1, ingot: 1 }, 25, 'start'],
    ['c-cap', 'Leather cap', 'tannery', 1, 'cap', 1, { leather: 1 }, 15, 'start'],
    ['c-gloves', 'Work gloves', 'tannery', 1, 'gloves', 1, { leather: 1 }, 15, 'start'],
    ['c-hood', 'Scholar’s hood', 'tailor', 1, 'hood', 1, { leather: 1, herb: 1 }, 15, 'start'],
    ['c-mitts', 'Kitchen mitts', 'tailor', 1, 'mitts', 1, { leather: 1, grain: 1 }, 15, 'start'],
    ['c-trailpack', 'Trail pack', 'tannery', 1, 'trailpack', 1, { leather: 3, plank: 1 }, 35, 'start'],
    // tier 2 (Uncommon): earned, speciality towns only
    ['c-longsword', 'Steel longsword', 'forge', 2, 'longsword', 1, { ingot: 4, plank: 1, fang: 1 }, 90, 'boss'],
    ['c-chain', 'Chainmail shirt', 'forge', 2, 'chain', 1, { ingot: 5 }, 120, 'boss'],
    ['c-helm', 'Iron helm', 'forge', 2, 'helm', 1, { ingot: 3 }, 80, 'boss'],
    ['c-gauntlets', 'Iron gauntlets', 'forge', 2, 'gauntlets', 1, { ingot: 3, leather: 1 }, 80, 'boss'],
    ['c-kite', 'Lion kite shield', 'sawmill', 2, 'kite', 1, { plank: 4, ingot: 1 }, 80, 'boss'],
    ['c-wingboots', 'Winged boots', 'tannery', 2, 'wingboots', 1, { leather: 3, crystal: 2 }, 100, 'boss'],
    ['c-explorerpack', 'Explorer’s pack', 'tannery', 2, 'explorerpack', 1, { leather: 5, plank: 2 }, 120, 'boss'],
    ['c-lute', 'Golden lute charm', 'glassworks', 2, 'lute', 1, { crystal: 2, plank: 1 }, 70, 'boss'],
    ['c-goggles', 'Tinker’s goggles', 'glassworks', 2, 'goggles', 1, { crystal: 2, ingot: 1 }, 70, 'boss'],
    // tier 3 (Rare): earned, speciality towns only
    ['c-greatsword', 'Runed greatsword', 'forge', 3, 'greatsword', 1, { ingot: 6, obsidian: 2 }, 250, 'boss'],
    ['c-tower', 'Iron tower shield', 'forge', 3, 'tower', 1, { ingot: 4, plank: 3 }, 200, 'boss'],
    ['c-dragon', 'Dragonscale mail', 'forge', 3, 'dragon', 1, { ingot: 6, obsidian: 3, fang: 2 }, 500, 'boss'],
    ['c-amulet', 'Hearthfire amulet', 'glassworks', 3, 'amulet', 1, { star: 2, crystal: 2, ingot: 1 }, 300, 'boss'],
    // class battles (switch `classes`): the first bow and staff, and the Fine weapons. A Fine recipe needs
    // monster parts and makes the weapon one rarity above the shop's (`up`).
    ['c-bow', 'Ash short bow', 'sawmill', 1, 'bow', 1, { plank: 2, hide: 1 }, 30, 'start', 'classes'],
    ['c-staff', 'Apprentice staff', 'sawmill', 1, 'staff', 1, { plank: 2, herb: 1 }, 30, 'start', 'classes'],
    [
      'f-longsword',
      'Fine steel longsword',
      'forge',
      2,
      'longsword',
      1,
      { ingot: 4, plank: 1, p_bandit: 2, p_boar: 2 },
      90,
      'boss',
      'classes',
      1,
    ],
    [
      'f-longbow',
      'Fine yew longbow',
      'sawmill',
      2,
      'longbow',
      1,
      { plank: 4, p_spider: 2, p_harpy: 2 },
      90,
      'boss',
      'classes',
      1,
    ],
    [
      'f-oakstaff',
      'Fine carved oak staff',
      'sawmill',
      2,
      'oakstaff',
      1,
      { plank: 4, p_treant: 2, p_crab: 2 },
      90,
      'boss',
      'classes',
      1,
    ],
    [
      'f-greatsword',
      'Fine runed greatsword',
      'forge',
      3,
      'greatsword',
      1,
      { ingot: 6, obsidian: 2, p_golem: 2, p_salamander: 2 },
      250,
      'boss',
      'classes',
      1,
    ],
    [
      'f-starbow',
      'Fine star-string bow',
      'sawmill',
      3,
      'starbow',
      1,
      { plank: 5, star: 2, p_wyvern: 2, p_troll: 2 },
      250,
      'boss',
      'classes',
      1,
    ],
    [
      'f-runestaff',
      'Fine runed staff',
      'sawmill',
      3,
      'runestaff',
      1,
      { plank: 5, star: 2, p_imp: 2, p_wraith: 2 },
      250,
      'boss',
      'classes',
      1,
    ],
  ].map(([id, n, ws, tier, out, cnt, mats, gold, how, sw, up]) => [
    id,
    {
      id,
      n,
      ws,
      tier,
      out,
      cnt,
      mats,
      gold,
      how,
      prof: WORKSHOPS[ws].prof,
      skill: CRAFT_SKILL[tier],
      ...(sw ? { sw } : {}),
      ...(up ? { up } : {}),
      ...(ITEMS[out] ? { item: out } : {}),
    },
  ]),
);
