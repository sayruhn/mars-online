import test from 'node:test';
import assert from 'node:assert/strict';
import { Char, JOB_LEVEL, JOB_POWER, fromOld } from '../js/char.js';
import { CLASSES, ITEMS } from '../js/data.js';
import { Slots } from '../js/logic.js';
import { War } from '../js/war.js';
import { MAX_LV } from '../js/skills.js';
import { rng } from '../js/rng.js';
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`);
const K = CLASSES[0];

test('every class has a second job with two more skills, and every skill carries a name and a description', () => {
  for (const c of CLASSES) {
    assert.ok(c.job2?.role && c.job2.en && c.job2.about, c.id + ' has no second job');
    assert.equal(c.skills.length, 8); assert.equal(c.job2.skills.length, 2);
    for (const s of [...c.skills, ...c.job2.skills]) { assert.ok(s.n && s.d && s.d.length >= 12, `${c.id} ${s.n}: no description`); assert.ok(s.icon && s.mp > 0 && s.cd > 0 && s.act && s.fx, `${c.id} ${s.n}: numbers missing`); }
  }
});
test('the second-job skills of all three classes have the same mana and cooldown per slot, so no class gets a cheaper ultimate', () => {
  const [a, b, c] = CLASSES.map(k => k.job2.skills);
  for (let i = 0; i < 2; i++) { assert.equal(a[i].mp, b[i].mp); assert.equal(a[i].mp, c[i].mp); assert.equal(a[i].cd, b[i].cd); assert.equal(a[i].cd, c[i].cd); }
  assert.ok(a[1].cd > a[0].cd && a[1].mp > a[0].mp, 'slot 0 is the big one');
});
test('a hero changes job at level 50, not at 49, and only once', () => {
  const h = new Char(K); assert.equal(h.job, 0); assert.equal(h.role(), K.role); assert.equal(JOB_LEVEL, 50);
  h.level = 49; assert.equal(h.canAdvance(), false); assert.equal(h.advance(), false); assert.equal(h.job, 0);
  h.level = 50; assert.equal(h.canAdvance(), true); assert.equal(h.advance(), true); assert.equal(h.job, 1); assert.equal(h.role(), K.job2.role); assert.equal(h.en(), K.job2.en);
  assert.equal(h.canAdvance(), false); assert.equal(h.advance(), false); assert.equal(h.job, 1);
  assert.equal(new Char(K).canAdvance(50), true, 'the level can be given, for a hunt that runs ahead of the record');
});
test('before the change only the first 8 skills can be used or raised; after it all 10', () => {
  const h = new Char(K); h.level = 60; assert.equal(h.skills.length, 8); assert.equal(h.sk.lv.length, 10);
  assert.equal(h.canUp(8), false); assert.equal(h.up(8), false); assert.equal(h.up(0), true);
  const s = new Slots(h, ITEMS); assert.equal(s.skill(8), 'none'); assert.equal(s.skill(9), 'none'); assert.equal(s.skill(0), 'ok');
  h.advance(); assert.equal(h.skills.length, 10); assert.equal(h.skills[8].n, K.job2.skills[0].n); assert.equal(h.canUp(8), true); assert.equal(h.up(9), true); assert.equal(h.sk.lv[9], 2);
  assert.equal(s.skill(8), 'ok'); assert.equal(s.skill(9), 'ok');
});
test('the second job adds 25 percent power', () => { const h = new Char(K); near(h.powerMult(), 1); h.level = 50; h.advance(); near(h.powerMult(), 1 + JOB_POWER); near(JOB_POWER, .25); });
test('a save comes back whole; a job claimed under level 50 and levels on locked skills are made safe', () => {
  const h = new Char(K); h.level = 52; h.xp = 300; h.gold = 1234; h.kills = 9; h.gear = { weapon: { kind: 'gear', slot: 'weapon', rank: 2, n: 'เขี้ยวเถ้า', pow: 40 } }; h.advance(); h.up(8); h.up(0); h.up(0);
  const o = JSON.parse(JSON.stringify(h.save())), b = new Char(K).load(o);
  assert.equal(b.level, 52); assert.equal(b.xp, 300); assert.equal(b.gold, 1234); assert.equal(b.kills, 9); assert.equal(b.job, 1); assert.equal(b.gear.weapon.n, 'เขี้ยวเถ้า'); assert.deepEqual(b.sk.lv, h.sk.lv); assert.equal(b.skills.length, 10);
  const c = new Char(K).load({ level: 10, job: 1, skills: [1, 1, 1, 1, 1, 1, 1, 1, 5, 5] }); assert.equal(c.job, 0); assert.deepEqual(c.sk.lv, [1, 1, 1, 1, 1, 1, 1, 1, 1, 1]);
  const d = new Char(K).load({ level: 60, job: 1, skills: [1, 1, 1, 1, 1, 1, 1, 1, 5, 5] }); assert.equal(d.job, 1); assert.deepEqual(d.sk.lv.slice(8), [5, 5]);
  const e = new Char(K).load({ level: 60, job: 1, skills: new Array(10).fill(MAX_LV) }); assert.equal(e.sk.spent(), 59, 'more levels than 59 points buy are taken back');
  assert.equal(new Char(K).load(null).level, 1); assert.equal(new Char(K).load('junk').job, 0);
});
test('old saves are taken over: the shared hunt record and the class skill levels become the class character', () => {
  const h = fromOld(K, { level: 7, xp: 50, gold: 80, kills: 40, gear: {} }, [1, 2, 1, 1, 1, 1, 4, 1]);
  assert.equal(h.level, 7); assert.equal(h.gold, 80); assert.equal(h.job, 0); assert.deepEqual(h.sk.lv, [1, 2, 1, 1, 1, 1, 4, 1, 1, 1]);
  assert.equal(fromOld(K, null, null).level, 1); assert.equal(fromOld(K, { level: 3 }, null).level, 3);
});
test('the hunt and the character share the same numbers in both directions', () => {
  const h = new Char(K); h.level = 4; h.gold = 10; const w = new War({ camps: [{ x: 0, z: 0, r: 8, mix: { scuttler: 20, hound: 6 } }], rnd: rng(7) }); h.toWar(w); assert.equal(w.level, 4); assert.equal(w.gold, 10); assert.ok(w.mobs.length > 0, 'the camps are filled for this level');
  w.gold += 5; w.gain(1e6); h.fromWar(w); assert.equal(h.gold, 15); assert.ok(h.level > 4); assert.equal(h.job, 0);
});
