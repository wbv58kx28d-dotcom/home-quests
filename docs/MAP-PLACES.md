# New places and trails: a list to paste into the Map editor

The 14 places from `MAP-REVIEW.md` (M3) with the trails for M4 and M5, ready for **Map editor → Places → Add a list of places and trails**. Paste the block, press "Add them to the draft", then drag anything that sits badly and publish. One Undo takes the whole list back.

The spots are set for the current outline (seed 2 of the map generator). The spots and trail costs are suggestions made from the painted map, not tested in play. Costs in Ironcrag and beyond follow M6 (15 to 25 AP).

```
# Ironcrag Highlands
Gearlock Pass, camp, crag, 12, 655, 268 | A windy saddle where the road climbs out of the meadows into the highlands.
Deepvein Mine, landmark, crag, 13, 720, 160 | Lantern-lit tunnels that hum with pickaxes, deeper than anyone has mapped.
Stormwatch Tower, landmark, crag, 15, 932, 224 | A lonely tower on the eastern cliffs that sees every storm before it lands.
Giant's Stair, camp, crag, 16, 636, 164 | Steps cut for legs much longer than yours, climbing toward the snow.

# Ashen Wastes
Cinderford, camp, ash, 18, 716, 384 | The last green bank before the ash, and the only bridge for miles.
Glasswalk, landmark, ash, 19, 790, 478 | A plain of black glass that rings like a bell underfoot.
Ashfall Camp, camp, ash, 21, 916, 440 | Tents under a sky that never stops snowing grey.
The Sleeping Caldera, landmark, ash, 23, 820, 572 | A crater so wide the far rim is a rumor. It is only sleeping.

# Starfall Peaks
Frostgate, camp, peaks, 25, 608, 144 | A gate of blue ice at the foot of the last climb.
Stargazer's Rest, landmark, peaks, 27, 452, 118 | A ledge where the stars feel close enough to count.

# Saltreach Coast
Gullwing Sands, camp, coast, 6, 592, 578 | Driftwood fires and a thousand noisy gulls.
Smuggler's Cove, landmark, coast, 7, 452, 592 | A hidden cove with rope marks on the rocks and no ropes.

# Goldmeadow and the eastern lawn
Windmill Row, camp, plains, 9, 562, 268 | Seven mills in a line, all turning, none agreeing on the wind.
Wayfarer's Rest, camp, plains, 10, 640, 432 | A well, a bench and a signboard carved with the names of everyone who passed.

# Trails to the new places
Crossroads Keep > Windmill Row, 4
Windmill Row > Gearlock Pass, 8
Gearlock Pass > Anvilhold, 10
Anvilhold > Deepvein Mine, 15
Anvilhold > Stormwatch Tower, 18
Deepvein Mine > Giant's Stair, 16
Crossroads Keep > Wayfarer's Rest, 6
Wayfarer's Rest > Cinderford, 7
Cinderford > Cinder Keep, 9
Cinder Keep > Glasswalk, 15
Cinder Keep > Ashfall Camp, 15
Glasswalk > The Sleeping Caldera, 18
Port Brine > Gullwing Sands, 4
Gullwing Sands > Tidewatch Lighthouse, 3
Port Brine > Smuggler's Cove, 5

# M4: close the dead ends with loops
Moonwell Ruins > The Standing Stones, 10
Dragon's Tooth > Stormwatch Tower, 15
Ashfall Camp > The Ember Rift, 16
The Sleeping Caldera > The Ember Rift, 15

# M5: the last leg to the Sky Citadel
Giant's Stair > Frostgate, 20
Frostgate > Stargazer's Rest, 22
Stargazer's Rest > Sky Citadel, 25

# Plan 69: two camps in Whisperwood, and a short way from Cinderford to the glass
Glimmer Cove, camp, wood, 122, 262 | Blue crystals wink between the roots, and a little furnace glows all night.
Timber Hollow, camp, wood, 284, 306 | Stacked logs, fresh sawdust and a saw that sings from morning to supper.
Mossgate > Glimmer Cove, 3
Glimmer Cove > Moonwell Ruins, 3
Bramble Crossing > Timber Hollow, 4
Timber Hollow > Mossgate, 3
Timber Hollow > The Standing Stones, 5
Cinderford > Glasswalk, 13

# Iron ore for new heroes (docs/ECONOMY.md "Iron ore in the early regions")
Rustrock Quarry, landmark, vale, 260, 407 | A little open pit where the stones are red with iron and break with one good whack.
Hearthstead > Rustrock Quarry, 3
Rustrock Quarry > Bramble Crossing, 3
```

## By hand afterwards

The list only adds. These need a tap each in the editor:

- **Remove** the trails the new route replaces: The Standing Stones ↔ Sky Citadel and Anvilhold ↔ Sky Citadel (M5), Crossroads Keep ↔ Anvilhold (now by Gearlock Pass), Crossroads Keep ↔ Cinder Keep (now by Wayfarer's Rest and Cinderford).
- **Raise** the old far trails to M6 costs if you want them to match: Anvilhold ↔ Dragon's Tooth and Cinder Keep ↔ The Ember Rift.
- **Set the Sky Citadel's level to 29** (tap it, "Level needed"). It has none of its own, so it would open with Starfall; 29 makes it the last thing on the map to open, about a month before the year is up (`docs/plans/10-map-pacing.md`).

Or skip the editor: on GitHub, **Actions → Build map → Run workflow**, tick "Add the place list", Run. It adds the list above, does the removals and the level below, paints the map and puts it live (about 4 minutes). Running it again changes nothing that is already there. Drag-to-fix afterwards still happens in the editor.

```after
remove The Standing Stones > Sky Citadel
remove Anvilhold > Sky Citadel
remove Crossroads Keep > Anvilhold
remove Crossroads Keep > Cinder Keep
level Sky Citadel, 29
# What places ask for before a first visit (docs/plans/63-requirements.md)
needs Smuggler's Cove, Mind 8
needs The Standing Stones, Bond 4
needs Dragon's Tooth, Craft 18
needs Stormwatch Tower, Endurance 28
needs Giant's Stair, Endurance 30
needs The Sleeping Caldera, Mind 40
needs Sky Citadel, Bond 22
# What gathering asks for
gather Deepvein Mine, Endurance 22
gather Glasswalk, Craft 32
gather Stargazer's Rest, Mind 48
# Plan 69 (docs/plans/69-towns-villages.md): the new camps sit on these three trails, wood moves to the loggers' camp,
# and Starfall Peaks gets its main town
remove Mossgate > Moonwell Ruins
remove Mossgate > The Standing Stones
remove Bramble Crossing > Mossgate
spot Timber Hollow, wood
spot Mossgate, none
town Frostgate
```

- Art needs no picking: each of the 14 comes in with its own sprite (`NAME_ART` in `editor-rules.js`). Change one in the place's art picker if you like another better.

(The ferry is built since, as plan 68: it is not a trail, so the map data does not know it.) Left out on purpose: the Tidewatch to Ember Rift ferry and the second way up from the Caldera. A trail across open sea would be painted as a very long bridge, so those wait for a ferry rule.
