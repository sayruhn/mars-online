# Mars Online

A browser action RPG on an ancient red planet, played with two hands on the keyboard. The world, names, heroes, armor, town and map are original. Models and textures are made in code; there are no downloaded art files.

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
| `js/heroes.js`, `js/town.js`, `js/sky.js`, `js/fx.js` | heroes and townspeople, Arsia Hold, sky, skill effects |
| `js/main.js` | joins drawing, input and rules |

Phase 1 (now): heroes and town for review. Not made yet: monsters, items, levels, power tree, saving, online play.
