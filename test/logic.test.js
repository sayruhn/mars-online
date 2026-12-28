import test from 'node:test';
import assert from 'node:assert/strict';
import { moveDir, turn, actionFor, collide, aim, pointAim, aimKind, Slots, Presses, stackLabels, openTo, brewOf, BREW_MAX } from '../js/logic.js';

test('loot labels on the screen are pushed up so they never cover each other, like an action RPG item plate', () => {
  // items: { x, y, w } in pixels, y the bottom of the plate; h the plate height. Gives one y per item, in the same order
  assert.deepEqual(stackLabels([], 20), []);
  const far = stackLabels([{ x: 100, y: 300, w: 80 }, { x: 400, y: 300, w: 80 }], 20); assert.deepEqual(far, [300, 300], 'plates apart in x keep their place');
  const two = stackLabels([{ x: 100, y: 300, w: 80 }, { x: 110, y: 302, w: 80 }], 20); assert.equal(Math.max(...two), 302, 'the lowest plate stays where it is'); assert.ok(Math.abs(two[0] - two[1]) >= 20, 'the other is pushed clear of it');
  const three = stackLabels([{ x: 100, y: 300, w: 80 }, { x: 100, y: 300, w: 80 }, { x: 100, y: 300, w: 80 }], 20); assert.deepEqual([...three].sort((a, b) => b - a), [300, 280, 260], 'a pile stacks upward in steps of h');
  const edge = stackLabels([{ x: 100, y: 300, w: 80 }, { x: 180, y: 300, w: 80 }], 20); assert.deepEqual(edge, [300, 300], 'plates that only touch at the edge do not move');
});
import { CLASSES, ITEMS, KEYS } from '../js/data.js';
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`);

test('WASD walks, opposite keys cancel, diagonals are not faster', () => {
  assert.deepEqual(moveDir(['KeyW']), [0, -1]);
  assert.equal(Math.hypot(...moveDir(['KeyA', 'KeyD'])), 0);
  near(Math.hypot(...moveDir(['KeyW', 'KeyD'])), 1);
});
test('walking follows the camera after it turns', () => { const [x, z] = turn([0, -1], Math.PI / 2); near(x, -1); near(z, 0); const [a, b] = turn([1, 0], Math.PI / 2); near(a, 0); near(b, -1); });
test('number row: 1 to 9 then 0 are skill slots 1 to 10, N M , . are items, the old letters do nothing', () => {
  '1234567890'.split('').forEach((k, i) => assert.deepEqual(actionFor('Digit' + k), { type: 'skill', slot: i }));
  ['KeyN', 'KeyM', 'Comma', 'Period'].forEach((k, i) => assert.deepEqual(actionFor(k), { type: 'item', slot: i }));
  ['KeyH', 'KeyJ', 'KeyL', 'KeyY', 'KeyU', 'KeyI', 'KeyO'].forEach(k => assert.equal(actionFor(k), null)); // K opens the skill window, P the power tree
  assert.deepEqual(actionFor('KeyP'), { type: 'tree' });
});
test('mouse aim: the point under the cursor, held within range, and the way to face', () => {
  let a = pointAim(0, 0, 3, 4, 13, 1); near(a.x, 3); near(a.z, 4); near(a.yaw, Math.atan2(3, 4)); near(a.d, 5);
  a = pointAim(0, 0, 30, 40, 13, 1); near(a.x, 7.8); near(a.z, 10.4); near(a.yaw, Math.atan2(3, 4)); near(a.d, 13);
  a = pointAim(5, 5, 5.1, 5, 13, 1); near(a.yaw, 1); // the cursor on the hero keeps the facing
});
test('each skill is placed at the cursor, aimed toward it, or cast around the hero', () => {
  const by = (c, n) => CLASSES[c].skills.find(s => s.n === n);
  assert.equal(aimKind(by(0, 'อุกกาบาตเพลิง')), 'place'); assert.equal(aimKind(by(1, 'ฝนดาวตก')), 'place'); assert.equal(aimKind(by(1, 'หลุมจันทร์')), 'place');
  assert.equal(aimKind(by(0, 'มังกรระเบิด')), 'self'); assert.equal(aimKind(by(0, 'เลือดมังกร')), 'self'); assert.equal(aimKind(by(0, 'เสียงคำราม')), 'self'); assert.equal(aimKind(by(2, 'ป่าหนาม')), 'self'); assert.equal(aimKind(by(2, 'ศรรอบทิศ')), 'self');
  assert.equal(aimKind(by(1, 'เศษดาว')), 'dir'); assert.equal(aimKind(by(1, 'ลำแสงคราส')), 'dir'); assert.equal(aimKind(by(0, 'พุ่งแทง')), 'dir'); assert.equal(aimKind(by(0, 'เขี้ยวแผ่นดิน')), 'dir'); assert.equal(aimKind(by(2, 'พายุใบไม้')), 'dir');
  const j2 = (i, n) => CLASSES[i].job2.skills.find(s => s.n === n); assert.equal(aimKind(j2(1, 'ดาวหางน้ำแข็ง')), 'place', 'the ice comet is placed'); assert.equal(aimKind(j2(2, 'พายุศร')), 'place', 'the arrow storm is placed'); assert.equal(aimKind(j2(1, 'เงาคราส')), 'self'); assert.equal(aimKind(j2(0, 'พิโรธมังกร')), 'self'); assert.equal(aimKind(j2(0, 'ลมหายใจมังกร')), 'dir'); assert.equal(aimKind(j2(2, 'ศรทะลวงฟ้า')), 'dir');
  CLASSES.forEach(c => c.skills.forEach(s => assert.ok(['place', 'self', 'dir'].includes(aimKind(s)))));
});
test('G goes hunting, B opens the bag', () => { assert.deepEqual(actionFor('KeyG'), { type: 'field' }); assert.deepEqual(actionFor('KeyB'), { type: 'bag' }); });
test('no key does two jobs', () => { const all = [...Object.keys(KEYS.move), ...KEYS.skill, ...KEYS.item, 'Space', 'KeyF', 'KeyQ', 'KeyE', 'KeyC', 'KeyT', 'KeyG', 'KeyB', 'KeyK', 'ShiftLeft', 'ShiftRight']; assert.equal(new Set(all).size, all.length); });
test('K opens the skill window', () => assert.deepEqual(actionFor('KeyK'), { type: 'skills' }));
test('either Shift is the dash key', () => { assert.equal(actionFor('ShiftLeft').type, 'rush'); assert.equal(actionFor('ShiftRight').type, 'rush'); });
test('every class fills all 8 slots', () => CLASSES.forEach(c => { assert.equal(c.skills.length, 8); c.skills.forEach(s => assert.ok(s.n && s.fx && s.act && s.mp > 0 && s.cd > 0)); }));
test('slots 9 and 10 exist but hold no skill yet', () => { const s = new Slots(CLASSES[0], ITEMS); assert.equal(s.s.length, 10); assert.equal(s.skill(8), 'none'); assert.equal(s.skill(9), 'none'); near(s.mp, 100); });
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
test('a brewed-up potion does more: life, mana and the haste seconds grow by level, up to BREW_MAX', () => {
  const s = new Slots(CLASSES[0], ITEMS); assert.deepEqual(s.brew, { hp: 0, mp: 0, haste: 0 }, 'plain potions at the start');
  s.hp = 1; s.item(0); near(s.hp, 1 + brewOf('hp', 0)); assert.equal(brewOf('hp', 0), 50);
  s.brew = { hp: 2, mp: 5, haste: 3 }; s.i = [0, 0, 0, 0]; s.hp = 1; s.item(0); near(s.hp, 1 + brewOf('hp', 2)); assert.ok(brewOf('hp', 2) > 50);
  s.mp = 0; s.item(1); near(s.mp, Math.min(100, brewOf('mp', 5))); assert.ok(brewOf('mp', 5) > brewOf('mp', 0));
  s.item(2); assert.equal(s.haste, brewOf('haste', 3)); assert.ok(brewOf('haste', 3) > 6);
  assert.equal(BREW_MAX, 5); for (const k of ['hp', 'mp', 'haste']) assert.ok(brewOf(k, BREW_MAX) > brewOf(k, BREW_MAX - 1), k + ' still grows at the top');
});
test('a press during another move is remembered briefly, a held key keeps firing', () => {
  const p = new Presses(.45), all = () => true; p.down(2); p.up(2); p.tick(.3); assert.equal(p.next(all), 2); p.tick(.2); assert.equal(p.next(all), null);
  p.down(0); p.done(0); assert.equal(p.next(all), 0); p.down(1); p.done(1); assert.equal(p.next(all), 1); assert.equal(p.next(k => k === 0), 0); p.up(0); p.up(1); assert.equal(p.next(all), null);
});

test('a map can be locked to a job or a level: the tomb opens to second-job heroes only, and the reason is said in Thai', () => {
  assert.deepEqual(openTo({ id: 'rust' }, { job: 0, level: 1 }), { ok: true }, 'a map without a need is open to everyone');
  const tomb = { id: 'tomb', need: { job: 1 } };
  assert.equal(openTo(tomb, { job: 0, level: 99 }).ok, false, 'a first-job hero is kept out whatever the level');
  assert.match(openTo(tomb, { job: 0, level: 60 }).why, /อาชีพ 2/, 'the reason names the second job');
  assert.deepEqual(openTo(tomb, { job: 1, level: 51 }), { ok: true }, 'a second-job hero walks in');
  assert.equal(openTo(tomb).ok, false, 'no hero at all is kept out');
  const deep = { id: 'deep', need: { level: 60 } };
  assert.equal(openTo(deep, { job: 1, level: 59 }).ok, false); assert.match(openTo(deep, { job: 1, level: 59 }).why, /60/); assert.equal(openTo(deep, { job: 0, level: 60 }).ok, true, 'a level need counts only the level');
});
