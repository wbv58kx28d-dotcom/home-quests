# 74. One menu

Switch `onemenu` (off), group Setup and speed. No save key, no Firestore rule change, no new art.

## Why

Every feature added its own link, so More had grown to 13 rows in no order (17 text links in two rows on a tablet), the log was in two places, and Me had eight tabs.

## What it does

Every screen has one home.

| Main tab | Its row of picture buttons |
|---|---|
| Quests | none |
| Map | Map, Battle, Tower |
| Pets | Pets, My home, Plants (once there is a home) |
| Me | Hero, Skills (the Professions screen), Log, Story |
| More | picture tiles. **Family:** Family, Treasure, Recipe book. **Grown-up tools:** Quest boards or Quest Creator, Printables, Admin, How it works, Test lab, Map editor |

- A button is there only when its screen is open to the hero. A row with one button left is not shown. Kids keep their five tabs; their Me row is Hero and Story.
- Small numbers show what waits inside: monsters on Battle, pieces to place on My home, plants to water or pick on Plants, requests on Treasure and on More.
- **Tablets and computers get the phone's tab bar**, as kid mode already had.
- **Me has five tabs:** Stats (bars and radar), Look, Gear, Record (level rewards, real life, rewards) and Collection (titles and bestiary). Profile, sign out and sound open from the gear button beside the name. The picture above is shorter on a phone.
- Left out because the row or the bar already has them: the My home and Plants cards on Me, the Battle card beside the map, the tower's back link, Family's My log tab, and Adventure and Treasure on the kid board.
- Without `pets` there is no Pets tab, so My home and Plants sit in the Me row.

## Adding a screen

Give it a line in `ROWS` or `MORE` in `menu-rules.js`. Until then it shows with the grown-up tools, and `tests/plan74.test.js` fails and names it.

## Files

`menu-rules.js` (pure), `menu.js` (the rows), `menu.css`; `nav.js` lights the tab and draws More, `hero.js` sorts the Me cards, `kid.css` holds the wide-screen tab bar both share.
