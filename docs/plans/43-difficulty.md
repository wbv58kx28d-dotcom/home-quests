# 43. Difficulty settings: one knob for XP and gold

Asked 2026-12-20: "I think we might be over complicating xp and gold. I think cutting some things in half and
having to double other things is going to get messy. I think we can simplify this all down to 3 difficulty
settings." One price list for everyone; each hero plays on a difficulty that scales what they earn.

## The calls

1. Three difficulties, set per hero by a grown-up in Admin:

   | Difficulty | XP and gold earned | Default for |
   | --- | --- | --- |
   | Easy | 150% | kids |
   | Normal | 100% | |
   | Hard | 75% | grown-ups (see below) |

2. The percentages are Admin numbers (Game settings), so they can be tuned after playtest without code.
3. One price list for everyone. Prices never change with difficulty. If things turn out too easy to buy, the
   knobs are the three percentages, or a price multiplier later (not built here, see "Later").
4. The grown-up 50% XP from [41-slower-leveling.md](41-slower-leveling.md) (`settings.grownXP`) is removed:
   difficulty replaces it.
5. The level curve is re-tuned around Easy (the long-term pick, over "keep the curve, tune after playtest"), so
   the kid's pace from plan 41 holds: level 10 in about 2 weeks, 20 in about 6, 60 in about a year.

## What difficulty scales

- Every XP award that goes through `award()` (quests, chores, lessons, reading, battles, places, story, map
  quests, the weekly cache), after the kid daily pace cut (so the pace cap stays in base XP).
- The gold that comes with XP (1 gold per `GOLD_XP` XP) follows the scaled XP.
- Gold paid on its own: battle bonus gold, class battle gold, tower gold, story gold, map quest gold.
- Quest tiles quote the amount the hero playing will get.

Not scaled: Stars (real rewards stay exactly as set), AP, skill points, materials and loot, selling materials at the
market (a price), Admin's "Give or take XP", Lab cheats.

## Where it lives

- Hero record `chars/{id}.dif`: `'easy' | 'normal' | 'hard'`. Missing means the default for that kind of hero, so
  no save migration, no STATE_V bump, no new save key.
- `settings.difPct = { easy, normal, hard }` (0 to 300, defaults 150 / 100 / 75).
- `settings.difKid`, `settings.difGrown`: the default difficulty for a kid hero and a grown-up hero without their
  own pick (defaults Easy and Hard).
- Admin > edit a character: a "Difficulty" picker (Default, Easy, Normal, Hard) beside the kid tick.
- Admin > Game settings: "Difficulty: XP and gold earned (%)" Easy / Normal / Hard, plus the two defaults. The old
  "Grown-up XP" field is gone.
- rules.js: `DIFS`, `DIF_PCT`, `DIF_NAME`, `difPct(settings, d)`, `difOf(char, settings)`, `difAmt(n, pct)`.
- core.js: `award()` scales XP before gold (after the before-hooks, so the kid pace cut stays in base XP);
  `difEarn(n)` for gold paid outside `award()` and for amounts shown ahead; `quoteShow()` for quest tiles (`quote()`
  stays unscaled because its XP is passed to `award()`). After-hooks get `ctx.baseXp`: a quest's hit on the
  targeted monster uses it, so Easy earns more per fight but doesn't fight faster.
- Firestore rules: a hero can't change their own `dif` (same guard as `kid`). Adding a guard on a new field does
  not stop any existing write.

## The re-tuned curve (rules.js LEVEL_XP)

Same shape as plan 41, everything ×1.5: each level costs 390 + k·(n−2)^1.5 more than the one before, level 60 is
105,000 XP. Level 2 is 390, level 10 is 4,170, level 20 is 12,020, level 45 is about 54%. CONTENT_AT is unchanged.

Weeks to reach a level (weekly XP from the plan 41 sim, times the difficulty):

| Player | XP a week | Lv 10 | Lv 20 | Lv 34 (Ironcrag) | Lv 60 |
| --- | --- | --- | --- | --- | --- |
| Light kid, Easy | 1,200 | 3.5 | 10 | 26 | 88 |
| Regular kid, Easy | 2,025 | 2.1 | 5.9 | 15.7 | 52 |
| Steady kid, Easy | 3,150 | 1.3 | 3.8 | 10 | 33 |
| Regular kid, Normal | 1,350 | 3.1 | 8.9 | 23.5 | 78 |
| Grown-up, Hard | 2,250 | 1.9 | 5.3 | 14 | 47 |
| Grown-up, Normal | 3,000 | 1.4 | 4.0 | 10.6 | 35 |

The kid's rows match plan 41 exactly. A grown-up on Hard levels exactly as fast as on plan 41's 50% (2,250 of
105,000 is the same share as 1,500 of 70,000), which keeps Josh's plan 41 call that the family levels together.
On Normal a grown-up levels about 1.5× faster than a regular kid.

## Gold

Prices are unchanged, so earning changes:

- A kid on Easy earns 1.5× the gold she did before.
- A grown-up on Hard earns 0.75× the gold they did before (plan 41 paid grown-ups gold on the full XP). On Normal,
  the same as before.

The economy was tuned at 100% ([ECONOMY.md](../ECONOMY.md)), so expect a kid on Easy to afford things about a
third sooner. That is the intent ("kids still have an easier time"); the playtest decides whether Easy should sit
lower, e.g. 125%.

## After merging

- Heroes keep their XP, so their shown level drops on the bigger curve (4,170 XP was level 13, now level 10).
  Use Admin > Characters > "Reset every hero…" with "Level, XP and stats" ticked for a clean start.

## Later

- A price multiplier (one Admin number on every gold price) if tuning the percentages isn't enough.
- Letting a hero see their difficulty on the Me tab.
