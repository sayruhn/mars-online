import test from 'node:test';
import assert from 'node:assert/strict';
import { KINDS, Grid, War, needXp, power, rollLoot, wear } from '../js/war.js';
import { Slots } from '../js/logic.js';
import { CLASSES, ITEMS } from '../js/data.js';
import { rng } from '../js/rng.js';

const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`), far = { x: 500, z: 500, alive: true };
const camp = (o = {}) => ({ x: 0, z: 0, r: 8, mix: { scuttler: 20, hound: 6 }, ...o });
const make = (camps = [camp()], o = {}) => new War({ camps, rnd: rng(7), ...o });
const run = (w, hero, sec, dt = 1 / 30, each) => { const ev = []; for (let t = 0; t < sec; t += dt) { ev.push(...w.tick(dt, hero)); each?.(t); } return ev; };
const alive = w => w.mobs.filter(m => m.hp > 0);
const one = (kind = 'husk', x = 0, z = 3, o = {}) => { const w = make([], o), m = w.spawn(kind, x, z); m.st = 'idle'; return [w, m]; };

test('the field starts full: every camp has its monsters, inside its circle, one leader each', () => {
  const w = make([camp(), camp({ x: 40, mix: { husk: 12 } })]); assert.equal(alive(w).length, 38);
  for (const m of w.mobs) assert.ok(Math.hypot(m.x - m.camp.x, m.z - m.camp.z) <= m.camp.r + .01);
  for (const c of w.camps) assert.equal(w.mobs.filter(m => m.camp === c && m.chief).length, 1);
});
test('monsters never start inside a rock', () => { const s = [{ x: 0, z: 0, r: 4 }], w = make([camp()], { solids: s }); w.mobs.forEach(m => assert.ok(Math.hypot(m.x, m.z) >= 4)); });
test('they stand still until the hero is close, then the whole pack wakes', () => {
  const w = make(); run(w, { x: 60, z: 0, alive: true }, 1); assert.ok(w.mobs.every(m => !m.awake));
  run(w, { x: 11, z: 0, alive: true }, 1); assert.ok(w.mobs.filter(m => m.awake).length > 20, 'pack mates wake each other');
});
test('a woken monster walks up, stops at arm length and bites', () => {
  const [w, m] = one('husk', 0, 9), h = { x: 0, z: 0, alive: true }, ev = run(w, h, 6); const d = Math.hypot(m.x, m.z);
  assert.ok(d < KINDS.husk.reach + .6 && d > .5, 'distance ' + d); assert.ok(ev.some(e => e.type === 'bite' && e.dmg > 0));
});
test('stepping away during the wind up avoids the bite', () => {
  const [w, m] = one('husk', 0, 1.4), h = { x: 0, z: 0, alive: true }; let ev = []; while (m.st !== 'wind') ev.push(...w.tick(1 / 60, h)); h.x = 12; ev = run(w, h, KINDS.husk.wind + .1, 1 / 60); assert.equal(ev.filter(e => e.type === 'bite').length, 0);
});
test('a dead hero is left alone', () => { const [w] = one('husk', 0, 1.2); assert.equal(run(w, { x: 0, z: 0, alive: false }, 3).length, 0); const [v, m] = one('husk', 0, 1.2), h = { x: 0, z: 0, alive: true }; while (m.st !== 'wind') v.tick(1 / 60, h); h.alive = false; assert.equal(run(v, h, 3).filter(e => e.type === 'bite').length, 0, 'a blow already on its way must stop too'); });
test('a crowd does not melt into one spot', () => {
  const w = make([camp({ mix: { husk: 30 } })]); run(w, { x: 0, z: 0, alive: true }, 6); const L = alive(w); let worst = 9;
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) worst = Math.min(worst, Math.hypot(L[i].x - L[j].x, L[i].z - L[j].z) / (L[i].r + L[j].r)); assert.ok(worst > .55, 'closest pair ' + worst);
});
test('an area hit reaches everything inside the circle and nothing outside', () => {
  const w = make([]), a = w.spawn('husk', 1, 0), b = w.spawn('husk', 2.5, 0), c = w.spawn('husk', 9, 0), got = w.hit(0, 0, 3, 10);
  assert.deepEqual(got.map(g => g.m).sort((p, q) => p.x - q.x), [a, b]); assert.equal(c.hp, c.max); assert.ok(a.hp < a.max && b.hp < b.max);
});
test('one cast counts once per monster when it carries a seen list', () => { const [w, m] = one(), seen = new Set(); w.hit(0, 3, 2, 5, { seen }); const hp = m.hp; assert.equal(w.hit(0, 3, 2, 5, { seen }).length, 0); assert.equal(m.hp, hp); });
test('killing gives experience and a kill, only once, and the dead do not bite', () => {
  const [w, m] = one('husk', 0, 1.2), g = w.hit(0, 1, 3, 1e6); assert.equal(g[0].dead, true); assert.equal(w.kills, 1); assert.equal(w.hit(0, 1, 3, 1e6).length, 0); assert.equal(w.kills, 1);
  const ev = run(w, { x: 0, z: 0, alive: true }, 2); assert.equal(ev.filter(e => e.type === 'bite').length, 0); assert.equal(ev.filter(e => e.type === 'xp').reduce((s, e) => s + e.xp, 0), KINDS.husk.xp); assert.ok(m.hp <= 0);
});
test('a hit wakes the pack even from far away', () => { const [w, m] = one('husk', 0, 30); w.hit(0, 30, 2, 1); assert.ok(m.awake); });
test('pull drags the small ones in; the boss hardly moves', () => {
  const w = make([]), a = w.spawn('scuttler', 5, 0), b = w.spawn('boss', -5, 0); for (let i = 0; i < 30; i++) { w.pull(0, 0, 7, 1 / 30); w.tick(1 / 30, far); } assert.ok(Math.hypot(a.x, a.z) < 1.5, 'small ' + a.x); assert.ok(Math.abs(b.x) > 4);
});
test('a blow pushes monsters back, away from the hero', () => { const [w, m] = one('hound', 0, 2); w.hit(0, 2, 1, 1, { push: 6, from: { x: 0, z: 0 } }); w.tick(1 / 30, { x: 0, z: -90, alive: true }); assert.ok(m.z > 2.05, String(m.z)); });
test('a cleared camp fills again quickly, never on top of the hero', () => {
  const w = make([camp()], { refill: 5 }); w.hit(0, 0, 60, 1e9); assert.equal(alive(w).length, 0); const h = { x: 0, z: 0, alive: true }; let back = 0;
  run(w, h, 9, 1 / 30, () => { for (const m of w.mobs) if (m.st === 'rise' && m.t < .05 && m.hp > 0) { back++; assert.ok(Math.hypot(m.x - h.x, m.z - h.z) > 4.4, 'too close'); } }); assert.ok(back >= 26, 'came back ' + back); assert.equal(alive(w).length, 26);
});
test('bodies are cleaned away so the list does not grow for ever', () => { const w = make([camp()], { refill: 2, rift: 1e9 }); for (let i = 0; i < 12; i++) { w.hit(0, 0, 60, 1e9); run(w, far, 4); } assert.ok(w.mobs.length < 80, String(w.mobs.length)); });
test('monsters that lose the hero go home', () => { const w = make(), h = { x: 11, z: 0, alive: true }; run(w, h, 2); h.x = 400; run(w, h, 14); assert.ok(w.mobs.every(m => !m.awake)); assert.ok(w.mobs.every(m => Math.hypot(m.x, m.z) < 14)); });
test('enough kills open a rift: a second pack rises round the hero and is not refilled', () => {
  const w = make([camp({ mix: { scuttler: 40 } })], { rift: 30, refill: 1e9 }), h = { x: 0, z: 0, alive: true }; w.hit(0, 0, 60, 1e9); const ev = run(w, h, .5), r = ev.find(e => e.type === 'rift'); assert.ok(r); assert.ok(alive(w).length >= 30, String(alive(w).length));
  w.riftNo = 1e9; w.hit(0, 0, 90, 1e9); run(w, h, 20); assert.equal(alive(w).length, 0);
});
test('rift monsters fade when the hero runs away, without giving experience', () => { const w = make([], { rift: 1e9 }), h = { x: 0, z: 0, alive: true }; w.openRift(h); assert.ok(alive(w).length >= 30); h.x = 90; const ev = run(w, h, 8); assert.equal(w.mobs.length, 0); assert.equal(ev.filter(e => e.type === 'xp').length, 0); });
test('leaders are tougher and worth more', () => { const w = make([]), a = w.spawn('husk', 0, 0), b = w.spawn('husk', 5, 0, { chief: true }); assert.ok(b.max > a.max * 2.5); assert.ok(b.xp > a.xp * 3); assert.ok(b.size > a.size); });
test('levels: each needs more, one big gain can pass several', () => {
  for (let l = 1; l < 60; l++) assert.ok(needXp(l + 1) > needXp(l)); const w = make([]); w.gain(needXp(1) + needXp(2) + 3); assert.equal(w.level, 3); near(w.xp, 3);
});
test('damage grows with level, refining and gear', () => { const a = power({ level: 1, tier: 0, gear: {} }); assert.ok(power({ level: 5, tier: 0, gear: {} }) > a); assert.ok(power({ level: 1, tier: 3, gear: {} }) > a); near(power({ level: 1, tier: 0, gear: { weapon: { pow: 10 } } }), a + 10); });
test('monster strength follows the hero level, so the field stays worth farming', () => { const a = make([]).spawn('husk', 0, 0), w = make([]); w.level = 20; assert.ok(w.spawn('husk', 0, 0).max > a.max * 2); });
test('drops: the boss always leaves good gear, small ones only sometimes', () => {
  const R = rng(3); for (let i = 0; i < 40; i++) { const l = rollLoot('boss', { level: 5, rnd: R }); assert.ok(l.some(d => d.kind === 'gear' && d.rank >= 2)); }
  let n = 0, any = 0; for (let i = 0; i < 4000; i++) { const l = rollLoot('scuttler', { level: 5, rnd: R }); any += l.length > 0; n += l.some(d => d.kind === 'gear'); } assert.ok(n > 20 && n < 200, 'gear ' + n); assert.ok(any > 600 && any < 2400, 'any ' + any);
});
test('better gear goes on by itself, worse gear turns into gold', () => {
  const g = {}; let r = wear(g, { kind: 'gear', slot: 'weapon', pow: 12, n: 'a' }); assert.equal(r.worn, true); assert.equal(g.weapon.pow, 12);
  r = wear(g, { kind: 'gear', slot: 'weapon', pow: 9, n: 'b' }); assert.equal(r.worn, false); assert.ok(r.gold > 0); assert.equal(g.weapon.n, 'a');
});
test('drops wait on the ground and fly to a hero who walks by', () => {
  const w = make([]); w.drop({ kind: 'gold', n: 5 }, 0, 6); assert.equal(run(w, { x: 0, z: 0, alive: true }, 1).filter(e => e.type === 'take').length, 0); const ev = run(w, { x: 0, z: 5, alive: true }, 1.5).filter(e => e.type === 'take'); assert.equal(ev.length, 1); assert.equal(ev[0].d.n, 5); assert.equal(w.drops.length, 0);
});
test('the grid finds neighbours over cell borders', () => { const g = new Grid(4), a = { x: 3.9, z: 0 }, b = { x: 4.1, z: 0 }, c = { x: 30, z: 0 }; g.fill([a, b, c]); const got = []; g.near(4, 0, 1, m => got.push(m)); assert.ok(got.includes(a) && got.includes(b) && !got.includes(c)); });
test('nothing breaks on odd input: zero time, zero radius, no camps', () => { const w = make([]); assert.deepEqual(w.tick(0, far), []); assert.deepEqual(w.hit(0, 0, 0, 10), []); w.pull(0, 0, 5, .1); const m = w.spawn('husk', 0, 0); run(w, { x: 0, z: 0, alive: true }, 1); assert.ok(Number.isFinite(m.x) && Number.isFinite(m.z)); });

test('life: hurt, guarded, fallen, healed', () => {
  const s = new Slots(CLASSES[0], ITEMS); assert.equal(s.hurt(30), false); near(s.hp, 70); s.guard = 5; s.hurt(20); near(s.hp, 60); s.guard = 0; assert.equal(s.hurt(500), true); assert.equal(s.hp, 0); s.tick(5); assert.equal(s.hp, 0, 'no healing while down'); s.rise(); assert.equal(s.hp, 100); s.hp = 95; s.heal(20); assert.equal(s.hp, 100);
});
test('most skills hit an area and every attack has a strength', () => {
  for (const c of CLASSES) { const hit = c.skills.filter(s => s.fx !== 'aura'); hit.forEach(s => assert.ok(s.pow > 0, s.n)); const single = hit.filter(s => s.fx === 'bolt' && !s.pierce && !s.splash); assert.equal(single.length, 0, c.name + ' has a skill that hits one monster only'); }
});
test('balance: standing still in a full pack kills, but not in a blink', () => {
  const w = make([camp({ mix: { scuttler: 24, hound: 8, husk: 10 } })]), s = new Slots(CLASSES[0], ITEMS), h = { x: 0, z: 0, alive: true }; let t = 0; while (s.hp > 0 && t < 120) { for (const e of w.tick(1 / 30, h)) if (e.type === 'bite') s.hurt(e.dmg); s.tick(1 / 30); t += 1 / 30; } assert.ok(t > 4 && t < 40, 'lived ' + t.toFixed(1) + ' s');
});
test('balance: a level 1 hero who keeps casting area skills clears a pack in well under half a minute', () => {
  const w = make([camp({ mix: { scuttler: 24, hound: 8, husk: 10 } })], { refill: 1e9, rift: 1e9 }), h = { x: 0, z: 0, alive: true }, p = power({ level: 1, tier: 0, gear: {} }); let t = 0, n = 0; while (alive(w).length && t < 60) { w.tick(1 / 30, h); t += 1 / 30; if (t > n * .8) { n++; w.hit(h.x, h.z, 3.8, p); } } assert.ok(t > 3 && t < 28, t.toFixed(1) + ' s');
});
test('speed: 650 monsters all chasing stay under 3 ms per step', () => {
  const w = make(Array.from({ length: 13 }, (_, i) => camp({ x: Math.sin(i) * 14, z: Math.cos(i) * 14, mix: { scuttler: 30, hound: 12, husk: 8 } }))), h = { x: 0, z: 0, alive: true }; run(w, h, 1); w.mobs.forEach(m => m.awake = true); const t = performance.now(), n = 200; for (let i = 0; i < n; i++) { h.x = Math.sin(i / 20) * 6; w.tick(1 / 60, h); } const ms = (performance.now() - t) / n; assert.equal(alive(w).length, 650); assert.ok(ms < 3, ms.toFixed(2) + ' ms');
});
test('a far skill goes to the thickest part of the pack, not to the nearest straggler', () => {
  const w = make([]); w.spawn('scuttler', 0, 3); for (let i = 0; i < 6; i++) w.spawn('scuttler', 6 + (i % 3) * .6, 6 + i * .3); const t = w.crowd(0, 0, 0, 12, 4); assert.ok(t.x > 5, 'x ' + t.x);
});
test('the thickest part must be ahead or at arm length, in range and alive', () => {
  const w = make([]); for (let i = 0; i < 5; i++) w.spawn('husk', i * .5, -9); const m = w.spawn('husk', 0, 7); assert.equal(w.crowd(0, 0, 0, 12, 3), m); assert.equal(w.crowd(0, 0, 0, 5, 3), null); m.hp = 0; assert.equal(w.crowd(0, 0, 0, 12, 3), null);
});
test('progress survives a visit to town and a reload', () => {
  const w = make([]); w.gain(500); w.take({ d: { kind: 'gold', n: 40 } }); w.take({ d: { kind: 'gear', slot: 'ring', rank: 2, n: 'x', pow: 30 } }); w.kills = 12; const text = JSON.stringify(w.save()), v = make([]); v.load(JSON.parse(text));
  for (const k of ['level', 'xp', 'gold', 'kills']) assert.equal(v[k], w[k], k); assert.deepEqual(v.gear, w.gear); assert.equal(v.riftAt, v.kills);
});
test('a broken save is ignored piece by piece, never trusted', () => {
  const w = make([]); for (const bad of [null, 'x', 7, [], { level: -4, xp: 'a', gold: NaN, kills: Infinity, gear: { hat: { pow: 9 }, ring: { pow: 'big', rank: 1, n: 'r' }, wing: { pow: 5, rank: 99, n: 'w' }, weapon: null } }]) { w.load(bad); assert.equal(w.level, 1); assert.equal(w.xp, 0); assert.equal(w.gold, 0); assert.equal(w.kills, 0); assert.deepEqual(w.gear, {}); }
  w.load({ level: 3, xp: 1e9, gear: { ring: { slot: 'ring', rank: 1, n: '<b>x</b>', pow: 9 } } }); assert.equal(w.level, 3); assert.ok(w.xp < needXp(3)); assert.ok(!/[<>]/.test(w.gear.ring.n));
});
test('monsters that stand ready when the hero levels up away from them grow with the level', () => {
  const w = make([camp({ x: 60 })]); w.load({ level: 6 }); const hp = Math.max(...w.mobs.filter(m => !m.chief && m.kind === 'scuttler').map(m => m.max)); assert.ok(hp > KINDS.scuttler.hp * 1.5, 'hp ' + hp);
});
test('coming back to the field: nobody chases, everyone is healed and home, old loot is gone', () => {
  const w = make(), h = { x: 0, z: 9, alive: true }; run(w, h, 2); w.hit(0, 0, 3, 40); w.drop({ kind: 'gold', n: 5 }, 0, 0); w.openRift(h); w.reset(); assert.equal(w.mobs.length, 26); assert.ok(w.mobs.every(m => !m.awake && m.hp === m.max && !m.rift)); assert.equal(w.drops.length, 0);
});
test('the Rust King calls his guard at 60 and 30 percent of his life, once each, and it rises round him', () => {
  const [w, b] = one('boss', 0, 0), h = { x: 0, z: 12, alive: true }; let ev = run(w, h, .5); assert.equal(ev.filter(e => e.type === 'phase').length, 0);
  b.hp = b.max * .59; ev = run(w, h, .3); const p1 = ev.filter(e => e.type === 'phase'); assert.equal(p1.length, 1); assert.equal(p1[0].n, 1); assert.equal(p1[0].m, b);
  const guard = w.mobs.filter(m => m !== b && m.hp > 0); assert.ok(guard.length >= 6, 'guard ' + guard.length); for (const g of guard) { const d = Math.hypot(g.x - b.x, g.z - b.z); assert.ok(d > 2 && d < 8, 'distance ' + d); assert.ok(g.awake); }
  b.hp = b.max * .5; ev = run(w, h, .5); assert.equal(ev.filter(e => e.type === 'phase').length, 0, 'no second call in the same phase');
  b.hp = b.max * .29; ev = run(w, h, .3); const p2 = ev.filter(e => e.type === 'phase'); assert.equal(p2.length, 1); assert.equal(p2[0].n, 2); assert.ok(w.mobs.some(m => m.kind === 'brute' && m.hp > 0), 'the second call brings a brute');
});
test('each call shakes the ground: a warning ring first, then a blow that only reaches a hero who stays', () => {
  for (const [z, hurt] of [[3, true], [14, false]]) { const [w, b] = one('boss', 0, 0), h = { x: 0, z, alive: true }; run(w, h, .2); b.hp = b.max * .5; const ev = run(w, h, 2.2); const warn = ev.find(e => e.type === 'warn' && e.r >= 6), slam = ev.find(e => e.type === 'slam' && e.r >= 6); assert.ok(warn && slam, 'ring and blow'); assert.ok(warn.T >= .8, 'time to step out'); assert.equal(ev.some(e => e.type === 'bite' && e.m === b && e.dmg > 0), hurt, 'hero at ' + z); }
});
test('when the king falls his guard crumbles with him: no kills, no loot for them, and the court is clear within a second', () => {
  const [w, b] = one('boss', 0, 0), h = { x: 0, z: 12, alive: true }; b.hp = b.max * .2; run(w, h, .3); const guard = w.mobs.filter(m => m.guard === b); assert.ok(guard.length >= 6); const kills = w.kills, drops = w.drops.length;
  w.hit(0, 0, 1.8, 1e9); run(w, h, 1); assert.equal(w.kills, kills + 1, 'only the king counts'); assert.ok(guard.every(m => m.hp <= 0), 'guard gone'); assert.ok(w.drops.length > drops, 'the king left his loot'); assert.ok(w.drops.filter(d => d.d.kind === 'gear' && d.d.rank === 3).length >= 1, 'a legendary piece');
});

// ----- several heroes in one field (the online game) -----
test('with several heroes each monster chases and bites the nearest one, and the bite names the hero', () => {
  const w = make([]), a = { id: 'a', x: 0, z: 0, alive: true }, b = { id: 'b', x: 30, z: 0, alive: true }; w.spawn('husk', 2, 0).st = 'idle'; w.spawn('husk', 28, 0).st = 'idle';
  const ev = run(w, [a, b], 5), bites = ev.filter(e => e.type === 'bite'); assert.ok(bites.some(e => e.who === 'a') && bites.some(e => e.who === 'b'), 'both were bitten');
  for (const m of w.mobs) assert.ok(Math.hypot(m.x - (m.x < 15 ? a.x : b.x), m.z) < KINDS.husk.reach + .6, 'each stays by its own hero');
  const v = make([]); v.spawn('husk', 2, 0).st = 'idle'; const one = run(v, { x: 0, z: 0, alive: true }, 3).filter(e => e.type === 'bite'); assert.ok(one.length > 0 && one.every(e => e.who === undefined), 'a single hero works as before');
});
test('a dead hero is left alone while the live one is still chased', () => {
  const w = make([]), a = { id: 'a', x: 0, z: 0, alive: false }, b = { id: 'b', x: 6, z: 0, alive: true }; w.spawn('husk', 1.5, 0).st = 'idle';
  const ev = run(w, [a, b], 4); assert.ok(ev.filter(e => e.type === 'bite').every(e => e.who === 'b')); assert.ok(ev.some(e => e.type === 'bite'));
});
test('a kill credits the hero who struck; in a shared field the War itself does not level up or keep the loot', () => {
  const w = make([], { shared: true }); w.level = 3; const m = w.spawn('husk', 0, 2); w.hit(0, 2, 1, 1e9, { by: 'b' }); const ev = w.flush();
  assert.ok(m.hp <= 0); assert.deepEqual(ev.filter(e => e.type === 'xp').map(e => [e.xp > 0, e.who]), [[true, 'b']]); assert.equal(w.level, 3); assert.equal(w.xp, 0);
  w.drop({ kind: 'gold', n: 40 }, 0, 0); const t = run(w, [{ id: 'a', x: 0, z: 0, alive: true }], 1).filter(e => e.type === 'take'); assert.equal(t.length, 1); assert.equal(t[0].who, 'a'); assert.equal(t[0].d.n, 40); assert.equal(w.gold, 0, 'the gold is the player\'s, not the field\'s');
  const v = make([]); v.hit(0, 0, 0, 1); assert.equal(v.level, 1); v.drop({ kind: 'gold', n: 40 }, 0, 0); run(v, { x: 0, z: 0, alive: true }, 1); assert.equal(v.gold, 40, 'alone, the field keeps the hero\'s gold as before');
});
test('a drop flies to the nearest hero and only that hero takes it', () => {
  const w = make([], { shared: true }), a = { id: 'a', x: 0, z: 0, alive: true }, b = { id: 'b', x: 4, z: 0, alive: true }; w.drop({ kind: 'gold', n: 5 }, 3, 0);
  const ev = run(w, [a, b], 2).filter(e => e.type === 'take'); assert.equal(ev.length, 1); assert.equal(ev[0].who, 'b');
});
test('a rift opens round the hero whose kill filled it', () => {
  const w = make([camp({ mix: { scuttler: 40 } })], { rift: 30, refill: 1e9, shared: true }), a = { id: 'a', x: 0, z: 0, alive: true }, b = { id: 'b', x: 60, z: 0, alive: true };
  w.hit(0, 0, 60, 1e9, { by: 'b' }); const ev = run(w, [a, b], .5); const r = ev.find(e => e.type === 'rift'); assert.ok(r); assert.equal(r.who, 'b'); assert.ok(Math.hypot(r.x - 60, r.z) < 1);
});

// ----- online: the field as the server sends it -----
const row = (id, kind, x, z, o = {}) => [id, kind, x, z, o.yaw ?? 0, o.hp ?? 40, o.max ?? 40, o.st ?? 'idle', o.awake ?? 0, o.chief ?? 0, o.size ?? 1, o.t ?? 0];
test('online: monsters follow the server rows, new ones appear, gone ones vanish, and nothing is rolled locally', () => {
  const w = new War({ rnd: rng(3), shared: true }); w.mirror([row(7, 'scuttler', 1, 2), row(8, 'hound', 5, 5, { chief: 1, size: 1.4 })], []);
  assert.equal(w.mobs.length, 2); const m = w.mobs.find(m => m.id === 7); assert.equal(m.kind, 'scuttler'); assert.equal(m.x, 1); assert.ok(w.mobs.find(m => m.id === 8).chief);
  w.mirror([row(7, 'scuttler', 3, 2, { hp: 10, st: 'run', awake: 1 })], [[90, 4, 4, { kind: 'gold', n: 3 }, 0]]); assert.equal(w.mobs.length, 1, 'the hound is gone'); assert.equal(m.hp, 10); assert.equal(m.st, 'run'); assert.equal(m.x, 1, 'the body has not moved yet'); assert.equal(m.tx, 3, 'but knows where to go');
  w.follow(.1); assert.ok(m.x > 1 && m.x < 3, 'it slides toward the server position'); assert.ok(m.sp > 0, 'and moves like a runner'); w.follow(1); w.follow(1); assert.ok(Math.abs(m.x - 3) < .01);
  assert.equal(w.drops.length, 1); assert.equal(w.drops[0].d.n, 3); w.mirror([row(7, 'scuttler', 3, 2)], []); assert.equal(w.drops.length, 0, 'the drop was taken');
  w.mirror([row(7, 'scuttler', 3, 2), row(9, 'boss', 6, 2, { hp: 50, max: 50 })], []); w.hit(4, 2, 4, 1e6, { by: 'me' }); assert.equal(m.st, 'die', 'a local hit still fells the monster for feedback'); assert.equal(w.mobs.find(m => m.id === 9).st, 'die'); assert.equal(w.drops.length, 0, 'but rolls no loot of its own, not even for the boss: the server does that'); assert.equal(w.level, 1);
});
test('online: what the server credits lands on this hero even though the field is shared', () => {
  const w = new War({ rnd: rng(3), shared: true }); w.credit(needXp(1)); assert.equal(w.level, 2); assert.equal(w.flush().filter(e => e.type === 'level').length, 1);
  const e = w.receive({ kind: 'gold', n: 25 }); assert.equal(w.gold, 25); assert.equal(e.type, 'take'); const g = w.receive({ kind: 'gear', slot: 'sword', rank: 1, pow: 9, n: 'ดาบ' }); assert.ok(g.worn); assert.equal(w.gear.sword.pow, 9);
  w.gain(999999); assert.equal(w.level, 2, 'plain gain is still ignored in a shared field');
});
test('a map with a base level: its monsters are as strong and as rewarding as that level even for a low hero, and bite harder', () => {
  const a = make([], { base: 25, harm: 1.5 }), b = make([]); a.level = b.level = 3; const ma = a.spawn('scuttler', 0, 3), mb = b.spawn('scuttler', 0, 3);
  near(ma.max / mb.max, (1 + .2 * 24) / (1 + .2 * 2), .02); assert.ok(ma.xp > mb.xp * 2.5, 'more experience per kill'); assert.equal(a.lv(), 25); assert.equal(b.lv(), 3);
  a.level = 40; assert.ok(a.spawn('scuttler', 0, 3).max > ma.max, 'above the base the hero level counts');
  const [w, m] = one('husk', 0, 1.4, { harm: 1.5 }), h = { x: 0, z: 0, alive: true }; let ev = []; for (let i = 0; i < 600 && !ev.some(e => e.type === 'bite'); i++) ev.push(...w.tick(1 / 60, h)); const bite = ev.find(e => e.type === 'bite'); assert.ok(bite, 'bitten'); near(bite.dmg, KINDS.husk.dmg * 1.5); void m;
  const loot = []; for (let i = 0; i < 300; i++) loot.push(...rollLoot('brute', { level: a.lv(), rnd: a.rnd })); assert.ok(loot.some(d => d.kind === 'gear' && d.pow > 40), 'gear found there is of that level');
});

test('loot names come from the map: a war made with its own name table drops gear named from it, rank by rank', () => {
  const T = { weapon: ['w0', 'w1', 'w2', 'w3'], armor: ['a0', 'a1', 'a2', 'a3'], wing: ['f0', 'f1', 'f2', 'f3'], ring: ['r0', 'r1', 'r2', 'r3'] }, R = rng(5);
  for (let i = 0; i < 30; i++) for (const d of rollLoot('boss', { level: 9, rnd: R, names: T })) if (d.kind === 'gear') assert.equal(d.n, T[d.slot][d.rank]);
  const w = make([camp({ mix: { boss: 1 } })], { names: T }); w.spawn('boss', 0, 0); w.hit(0, 0, 30, 1e9); const g = w.drops.filter(o => o.d.kind === 'gear'); assert.ok(g.length >= 3); for (const o of g) assert.equal(o.d.n, T[o.d.slot][o.d.rank]);
  const v = make([], {}); v.spawn('boss', 0, 0); v.hit(0, 0, 30, 1e9); assert.ok(v.drops.some(o => o.d.kind === 'gear' && !Object.values(T).flat().includes(o.d.n)), 'without a table the old names stay');
});

test('the power tree can raise the experience a war hands out, shares included', () => {
  const w = make(); w.xpMult = 1.5; w.gain(100); assert.equal(w.xp, 150); w.credit(10); assert.equal(w.xp, 165);
  const u = make(); u.gain(100); assert.equal(u.xp, 100);
});

const SIG = { n: 'เจ้าฝูงหมาเถ้า', kind: 'hound', hp: 10, dmg: 2, speed: 1.2, size: 1.9, every: 5, xp: 12 };
// kill one ordinary monster with one blow
const slay = w => { const m = w.mobs.find(m => m.hp > 0 && !m.sig); w.hit(m.x, m.z, .2, 1e9); return m; };
test('a signature monster: after enough kills one rises near the hero, far bigger and stronger, only one at a time, with its own events', () => {
  const w = make([camp()], { sig: SIG }), hero = { x: 0, z: 30, alive: true }; w.tick(.05, hero);
  assert.equal(w.mobs.filter(m => m.sig).length, 0);
  for (let i = 0; i < 4; i++) slay(w); let ev = w.tick(.05, hero);
  assert.equal(w.mobs.filter(m => m.sig).length, 0, 'four kills are not enough');
  slay(w); ev = w.tick(.05, hero);
  const sig = w.mobs.filter(m => m.sig); assert.equal(sig.length, 1, 'the fifth kill calls it'); const s = sig[0];
  assert.ok(ev.some(e => e.type === 'sig' && e.m === s), 'its rise is announced');
  assert.equal(s.kind, 'hound'); assert.ok(s.awake);
  const d = Math.hypot(s.x - hero.x, s.z - hero.z); assert.ok(d >= 9 && d <= 24, 'rises near the hero, not on top: ' + d);
  const plain = w.mobs.find(m => m.kind === 'hound' && !m.sig && !m.chief);
  near(s.max, plain.max * SIG.hp, 1e-6); near(s.size, SIG.size, 1e-6); assert.equal(s.xp, Math.round(plain.xp * SIG.xp)); assert.ok(s.r > plain.r);
  for (let i = 0; i < 6; i++) slay(w); w.tick(.05, hero);
  assert.equal(w.mobs.filter(m => m.sig && m.hp > 0).length, 1, 'never two at once');
  w.hit(s.x, s.z, .5, 1e9); ev = w.tick(.05, hero);
  assert.ok(ev.some(e => e.type === 'sigdie' && e.m === s), 'its fall is announced');
  assert.ok(w.drops.some(d => d.d.kind === 'gear' && d.d.rank >= 2), 'rare gear always drops');
  assert.ok(w.drops.filter(d => d.d.kind === 'gold').length >= 3, 'and a pile of gold');
  for (let i = 0; i < 5; i++) slay(w); w.tick(.05, hero);
  assert.equal(w.mobs.filter(m => m.sig && m.hp > 0).length, 1, 'after its fall the count starts again');
  assert.equal(make([camp()]).sig, null, 'a map without one never calls any');
});

test('the signature monster bites harder and runs faster than its kind', () => {
  const w = make([], { sig: SIG }), hero = { x: 0, z: 0, alive: true };
  const s = w.spawn('hound', 0, .9, { sig: true, awake: true, st: 'idle' }), p = w.spawn('hound', 0, -.9, { awake: true, st: 'idle' });
  const bites = run(w, hero, 1.2).filter(e => e.type === 'bite');
  const bs = bites.find(e => e.m === s), bp = bites.find(e => e.m === p); assert.ok(bs && bp, 'both bit');
  near(bs.dmg, bp.dmg * SIG.dmg, 1e-6);
  const v = make([], { sig: SIG }), r = v.spawn('hound', 0, 20, { sig: true, awake: true, st: 'idle' }), q = v.spawn('hound', 8, 20, { awake: true, st: 'idle' });
  run(v, { x: 0, z: 0, alive: true }, .5); near((20 - r.z) / (20 - q.z), SIG.speed, .15);
});

test('online: a row can say the monster is the signature one', () => {
  const w = make([]); w.mirror([[1, 'hound', 0, 0, 0, 500, 500, 'run', 1, 0, 1.9, 0, 1], [2, 'hound', 3, 0, 0, 50, 50, 'run', 1, 0, 1, 0]]);
  const s = w.byId.get(1), p = w.byId.get(2); assert.equal(s.sig, true); assert.equal(p.sig, false); near(s.size, 1.9);
});

test('online: a credited kill counts for the hero, a shared slice of experience does not', () => {
  const w = new War({ rnd: rng(3), shared: true }); w.credit(5, true); w.credit(5, true); w.credit(5); assert.equal(w.kills, 2);
});
