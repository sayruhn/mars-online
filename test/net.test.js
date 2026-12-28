import test from 'node:test';
import assert from 'node:assert/strict';
import { Others, serverUrl, probeUrl, roster, board } from '../js/net.js';
import { CLASSES } from '../js/data.js';

test('the server address: the page\'s own host by default, ?server= to point elsewhere, off to play alone', () => {
  const at = (href) => serverUrl(new URL(href));
  assert.equal(at('http://127.0.0.1:5200/'), 'ws://127.0.0.1:5200/ws'); assert.equal(at('https://sayruhn.github.io/mars-online/'), 'wss://mars-online.onrender.com/ws', 'the public site looks for the game server on Render'); assert.equal(probeUrl('wss://mars-online.onrender.com/ws'), 'https://mars-online.onrender.com/online', 'the probe asks that server, not the page host'); assert.equal(probeUrl('ws://127.0.0.1:5200/ws'), 'http://127.0.0.1:5200/online');
  assert.equal(at('https://sayruhn.github.io/mars-online/?server=wss://play.example.com'), 'wss://play.example.com/ws'); assert.equal(at('http://x/?server=https://play.example.com/'), 'wss://play.example.com/ws');
  assert.equal(at('http://x/?server=off'), null); assert.equal(at('file:///Users/me/index.html'), null);
});
test('the others: appear from a snapshot, slide to where the server put them, and leave when they stop being listed', () => {
  const O = new Others(); O.absorb([{ id: 'g2', name: 'Bob', cls: 'zephyr', job: 1, level: 51, x: 4, z: 6, yaw: 1, run: 1, act: null, alive: true }], 'town');
  assert.equal(O.list().length, 1); const b = O.get('g2'); assert.equal(b.name, 'Bob'); assert.equal(b.x, 4, 'a newcomer stands where the server says at once'); assert.equal(b.map, 'town');
  O.absorb([{ id: 'g2', name: 'Bob', cls: 'zephyr', job: 1, level: 51, x: 8, z: 6, yaw: 1, run: 1, act: 'cast', alive: true }], 'town'); assert.equal(b.x, 4); assert.equal(b.tx, 8); assert.equal(b.act, 'cast', 'a new act is taken as it comes');
  O.follow(.1); assert.ok(b.x > 4 && b.x < 8); assert.ok(b.vx > 0, 'the speed drives the running animation'); O.follow(2); assert.ok(Math.abs(b.x - 8) < .02);
  O.absorb([], 'town'); assert.equal(O.list().length, 0); assert.deepEqual(O.gone.splice(0).map(p => p.id), ['g2'], 'the leaver is handed back once so its figure can be reused');
  O.absorb([{ id: 'g3', name: '', cls: 'nothing', x: 'a' }], 'field'); const c = O.get('g3'); assert.equal(c.cls, 'ironvow'); assert.equal(c.x, 0); assert.equal(c.name, 'นักล่า');
});

test('the roster: me first, then everyone on my map by level, then the other maps and the town with their counts', () => {
  const names = { rust: 'ทุ่ง', frost: 'ธาร', star: 'เหว' }, counts = { rust: 3, frost: 2, star: 0 };
  const me = { name: 'Ann', cls: 'ironvow', job: 1, level: 51, map: 'rust', alive: true };
  const others = [{ name: 'Bob', cls: 'zephyr', job: 0, level: 12, alive: true, map: 'rust' }, { name: 'Cy', cls: 'moonseer', job: 1, level: 60, alive: false, map: 'rust' }];
  const r = roster(me, others, counts, names, 7);
  assert.deepEqual(r.here.map(p => p.name), ['Ann', 'Cy', 'Bob']);
  assert.equal(r.here[0].me, true); assert.equal(r.here[1].me, false); assert.equal(r.here[0].role, 'อัศวินมังกร'); assert.equal(r.here[2].role, 'นักธนู'); assert.equal(r.here[1].alive, false); assert.equal(r.here[2].level, 12);
  assert.deepEqual(r.away, [{ id: 'frost', n: 'ธาร', count: 2 }, { id: 'town', n: 'เมือง', count: 2 }], 'other maps with people, then the town (7 online, 5 on the fields)');
  const t = roster({ ...me, map: 'town' }, [], counts, names, 7);
  assert.equal(t.here.length, 1); assert.deepEqual(t.away.map(a => [a.id, a.count]), [['rust', 3], ['frost', 2]]);
  const alone = roster(me, [], {}, names, 1); assert.equal(alone.here.length, 1); assert.deepEqual(alone.away, []);
});

test('others carry their kills and the roster shows them', () => {
  const O = new Others(); O.absorb([{ id: 'g2', name: 'Bob', cls: 'zephyr', job: 1, level: 51, kills: 77, x: 0, z: 0, yaw: 0, run: 0, act: null, alive: true }], 'rust');
  assert.equal(O.get('g2').kills, 77); O.absorb([{ id: 'g2', name: 'Bob', cls: 'zephyr', job: 1, level: 51, kills: 'no', x: 0, z: 0, yaw: 0, run: 0, act: null, alive: true }], 'rust'); assert.equal(O.get('g2').kills, 77, 'nonsense keeps the old count');
  const r = roster({ name: 'Ann', cls: 'ironvow', job: 0, level: 3, map: 'rust', alive: true, kills: 9 }, O.list(), { rust: 2 }, {}, 2);
  assert.deepEqual(r.here.map(p => [p.name, p.kills]), [['Ann', 9], ['Bob', 77]]);
});

test('the board: the chosen list ranked with me marked; nothing without a server or for a map it does not know', () => {
  const top = { all: [{ name: 'Bob', cls: 'zephyr', job: 1, kills: 40 }, { name: 'Ann', cls: 'ironvow', job: 0, kills: 9 }], maps: { rust: [{ name: 'Ann', cls: 'ironvow', job: 0, kills: 9 }], frost: [] } }, me = { name: 'Ann', cls: 'ironvow' };
  const Z = CLASSES.find(c => c.id === 'zephyr'), I = CLASSES.find(c => c.id === 'ironvow');
  assert.deepEqual(board(top, 'all', me).map(p => [p.rank, p.name, p.role, p.kills, p.me]), [[1, 'Bob', Z.job2.role, 40, false], [2, 'Ann', I.role, 9, true]]);
  assert.deepEqual(board(top, 'rust', me).map(p => [p.rank, p.name, p.me]), [[1, 'Ann', true]]);
  assert.deepEqual(board(top, 'frost', me), []); assert.deepEqual(board(top, 'nope', me), []); assert.deepEqual(board(null, 'all', me), []); assert.deepEqual(board({ all: 'x' }, 'all', me), []);
  assert.deepEqual(board(top, 'all', { name: 'Ann', cls: 'zephyr' }).map(p => p.me), [false, false], 'the same name in another class is not me');
});
