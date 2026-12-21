# 42. Treasure prices from real-life frequency, and the repeat bump

Josh, 2026-12-20: the premade treasures should be priced by how often each one should happen in real life ("we shouldn't be getting ice cream multiple times a week!"), and a treasure bought again should cost more. Same for the grown-ups, with a wider grown-up starter shelf.

## Josh's calls

1. **Price rule: half the gap's earnings.** `price ≈ Stars a day × days between uses ÷ 2`, rounded to a friendly number. Prices are set for 10 ★ a day for everyone, the daily Star cap of plan 49 (Josh, 2026-12-21: "Plan for 10 a day"). They started at about 6.5 for a kid and 9 for a grown-up. Stars from special quests and events come on top of the 10 and are meant as the bonus that brings a treat sooner. Getting a treat on schedule takes about half of what she earns in that time, so she can still save for other things, and the longest regular wait is about a week of Stars.
2. **Repeat bump: +25%, cools off on schedule.** Each buy of a reward with `every` adds a step. Each full `every` gap without a buy takes one step off. Price = base × 1.25^steps. Bought on schedule, it stays at the base price. Only early repeats cost more. Day gaps are rounded, so a daily treat bought a little earlier in the day than yesterday is still on schedule.
3. **Current shelves: an Admin button.** Admin > Treasure Shop > "Update starter treasures" (tap twice) reprices the old starters, matched by `key` or else by exact name, and adds the missing ones. It does the family shelf and each grown-up's own shelf, but only the grown-ups that already got one. Rewards Josh made himself are not touched.

## Kid starters (`SHOP_STARTER`, for everyone)

| Treasure | Every | Price | Limit |
|---|---|---|---|
| An extra bedtime story | 1 day | 5 | day |
| 30 minutes of screen time | 2 days | 10 | day |
| Pick what's for dinner | 7 | 35 | week |
| Pick the family movie | 7 | 35 | week |
| Stay up 30 minutes late | 7 | 35 | week |
| Bake something together | 10 | 50 | |
| Ice cream trip | 14 | 70 | |
| A playdate | 14 | 70 | |
| A small toy | 30 | 150 | |
| A special outing with a grown-up | 30 | 150 | |
| A sleepover | 90 | 450 | |

## Grown-up starters (`GROWN_STARTER`, one shelf per grown-up)

| Treasure | Every | Price | Limit |
|---|---|---|---|
| An episode of my show, guilt-free | 2 | 10 | day |
| A coffee or treat out | 3 | 15 | |
| An hour of quiet time | 3 | 15 | |
| A massage | 3 | 15 | |
| Sleep in | 7 | 35 | week |
| A night off cooking | 7 | 35 | week |
| Breakfast in bed | 7 | 35 | week |
| An afternoon for my hobby | 14 | 70 | |
| A new book or game for me | 14 | 70 | |
| Extra spending money | 30 | 150 | |
| A date night or night out | 30 | 150 | |
| A whole day off, just for me | 90 | 450 | |

## Build

- `rules.js`: the two lists get `key` and `every`. `repeatHeat` / `priceNow` work out the bump from the `asks` the shop already keeps (kind `buy`, not declined, per hero). `canBuy` takes `at` to charge the bumped price. `starterUpdate(items, starters)` works out the Admin update.
- `treasure.js`: the shop, goal card and kid savings bar show the price right now, with the usual price struck through and "Got it recently, so it costs more for now". Admin gets an "Every N days" field on each reward (0 = no bump) and the update button.
- Switch `repeatprice` (Treasure and rewards group, off) turns the bump on. The new prices and the Admin button don't need it.
- No save keys, no STATE_V change, no Firestore rule change (`shop` is owner-written, and an ask's Stars only have to be a whole number).
