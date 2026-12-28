# Mars Online

A browser action RPG on an ancient red planet, played with two hands on the keyboard. The world, names, armor, weapons, wings, town and map are original and made in code. Bodies, motion and a few surface photos come from free CC0 sources (see Credits).

Run: `npm start`, then open http://127.0.0.1:5190. Tests: `npm test`. No build step. Three.js 0.187.0 (MIT) is in `vendor/three`.

| Hand | Keys | Use |
|---|---|---|
| Left | W A S D | walk |
| Left | Space, F, Q / E | roll, talk, turn the camera |
| Right | H J K L | main skills (hold to repeat) |
| Right | Y U I O | extra skills |
| Right | N M , . | life, mana, speed, return to town |
| Either | C, T | look at heroes, tour the town |

| File | What |
|---|---|
| `js/data.js` | keys, classes, skills, items, people, places: all text and tuning |
| `js/logic.js` | rules without drawing: movement, walls, aim help, presses, mana (tested) |
| `js/kit.js` | modelling kit: surfaces, armor plates, masonry, baking, cloth |
| `js/figure.js` | loads a hero model: skeleton, motion clips, arm reach, armor, skin and hair surfaces |
| `js/hero.js`, `js/aura.js` | stances and fighting moves; fire, wing light, weapon light, rune ring, blade trails |
| `js/hall.js` | gothic hall of the class screen |
| `js/people.js`, `js/town.js`, `js/sky.js`, `js/fx.js` | townspeople, Arsia Hold, sky, skill effects |
| `art/*.py` | builds `models/*.bin` in Blender: `blender -b --factory-startup -P art/make.py -- knight` (or `mage`, `archer`) |
| `js/main.js` | joins drawing, input and rules |

Credits (all CC0): MakeHuman base body, skin, hair and weights; Quaternius Universal Animation Library; Poly Haven surface photos and studio light. Sources are kept in `art/src` on this computer only (not in git).

Phase 1b (now): heroes rebuilt, for review. Not made yet: farming map, monsters, items, levels, power tree, saving, online play.
