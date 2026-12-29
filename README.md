# Mars Online

A browser action RPG on an ancient red planet, played with two hands on the keyboard. The world, names, armor, weapons, wings, town and map are original and made in code. Bodies, motion and a few surface photos come from free CC0 sources (see Credits).

Run: `npm start`, then open http://127.0.0.1:5190. Tests: `npm test`. No build step. Three.js 0.187.0 (MIT) is in `vendor/three`.

Play together: `node server/index.js` (port 5200, or `PORT=`) serves the same files and runs one shared town and field over WebSocket at `/ws`, with no dependencies. Open http://127.0.0.1:5200 in two browsers: both see each other, farm the same packs, and the server decides who killed what (experience, gold and gear go to the hero who struck, deaths and drops are shown to everyone near). The static site stays single-player; `?server=wss://host` points it at a game server elsewhere, `?server=off` plays alone. Name box in the hall (saved as `mars.name`, `?name=` overrides), Enter opens chat.

| Hand | Keys | Use |
|---|---|---|
| Left | W A S D | walk |
| Left | Space, Shift, F, Q / E | roll, dash skill of the class, talk, turn the camera |
| Right | 1 2 3 4 5 | main skills (hold to repeat) |
| Right | 6 7 8 9 0 | extra skills; 9 and 0 are the second job's skills, locked until the class change at level 50 |
| Either | Enter | chat, when online |
| Right | K | the skill window: every hero level gives one skill point, press + on a skill to raise it (12 percent more power or duration per level, top level 10); the plus also shows on the bar when a point is free |
| Mouse | move, drag, wheel | aim: a skill lands where the mouse points (a ring on the ground shows where), bolts and dashes go toward it; drag turns the camera, wheel zooms. Without a mouse the game aims at the nearest pack |
| Right | N M , . | life, mana, speed, return to town |
| Either | C, T | look at heroes, tour the town |
| Either | G, B | out to the hunting field and back, the bag |

| File | What |
|---|---|
| `js/data.js` | keys, classes, skills, items, people, places: all text and tuning |
| `js/logic.js` | rules without drawing: movement, walls, aim help, mouse aim, presses, mana (tested) |
| `js/skills.js` | skill levels and points (tested): one point per hero level |
| `js/char.js` | one character per class (tested): level, gold, gear, kills, job and skill levels, saved as `mars.char.<class>` in the browser; the class change at level 50 (`JOB_LEVEL`) opens the two second-job skills and adds 25 percent power; old shared saves are taken over |
| `js/noise.js`, `js/land.js`, `js/maps.js` | pure numbers shared with the server: seeded random and noise; `makeLand` builds a map from its numbers (lava, road, height, walls, pillars, fire rows, camp layout), one set per map (Rustbone Field, Blackfang Glacier for level 25 and up, Starfall Chasm for level 50 and up, the Sunken Tomb of the Sand King for second-job heroes); `maps.js` lists the maps with their base level, bite multiplier, boss, regions and colours (tested) |
| `js/net.js` | playing together: the server address, the socket, the others sliding between snapshots (tested) |
| `server/room.js`, `server/ws.js`, `server/index.js` | the game server (tested): one shared `War` per map (`rust`, `frost`) with the players on it, counts per map in every snapshot and in `/online` and per-player snapshots within 50 m; a small RFC 6455 WebSocket server; the file server, `/online`, hello, moves at 10 Hz, hits in batches, casts, chat, a rate limit per socket |
| `js/kit.js` | modelling kit: surfaces, armor plates, masonry, baking, cloth |
| `js/figure.js` | loads a hero model: skeleton, motion clips, arm reach, armor, skin and hair surfaces |
| `js/hero.js`, `js/aura.js` | stances and fighting moves; fire, wing light, weapon light, rune ring, blade trails |
| `js/hall.js` | gothic hall of the class screen |
| `js/people.js`, `js/town.js`, `js/sky.js`, `js/fx.js` | townspeople, Arsia Hold, sky, skill effects |
| `js/war.js` | rules of the hunt without drawing: packs, bites, area hits, pulls, levels, loot, rifts, saving, the Rust King's phases (tested) |
| `js/sound.js`, `js/sfxmap.js` | sound the way action games do it: every event is layers (a recorded contact picked by the monster's material, a body thump, a whoosh, a room tail), random variants with pitch and level drift, placed left or right and dulled by distance from the hero, voice budgets so a crowd of hits becomes one crunch, the ambience ducks under big moments, footsteps on stone and soil, the skitter of an awake pack, a short hit stop on heavy blows. Recorded pieces live in `models/sfx.wav` (one 32 kHz sprite, map in `js/sfxmap.js`); wind, fire, drone, thumps, zaps and thunder are made in code. Button "เสียง" in the menu |
| `js/field.js`, `js/farm.js`, `js/mobs.js` | Rustbone Field (ground, ruins, fire cracks, camps), the hunt (numbers, bars, loot, lights), instanced monsters that read their pose from a picture of bones |
| `art/sfx.py` | builds `models/sfx.wav` and `js/sfxmap.js` from the CC0 packs in `art/src/sound` with ffmpeg: `python3 -I art/sfx.py`. `art/soundcheck.html` renders every sound offline and prints its peak and RMS |
| `art/mobs.py` | builds `models/mobs/*.bin`: `blender -b --factory-startup -P art/mobs.py -- scuttler hound husk brute boss` |
| `art/*.py` | builds `models/*.bin` in Blender: `blender -b --factory-startup -P art/make.py -- knight` (or `mage`, `archer`) |
| `js/main.js` | joins drawing, input and rules |

Credits (all CC0): MakeHuman base body, skin, hair and weights; Quaternius Universal Animation Library; Poly Haven surface photos and studio light; sound pieces from OpenGameArt: "80 CC0 RPG SFX" by rubberduck and "magic spell sfx". Sources are kept in `art/src` on this computer only (not in git).

Phase 2 (now): Rustbone Field for review. Walk through the north gate (or press G): about 600 monsters in 24 packs, five kinds, a boss on a throne who calls his guard at 60 and 30 percent of his life and quakes the court, rifts every 110 kills, levels, gear in four slots, saved in the browser, sky lightning with late thunder, layered sound from recorded pieces and code, Shift for the class's dash, skills on the number row aimed with the mouse, a character frame (level, life, mana, experience) at the top left, the skill bar along the bottom with tooltips, skill points to spend in the K window. Since 2026-12-28 also online play (`npm run serve`) and a second map, Blackfang Glacier (level 25 and up, chosen at the waystone with F, 1.3 times the bite, snow, ice spires, the Ice Queen on her throne). Since 2026-12-29 the second jobs have effects, sounds and icons of their own: dragon breath (a fan of fire), lava quake, eclipse, ice comet, sky lance, arrow storm; balance measured in a bot arena (job 2 within 12 percent across classes). Four maps since 2026-12-29: Starfall Chasm for level 50 and up, and the Sunken Tomb of the Sand King (level 70 packs, 1.9 times the bite, amber dunes and obelisks, its own loot names) for second-job heroes only: the waystone shows it locked with the reason, the warp refuses, and the server refuses the move as well (`openTo` in `logic.js`). Playing together shares experience: a friend within 20 m of the striker gets 60 percent of each kill. Every map drops gear with its own names. The graves, dead trees, big rocks and crystal spires are laid out by the land, so the server blocks them like the browser. Not made yet: a power tree, trading.

Gold has a use since 2026-12-29: ทามู the caravan trader in the market (F beside her) sells one piece per gear slot, rank เวท, made for the hero's level, at about ten times what a worse piece sells back for; a piece no better than the worn one is not sold. มิเรล the herbalist in the glass house (F beside her) sells the other thing gold buys: five levels for each of the three potions, 150 to 1,500 gold a level, kept on the character for good. Each level adds 10 life, 8 mana or 1 second of haste to the potion. Hunted gear goes up to ตำนาน and costs nothing, so the shop fills an empty slot and the hunt stays the way to get strong. Rules in `js/shop.js`, tested in `test/shop.test.js`.

Since the same day a hit has a bite: the struck monster lights up warm and squashes for a fifth of a second, a death pops before the melt, damage numbers are cream and larger (at most ten per blow, criticals first), a blow that lands with the weapon holds the picture for a few hundredths of a second and nudges the camera, and a ring in the class colour under the hero's feet shows where the hero is in a crowd. Health bars hang only over husks, brutes, chiefs and the boss.

Since the evening of 2026-12-29 every skill reads its element: fire, ice, arcane and wind each have a near-white core and a bright body colour, with the class colour as the rim; an impact flashes for a tenth of a second and leaves embers, mist or dust behind; the knight's blows end in a lava spout and flame tongues, the mage's in a pale moon fall with ice spikes and a veil of sinking light, the archer's in arrow streaks, a spiral of wind and a ring of thorns. Telegraphs are thin rims with turning spokes on the true hit area. Hits, radii and timings did not change.

The hero can be found in a crowd since the same evening: where monsters, a dead tree or a wall hide the hero, the hidden part shows as a thin shade in the class colour with a pale rim (a stencil mark left by the visible body keeps the shade off what is already seen), and the ring under the hero's feet draws through the crowd. Melee strikes step into the blow: a tenth of a metre back while winding up, a short step forward just after the hit, settled by the end of the move (`js/motion.js`, tested).

The combat UI reads at a glance since the same evening: a plate at the top centre names the monster under the aim and shows its life in the map's colour for that kind (`pickTarget` in `js/logic.js`, tested: the living monster whose edge is nearest the cursor's ground point, or the point just ahead of the hero); the boss bar shows a percent and a mark at each phase threshold and sits in its own row under the menu, with the signature monster and the aimed monster stacked beneath it; a skill slot flashes once when its cooldown ends; the aura and haste timers show as chips beside the hero frame. The top centre is for combat only: the online count, the party line and the kill feed live in the left column under the tally.

The Tab window (online only) shows who is on each map and, since 2026-12-29, the top-killers board: every kill the server itself saw, by class and name, the best ten per map and over all maps (a button per map), kept in `.data/top.json` on the server between runs. The lifetime count beside a name in the roster is the character's own, saved in that player's browser; the board counts only what this server watched, so no one can type a number into it.

The look (since 2026-12-29): one accent, the gold of the frames; flat dark plates and buttons with no gradient or glow; the key hints as gold letters in the game's own two faces (Trirong for names and titles, IBM Plex Sans Thai for everything else); tags square, rows separated by space, no emoji (the locked map carries a drawn lock). Kept on purpose: the gold double edge and corner rivets, the notches on the life and mana bars, the shadows that keep text readable over the 3D view. The record of what changed is in `docs/tdd-rustbone-field.md`.

Play it: https://sayruhn.github.io/mars-online/ (GitHub Pages, served from the `pages` branch of github.com/sayruhn/mars-online, which holds only the game files). Deploy the current commit with `./deploy.sh` (pushes as the sayruhn account).

Tests: `test/logic.test.js`, `test/war.test.js`, `test/skills.test.js`, `test/char.test.js`, `test/land.test.js`, `test/room.test.js`, `test/ws.test.js`, `test/net.test.js`, `test/data.test.js`, `test/tree.test.js`, the roster test in `test/net.test.js` and the signature-monster tests in `test/war.test.js`, `test/room.test.js` and `test/land.test.js`, the kills-and-rare-calls tests in `test/room.test.js`, `test/net.test.js` and `test/war.test.js`, the skill-element and monster-blood tests in `test/data.test.js`, the loot-plate stacking test in `test/logic.test.js`, the map-gate tests in `test/logic.test.js`, `test/room.test.js` and `test/land.test.js` (120 tests, written before the rules; the socket tests start a real server on a free port). Ground photos: Poly Haven `burned_ground_01`, `dark_rock_02`, `volcanic_rock_tiles`, packed to `models/tex/*.webp`.
