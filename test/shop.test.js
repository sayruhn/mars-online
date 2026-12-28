import test from 'node:test';
import assert from 'node:assert/strict';
import { offers, buy, gearPow, priceOf, RANK, brews, brewUp, BREW_PRICE } from '../js/shop.js';
import { brewOf, BREW_MAX } from '../js/logic.js';
import { Char } from '../js/char.js';
import { CLASSES, WARES, ITEMS } from '../js/data.js';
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

test('the herbalist: one row per potion (not the home stone) with the level, what it does now and next and the price of the next level; the top level has no price', () => {
  const h = new Char(CLASSES[0]); assert.deepEqual(h.pots, { hp: 0, mp: 0, haste: 0 }, 'a new hero has plain potions');
  const r = brews(h); assert.deepEqual(r.map(x => x.kind), ['hp', 'mp', 'haste']); assert.equal(BREW_PRICE.length, BREW_MAX);
  for (const x of r) { assert.equal(x.n, ITEMS.find(i => i.kind === x.kind).n); assert.equal(x.lv, 0); assert.equal(x.max, BREW_MAX); assert.equal(x.now, brewOf(x.kind, 0)); assert.equal(x.next, brewOf(x.kind, 1)); assert.equal(x.price, BREW_PRICE[0]); }
  for (let i = 1; i < BREW_PRICE.length; i++) assert.ok(BREW_PRICE[i] > BREW_PRICE[i - 1], 'each level costs more');
  h.pots.hp = BREW_MAX; const top = brews(h)[0]; assert.equal(top.lv, BREW_MAX); assert.equal(top.next, null); assert.equal(top.price, null);
});

test('brewing up: short of gold nothing moves; the gold goes and the level rises; the top level is refused; the home stone is not a potion; the levels survive save and load and junk is clamped', () => {
  const h = new Char(CLASSES[0]); h.gold = BREW_PRICE[0] - 1;
  assert.deepEqual(brewUp(h, 'hp'), { ok: false, why: 'gold' }); assert.equal(h.pots.hp, 0); assert.equal(h.gold, BREW_PRICE[0] - 1);
  h.gold = BREW_PRICE[0] + BREW_PRICE[1]; assert.equal(brewUp(h, 'hp').ok, true); assert.equal(h.pots.hp, 1); assert.equal(h.gold, BREW_PRICE[1]); assert.equal(brewUp(h, 'hp').ok, true); assert.equal(h.pots.hp, 2); assert.equal(h.gold, 0);
  h.gold = 1e9; for (let i = 2; i < BREW_MAX; i++) assert.equal(brewUp(h, 'hp').ok, true); assert.equal(h.pots.hp, BREW_MAX); assert.deepEqual(brewUp(h, 'hp'), { ok: false, why: 'max' }); const left = h.gold;
  assert.deepEqual(brewUp(h, 'home'), { ok: false, why: 'kind' }); assert.deepEqual(brewUp(h, 'tea'), { ok: false, why: 'kind' }); assert.equal(h.gold, left, 'a refusal takes nothing');
  assert.equal(brewUp(h, 'haste').ok, true); assert.equal(h.pots.haste, 1);
  const copy = new Char(CLASSES[0]).load(JSON.parse(JSON.stringify(h.save()))); assert.deepEqual(copy.pots, { hp: BREW_MAX, mp: 0, haste: 1 });
  const junk = new Char(CLASSES[0]).load({ level: 3, pots: { hp: 99, mp: -2, haste: 'x', tea: 4 } }); assert.deepEqual(junk.pots, { hp: BREW_MAX, mp: 0, haste: 0 });
  assert.deepEqual(new Char(CLASSES[0]).load({ level: 3 }).pots, { hp: 0, mp: 0, haste: 0 }, 'an old record without potions');
});
