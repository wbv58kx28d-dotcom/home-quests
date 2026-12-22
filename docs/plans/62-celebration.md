# 62. One shared celebration (switch `cheer`)

**State: built, 2026-12-22.** No new save key, no rules change, no new art, no sound files.

## Why

Finishing a quest and gaining a level were silent. Sound existed only in battle games and the cook timer, and each screen that wanted a big moment drew its own. This is one celebration, sized to the moment, that the family raid's finish (plan 52, R2) reuses.

## What happens

| Size | When | Sound | Show |
|---|---|---|---|
| tick | One tick of a list | One soft note | A few sparks |
| quest | A real-life quest is finished | Three notes going up | More sparks |
| star | Stars are earned, or a grown-up approves them | The quest's notes, then one ring for each Star (5 at most) | Each Star flies to the count at the top |
| level | A new level, from a battle too | A short fanfare | The level badge, with confetti |
| win | The family's raid boss is beaten | A longer fanfare | A card with the boss, and twice the confetti |

- **One at a time.** Everything a quest sets off at once (Stars, a level) is one celebration, the size of its biggest part. A level and a win one after the other wait for each other.
- **It never gets in the way.** Nothing in it takes a tap, and it goes away by itself. The words are in the toast already, so it is hidden from screen readers.
- **Battles and mini-games** keep their own screens and sounds: only a new level cheers there.
- **Sound switch:** Me > Profile > Sound, for each device. It is the switch the drum game already had, so one tap quiets all of the game. The cook timer still rings, since it is an alarm.
- **Less motion:** when the device asks for it, only the sound, the level badge and the win card stay.

## For the next feature

A big win calls `emit('cheer', { size: 'win', head, sub, pic })` (`pic` is HTML). Don't draw a second celebration.

## Left for later

- Filling a savings goal, a finished book and the Good Week could each get a size of their own.

## Files

`cheer.js`, `cheer-rules.js`, `cheer.css`, `tests/plan62.test.js`; one line in `core.js` (the level badge) and one in `raid.js`.
