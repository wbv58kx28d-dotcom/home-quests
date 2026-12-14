# Battle hero art

Heroes in battle are turned three-quarters toward the monster in a sword guard, with an 8-frame idle loop.
Every step runs on Pixel Lab through `plb.py` (job ids in `jobs.json`).

1. `s1_turn.py`: `rotate_image` each bald base from `../heroes/bases` (south-east view kept, `turn/`).
2. `s2_guard.py`: pose it in a sword guard (`guard/`), then an edit removes the sword (`nosword/`). `pick.json` names the chosen weaponless pose per body.
3. `eyes_b.py`: hand-paint the eyes (heroic style A, chibi style B) into `eyes/`. `fixpants.py` restores the orc chibi's navy pants.
4. `s3_layers.py`: one edit per hair, facial hair, hat and weapon on the weaponless pose (`parts/`, `weap/`).
5. `s4_anim.py`: PixMiniMax idle loop of each eye-fixed body (`idle/`).
6. `extract_b.py` cuts the parts and colour masks into `out/`; `atlas_b.py` writes `../../art/heroes_battle.png` and `out/battleart.json`.
   Paste that JSON into `BATTLE_ART` in `look.js` if it changes.

Rebuild after new art: `python3 extract_b.py && python3 atlas_b.py`.
