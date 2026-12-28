import test from 'node:test';
import assert from 'node:assert/strict';
import { offers, buy, gearPow, priceOf, RANK } from '../js/shop.js';
import { Char } from '../js/char.js';
import { CLASSES, WARES } from '../js/data.js';
import { SLOTS, rollLoot } from '../js/war.js';
import { rng } from '../js/rng.js';

test('the trader lays out one rank-1 piece per slot, made for the level, priced about ten times what a worse piece sells for', () => {
  const o = offers(10, {}); assert.deepEqual(o.map(x => x.slot), Object.keys(SLOTS));
  for (const x of o) { assert.equal(x.rank, RANK); assert.equal(x.n, WARES[x.slot]); assert.ok(/[\u0E00-\u0E7F]/.test(x.n), 'a Thai name'); assert.equal(x.pow, gearPow(10)); assert.equal(x.price, priceOf(x.pow)); assert.equal(x.worn, 0); assert.equal(x.up, x.pow); }
  assert.ok(gearPow(50) > gearPow(10) && gearPow(10) > gearPow(1), 'the piece grows with the level'); assert.ok(priceOf(gearPow(10)) >= 9 * (2 + gearPow(10) * .8), 'about ten times the sell-back');
  // the piece sits inside what a monster of that level drops at that rank
  const r = rng(3), pows = []; for (let i = 0; i < 400; i++) for (const d of rollLoot('brute', { level: 10, rnd: r, chief: true })) if (d.kind === 'gear' && d.rank === RANK) pows.push(d.pow);
  assert.ok(pows.length > 50); assert.ok(Math.min(...pows) <= gearPow(10) && gearPow(10) <= Math.max(...pows), `${gearPow(10)} within ${Math.min(...pows)}..${Math.max(...pows)}`);
  const worn = offers(10, { weapon: { pow: 100 }, ring: { pow: 5 } }); assert.ok(worn[0].up < 0 && worn[0].worn === 100, 'a better worn piece shows as no gain'); assert.equal(worn[3].up, gearPow(10) - 5);
});

test('buying: short of gold nothing moves; a piece no better than the worn one is refused; otherwise the gold goes and the piece is worn, and the same slot cannot be bought twice', () => {
  const h = new Char(CLASSES[0]); h.level = 10; h.gold = 10; const o = offers(10, {})[0];
  assert.deepEqual(buy(h, 'weapon'), { ok: false, why: 'gold' }); assert.equal(h.gold, 10); assert.equal(h.gear.weapon, undefined);
  h.gold = o.price + 5; const r = buy(h, 'weapon'); assert.equal(r.ok, true); assert.equal(r.offer.slot, 'weapon'); assert.equal(h.gold, 5); assert.deepEqual(h.gear.weapon, { kind: 'gear', slot: 'weapon', rank: RANK, n: WARES.weapon, pow: o.pow });
  h.gold = 1e6; assert.deepEqual(buy(h, 'weapon'), { ok: false, why: 'worse' }); assert.equal(h.gold, 1e6, 'nothing taken');
  h.gear.ring = { kind: 'gear', slot: 'ring', rank: 3, n: 'x', pow: 9999 }; assert.equal(buy(h, 'ring').why, 'worse'); assert.equal(buy(h, 'hat').why, 'slot');
  const copy = new Char(CLASSES[0]).load(JSON.parse(JSON.stringify(h.save()))); assert.equal(copy.gear.weapon.n, WARES.weapon, 'a bought piece survives save and load'); assert.equal(copy.gold, 1e6);
});
