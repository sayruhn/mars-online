# Rustbone Field: what the tests prove

Journeys: a pack sleeps until the hero is near, then wakes together; a monster walks up, warns, bites; stepping away avoids the bite; area skills hit everything in the circle once per cast and push; pulls drag; kills give xp, levels, loot; gear is worn when better, else turned to gold; every 110 kills a rift opens round the hero; the field refills; progress is saved and reloaded safely; coming back resets the field.

| Stage | Commit | Result |
|---|---|---|
| RED, rules | `848cef8` test: farming map rules | 32 new tests fail (no `js/war.js`) |
| GREEN, rules | `b0f81a3` | `node --test`: 41 pass, 0 fail |
| RED, aim and saving | test: crowd aim, saved progress, field reset and two new keys | 7 fail |
| GREEN | Crowd aim, saved progress, field reset, keys G and B | 48 pass, 0 fail |
| RED, boss phases | three tests added to `test/war.test.js` (guard calls at 60 and 30 percent, court quake with a ring first, guard crumbles with the king) | 2 fail (the third was too weak and passed; it was rewritten before GREEN) |
| GREEN | `f5df9a1` Rust King phases | 51 pass, 0 fail |
| RED, Shift dash | `test/logic.test.js`: either Shift is the dash key | 1 fail |
| GREEN | `ccdaf82` Shift uses the class's dash skill | 52 pass, 0 fail |
| RED, number row and mouse aim | `5731863` tests: Digit1 to Digit0 are skills 1 to 10 and the letters do nothing, `pointAim` holds the point within range and gives the facing, `aimKind` sorts every skill into place / self / dir, slots 9 and 10 exist empty | import fails (functions missing), then 4 fail when the code is broken on purpose |
| GREEN | `b0e40f4` number row, mouse aim with a ground ring, two spare slots | 55 pass, 0 fail |
| RED, skill levels | `d6be955` `test/skills.test.js`: one point per hero level, 12 percent per level, top level 10, safe loading, trimming of tampered saves; `K` opens the skill window | module missing, then 1 fail |
| GREEN | `d8689da` `js/skills.js`, then the HUD: character frame, bottom bar, tooltips, skill window with plus buttons, new icons | 61 pass, 0 fail |

Rule-break check: 19 deliberate breaks of `war.js` (bite range, push, xp, loot, rift count, dead bite) were each caught by at least one test after `bites the dead` was added.

Coverage after the phase work (`node --test --experimental-test-coverage`): `war.js` 100% lines, 93% branches; `logic.js` 100% lines, 91% branches. Not covered by tests: drawing (`farm.js`, `field.js`, `mobs.js`), checked in the browser with pictures and a 60-second bot run per class (no falls, levels 1 to 6, 555 to 620 monsters alive).
