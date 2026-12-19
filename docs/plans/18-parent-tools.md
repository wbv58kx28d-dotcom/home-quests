# 18. Parent tools

Five small pieces from the roadmap and stream A/C queues: 2.10 (level rewards into the Treasure Shop, dailies per hero), "Run it again" templates, "Good next quest", and 2.9 (a first-run tour and a "How it works" page). Each has its own switch, all off. No save key, no `STATE_V` change, no Firestore rules change.

## 1. Level gifts in the Treasure Shop (switch `levelgifts`, roadmap 2.10)

**Today:** each hero types their own "Level rewards" on the Me tab (`state.rewards`, `{id, lvl, t}`). Nobody hands them over and a kid sets her own.

**Build:**

- A Treasure Shop reward gains an optional `lvl`: "unlocks at level N". Admin's reward row gets a "Level" box (0 = an ordinary reward). The price stays as it is, so a gift is usually ★ 0 but a grown-up can still charge for it.
- `canBuy` (rules.js) takes the hero's level. A reward with `lvl` above it says "Unlocks at level N" and can't be asked for. A level gift is once per hero: one that was asked for and not declined says "Already got it". With the switch off nothing is passed and `canBuy` behaves as before.
- Her shelf shows locked gifts with a lock and "Level N", so she can see what is coming. Asking for an unlocked gift is the normal request: the grown-up hands it over from "To hand over".
- Levelling up names any gift that just unlocked in the level-up toast ("New in the Treasure Shop: a trip to the zoo").
- The Me tab's "Level rewards" card lists this hero's level gifts from the shop. A kid's hero no longer gets the "add your own" form; a grown-up's hero keeps it for their own treats.
- Old self-set rewards still show. A grown-up sees "Move these to the Treasure Shop", which adds each as a ★ 0 gift for that hero at its level and clears the old list.
- Levels are the shown hero levels (1 to 60), the same as the old list.

## 2. Dailies per hero (switch `dailyoff`, roadmap 2.10)

**Today:** every hero gets the built-in "Dishes" daily (and "Daily walk" with the Iron Path), so a 7-year-old is asked to do the dishes.

**Build:**

- An Admin card, "Built-in dailies", with a row per hero and a tick box per built-in daily (Daily walk, Dishes, the Road quest). Unticked ones go into `dailyOff: ['d-dish']` on the hero's `chars` document, which a grown-up may already write. Not in the save, so no `STATE_V` bump.
- The board's daily list leaves those out. Dailies made in the Quest Creator are not affected (a grown-up already chooses who gets those).

## 3. Make another like it (switch `templates`, "Run it again" templates)

**Today:** a finished chain can be run again from the start as it is ("Run it again" in Completed quests). That stays.

**Build:**

- Next to it, on finished chains and one-time quests: "Make one like it". It opens the Quest Creator filled in with the same skill, type, who it is for, the steps and their minutes, and the name with " (next)" on the end to rename ("Learn a song" becomes something like "Learn a song: Twinkle Twinkle").
- The step difficulties are raised by the same amount so that the first step sits at the hero's current skill (orange skill-up), keeping the gaps between steps and capping at 100. A quest that is already orange is copied as it is.
- `templateFrom(q, skill)` (pure, in rules.js) does the copy. Stars are not copied: a grown-up sets them as for any new quest.

## 4. Good next quest (switch `nextquest`)

**Build:**

- A line at the top of "Your quests" on the board: "Good next quest: Practise the chorus" with its Start button.
- `nextPick(cands, skills, regionProf)` (pure, in rules.js) picks among open chain steps (the next ones that can be done, a boss only when it is unlocked) and repeatables:
  - best skill-up colour first (orange, yellow, green, grey: 3 to 0 points, ×4),
  - +3 when it is in her lowest skill among the candidates,
  - +1 when it is the skill of the region she is standing in (the region bonus, `REGIONS[].bonus`),
  - a tie goes to the shorter step.
- Nothing open, no line. It reuses the board's own Start/Done buttons, so it pays exactly like the row it points at.

## 5. Tour and "How it works" (switch `tour`, roadmap 2.9)

**Build:**

- The first time a hero is played on a device, a short tour in the dialog box: five cards, one line and one picture each (quests, Stars and the Treasure Shop, the map and AP, battles, the family). "Next", "Back", "Skip". A kid's hero gets the kid wording; a grown-up's hero gets one more card about Admin and the Quest Creator.
- **Changed (2026-12-19): a spotlight tour of the real menu.** The screen dims and lights up one thing at a time with a short bubble beside it: a welcome card, the Quests tab, the Star count at the top, then each other tab in the order the menu shows them (Map, Pets or Family, Treasure for kids, Me, More for grown-ups; on a wide screen the whole text row stands in for More), and last the first quest on the board ("Try one now! Do this job for real, then tap the tick"). Steps come from `tourSteps(kid, tabs)` in `tour-rules.js`; the tabs are read from the phone tab bar's hidden flags, so switched-off features are skipped. The tour waits while the Who's playing picker, a dialog, the town, a battle or cook mode is open, and is only marked seen once it actually shows.
- Seen is remembered on the device (`localStorage`, `hq-tour-<hero id>`), not in the save.
- A "How it works" tab (`addView`) with the same cards in full, plus a "Show the tour again" button.
- Pictures are existing art (prof icons, the Star, map and monster icons); no art request.

## Checks

- `tests/plan18.test.js`: `canBuy` with levels (locked, unlocked, once only, switch off unchanged), `templateFrom`, `nextPick`, the tour card lists.
- Smoke (browser): an Admin gift at level 3 shows locked, unlocks on level-up with the toast and can be asked for once; the Dishes daily ticked off disappears from that hero's board only; "Make one like it" fills the Creator with raised difficulties; the good next quest line points at an orange step in the lowest skill; the tour shows once and from the How it works tab.
- `npm test`, lint, format.
