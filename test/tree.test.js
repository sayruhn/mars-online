import test from 'node:test';
import assert from 'node:assert/strict';
import { Tree, NODES, BRANCHES, KINDS, PER_POINT, describe } from '../js/tree.js';
import { Char } from '../js/char.js';
import { CLASSES, ITEMS } from '../js/data.js';
import { Slots } from '../js/logic.js';
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`);
const chain = (t, ids, level = 99) => ids.forEach(id => assert.ok(t.take(id, level), 'could not take ' + id));

test('four branches, every node has a Thai name, known kinds and a link into its own branch, one keystone each', () => {
  assert.equal(BRANCHES.length, 4);
  const by = new Map(NODES.map(n => [n.id, n]));
  for (const n of NODES) {
    assert.match(n.n, /[\u0E00-\u0E7F]/, n.id + ' has no Thai name');
    assert.ok(BRANCHES.some(b => b.id === n.b), n.id + ' branch unknown');
    assert.ok(Object.keys(n.m).length > 0 && Object.keys(n.m).every(k => KINDS[k]), n.id + ' has an unknown kind');
    if (n.link) assert.equal(by.get(n.link)?.b, n.b, n.id + ' links outside its branch');
  }
  for (const b of BRANCHES) {
    const own = NODES.filter(n => n.b === b.id);
    assert.ok(own.length >= 6, b.id + ' is too short');
    assert.equal(own.filter(n => n.key).length, 1, b.id + ' needs one keystone');
    assert.equal(own.filter(n => !n.link).length, 1, b.id + ' needs one root node');
  }
  assert.equal(new Set(NODES.map(n => n.id)).size, NODES.length);
});

test('one power point every few levels, spent by taking nodes', () => {
  const t = new Tree();
  assert.equal(PER_POINT, 3);
  assert.equal(t.points(1), 0); assert.equal(t.points(2), 0); assert.equal(t.points(3), 1); assert.equal(t.points(60), 20);
  assert.ok(t.take('m1', 3)); assert.equal(t.points(3), 0); assert.equal(t.points(6), 1);
});

test('nodes open only along the links from the root, and only with a free point', () => {
  const t = new Tree();
  assert.equal(t.canTake('m2', 99), false, 'm2 is behind m1');
  assert.equal(t.canTake('m1', 2), false, 'no point yet');
  assert.ok(t.take('m1', 99)); assert.equal(t.take('m1', 99), false, 'already taken');
  assert.ok(t.canTake('m2', 99)); assert.equal(t.canTake('mK', 99), false);
  assert.equal(t.take('nope', 99), false);
  chain(t, ['m2', 'm3', 'm4', 'm5']); assert.ok(t.canTake('mK', 99));
});

test('a node can be given back only when nothing taken hangs from it; reset clears all', () => {
  const t = new Tree(); chain(t, ['s1', 's2', 's3']);
  assert.equal(t.canDrop('s1'), false); assert.equal(t.drop('s2'), false);
  assert.ok(t.drop('s3')); assert.ok(t.drop('s2')); assert.ok(t.drop('s1')); assert.equal(t.taken.size, 0);
  chain(t, ['w1', 'w2']); t.reset(); assert.equal(t.taken.size, 0); assert.equal(t.points(6), 2);
});

test('the taken nodes add up into one set of multipliers; keystones give and take', () => {
  const t = new Tree(), m0 = t.mods();
  for (const k of ['pow', 'taken', 'cost', 'cd', 'speed', 'area', 'xp']) near(m0[k], 1, 1e-9);
  near(m0.regen, 0); near(m0.mana, 0);
  const path = ['m1', 'm2', 'm3', 'm4', 'm5', 'mK']; chain(t, path);
  const m = t.mods(), pow = NODES.filter(n => path.includes(n.id)).reduce((s, n) => s + (n.m.pow || 0), 0);
  near(m.pow, 1 + pow); assert.ok(m.pow >= 1.6, 'a full might branch should be worth a lot');
  assert.ok(m.taken > 1, 'the might keystone makes the hero take more');
  const s = new Tree(); chain(s, ['s1', 's2', 's3', 's4', 's5', 'sK']);
  const ms = s.mods(); assert.ok(ms.taken < .7 && ms.taken >= .3); assert.ok(ms.regen >= 2); assert.ok(ms.speed < 1, 'the stone keystone slows');
  const i = new Tree(); chain(i, ['i1', 'i2', 'i3', 'i4', 'i5', 'iK']);
  const mi = i.mods(); assert.ok(mi.cd <= .65 && mi.cd >= .4); assert.ok(mi.cost > 1, 'the mind keystone costs mana'); assert.ok(mi.mana >= 4);
  const w = new Tree(); chain(w, ['w1', 'w2', 'w3', 'w4', 'w5', 'wK']);
  const mw = w.mods(); assert.ok(mw.speed >= 1.25); assert.ok(mw.area >= 1.3); assert.ok(mw.xp > 1);
});

test('every node describes itself in Thai with the sign of each change', () => {
  assert.equal(describe({ pow: .08 }), 'ความแรงสกิล +8%');
  assert.equal(describe({ cd: -.06 }), 'คูลดาวน์ -6%');
  assert.equal(describe({ regen: 1.5 }), 'ฟื้นเลือด +1.5 ต่อวินาที');
  assert.equal(describe({ pow: .35, hurt: .2 }), 'ความแรงสกิล +35%, รับความเสียหายมากขึ้น +20%');
  for (const n of NODES) assert.ok(describe(n.m).length > 4);
});

test('save and load keep the taken nodes; broken saves lose the orphans; fit gives back what the level cannot hold', () => {
  const t = new Tree(); chain(t, ['m1', 'm2', 'w1']);
  const u = new Tree().load(t.save()); assert.deepEqual([...u.taken].sort(), ['m1', 'm2', 'w1']);
  const v = new Tree().load(['m2', 'm1', 'w2', 'zzz', 5]); assert.deepEqual([...v.taken].sort(), ['m1', 'm2']);
  assert.equal(new Tree().load('bad').taken.size, 0);
  const f = new Tree(); chain(f, ['s1', 's2', 's3', 's4']); f.fit(9); assert.equal(f.taken.size, 3); assert.ok(f.has('s1') && f.has('s2') && f.has('s3'));
  f.fit(0); assert.equal(f.taken.size, 0);
});

test('a hero carries a power tree in its save and takes it back within its level', () => {
  const c = new Char(CLASSES[1]); assert.ok(c.tree instanceof Tree); c.level = 9;
  assert.ok(c.tree.take('i1', c.level)); const o = c.save(); assert.deepEqual(o.tree, ['i1']);
  const d = new Char(CLASSES[1]).load({ ...o, level: 9, tree: ['i1', 'i2', 'i3', 'i4'] });
  assert.equal(d.tree.taken.size, 3, 'level 9 holds three points'); assert.ok(d.tree.has('i1') && d.tree.has('i2') && d.tree.has('i3'));
  assert.equal(new Char(CLASSES[1]).load({ level: 9 }).tree.taken.size, 0);
});

test('slots can be tuned by the tree: regen, mana, cheaper or dearer skills, faster cooldowns', () => {
  const s = new Slots(CLASSES[0], ITEMS), k = CLASSES[0].skills[0];
  s.tune({ regen: 2, mana: 4, cost: .5, cd: .5 }); s.hp = 50; s.mp = 50; s.tick(1); near(s.hp, 53); near(s.mp, 60);
  assert.equal(s.skill(0), 'ok'); near(s.mp, 60 - k.mp * .5); near(s.s[0], k.cd * .5);
  const p = new Slots(CLASSES[0], ITEMS); p.hp = 50; p.mp = 50; p.tick(1); near(p.hp, 51); near(p.mp, 56);
});
