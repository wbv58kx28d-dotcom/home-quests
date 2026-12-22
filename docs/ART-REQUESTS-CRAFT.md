# Art requests: crafting (stream E, economy G2)

For the Pixel Lab session. The code runs on stand-ins; each file below replaces a stand-in at the same path, so no code change is needed when the art lands. Background: `docs/ECONOMY.md`, "Crafting and the real-life link".

Style: the same as `art/icons/*.png` today ("Storybook detail", anchor `art-src/style-anchor.png`): 48×48 PNG, transparent background, the item centred with about 3 px clear on each side, reads well at 18 to 64 px on a dark panel (`#2e2b33`). The 18 px size matters: these icons also sit inline in the recipe rows' "2/3 Planks" lines.

## 1. Refined goods and meals (needed now, behind the crafting switch)

**Status 2026-12-17: delivered.** The six files in `art/icons/` are the Pixel Lab icons now (takes in `art-src/requests/cand/craft/`).

Today each is a copy of another icon (in brackets).

| File | What | Look |
|---|---|---|
| `art/icons/plank.png` | Planks (`wood.png`) | Three sawn pale planks, stacked, square ends |
| `art/icons/ingot.png` | Iron ingot (`ore.png`) | One grey-blue iron bar, bevelled top, a soft highlight |
| `art/icons/leather.png` | Leather (`hide.png`) | A rolled tan leather sheet tied with a cord |
| `art/icons/ration.png` | Trail ration (`pouch.png`) | A small cloth bundle with bread and a dried fish poking out |
| `art/icons/stew.png` | Hearty stew (`pot.png`) | A wooden bowl of brown stew with a spoon, steam curl |
| `art/icons/feast.png` | Harbour feast (`potion.png`) | A platter with a whole fish, bread and herbs |

## 2. Workshop sign and scenes (nice to have)

**Delivered 2026-12-18 (seventh Pixel Lab pass, `art-src/requests/later7.py`):** the six scenes are `art/town/ws_sawmill.png`, `ws_market`, `ws_glassworks`, `ws_herbalist`, `ws_tailor`, `ws_tannery`. Not wired.

The Workshops sheet uses `art/town/smithy.png` for its banner and `art/icons/gear.png` for its town sign. Later, one scene per workshop (`ECONOMY.md` "Art needed"): sawmill, great kitchen, market, glassworks, herbalist, tailor, tannery at 256×144, `art/town/ws_<id>.png`. Not wired yet; say when they exist and the sheet will show the right banner per workshop. **Status 2026-12-17:** the great kitchen is delivered as `art/town/kitchen.png` (made for the recipe book, `docs/ART-REQUESTS-REALLIFE.md` section 5), so six are left: sawmill, market, glassworks, herbalist, tailor, tannery.

## 3. Later: tool icons (economy G5)

**Delivered 2026-12-18 (seventh Pixel Lab pass, `later7.py`)** and in use since plan 68. `art-src/gear/tools_gems.py` makes the blue (Steel) and purple (Runed) tiers and the twelve stat gems from the delivered icons.

48×48, matching `art/icons/`. One of each; tiers are recoloured by the game. Not wired yet.

| File | Tool | Look |
|---|---|---|
| `art/icons/axe.png` | Woodcutter's axe | A short wooden-handled axe with a grey iron head |
| `art/icons/pick.png` | Pickaxe | A wooden-handled pickaxe, iron head, a chip of stone |
| `art/icons/rod.png` | Fishing rod | A bent wooden rod with a line and a red-and-white float |
| `art/icons/sickle.png` | Sickle | A curved iron sickle with a wrapped wooden grip |

## 4. The ferry (plan 68)

48×48, matching `art/icons/`. Today it is the map's rowing boat (`art-src/sprites/boat_2.png`), so the game works without it.

| File | What | Look |
|---|---|---|
| `art/icons/ferry.png` | The ferry | A small wooden sailing boat seen from the side, one cream sail, a lantern at the bow, a little water at the hull |
