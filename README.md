# Mars Online

A browser action RPG on an ancient red planet, played with two hands on the keyboard. The world, names, armor, weapons, wings, town and map are original and made in code. Bodies, motion and a few surface photos come from free CC0 sources (see Credits).

Run: `npm start`, then open http://127.0.0.1:5190. Tests: `npm test`. No build step. Three.js 0.187.0 (MIT) is in `vendor/three`.

| Hand | Keys | Use |
|---|---|---|
| Left | W A S D | walk |
| Left | Space, Shift, F, Q / E | roll, dash skill of the class, talk, turn the camera |
| Right | H J K L | main skills (hold to repeat) |
| Right | Y U I O | extra skills |
| Right | N M , . | life, mana, speed, return to town |
| Either | C, T | look at heroes, tour the town |
| Either | G, B | out to the hunting field and back, the bag |

| File | What |
|---|---|
| `js/data.js` | keys, classes, skills, items, people, places: all text and tuning |
| `js/logic.js` | rules without drawing: movement, walls, aim help, presses, mana (tested) |
| `js/kit.js` | modelling kit: surfaces, armor plates, masonry, baking, cloth |
| `js/figure.js` | loads a hero model: skeleton, motion clips, arm reach, armor, skin and hair surfaces |
| `js/hero.js`, `js/aura.js` | stances and fighting moves; fire, wing light, weapon light, rune ring, blade trails |
| `js/hall.js` | gothic hall of the class screen |
| `js/people.js`, `js/town.js`, `js/sky.js`, `js/fx.js` | townspeople, Arsia Hold, sky, skill effects |
| `js/war.js` | rules of the hunt without drawing: packs, bites, area hits, pulls, levels, loot, rifts, saving, the Rust King's phases (tested) |
| `js/sound.js` | all sound made in code with WebAudio: wind and fire, hits, casts, bites, falls, roars, thunder, chimes; no sound files. Button "เสียง" in the menu |
| `js/field.js`, `js/farm.js`, `js/mobs.js` | Rustbone Field (ground, ruins, fire cracks, camps), the hunt (numbers, bars, loot, lights), instanced monsters that read their pose from a picture of bones |
| `art/mobs.py` | builds `models/mobs/*.bin`: `blender -b --factory-startup -P art/mobs.py -- scuttler hound husk brute boss` |
| `art/*.py` | builds `models/*.bin` in Blender: `blender -b --factory-startup -P art/make.py -- knight` (or `mage`, `archer`) |
| `js/main.js` | joins drawing, input and rules |

Credits (all CC0): MakeHuman base body, skin, hair and weights; Quaternius Universal Animation Library; Poly Haven surface photos and studio light. Sources are kept in `art/src` on this computer only (not in git).

Phase 2 (now): Rustbone Field for review. Walk through the north gate (or press G): about 600 monsters in 24 packs, five kinds, a boss on a throne who calls his guard at 60 and 30 percent of his life and quakes the court, rifts every 110 kills, levels, gear in four slots, saved in the browser, sky lightning with late thunder, sound made in code. Not made yet: more maps, a power tree, trading, online play.

Play it: https://sayruhn.github.io/mars-online/ (GitHub Pages, served from the `pages` branch of github.com/sayruhn/mars-online, which holds only the game files). Deploy the current commit with `./deploy.sh` (pushes as the sayruhn account).

Tests: `test/logic.test.js` and `test/war.test.js` (51 tests, written before the rules). Ground photos: Poly Haven `burned_ground_01`, `dark_rock_02`, `volcanic_rock_tiles`, packed to `models/tex/*.webp`.
