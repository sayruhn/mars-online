import test from 'node:test';
import assert from 'node:assert/strict';
import { EDGE, GATE, THRONE, lava, road, height, layCamps, solids, fireSolids, wallSolids, pillarSolids, scatter, WALLS, PILLARS } from '../js/land.js';
import { MAPS, MAP_OF } from '../js/maps.js';
import { KINDS } from '../js/war.js';

test('four farming maps, each on its own land: the ice map is harder, the starfall chasm harder still, the sand king tomb hardest and only for second-job heroes, all laid out the same way every time', () => {
  assert.deepEqual(MAPS.map(m => m.id), ['rust', 'frost', 'star', 'tomb']); assert.equal(MAP_OF.rust, MAPS[0]); assert.equal(MAP_OF.frost, MAPS[1]); assert.equal(MAP_OF.star, MAPS[2]); assert.equal(MAP_OF.tomb, MAPS[3]);
  assert.ok(MAPS[2].base >= 50 && MAPS[2].harm > MAPS[1].harm, 'the starfall chasm is for level 50 and up and bites hardest'); assert.ok(Array.isArray(MAPS[2].theme.crystal), 'the chasm has its own crystal colours');
  assert.ok(MAPS[3].base >= 70 && MAPS[3].harm > MAPS[2].harm, 'the tomb starts at level 70 and bites harder than the chasm'); assert.deepEqual(MAPS[3].need, { job: 1 }, 'the tomb opens only to the second job'); assert.ok(MAPS.slice(0, 3).every(m => !m.need), 'the first three maps are open to everyone'); assert.ok(MAPS[3].lv.includes('อาชีพ 2'), 'the level hint says so'); assert.ok(MAPS[3].land.EDGE > MAPS[2].land.EDGE, 'the tomb is the widest field');
  assert.ok(MAPS.every((m, i) => MAPS.findIndex(o => o.n === m.n) === i && MAPS.findIndex(o => o.boss === m.boss) === i), 'every map has its own name and boss'); for (const m of MAPS) for (const slot of ['weapon', 'armor', 'wing', 'ring']) assert.ok(Array.isArray(m.loot?.[slot]) && m.loot[slot].length === 4 && m.loot[slot].every(n => typeof n === 'string' && n.length > 1), m.id + ' has four ' + slot + ' names'); assert.equal(new Set(MAPS.flatMap(m => Object.values(m.loot).flat())).size, MAPS.length * 16, 'no loot name is shared between maps'); assert.notDeepEqual(MAPS[2].land.layCamps(false), MAPS[1].land.layCamps(false));
  for (const m of MAPS) {
    assert.ok(m.n && m.d && m.lv && m.boss && m.theme && m.regions.length >= 3, m.id + ' has a name, a level hint, a boss, a theme and regions'); const L = m.land, a = L.layCamps(false);
    assert.deepEqual(a, L.layCamps(false)); assert.ok(a.length >= 20); assert.ok(a[0].boss && a[0].x === L.THRONE.x && a[0].z === L.THRONE.z);
    for (const c of a.slice(1)) { assert.ok(Math.hypot(c.x, c.z) < L.EDGE - c.r, 'inside'); assert.ok(Math.hypot(c.x - L.GATE.x, c.z - L.GATE.z) > 19 - 1e-9, 'off the gate mouth'); assert.ok(L.lava(c.x, c.z) < .3, 'not in a crack'); }
    assert.ok(L.solids().length > 20); assert.ok(L.road(L.GATE.x, L.GATE.z - 8) > .5, 'a road leaves the gate'); assert.ok(L.height(L.EDGE + 30, 0) > 8, 'the ground rises past the edge');
    assert.ok(L.layCamps(true).every(c => Object.values(c.mix).reduce((s, n) => s + n, 0) <= 20), 'the touch layout is lighter');
  }
  assert.ok(MAPS[1].base > MAPS[0].base && MAPS[1].harm > 1, 'the ice map is of a higher level and bites harder');
  assert.notDeepEqual(MAPS[0].land.layCamps(false), MAPS[1].land.layCamps(false)); assert.notEqual(MAPS[0].land.height(10, 10), MAPS[1].land.height(10, 10)); assert.notDeepEqual(MAPS[0].land.GATE, MAPS[1].land.THRONE);
  assert.equal(MAPS[0].land.EDGE, EDGE); assert.deepEqual(MAPS[0].land.layCamps(false), layCamps(false), 'the first map is Rustbone Field as before');
});

test('the land is pure numbers: the same camps every time, all inside the edge and off the gate and the throne', () => {
  const a = layCamps(false), b = layCamps(false); assert.deepEqual(a, b); assert.equal(a.length, 24); assert.ok(a[0].boss && a[0].x === THRONE.x);
  for (const c of a.slice(1)) { assert.ok(Math.hypot(c.x, c.z) < EDGE - c.r, 'inside'); assert.ok(Math.hypot(c.x - GATE.x, c.z - GATE.z) > 19 - 1e-9, 'off the gate mouth'); assert.ok(lava(c.x, c.z) < .3, 'not in fire'); }
  assert.ok(layCamps(true).every(c => Object.values(c.mix).reduce((s, n) => s + n, 0) <= 20), 'the touch layout is lighter');
});
test('what blocks the way: fire rows, walls with a gap where the arch is, a circle per pillar', () => {
  const f = fireSolids(), w = wallSolids(), p = pillarSolids(); assert.ok(f.length > 20 && f.every(s => s.r > 0 && lava(s.x, s.z) > .85));
  assert.equal(w.length, WALLS.length + WALLS.filter(x => x[5]).length); assert.ok(w.every(s => s.w > 0 && s.d === 1.2)); assert.equal(p.length, PILLARS.length);
  const sc = scatter(); assert.equal(solids().length, f.length + w.length + p.length + sc.graves.length + sc.trees.length + sc.rocks.length + sc.spires.length, 'the loose things block too'); assert.ok(road(0, 20) > .5 && road(60, 60) < .05); assert.ok(height(0, 0) < 2 && height(EDGE + 30, 0) > 8, 'the ground rises past the edge');
});

test('the scatter of graves, dead trees, big rocks and crystal spires is part of the land, so the server blocks the same spots the browser draws', () => {
  for (const m of MAPS) {
    const L = m.land, s = L.scatter(); assert.deepEqual(s, L.scatter(), 'the same every time'); const base = L.pillarSolids(L.wallSolids(L.fireSolids())), clear = (x, z, pad) => base.every(b => Math.hypot(b.x - x, b.z - z) >= (b.r || 5) + pad);
    assert.ok(s.graves.length >= 18 && s.trees.length >= 30 && s.rocks.length >= 40, m.id + ' has graves, trees and rocks'); assert.ok(m.id === 'rust' ? s.spires.length === 0 : s.spires.length >= 40 && s.spires.length <= 44, m.id + ' spires: ' + s.spires.length);
    for (const g of s.graves) assert.ok(Math.hypot(g.x, g.z) <= L.EDGE - 4 && L.lava(g.x, g.z) <= .1 && g.h > 1, 'a grave inside the edge and out of fire');
    for (const t of s.trees) assert.ok(L.road(t.x, t.z) <= .05 && L.lava(t.x, t.z) <= .02 && Math.hypot(t.x - L.GATE.x, t.z - L.GATE.z) >= 10 && Math.hypot(t.x - L.THRONE.x, t.z - L.THRONE.z) >= 19 && clear(t.x, t.z, 2.5) && t.s > 0 && t.a >= 0, 'a tree off the road, out of fire, away from the gate, the throne and the walls');
    for (const r of s.rocks) assert.ok(L.road(r.x, r.z) <= .1 && Math.hypot(r.x - L.THRONE.x, r.z - L.THRONE.z) >= 17 && clear(r.x, r.z, 2.4) && r.s > 0, 'a rock off the road and the throne');
    for (const p of s.spires) assert.ok(L.road(p.x, p.z) <= .05 && L.lava(p.x, p.z) <= .05 && Math.hypot(p.x - L.GATE.x, p.z - L.GATE.z) >= 12 && p.h > 3 && p.s > 0, 'a spire off the road, out of fire and away from the gate');
    const all = L.solids(); assert.equal(all.length, base.length + s.graves.length + s.trees.length + s.rocks.length + s.spires.length, m.id + ': the solids include the scatter'); assert.ok(all.some(o => o.r > 1.5), 'big rocks block widely');
  }
});

test('every map has its own signature monster: a Thai name, a known kind, its own colour and a story, rarer than a camp', () => {
  const names = new Set();
  for (const m of MAPS) {
    const s = m.sig; assert.ok(s, m.id + ' has no signature monster');
    assert.match(s.n, /[\u0E00-\u0E7F]/); assert.ok(KINDS[s.kind], s.kind + ' is not a monster kind'); assert.match(s.col, /^#[0-9a-f]{6}$/i); assert.ok(s.d.length > 10);
    assert.ok(s.every >= 40 && s.hp >= 4 && s.dmg >= 1.4 && s.size >= 1.4 && s.xp >= 8, m.id + ' signature is too tame');
    names.add(s.n);
  }
  assert.equal(names.size, MAPS.length, 'each map names its own');
});
