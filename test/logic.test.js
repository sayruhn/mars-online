import test from 'node:test';
import assert from 'node:assert/strict';
import { moveDir, turn, actionFor, collide, aim, Slots, Presses } from '../js/logic.js';
import { CLASSES, ITEMS, KEYS } from '../js/data.js';
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`);

test('WASD walks, opposite keys cancel, diagonals are not faster', () => {
  assert.deepEqual(moveDir(['KeyW']), [0, -1]);
  assert.equal(Math.hypot(...moveDir(['KeyA', 'KeyD'])), 0);
  near(Math.hypot(...moveDir(['KeyW', 'KeyD'])), 1);
});
test('walking follows the camera after it turns', () => { const [x, z] = turn([0, -1], Math.PI / 2); near(x, -1); near(z, 0); const [a, b] = turn([1, 0], Math.PI / 2); near(a, 0); near(b, -1); });
test('right hand: HJKL then YUIO are skills 1 to 8, N M , . are items', () => {
  'HJKLYUIO'.split('').forEach((k, i) => assert.deepEqual(actionFor('Key' + k), { type: 'skill', slot: i }));
  ['KeyN', 'KeyM', 'Comma', 'Period'].forEach((k, i) => assert.deepEqual(actionFor(k), { type: 'item', slot: i }));
  assert.equal(actionFor('KeyP'), null);
});
test('G goes hunting, B opens the bag', () => { assert.deepEqual(actionFor('KeyG'), { type: 'field' }); assert.deepEqual(actionFor('KeyB'), { type: 'bag' }); });
test('no key does two jobs', () => { const all = [...Object.keys(KEYS.move), ...KEYS.skill, ...KEYS.item, 'Space', 'KeyF', 'KeyQ', 'KeyE', 'KeyC', 'KeyT', 'KeyG', 'KeyB', 'ShiftLeft', 'ShiftRight']; assert.equal(new Set(all).size, all.length); });
test('either Shift is the dash key', () => { assert.equal(actionFor('ShiftLeft').type, 'rush'); assert.equal(actionFor('ShiftRight').type, 'rush'); });
test('every class fills all 8 slots', () => CLASSES.forEach(c => { assert.equal(c.skills.length, 8); c.skills.forEach(s => assert.ok(s.n && s.fx && s.act && s.mp > 0 && s.cd > 0)); }));
test('walls stop the hero: circle, turned box, from inside a box, town edge', () => {
  let [x, z] = collide(1, 0, .5, [{ x: 0, z: 0, r: 2 }]); near(x, 2.5); near(z, 0);
  [x, z] = collide(0, 2.2, .5, [{ x: 0, z: 0, w: 4, d: 8, a: Math.PI / 2 }]); near(z, 2.5); near(x, 0);
  [x, z] = collide(1.8, 0, .5, [{ x: 0, z: 0, w: 4, d: 8 }]); near(x, 2.5);
  [x, z] = collide(100, 0, .5, [], 40); near(x, 40);
  assert.deepEqual(collide(9, 9, .5, [{ x: 0, z: 0, r: 2 }]), [9, 9]);
});
test('aim help: nearest ahead, not behind, but close ones count anywhere', () => {
  const a = { x: 0, z: 8 }, b = { x: 0, z: 5 }, back = { x: 0, z: -6 };
  assert.equal(aim(0, 0, 0, [a, b, back], 14), b); assert.equal(aim(0, 0, 0, [back], 14), null);
  assert.deepEqual(aim(0, 0, 0, [{ x: 0, z: -2 }], 14), { x: 0, z: -2 }); assert.equal(aim(0, 0, 0, [a], 5), null);
});
test('skills cost mana and must recover; potions refill', () => {
  const s = new Slots(CLASSES[0], ITEMS); assert.equal(s.skill(0), 'ok'); near(s.mp, 96); assert.equal(s.skill(0), 'wait'); s.tick(1); assert.equal(s.skill(0), 'ok');
  s.mp = 1; assert.equal(s.skill(3), 'mana'); near(s.mp, 1); assert.equal(s.item(1), 'ok'); near(s.mp, 61); assert.equal(s.item(1), 'wait');
  s.item(2); assert.equal(s.haste, 6); s.tick(7); assert.equal(s.haste, 0);
});
test('a press during another move is remembered briefly, a held key keeps firing', () => {
  const p = new Presses(.45), all = () => true; p.down(2); p.up(2); p.tick(.3); assert.equal(p.next(all), 2); p.tick(.2); assert.equal(p.next(all), null);
  p.down(0); p.done(0); assert.equal(p.next(all), 0); p.down(1); p.done(1); assert.equal(p.next(all), 1); assert.equal(p.next(k => k === 0), 0); p.up(0); p.up(1); assert.equal(p.next(all), null);
});
