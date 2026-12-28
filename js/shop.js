// The caravan trader in town: one piece per gear slot, rank เวท (1), made for the hero's level, at a price that keeps the hunt the better way to gear up. Pure rules, tested in Node.
import { SLOTS, gearBase, wear } from './war.js';
import { WARES } from './data.js';

export const RANK = 1;
// the middle of what a monster of this level drops at this rank
export const gearPow = (level, rank = RANK) => Math.max(1, Math.round(gearBase(level, rank)));
// about ten times what a worse piece sells back for (2 + .8 pow)
export const priceOf = pow => 20 + 8 * pow;

// what is on the table for this hero: one offer per slot, with what is worn there now and the gain the piece would bring
export function offers(level, gear = {}) {
  return Object.keys(SLOTS).map(slot => { const pow = gearPow(level), worn = gear[slot]?.pow || 0; return { kind: 'gear', slot, n: WARES[slot], rank: RANK, pow, price: priceOf(pow), worn, up: pow - worn }; });
}
// buy the piece for one slot: 'slot' for a slot the trader has nothing for, 'worse' when what is worn is as good or better, 'gold' when the purse is short; otherwise the gold goes and the piece is worn
export function buy(hero, slot) {
  const o = offers(hero.level, hero.gear).find(o => o.slot === slot); if (!o) return { ok: false, why: 'slot' };
  if (o.up <= 0) return { ok: false, why: 'worse' }; if (hero.gold < o.price) return { ok: false, why: 'gold' };
  hero.gold -= o.price; wear(hero.gear, { kind: 'gear', slot, rank: RANK, n: o.n, pow: o.pow }); return { ok: true, offer: o };
}
