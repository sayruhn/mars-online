import test from 'node:test';
import assert from 'node:assert/strict';
import { EDGE, GATE, THRONE, lava, road, height, layCamps, solids, fireSolids, wallSolids, pillarSolids, WALLS, PILLARS } from '../js/land.js';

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
