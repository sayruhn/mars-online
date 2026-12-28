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
| RED, characters and the class change | `efbd9e9` `test/char.test.js`: every class has a second job with two described skills on the same mana and cooldown budget, the change happens at level 50 and not 49 and only once, slots 9 and 10 stay locked before it, 25 percent power after it, saves come back whole and a job claimed under level 50 or levels on locked skills are made safe, old shared saves are taken over, the hunt and the character share numbers | module missing |
| GREEN | `e3cf8b7` `js/char.js`, `cleanSave` shared by the hunt and the character, `job2` per class in `js/data.js`; then the game: locked slots and window rows, the star reader's ceremony, the frame role, per-class saves | 69 pass, 0 fail |
| Rule-break check | 5 deliberate breaks of `js/char.js` (change at 49, a trusted saved job, raising locked skills, no power bonus, locked levels kept) each failed one test | 5 of 5 caught |
| RED, online | `078c573` several heroes in one `War`, `test/room.test.js` | 5 multi-hero tests fail, 6 room tests fail (no `server/room.js`) |
| GREEN, online rules | `a2aaa8c` several heroes in one field and a server room | 80 pass, 0 fail |
| Rule-break check | `server/room.js`: snapshot ignores the 50 m radius, credit to everyone, names not cleaned | 3 of 3 caught |
| RED, server | `8cf01e7` land as pure numbers, `test/ws.test.js` | fails (no `server/index.js`) |
| GREEN, server | `ebdced8` the game server, no dependencies; `7c39f94` close every socket | 85 pass, 0 fail |
| Rule-break check | `server/ws.js` and `server/index.js`: wrong accept key, chat dropped, leave ignored, unmasking off | 4 of 5 caught (serving hidden files is already stopped by the allow-list, so that break changed nothing) |
| RED, client | `b7990aa` mirrored field and the list of others | 3 fail |
| GREEN, client | `14684dc` | 89 pass, 0 fail; breaks (no slide, ghost loot, gone list) 3 of 3 caught after the loot test was made to hit a boss |
| Browser | two pages on `node server/index.js`: both heroes seen in town with names, same packs in the field, 30-skill fight on both sides, kills 42 / 55, experience and gear credited to the striker, chat both ways, nobody dropped | pictures `n2-town-a`, `n7-fight-a`, `n7-fight-b` |
| RED, second map | `7a8eb8f` tests: `MAPS` lists two maps with their own land, base level and bite multiplier; a `War` with `base` spawns at that level and rolls loot at it, `harm` scales bites; a `Room` keeps one war per map, counts per map, ignores unknown maps; `/online` reports the counts | 4 fail |
| GREEN, second map | `7387f0a` `makeLand` factory, `js/maps.js`, `War.base` and `harm`, rooms per map; `0ddc73d` the glacier drawn from its theme, map choice at the waystone, `cb4999f` load fix and softer bites | 92 pass, 0 fail |
| Rule-break check | land camps not lightened, harm dropped, events sent to every map | 3 of 3 caught |
| Browser | the menu at the waystone lists both maps with the count of players on each; the glacier loads (snow, ice spires, blue lamps, blue-tinted packs, the Ice Queen); two tabs on different maps, then both on the glacier: each sees the other, kills and experience credited, loot dropped | pictures `o1-menu-counts`, `f1-gate`, `f2-court`, `f3-shards`, `o2-fight-a`, `o3-fight-b` |
| RED, second-job looks | `test/data.test.js`: every skill has a drawn effect (`FX_KINDS` in `js/data.js`) and an icon, the second-job skills reuse no first-job effect or icon of their class, the two differ, none is shared between classes | import fails (no `FX_KINDS`); with the mage comet set back to the meteor, 1 fail |
| GREEN, second-job looks | `de25435` six kinds in `js/fx.js` (dragon breath, lava quake, eclipse, ice comet, sky lance, arrow storm), a cast sound and landing layers each in `js/sound.js`, six icons | 93 pass, 0 fail |
| RED, aim | `test/logic.test.js`: the comet and the arrow storm are placed skills, the eclipse and the lava quake centre on the hero | 1 fail (the ice comet is placed) |
| GREEN, aim | `12b07ea` `PLACED` and `CENTRED` in `js/logic.js`; the crowd aim in the hunt follows `aimKind` | 93 pass; break (comet taken out of `PLACED`) caught |
| Balance | bot arena: a fresh level 51 character stands in a ring of husks that keeps refilling for 20 s, skills fire on cooldown, 2 to 3 runs each. Job 1: knight 332, mage 319, archer 383. Job 2: knight 393, mage 435, archer 445 (the dragon breath became a 100 degree fan with power 4.2, the lava quake 7.4, the sky lance hits 1.4 m wide). Roaming 30 s bot at job 2: 191 to 209, 189 to 198, 186 to 303 (noisy) | job 2 within 12 percent across classes |
| RED, third map | `test/land.test.js`: three maps `rust`, `frost`, `star`; the chasm is for level 50 and up and bites hardest; it has its own crystal colours; every map has its own name and boss | 1 fail (two maps) |
| GREEN, third map | `3409ae2` `STAR` in `js/land.js` (edge 84, seven cracks, giants in every camp), the Starfall Chasm in `js/maps.js` (base 50, harm 1.5, violet theme), crystal spires take `theme.crystal` in `js/field.js`; `100c342` the online count lists the third map | 93 pass; break (base 50 set to 25) caught, 1 fail |
| Browser | the waystone menu lists three maps with key 3; the chasm holds 593 monsters, violet crystal spires, purple cracks and lamps, the Starfall Warlord on the throne; a fresh level 51 second-job hero roams 30 s without falling (lowest life 37 to 45 of 100; kills knight 99, mage 110, archer 177) | pictures s1-menu, s1-gate, s1-crystal, s1-fight, s1-court |
| RED, party | `test/room.test.js`: nearby players share the experience of a kill: the striker gets all of it, a friend within `SHARE_R` gets `SHARE` of it marked with who struck, a far one and one in town get nothing | import fails (no `SHARE`) |
| GREEN, party | `05375b9` `SHARE_R = 20`, `SHARE = .6` in `js/logic.js`; `Room.share` in `server/room.js` queues a share for every live friend within 20 m of the striker on the same map; the farm passes it on, the HUD names who farms with you under the online badge and the feed sums the shares every 2.5 s; `94d97bb` the line moved so it covers nothing | 94 pass; break (`SHARE_R` set to 0) caught, 1 fail |
| Browser | two tabs on the local server, Ann (knight 51) and Bob (archer 54) 5 m apart on Rustbone Field, both fighting: both HUDs show the other as farming partner, Bob gained 235 experience in 7 s without a kill of his own, Ann's feed shows "à¹à¸à¹à¸ EXP +16 à¸à¸²à¸ Bob" | pictures p1-ann, p1-bob |
| RED, loot names | `test/war.test.js`: a war made with its own name table drops gear named from it rank by rank, without a table the old names stay; `test/land.test.js`: every map has four names per slot and no name is shared between maps | 2 fail |
| GREEN, loot names | `759f721` `NAMES` exported from `js/war.js`, `rollLoot` and `War` take `names`; `loot` per map in `js/maps.js` (glacier: ice and snow, chasm: star and violet crystal); the farm, the room and the server pass the map table | 95 pass; break (chasm weapon name set to the glacier's) caught, 1 fail |
| RED, scatter | `test/land.test.js`: `scatter()` on every land gives the same graves, trees, rocks and spires every time, each off the road, out of fire and clear of walls and the gate; `solids()` counts them | import fails (no `scatter`) |
| GREEN, scatter | `feb99a3` `scatter()` in `makeLand` (seeded `seed + 7`, grave rows at `graves`, spires when `spires`), `scatterSolids` in `solids()`; `js/field.js` draws graves, trees, big rocks and spires from the land instead of its own random; a ring spire never stands on the road | 96 pass; break (solids without the scatter) caught, 2 fail |

Rule-break check: 19 deliberate breaks of `war.js` (bite range, push, xp, loot, rift count, dead bite) were each caught by at least one test after `bites the dead` was added.

Coverage after the phase work (`node --test --experimental-test-coverage`): `war.js` 100% lines, 93% branches; `logic.js` 100% lines, 91% branches. Not covered by tests: drawing (`farm.js`, `field.js`, `mobs.js`), checked in the browser with pictures and a 60-second bot run per class (no falls, levels 1 to 6, 555 to 620 monsters alive).
