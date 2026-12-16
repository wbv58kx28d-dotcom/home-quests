# UI style guide

The look Josh picked during the screen-by-screen UI review. Each screen got three mockups; his pick, and the parts
of it he liked, are recorded here so coding threads can apply one consistent style. Mockups (all screens, one page
each): the Home Quests UI review design canvas (link in the review thread).

This doc grows one screen at a time. Nothing here is built yet: a coding thread applies it when it works on the
screen. Mockups only use art that is already in the repo; new art goes as requests in an `ART-REQUESTS*.md` doc.

## Foundations (from the kid board pick, 2026-12-16)

Picked: **B, "Adventure night"**. It keeps today's dark theme and makes the game world the first thing she sees.

- **Theme: dark**, today's tokens in `style.css` `:root` stay: `--bg #1b1a1e`, `--pan #25232a`, `--line #3b3741`,
  `--ink #efe8dd`, `--dim #aaa2a4`, `--acc #ff8a2a` (actions), `--gold #f4c34f` (headings, Stars), `--d-gr #62c96d`
  (done).
- **Type:** headings in Pixelify Sans 700 (gold, 24px on the kid board); numbers (Stars, counts) in Jersey 10
  (`HQ Digits`) in `#ffd95a`; body and labels in a rounded sans at 800-900 weight, 15-19px for kid screens.
- **Cards and rows:** `--pan` fill, 2px `--line` border, 14px corners, 8px gap between rows.
- **Pixel art** always `image-rendering: pixelated`, at whole-number scales.

## Kid board

- **Scene banner on top** (about 210px): the battle background art (`art/battle/<region>.png`) with her hero
  standing in it and her pet beside the hero. A speech bubble from the pet gives one short nudge ("4 more quests and
  I'll grow!"). Name + level pill top left, Star count pill top right, both on a dark translucent pill.
- **Savings goal card** under the banner: goal picture, "Saving for <reward>", a fat gold bar, `3/10` in big digits.
- **"Today" with a segmented bar**: one segment per quest, green = done, gold = waiting for a check, grey = to do.
- **Quests as full-width rows**, not tiles: 64px picture, name (19px), Star line under it, and a **52px round
  button on the right**. States:
  - to do: orange round button with a check mark (raised, 4px darker shadow under it);
  - waiting for a grown-up's check: gold tinted row, dashed gold circle, "A grown-up will check";
  - done: green tinted row, picture faded, solid green check circle, "Done · ★ 1 earned".
- **Play** section after the quests: two wide cards (Adventure, Treasure), picture left, label right.
- Real-life quests come first on the screen; the game stays visible (banner, pet, Play) so the 50/50 balance shows.
- **Tab bar (kid):** four tabs, Quests, Map, Pets, Me; 32px pixel icons; the active tab is orange with a 3px orange
  line along its top edge.

## Header and tab bar (every screen)

Picked: **A, "Scene strip"** (2026-12-16).

- **Scene strip header**, about 112px tall, on every screen: the region's battle background (`art/battle/<region>.png`,
  the region she's in on the map), cropped low so the ground shows, with her hero and pet standing small in the middle.
  It is a short version of the kid board's banner (the kid board keeps its taller banner with the pet's speech bubble).
- Top left: name + level pill (`Mia · Lv 4`, Pixelify Sans 700). Top right: number pills in Jersey 10, `★ 3` (gold
  `#ffd95a`) and `AP 2` (blue `#8fc8ff`). Pills are dark translucent (`rgba(20,19,23,.85)`), 16px corners.
- **XP bar** is a 6px green (`--d-gr`) strip along the bottom edge of the scene, no numbers (numbers stay on Hero).
- Page title under the strip: Pixelify Sans 700, 24px, gold, 16px side margins.
- **Tab bar**: `#141317` fill, 1px `--line` top border, 76px tall. Grown-up/full: five tabs, Quests, Map, Pets, Me,
  More. Kid: four tabs, Quests, Map, Pets, Me (no More). 30-32px pixel icons over a 13-14px 800-weight label; the
  active tab is orange (`--acc`) with a 3px orange line along its top edge, others `--dim`.
