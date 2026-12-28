import test from 'node:test';
import assert from 'node:assert/strict';
import { Room, NEAR, SHARE_R, SHARE } from '../server/room.js';
import { rng } from '../js/rng.js';

const camp = (o = {}) => ({ x: 0, z: 0, r: 8, mix: { scuttler: 20, hound: 6 }, ...o });
const make = (camps = [camp()], o = {}) => new Room({ camps, rnd: rng(7), ...o });
const run = (r, sec, dt = 1 / 20) => { for (let t = 0; t < sec; t += dt) r.tick(dt); };

test('players join, are seen by the others in the same place, and leave', () => {
  const r = make(); const a = r.join('a', { name: 'Ann', cls: 'ironvow', job: 0, level: 3 }), b = r.join('b', { name: 'Bob', cls: 'zephyr', job: 1, level: 51 });
  assert.equal(a.map, 'town'); assert.equal(b.map, 'town'); r.tick(.05);
  const sa = r.snapshot('a'); assert.deepEqual(sa.p.map(p => p.id), ['b']); assert.equal(sa.p[0].name, 'Bob'); assert.equal(sa.p[0].job, 1); assert.equal(sa.m, undefined, 'no monsters in town');
  r.move('b', { map: 'field', x: 1, z: 2, yaw: 0, run: 0, alive: true }); r.tick(.05); assert.deepEqual(r.snapshot('a').p, [], 'Bob went out to the field'); assert.deepEqual(r.snapshot('b').p, []);
  r.leave('b'); r.tick(.05); assert.deepEqual(r.snapshot('a').p, []); assert.equal(r.players.size, 1);
});
test('in the field a player is chased and bitten; the bite reaches that player only, and town players get no monsters', () => {
  const r = make([camp({ x: 30, z: 0 })]); r.join('a', { name: 'Ann', cls: 'ironvow' }); r.join('b', { name: 'Bob', cls: 'moonseer' });
  r.move('a', { map: 'field', x: 22, z: 0, yaw: 0, run: 0, alive: true }); run(r, 6);
  const sa = r.snapshot('a'), sb = r.snapshot('b'); assert.ok(sa.ev.some(e => e.type === 'bite' && e.id !== undefined), 'Ann was bitten, with the monster named by id');
  assert.ok(sa.m.length > 0 && sa.m.every(m => typeof m[0] === 'number' && typeof m[1] === 'string'), 'monsters go out as short rows'); assert.equal(sb.m, undefined); assert.equal(sb.ev.filter(e => e.type === 'bite').length, 0);
});
test('a hit from a player credits the experience and the loot to that player; a friend standing near gets only a share', () => {
  const r = make([camp({ x: 10, z: 0, mix: { scuttler: 3 } })]); r.join('a', { name: 'Ann', cls: 'ironvow' }); r.join('b', { name: 'Bob', cls: 'moonseer' });
  for (const id of ['a', 'b']) r.move(id, { map: 'field', x: 10, z: 0, yaw: 0, run: 0, alive: true }); r.tick(.05); r.snapshot('a'); r.snapshot('b');
  r.hit('a', { x: 10, z: 0, r: 9, dmg: 1e6 }); run(r, 1.5); const sa = r.snapshot('a'), sb = r.snapshot('b');
  assert.equal(sa.ev.filter(e => e.type === 'xp').length, 3); assert.ok(sb.ev.filter(e => e.type === 'xp').every(e => e.share === true), 'the friend standing there gets only shares'); assert.equal(sa.ev.filter(e => e.type === 'die').length, 3, 'everyone sees the deaths'); assert.equal(sb.ev.filter(e => e.type === 'die').length, 3);
  assert.ok(sa.ev.filter(e => e.type === 'take').length + sb.ev.filter(e => e.type === 'take').length >= 1, 'the drops were taken by whoever stood there');
});
test('a snapshot carries only the monsters and drops near that player', () => {
  const r = make([camp({ x: 0, z: 0, mix: { scuttler: 5 } }), camp({ x: 200, z: 0, mix: { scuttler: 7 } })]); r.join('a', { name: 'Ann', cls: 'ironvow' }); r.move('a', { map: 'field', x: 0, z: 0, yaw: 0, run: 0, alive: true });
  r.war.drop({ kind: 'gold', n: 1 }, 4, 0); r.war.drop({ kind: 'gold', n: 1 }, 190, 0); r.tick(.05); const s = r.snapshot('a'); assert.equal(s.m.length, 5); assert.ok(s.m.every(m => Math.hypot(m[2], m[3]) < NEAR)); assert.equal(s.d.length, 1);
});
test('a cast by one player reaches the others in the same place, not the caster', () => {
  const r = make(); for (const id of ['a', 'b', 'c']) r.join(id, { name: id, cls: 'zephyr' }); r.move('c', { map: 'field', x: 0, z: 0, yaw: 0, run: 0, alive: true });
  r.cast('a', { n: 3, x: 1, z: 2 }); r.tick(.05); assert.deepEqual(r.snapshot('b').ev.filter(e => e.type === 'cast').map(e => [e.id, e.n]), [['a', 3]]); assert.equal(r.snapshot('a').ev.filter(e => e.type === 'cast').length, 0); assert.equal(r.snapshot('c').ev.filter(e => e.type === 'cast').length, 0);
});
test('bad input cannot break the room: unknown players are ignored, numbers are made safe, damage is capped', () => {
  const r = make([camp({ mix: { scuttler: 2 } })]); r.join('a', { name: '<b>x</b>'.repeat(20), cls: 'nothing', job: 9, level: -3 }); const p = r.players.get('a');
  assert.equal(p.cls, 'ironvow'); assert.equal(p.job, 0); assert.equal(p.level, 1); assert.ok(p.name.length <= 16 && !p.name.includes('<'));
  r.move('zzz', { x: 1 }); r.hit('zzz', { x: 0, z: 0, r: 5, dmg: 9 }); r.cast('zzz', {}); r.leave('zzz');
  r.move('a', { map: 'moon', x: NaN, z: 'far', yaw: Infinity, run: -4, alive: 'yes' }); assert.equal(p.map, 'town'); assert.equal(p.x, 0); assert.equal(p.z, 0); assert.equal(p.yaw, 0); assert.equal(p.run, 0); assert.equal(p.alive, true);
  r.move('a', { map: 'field', x: 0, z: 0, yaw: 0, run: 0, alive: true }); r.hit('a', { x: 0, z: 0, r: 1e9, dmg: Infinity, push: 1e9 }); r.tick(.05); const s = r.snapshot('a'); assert.ok(s.ev.filter(e => e.type === 'die').length <= 2);
  r.hit('a', { x: 0, z: 0, r: 'big', dmg: 'lots' }); r.tick(.05); assert.ok(true, 'still alive');
});
test('one room, several maps: each map runs its own monsters, and a player hears only about the map they stand in', () => {
  const r = new Room({ maps: { rust: { camps: [camp({ x: 10, z: 0, mix: { scuttler: 3 } })] }, frost: { camps: [camp({ x: 10, z: 0, mix: { hound: 4 } })], base: 25, harm: 1.5 } }, rnd: rng(7) });
  assert.deepEqual(r.maps, ['town', 'away', 'rust', 'frost']); r.join('a', { name: 'Ann', cls: 'ironvow' }); r.join('b', { name: 'Bob', cls: 'zephyr' });
  r.move('a', { map: 'rust', x: 10, z: 0, yaw: 0, run: 0, alive: true }); r.move('b', { map: 'frost', x: 10, z: 0, yaw: 0, run: 0, alive: true }); r.tick(.05); assert.deepEqual(r.counts(), { rust: 1, frost: 1 });
  const sa = r.snapshot('a'), sb = r.snapshot('b'); assert.equal(sa.map, 'rust'); assert.deepEqual(sa.p, [], 'Bob is on another map'); assert.equal(sa.m.length, 3); assert.ok(sa.m.every(m => m[1] === 'scuttler')); assert.equal(sb.m.length, 4); assert.ok(sb.m.every(m => m[1] === 'hound')); assert.ok(sb.m[0][6] > sa.m[0][6] * 3, 'the ice map is of a higher level');
  r.hit('a', { x: 10, z: 0, r: 9, dmg: 1e6 }); run(r, 1.5); const ea = r.snapshot('a').ev, eb = r.snapshot('b').ev; assert.equal(ea.filter(e => e.type === 'die').length, 3); assert.equal(eb.filter(e => e.type === 'die').length, 0, 'Bob heard nothing of it'); assert.equal(r.wars.frost.mobs.filter(m => m.hp > 0).length, 4);
  r.move('a', { map: 'moon' }); assert.equal(r.players.get('a').map, 'rust', 'an unknown map is ignored'); r.move('a', { map: 'frost', x: 10, z: 0 }); r.tick(.05); assert.deepEqual(r.snapshot('b').p.map(p => p.id), ['a'], 'now they meet'); assert.deepEqual(r.counts(), { rust: 0, frost: 2 });
});

test('nearby players share the experience of a kill: the striker gets all of it, a friend within SHARE_R gets a share, a far one and one in town get nothing', () => {
  const r = make([camp({ x: 10, z: 0, mix: { scuttler: 3 } })]); r.join('a', { name: 'Ann', cls: 'ironvow' }); r.join('b', { name: 'Bob', cls: 'zephyr' }); r.join('c', { name: 'Cat', cls: 'moonseer' }); r.join('d', { name: 'Dan', cls: 'ironvow' });
  r.move('a', { map: 'field', x: 10, z: 0, yaw: 0, run: 0, alive: true }); r.move('b', { map: 'field', x: 10 + SHARE_R - 1, z: 0, yaw: 0, run: 0, alive: true }); r.move('c', { map: 'field', x: 10 + SHARE_R + 30, z: 0, yaw: 0, run: 0, alive: true }); r.tick(.05);
  r.hit('a', { x: 10, z: 0, r: 9, dmg: 1e6 }); run(r, 1.5);
  const xp = id => r.snapshot(id).ev.filter(e => e.type === 'xp'), xa = xp('a'), xb = xp('b');
  assert.equal(xa.length, 3); assert.ok(xa.every(e => !e.share && e.xp >= 4), 'the striker gets the whole experience');
  assert.equal(xb.length, 3); assert.ok(xb.every((e, i) => e.share === true && e.by === 'Ann' && e.xp === Math.round(xa[i].xp * SHARE)), 'the friend near by gets a share, marked with who struck');
  assert.equal(xp('c').length, 0, 'too far away'); assert.equal(xp('d').length, 0, 'in town'); assert.ok(SHARE_R >= 15 && SHARE > 0 && SHARE < 1);
});

test('the server tells the field when a signature monster rises or falls, by id, and marks it in the rows', () => {
  const sig = { n: 'เจ้าฝูง', kind: 'hound', hp: 10, dmg: 2, speed: 1.2, size: 1.9, every: 1, xp: 12 };
  const r = new Room({ maps: { field: { camps: [{ x: 0, z: 0, r: 8, mix: { scuttler: 6 } }], sig } }, rnd: rng(3) });
  r.join('a', { name: 'Ann', cls: 'ironvow' }); r.move('a', { map: 'field', x: 0, z: 20, yaw: 0, run: 0, alive: true }); r.tick(.05); r.snapshot('a');
  const W = r.wars.field, m = W.mobs.find(m => m.hp > 0); r.hit('a', { x: m.x, z: m.z, r: .2, dmg: 1e6 }); r.tick(.05);
  const s = r.snapshot('a'), big = W.mobs.find(m => m.sig); assert.ok(big, 'one rose on the server');
  assert.ok(s.ev.some(e => e.type === 'sig' && e.id === big.id), 'its rise goes out by id');
  assert.ok(s.m.some(row => row[0] === big.id && row[12] === 1), 'the row marks it'); assert.ok(s.m.some(row => row[0] !== big.id && row[12] === 0));
  r.hit('a', { x: big.x, z: big.z, r: .5, dmg: 1e7 }); r.tick(.05); assert.ok(r.snapshot('a').ev.some(e => e.type === 'sigdie' && e.id === big.id), 'its fall goes out by id');
});

test('players tell the server their kills and everyone sees them; a rare pickup is called out to the others on the map', () => {
  const r = make(); r.join('a', { name: 'Ann', cls: 'ironvow' }); r.join('b', { name: 'Bob', cls: 'zephyr' }); r.join('c', { name: 'Cy', cls: 'moonseer' });
  r.move('a', { map: 'field', x: 10, z: 0, yaw: 0, run: 0, alive: true, kills: 123 }); r.move('b', { map: 'field', x: 30, z: 0, yaw: 0, run: 0, alive: true, kills: 5 }); r.tick(.05);
  assert.equal(r.snapshot('b').p.find(p => p.id === 'a').kills, 123); assert.equal(r.snapshot('a').p.find(p => p.id === 'b').kills, 5);
  r.move('a', { kills: 'x' }); assert.equal(r.players.get('a').kills, 123, 'nonsense is ignored'); r.move('a', { kills: 130.7 }); assert.equal(r.players.get('a').kills, 130);
  r.snapshot('a'); r.snapshot('b'); r.snapshot('c');
  const W = r.wars.field; W.spawn('boss', 10, 1.5, { st: 'idle' }); r.hit('a', { x: 10, z: 1.5, r: 2.5, dmg: 1e9 }); run(r, 3);
  const sa = r.snapshot('a'), sb = r.snapshot('b'), sc = r.snapshot('c');
  const loot = sb.ev.filter(e => e.type === 'loot'); assert.ok(loot.length >= 1, 'Bob hears about the rare drop'); assert.ok(loot.every(e => e.who === 'Ann' && e.rank >= 2 && /[\u0E00-\u0E7F]/.test(e.n)), JSON.stringify(loot));
  assert.ok(sa.ev.some(e => e.type === 'take' && e.d.kind === 'gear'), 'Ann took it'); assert.equal(sa.ev.filter(e => e.type === 'loot').length, 0, 'not told about her own');
  assert.equal(sc.ev.filter(e => e.type === 'loot').length, 0, 'Cy in town hears nothing');
});

test('the server keeps a first-job player out of a map that needs the second job, whatever the client asks', () => {
  const r = new Room({ maps: { field: { camps: [camp()] }, tomb: { camps: [camp({ x: 30, z: 0 })], need: { job: 1 } } }, rnd: rng(7) });
  r.join('a', { name: 'Ann', cls: 'ironvow', job: 0, level: 80 }); r.join('b', { name: 'Bob', cls: 'zephyr', job: 1, level: 51 });
  r.move('a', { map: 'tomb', x: 0, z: 0, yaw: 0, run: 0, alive: true }); r.move('b', { map: 'tomb', x: 0, z: 0, yaw: 0, run: 0, alive: true }); r.tick(.05);
  assert.equal(r.players.get('a').map, 'town', 'Ann stays in town'); assert.equal(r.players.get('b').map, 'tomb', 'Bob is in the tomb'); assert.deepEqual(r.counts(), { field: 0, tomb: 1 });
  r.move('a', { map: 'field', x: 0, z: 0, yaw: 0, run: 0, alive: true }); r.tick(.05); assert.equal(r.players.get('a').map, 'field', 'an open map still takes her');
  r.move('a', { job: 1, map: 'tomb', x: 0, z: 0, yaw: 0, run: 0, alive: true }); r.tick(.05); assert.equal(r.players.get('a').map, 'tomb', 'once she has changed job the tomb opens');
});

test('the top-killers board: every kill the server itself saw, by name and class, per map and in all; reported kills do not count; it outlives a leave and a save and load', () => {
  const r = new Room({ maps: { field: { camps: [] }, tomb: { camps: [] } }, rnd: rng(7) });
  r.join('a', { name: 'Ann', cls: 'ironvow', level: 5 }); r.join('b', { name: 'Bob', cls: 'zephyr', job: 1, level: 51 });
  assert.deepEqual(r.top(), { all: [], maps: { field: [], tomb: [] } }, 'empty at the start');
  r.move('a', { map: 'field', x: 0, z: 0, yaw: 0, run: 0, alive: true, kills: 999 }); r.move('b', { map: 'field', x: 0, z: 0, yaw: 0, run: 0, alive: true }); r.tick(.05);
  let k = 0; const kill = (id, W, n) => { for (let i = 0; i < n; i++) { const m = W.spawn('scuttler', 10 + (k++) * 6, 0, { st: 'idle' }); r.hit(id, { x: m.x, z: m.z, r: .5, dmg: 1e9 }); } r.tick(.05); };
  kill('a', r.wars.field, 3); kill('b', r.wars.field, 1);
  let t = r.top(); assert.deepEqual(t.all.map(p => [p.name, p.cls, p.job, p.kills]), [['Ann', 'ironvow', 0, 3], ['Bob', 'zephyr', 1, 1]], 'the kills the server saw, not the 999 Ann reported');
  assert.deepEqual(t.maps.field.map(p => [p.name, p.kills]), [['Ann', 3], ['Bob', 1]]); assert.deepEqual(t.maps.tomb, []);
  r.move('a', { map: 'tomb', x: 0, z: 0, yaw: 0, run: 0, alive: true }); r.tick(.05); kill('a', r.wars.tomb, 2);
  t = r.top(); assert.deepEqual(t.all.map(p => [p.name, p.kills]), [['Ann', 5], ['Bob', 1]]); assert.deepEqual(t.maps.tomb.map(p => [p.name, p.kills]), [['Ann', 2]]); assert.deepEqual(t.maps.field.map(p => [p.name, p.kills]), [['Ann', 3], ['Bob', 1]]);
  r.leave('a'); assert.equal(r.top().all[0].name, 'Ann', 'a player who left stays on the board');
  const again = new Room({ maps: { field: { camps: [] }, tomb: { camps: [] } }, rnd: rng(7) }); again.load(JSON.parse(JSON.stringify(r.save()))); assert.deepEqual(again.top(), r.top(), 'the board survives a save and a load');
  again.load({ junk: 1 }); again.load(null); assert.deepEqual(again.top(), r.top(), 'junk does not wipe it');
  again.load({ board: { field: [{ name: '<x>', cls: 'ironvow', kills: 4 }, { name: 'Ok', cls: 'nope', kills: 4 }, { name: 'Zed', cls: 'moonseer', kills: -3 }, { name: 'Yu', cls: 'moonseer', job: 1, kills: 2.9 }] } });
  assert.deepEqual(again.top().maps.field.map(p => [p.name, p.cls, p.job, p.kills]), [['Ann', 'ironvow', 0, 3], ['Yu', 'moonseer', 1, 2], ['Bob', 'zephyr', 1, 1]], 'a loaded row needs a clean name, a real class and a whole positive count');
  r.join('c', { name: 'Ann', cls: 'zephyr' }); r.move('c', { map: 'field', x: 0, z: 0, yaw: 0, run: 0, alive: true }); r.tick(.05); kill('c', r.wars.field, 1);
  assert.deepEqual(r.top().all.map(p => [p.name, p.cls, p.kills]), [['Ann', 'ironvow', 5], ['Bob', 'zephyr', 1], ['Ann', 'zephyr', 1]], 'the same name in another class is another row; a tie keeps the earlier hunter first');
  assert.equal(r.top(2).all.length, 2, 'top(n) cuts the list'); assert.equal(r.top(2).maps.field.length, 2);
});
