# Plan 1: hook up the art that's already delivered

**Goal:** every picture that Pixel Lab has delivered shows in the game, and the stand-ins for those are gone. No new art, no new rules, no save changes.

**Source list:** `docs/ART-REQUESTS-INDEX.md` section 3 ("Delivered, but not wired"). Checked against `main` at `41fcb09`.

## What changes, piece by piece

### 1. Pet icons: copy into `art/icons/`

The game serves only `art/`, so the fifteen 48×48 icons in `art-src/pets/icons/` are copied as they are (no resize, they already match `art/icons/`). Names stay the same; none clash with a file in `art/icons/` today.

| Files | Used for |
|---|---|
| `abil_travel`, `abil_prof`, `abil_craft`, `abil_loot`, `abil_battle`, `abil_star` | Ability icons |
| `treat` | Treat count on the Pets screen |
| `stable` | The Stable's sign in town |
| `heart_full`, `heart_empty` | Real-life bond hearts |
| `half_real`, `half_adventure` | Labels for the two halves of the day |
| `egg_dragon`, `find_wolf`, `find_cat` | The three finds |

`art-src/pets/icons/` stays as the source, like the rest of `art-src/`.

### 2. Ability icons (`pets.js`)

`ABIL_ICON` maps each ability type to a borrowed icon (`compass`, `book`, `gear`, `pouch`, `sword`, `star`). It becomes `abil_<type>` for all six, and the fallback for an unknown type becomes `abil_star`.

### 3. Treat (`pets.js`)

`treatRow()` already points at `art/icons/treat.png` and hides the image when it's missing. Once the file is there it shows. The `onerror` stays as a guard.

### 4. Stable sign (`shop.js`)

`SHOPS.stable.ic` goes from `heart` to `stable`.

### 5. Stable scene (`art/town/stable.png`)

`art-src/pets/stable.png` (256×144) is copied to `art/town/stable.png`, flattened to RGB like the other town scenes. `SHOPS.stable.scene` is already `stable`, so the banner picks it up and stops falling back to `trainer.png`. The fallback in `town.js` stays for towns added in the Map editor.

### 6. Hedgerow scene (`art/town/hedgerow.png`)

Copied the same way. Shown in two places, both part of the starter quest "A sound in the hedgerow":

- The starter card on the Pets screen: a banner across the top of the card (same 16:9 crop as a shop banner, shorter).
- The "who will come home with you?" overlay: the same banner above the three choices.

It doesn't replace the Pets screen's outdoor region banner (UI-STYLE "Pets", pick D); it only dresses the starter quest, which has no picture today.

### 7. Hearts and half labels (`pets.js`, `pets.css`)

- Real-life hearts: `heartRow()` draws `heart_full.png` or `heart_empty.png` (24 px, pixelated) in place of the ♥ glyph. The `aria-label` already carries the count.
- Adventure paw prints: stay as the inline SVG paw. The paw art is still an open request (`docs/ART-REQUESTS-UI.md`).
- `half_real.png` and `half_adventure.png` sit before the "Real life" and "Adventure" labels (20 px).
- The ♥ in toasts and in the header chip stays text. An image doesn't fit a toast line, and the chip is 20 px of text.
- `docs/ART-REQUESTS-UI.md` asked for a 32 px `heart_empty`; the delivered 48 px one reads fine at 24 and 32, so that row is closed and only the two paw icons stay open.

### 8. Find icons (`pets.js`)

`egg_dragon`, `find_wolf`, `find_cat` show on the "is waiting for room in your stable" line (Pets screen and the Stable sheet), in place of a shrunk stage 0 sprite: a waiting find has no colours of its own yet, and the 48 px icon is crisper at 40 px than the 80 px sprite. The starter choice keeps the real stage 0 sprites (they recolour; an icon wouldn't).

### 9. Rarity frames (`gear.js`, `gear.css`)

`frame()` draws a CSS border in the rarity colour. It changes to the delivered `art/icons/frame_<rarity>.png` (48×48, transparent middle) laid over the item icon:

- `.gfr` becomes a square box with the item icon inset (about 75% of the box) and the frame image stretched over it, `image-rendering: pixelated`.
- The soft glow behind the icon in the rarity colour stays.
- The empty slot keeps its dashed box (there is no "empty" frame).
- Rarity is still named in words next to the icon (`rarTag`), so nothing depends on colour alone.
- Sizes in use are 36, 40, 48, 56 and 64 px. The frame's border is 3 px of 48, so it's checked at 36 px that it doesn't blur into the icon.

Behind the `gearstats` flag, like the rest of the Armoury.

### 10. Not in this build

- **Armour base icons with colour masks** (`art/icons/armour/`): they wait for regional sets (gear G3c), as the index says.
- **Paw and empty-slot paw icons, crafting icons, bridges, landmarks:** still open art requests.

## Files touched

`pets.js`, `pets.css`, `shop.js`, `gear.js`, `gear.css`, new files under `art/icons/` and `art/town/`, and the docs: `docs/ART-REQUESTS-INDEX.md` (rows move from section 3 to section 4), `docs/ART-REQUESTS-UI.md`, `art-src/pets/README.md` (status lines).

Not touched: `world.js`, `roads.js`, saves, `STATE_V`, Firestore rules, flags.

## Tests and checks

- `npm test`, `npm run lint`, `npm run format:check`.
- A new test in `tests/data.test.js`: every `ABIL_ICON` target, every shop sign `ic`, every shop `scene` and every `frame_<rarity>` has a file in `art/`. That catches the next renamed or missing picture.
- Headless smoke run (Firebase stubbed) with `pets` and `gearstats` on, screenshots of: Pets screen with a companion (hearts, halves, treat, abilities), the starter card and choice overlay, a town with the Stable sign, the Stable sheet banner, the Armoury at phone width with one item of each rarity.

## Review before merge

Checked on the build's diff and screenshots: no 404s for images in the console, no layout shift from the framed icons in the Armoury grid, hearts still readable in kid mode's bigger size, nothing shows with both flags off that didn't before.
