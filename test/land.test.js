import test from 'node:test';
import assert from 'node:assert/strict';
import { EDGE, GATE, THRONE, lava, road, height, layCamps, solids, fireSolids, wallSolids, pillarSolids, WALLS, PILLARS } from '../js/land.js';
import { MAPS, MAP_OF } from '../js/maps.js';

test('three farming maps, each on its own land: the ice map is harder, the starfall chasm hardest, all laid out the same way every time', () => {
  assert.deepEqual(MAPS.map(m => m.id), ['rust', 'frost', 'star']); assert.equal(MAP_OF.rust, MAPS[0]); assert.equal(MAP_OF.frost, MAPS[1]); assert.equal(MAP_OF.star, MAPS[2]);
  assert.ok(MAPS[2].base >= 50 && MAPS[2].harm > MAPS[1].harm, 'the starfall chasm is for level 50 and up and bites hardest'); assert.ok(Array.isArray(MAPS[2].theme.crystal), 'the chasm has its own crystal colours');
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
  assert.equal(solids().length, f.length + w.length + p.length); assert.ok(road(0, 20) > .5 && road(60, 60) < .05); assert.ok(height(0, 0) < 2 && height(EDGE + 30, 0) > 8, 'the ground rises past the edge');
});
