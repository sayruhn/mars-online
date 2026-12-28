import test from 'node:test';
import assert from 'node:assert/strict';
import { Skills, skillMult, MAX_LV, PER_LEVEL } from '../js/skills.js';
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`);

test('a new hero has every skill at level 1 and no points until level 2', () => {
  const s = new Skills(8); assert.deepEqual(s.lv, [1, 1, 1, 1, 1, 1, 1, 1]); assert.equal(s.spent(), 0);
  assert.equal(s.points(1), 0); assert.equal(s.points(2), PER_LEVEL); assert.equal(s.points(5), 4 * PER_LEVEL);
});
test('each hero level gives points, each point raises one skill by one level and its power', () => {
  const s = new Skills(8); let n = 0; while (s.up(2, 5)) n++; assert.equal(n, 4 * PER_LEVEL); assert.equal(s.lv[2], 1 + 4 * PER_LEVEL); assert.equal(s.points(5), 0);
  assert.equal(s.up(0, 5), false); assert.equal(s.canUp(0, 5), false); assert.equal(s.canUp(0, 6), true);
  near(s.mult(0), 1); near(s.mult(2), skillMult(1 + 4 * PER_LEVEL)); assert.ok(s.mult(2) > 1.4);
});
test('power grows 12 percent per level: level 1 is x1, level 10 is x2.08', () => { near(skillMult(1), 1); near(skillMult(2), 1.12); near(skillMult(MAX_LV), 1 + .12 * (MAX_LV - 1)); assert.equal(MAX_LV, 10); });
test('a skill stops at the top level even with points left, and a slot that is not a skill cannot be raised', () => {
  const s = new Skills(8); for (let i = 0; i < 30; i++) s.up(1, 99); assert.equal(s.lv[1], MAX_LV); assert.equal(s.up(1, 99), false);
  assert.equal(s.up(8, 99), false); assert.equal(s.up(-1, 99), false); assert.equal(s.lv.length, 8);
});
test('saved levels come back; broken or tampered saves are made safe', () => {
  const s = new Skills(8); s.up(3, 9); s.up(3, 9); s.up(7, 9); const t = new Skills(8); t.load(s.save()); assert.deepEqual(t.lv, s.lv);
  const u = new Skills(8); u.load('junk'); assert.deepEqual(u.lv, new Array(8).fill(1)); u.load([99, -2, 'x', 3.7]); assert.deepEqual(u.lv, [MAX_LV, 1, 1, 3, 1, 1, 1, 1]);
  u.fit(4); assert.equal(u.spent(), 3 * PER_LEVEL); assert.ok(u.lv.every(l => l >= 1)); // more spent than a level 4 hero may have: trimmed from the highest skill down
});
