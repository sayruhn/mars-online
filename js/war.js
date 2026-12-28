// Rules of the farming map: monster packs, bites, area hits, levels and drops. No drawing, so it runs in Node.
import { collide } from './logic.js';

// hp and xp at level 1. speed m/s, r body radius, reach bite distance, wind seconds of warning, rest pause between bites, mass resists pushes. dmg is a share of the hero's 100 life.
export const KINDS = {
  scuttler: { n: 'แมงสนิม', hp: 125, dmg: .6, speed: 5.3, r: .42, reach: 1.15, wind: .30, rest: .95, sight: 13, mass: .6, xp: 4, gold: .22, globe: .04, gear: .022 },
  hound: { n: 'หมาเถ้า', hp: 235, dmg: 1.3, speed: 6.9, r: .50, reach: 1.5, wind: .38, rest: 1.05, sight: 16, mass: 1, xp: 7, gold: .28, globe: .05, gear: .03 },
  husk: { n: 'ทหารซาก', hp: 370, dmg: 2, speed: 3.7, r: .48, reach: 1.7, wind: .55, rest: 1.0, sight: 13, mass: 1.6, xp: 10, gold: .34, globe: .06, gear: .045 },
  brute: { n: 'ยักษ์เขาเหล็ก', hp: 1700, dmg: 8, speed: 3.1, r: .95, reach: 2.7, wind: .95, rest: 1.3, sight: 15, mass: 6, xp: 48, slam: 2.5, gold: .9, globe: .35, gear: .22 },
  boss: { n: 'ราชาสนิม', hp: 22000, dmg: 15, speed: 3.6, r: 1.5, reach: 4.2, wind: 1.05, rest: 1.1, sight: 19, mass: 60, xp: 900, slam: 4.2, gold: 1, globe: 1, gear: 1, phases: [.6, .3] } };
// what each call of the Rust King brings: his guard rises round him and he shakes the ground
const CALLS = [{ husk: 8 }, { husk: 6, brute: 2 }];
export const SLOTS = { weapon: 'อาวุธ', armor: 'เกราะ', wing: 'ปีก', ring: 'แหวน' };
export const RANKS = [{ n: 'ธรรมดา', col: '#d8d2c4', k: 1 }, { n: 'เวท', col: '#6fa8ff', k: 1.4 }, { n: 'หายาก', col: '#ffd84a', k: 2 }, { n: 'ตำนาน', col: '#ff7a2a', k: 3 }];
// the gear names of the first map, rank by rank; every map carries its own table in maps.js
export const NAMES = { weapon: ['คมเหล็กค้างคืน', 'เขี้ยวเถ้า', 'ดาวตกคมเดียว', 'คำสาบานสุดท้าย'], armor: ['เปลือกสนิม', 'เกราะไฟมอด', 'กระดูกราชา', 'หัวใจโอลิมปัส'], wing: ['ปีกฝุ่น', 'ปีกถ่านแดง', 'ปีกพายุดำ', 'ปีกสุริยคราส'], ring: ['ห่วงโซ่ขาด', 'แหวนตาเถ้า', 'วงโคจรโฟบอส', 'ตราเจ้าสนิม'] };

// A saved record (from the browser or a server) can be old or broken: keep only what makes sense. Used by the hunt and by the character.
export const cleanSave = o => {
  const num = (v, max) => Number.isFinite(v) && v >= 0 ? Math.min(max, Math.floor(v)) : 0, level = Math.max(1, num(o?.level, 99)), gear = {};
  for (const slot in SLOTS) { const g = o?.gear?.[slot]; if (g && num(g.pow, 1e6) && RANKS[g.rank]) gear[slot] = { kind: 'gear', slot, rank: g.rank, n: String(g.n).replace(/[<>&]/g, '').slice(0, 40), pow: num(g.pow, 1e6) }; }
  return { level, xp: Math.min(num(o?.xp, 1e9), needXp(level) - 1), gold: num(o?.gold, 1e12), gear, kills: num(o?.kills, 1e9) };
};
export const needXp = l => Math.round(150 * l ** 1.6 + 60);
export const power = ({ level, tier, gear }) => (100 + 14 * (level - 1) + Object.values(gear).reduce((s, g) => s + g.pow, 0)) * (1 + tier * .12);
const grow = l => 1 + .2 * (l - 1);
// the middle of what a piece of gear of this rank is worth at this level; a drop lands within 15% either side of it
export const gearBase = (level, rank) => (5 + 2.4 * level) * RANKS[rank].k;

// what a signature monster is when the map gives no numbers of its own (an online row can still mark one)
const SIG0 = { hp: 8, dmg: 2, speed: 1.2, size: 1.8, xp: 10 };
export function rollLoot(kind, { level, rnd, chief = false, sig = false, names = NAMES }) {
  const K = KINDS[kind], out = [], boss = kind === 'boss', gear = low => { const q = rnd(), rank = Math.max(low, q < .03 ? 3 : q < .14 ? 2 : q < .45 ? 1 : 0), slot = Object.keys(SLOTS)[Math.floor(rnd() * 4)]; out.push({ kind: 'gear', slot, rank, n: names[slot][rank], pow: Math.max(1, Math.round(gearBase(level, rank) * (.85 + rnd() * .3))) }); };
  if (rnd() < K.gold || chief || sig) for (let i = boss ? 7 : sig ? 3 : chief ? 2 : 1; i--;) out.push({ kind: 'gold', n: Math.round((3 + level * 1.5) * (1 + rnd()) * (K.xp / 8 + .6)) });
  if (rnd() < K.globe) out.push({ kind: rnd() < .55 ? 'life' : 'mana' });
  if (boss) { gear(3); gear(2); gear(2); } else if (sig) { gear(2); if (rnd() < .5) gear(1); } else if (rnd() < (chief ? .5 : K.gear)) gear(chief ? 1 : 0);
  return out;
}
export function wear(gear, d) { const old = gear[d.slot]; if (!old || d.pow > old.pow) { gear[d.slot] = d; return { worn: true, gold: 0, up: d.pow - (old?.pow || 0) }; } return { worn: false, gold: 2 + Math.round(d.pow * .8) }; }

// Buckets of nearby things, so a crowd of hundreds only looks at its neighbours.
export class Grid {
  constructor(cell) { this.c = cell; this.m = new Map(); }
  key(i, j) { return (i + 2048) * 4096 + j + 2048; }
  put(o, x, z) { const k = this.key(Math.floor(x / this.c), Math.floor(z / this.c)), l = this.m.get(k); l ? l.push(o) : this.m.set(k, [o]); }
  fill(list) { this.m.clear(); for (const o of list) this.put(o, o.x, o.z); }
  near(x, z, r, fn) { const c = this.c, a = Math.floor((x - r) / c), b = Math.floor((x + r) / c), p = Math.floor((z - r) / c), q = Math.floor((z + r) / c); for (let i = a; i <= b; i++) for (let j = p; j <= q; j++) { const l = this.m.get(this.key(i, j)); if (l) for (const o of l) fn(o); } }
}

// stands in for a hero when the field is empty (an online room with nobody in it): far away and not alive, so every monster goes back to sleep
const NOBODY = { x: 1e4, z: 1e4, alive: false };
export class War {
  // shared: several heroes farm this field (the online game): kills, loot and levels then belong to the heroes, not to the field
  // base: the monsters are at least this level however low the hero is (a harder map). harm: how much harder they bite than on the first map
  constructor({ camps = [], solids = [], edge = 400, rnd = Math.random, refill = 9, rift = 110, shared = false, base = 1, harm = 1, names = NAMES, sig = null } = {}) {
    Object.assign(this, { solids, edge, rnd, refill, riftNo: rift, shared, base, harm, names, sig }); this.sigAt = 0; this.lastBy = undefined; this.ghost = false; this.xpMult = 1; this.byId = new Map(); this.byDrop = new Map(); this.mobs = []; this.drops = []; this.out = []; this.kills = 0; this.riftAt = 0; this.level = 1; this.xp = 0; this.gold = 0; this.gear = {}; this.id = 0; this.time = 0; this.riftT = 0;
    this.grid = new Grid(2.4); this.walls = new Grid(5); for (const s of solids) { const R = (s.r || Math.hypot(s.w, s.d) / 2) + 2; for (let x = s.x - R; x < s.x + R + 5; x += 5) for (let z = s.z - R; z < s.z + R + 5; z += 5) this.walls.put(s, x, z); }
    this.camps = camps.map(c => ({ ...c, n: Object.values(c.mix).reduce((a, b) => a + b, 0), left: 0, wait: 0 })); for (const c of this.camps) this.settle(c, null, 'idle');
  }
  // keep a body out of rocks and inside the field
  block(x, z, r) { const l = this.walls.m.get(this.walls.key(Math.floor(x / 5), Math.floor(z / 5))); return collide(x, z, r, l || [], this.edge); }
  // the level the monsters are made for: the hero's, or the map's floor if that is higher
  lv() { return Math.max(this.level, this.base); }
  spawn(kind, x, z, { chief = false, camp = null, st = 'rise', awake = false, sig = false } = {}) {
    const K = KINDS[kind], L = this.lv(), g = grow(L), S = this.sig || SIG0, size0 = (chief ? 1.38 : 1) * (.93 + this.rnd() * .14), size = sig ? S.size : size0, hp = K.hp * g * (chief ? 5 : 1) * (sig ? S.hp : 1), a = this.rnd() * 6.283;
    const xp0 = Math.round(K.xp * (1 + .09 * (L - 1)));
    const m = { id: this.id++, kind, K, chief, sig, camp, x, z, hx: x, hz: z, yaw: a, r: K.r * (chief ? 1.25 : 1) * (sig ? 1.6 : 1), size, hp, max: hp, xp: sig ? Math.round(xp0 * S.xp) : Math.round(K.xp * (1 + .09 * (L - 1)) * (chief ? 5 : 1)), st, t: 0, awake, wake: -1, lost: 0, kx: 0, kz: 0, sp: 0, hurt: 0, side: this.rnd() * 2 - 1, wx: 0, wz: 0, seen: 0, phase: 0, guard: null, big: false };
    if (camp) camp.left++; this.mobs.push(m); return m;
  }
  // put the missing monsters of a camp back
  settle(c, hero, st) {
    const have = {}; for (const m of this.mobs) if (m.camp === c && m.hp > 0) have[m.kind] = (have[m.kind] || 0) + 1; let boss = !this.mobs.some(m => m.camp === c && m.hp > 0 && m.chief);
    for (const k in c.mix) for (let i = have[k] || 0; i < c.mix[k]; i++) { let x = c.x, z = c.z; const r = KINDS[k].r;
      for (let t = 0; t < 40; t++) { const a = this.rnd() * 6.283, d = Math.sqrt(this.rnd()) * (c.r - .1); let px = c.x + Math.sin(a) * d, pz = c.z + Math.cos(a) * d; const [bx, bz] = this.block(px, pz, r); if (Math.hypot(bx - px, bz - pz) > .01) continue; if (hero && Math.hypot(px - hero.x, pz - hero.z) < 5) { if (t > 30) { const l = Math.hypot(px - hero.x, pz - hero.z) || 1; px = hero.x + (px - hero.x) / l * 5; pz = hero.z + (pz - hero.z) / l * 5; } else continue; } x = px; z = pz; if (t > 25 || !this.mobs.some(m => m.hp > 0 && Math.abs(m.x - px) < 2 && Math.hypot(m.x - px, m.z - pz) < (m.r + r) * 1.15)) break; }
      const chief = boss && k !== 'boss'; if (chief) boss = false; this.spawn(k, x, z, { camp: c, st, chief }); }
    c.wait = 0;
  }
  // The king at a phase mark: his guard rises in a ring round him and he winds up a quake that covers the court.
  call(b) {
    const n = b.phase++, mix = CALLS[Math.min(n, CALLS.length - 1)], list = []; for (const k in mix) for (let i = 0; i < mix[k]; i++) list.push(k);
    list.forEach((k, i) => { const a = i / list.length * 6.283 + this.rnd() * .3, d = 3.4 + (i % 2) * 1.6 + this.rnd() * .6, [x, z] = this.block(b.x + Math.sin(a) * d, b.z + Math.cos(a) * d, KINDS[k].r); const g = this.spawn(k, x, z, { awake: true }); g.guard = b; g.t = -i * .08; });
    b.st = 'wind'; b.t = 0; b.big = true; b.wx = b.x; b.wz = b.z; const r = b.K.slam * 1.6; this.out.push({ type: 'phase', n: n + 1, m: b }, { type: 'warn', x: b.x, z: b.z, r, T: 1.3 });
  }
  wakeUp(m) { if (m.awake) return; m.awake = true; m.lost = 0; m.wake = -1; for (const o of this.mobs) if (!o.awake && o.wake < 0 && o.hp > 0 && Math.hypot(o.x - m.x, o.z - m.z) < 9) o.wake = .06 + this.rnd() * .45; }
  gain(xp) { if (this.shared) return; this.xp += Math.round(xp * this.xpMult); while (this.xp >= needXp(this.level)) { this.xp -= needXp(this.level); this.level++; this.out.push({ type: 'level', level: this.level }); } }
  drop(d, x, z) { this.drops.push({ d, x, z, t: 0, id: this.id++, fly: 0 }); if (this.drops.length > 160) this.drops.shift(); }

  // Everything inside the circle is hit. seen: monsters this cast already counted. push: metres per second away from `from`.
  hit(x, z, r, dmg, { seen, push = 0, from, by } = {}) {
    const got = []; for (const m of this.mobs) {
      if (m.hp <= 0 || seen?.has(m)) continue; const dx = m.x - x, dz = m.z - z; if (Math.hypot(dx, dz) > r + m.r) continue; seen?.add(m); const crit = this.rnd() < .18, d = Math.max(1, Math.round(dmg * (.88 + this.rnd() * .24) * (crit ? 1.9 : 1))); m.hp -= d; m.hurt = 1; m.lost = 0; this.wakeUp(m);
      if (push) { const fx = m.x - (from?.x ?? x), fz = m.z - (from?.z ?? z), l = Math.hypot(fx, fz) || 1, p = push / m.K.mass; m.kx += fx / l * p; m.kz += fz / l * p; }
      const dead = m.hp <= 0; if (dead) this.fall(m, by); else if (d > m.max * .12 && m.K.mass < 3 && m.st !== 'rise') { m.st = 'hurt'; m.t = 0; } got.push({ m, dmg: d, crit, dead }); }
    return got;
  }
  fall(m, by) { m.st = 'die'; m.t = 0; this.kills++; this.lastBy = by; if (m.camp) m.camp.left--; this.out.push({ type: 'die', m }, { type: 'xp', xp: m.xp, who: by }); if (m.sig) { this.sigAt = this.kills; this.out.push({ type: 'sigdie', m }); } this.gain(m.xp); if (this.ghost) return; for (const d of rollLoot(m.kind, { level: this.lv(), rnd: this.rnd, chief: m.chief, sig: m.sig, names: this.names })) { const a = this.rnd() * 6.283, q = .3 + this.rnd() * (m.kind === 'boss' ? 2.6 : .9), [x, z] = this.block(m.x + Math.sin(a) * q, m.z + Math.cos(a) * q, .3); this.drop(d, x, z); } }
  pull(x, z, r, dt) { for (const m of this.mobs) { if (m.hp <= 0) continue; const dx = x - m.x, dz = z - m.z, d = Math.hypot(dx, dz); if (d > r + m.r || d < .5) continue; const s = Math.min(d, dt * 11 / Math.max(1, m.K.mass)); m.x += dx / d * s; m.z += dz / d * s; this.wakeUp(m); } }
  // the map's signature monster rises a little way off from the hero who earned it, on open ground
  callSig(h) { if (!h) return null; for (let t = 0; t < 40; t++) { const a = this.rnd() * 6.283, d = 12 + this.rnd() * 8, px = h.x + Math.sin(a) * d, pz = h.z + Math.cos(a) * d; if (Math.abs(px) > this.edge - 3 || Math.abs(pz) > this.edge - 3) continue; const [bx, bz] = this.block(px, pz, 1.2); if (Math.hypot(bx - px, bz - pz) > .01) continue; const m = this.spawn(this.sig.kind, px, pz, { sig: true, awake: true }); this.sigAt = this.kills; this.out.push({ type: 'sig', m }); return m; } return null; }
  openRift(hero) { const n = 34 + Math.min(26, this.level * 2), big = this.level > 2 ? 2 : 1; this.riftAt = this.kills; for (let i = 0; i < n; i++) { const a = i / n * 6.283 * 3 + this.rnd() * .4, d = 5.5 + (i % 3) * 1.7 + this.rnd(), [x, z] = this.block(hero.x + Math.sin(a) * d, hero.z + Math.cos(a) * d, .5), k = i < big ? 'brute' : ['scuttler', 'scuttler', 'hound', 'husk'][i % 4]; const m = this.spawn(k, x, z, { chief: i === big, awake: true }); m.rift = true; m.t = -i / n * 1.4; } this.out.push({ type: 'rift', x: hero.x, z: hero.z, r: 9, who: hero.id }); }

  // the nearest live hero to a point, or null
  nearest(hs, x, z) { let best = null, bd = Infinity; for (const h of hs) { if (!h.alive) continue; const d = Math.hypot(h.x - x, h.z - z); if (d < bd) { bd = d; best = h; } } return best; }
  // One step. hero: {id, x, z, alive}, or a list of them: each monster goes for the nearest live one. Gives back what happened: bite, warn, die, xp, level, rift, take.
  tick(dt, heroes) {
    if (dt <= 0) return this.flush(); this.time += dt; const hs = Array.isArray(heroes) ? heroes : [heroes], L = this.mobs, live = []; for (const m of L) if (m.hp > 0) live.push(m); this.grid.fill(live); const up = hs.some(h => h.alive);
    for (const m of live) {
      const K = m.K; m.t += dt; const hero = this.nearest(hs, m.x, m.z) || hs[0] || NOBODY; m.hurt = Math.max(0, m.hurt - dt * 5); const dx = hero.x - m.x, dz = hero.z - m.z, d = Math.hypot(dx, dz) || 1e-6; if (m.guard && m.guard.hp <= 0) { m.hp = 0; m.st = 'die'; m.t = 0; continue; } if (m.st === 'rise') { if (m.t > .9) { m.st = 'idle'; m.t = 0; } else continue; }
      if (!m.awake) { if (m.wake >= 0 && (m.wake -= dt) < 0) { m.wake = -1; m.awake = true; m.lost = 0; } else if (up && d < K.sight) this.wakeUp(m); }
      else if (!up || d > Math.max(26, K.sight * 1.7)) { if ((m.lost += dt) > (up ? 2 : .6)) { m.awake = false; m.st = 'idle'; if (m.rift) { m.hp = 0; m.st = 'die'; m.t = 0; } } } else m.lost = 0;
      if (K.phases && m.phase < K.phases.length && m.hp < m.max * K.phases[m.phase]) this.call(m);
      let vx = 0, vz = 0, face = null; const reach = K.reach * (m.chief ? 1.2 : 1) * (m.sig ? 1.45 : 1), sp = K.speed * (m.sig ? (this.sig || SIG0).speed : 1);
      if (m.st === 'hurt') { if (m.t > .22) { m.st = 'idle'; m.t = 0; } }
      else if (m.st === 'wind') { if (!K.slam) face = [dx, dz]; if (m.t >= (m.big ? 1.3 : K.wind)) { const hitR = K.slam ? K.slam * (m.chief ? 1.25 : 1) * (m.big ? 1.6 : 1) : 0, ok = K.slam ? Math.hypot(hero.x - m.wx, hero.z - m.wz) < hitR + .3 : d < reach + .55; if (K.slam) this.out.push({ type: 'slam', x: m.wx, z: m.wz, r: hitR, m }); if (ok && up) this.out.push({ type: 'bite', dmg: K.dmg * this.harm * (m.chief ? 1.6 : 1) * (m.big ? 1.5 : 1) * (m.sig ? (this.sig || SIG0).dmg : 1), m, who: hero.id }); m.big = false; m.st = 'rest'; m.t = 0; } }
      else if (m.st === 'rest') { face = [dx, dz]; if (m.t > K.rest) { m.st = 'idle'; m.t = 0; } }
      else if (m.awake && up) {
        face = [dx, dz]; if (d <= reach + .1) { m.st = 'wind'; m.t = 0; if (K.slam) { const q = Math.min(d, reach * .8); m.wx = m.x + dx / d * q; m.wz = m.z + dz / d * q; this.out.push({ type: 'warn', x: m.wx, z: m.wz, r: K.slam * (m.chief ? 1.25 : 1), T: K.wind }); } }
        else { const s = Math.min(1, d / 6) * m.side * .55, q = sp / Math.hypot(1, s); vx = (dx / d - dz / d * s) * q; vz = (dz / d + dx / d * s) * q; face = [vx, vz]; m.st = 'run'; }
      } else { const gx = m.hx - m.x, gz = m.hz - m.z, g = Math.hypot(gx, gz); if (g > 1.2) { vx = gx / g * K.speed * .5; vz = gz / g * K.speed * .5; face = [vx, vz]; m.st = 'walk'; } else m.st = 'idle'; }
      // pushes, and room for each other
      if (m.kx || m.kz) { const own = Math.max(0, 1 - Math.hypot(m.kx, m.kz) / 2.5); vx = vx * own + m.kx; vz = vz * own + m.kz; const f = Math.exp(-dt * 7); m.kx *= f; m.kz *= f; if (Math.abs(m.kx) + Math.abs(m.kz) < .05) m.kx = m.kz = 0; }
      let nx = m.x + vx * dt, nz = m.z + vz * dt;
      if (m.awake || vx || vz) { this.grid.near(nx, nz, m.r + 1, o => { if (o === m) return; const ox = nx - o.x, oz = nz - o.z, w = (m.r + o.r) * .94, q = Math.hypot(ox, oz); if (q >= w) return; const k = (w - q) * (o.K.mass / (o.K.mass + K.mass)) * .7; if (q < 1e-4) { nx += Math.sin(m.id) * k; nz += Math.cos(m.id) * k; } else { nx += ox / q * k; nz += oz / q * k; } });
        for (const H of hs) { if (!H.alive) continue; const hx = nx - H.x, hz = nz - H.z, h = Math.hypot(hx, hz), w = m.r + .42; if (h < w) { const k = h < 1e-4 ? 1 : w / h; nx = H.x + (h < 1e-4 ? Math.sin(m.id) * w : hx * k); nz = H.z + (h < 1e-4 ? Math.cos(m.id) * w : hz * k); } } [nx, nz] = this.block(nx, nz, m.r * .8); }
      m.sp = Math.hypot(nx - m.x, nz - m.z) / dt; m.x = nx; m.z = nz; if (face) { let a = Math.atan2(face[0], face[1]) - m.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); m.yaw += a * (1 - Math.exp(-dt * (K.mass > 3 ? 5 : 11))); }
    }
    for (const m of L) if (m.hp <= 0) { m.t += dt; if (m.kx || m.kz) { [m.x, m.z] = this.block(m.x + m.kx * dt, m.z + m.kz * dt, .3); const f = Math.exp(-dt * 5); m.kx *= f; m.kz *= f; } }
    this.mobs = L.filter(m => m.hp > 0 || m.t < 2.2);
    for (const c of this.camps) if (c.left < c.n * .4 && (c.wait += dt) > (c.refill ?? this.refill)) this.settle(c, this.nearest(hs, c.x, c.z), 'rise');
    if (up && this.kills - this.riftAt >= this.riftNo) this.openRift(hs.find(h => h.alive && h.id !== undefined && h.id === this.lastBy) || hs.find(h => h.alive));
    if (this.sig && up && this.kills - this.sigAt >= this.sig.every && !this.mobs.some(m => m.sig && m.hp > 0)) this.callSig(hs.find(h => h.alive && h.id !== undefined && h.id === this.lastBy) || hs.find(h => h.alive));
    for (const o of this.drops) { o.t += dt; const hero = (o.to !== undefined && hs.find(h => h.alive && h.id === o.to)) || this.nearest(hs, o.x, o.z); if (!hero) continue; const dx = hero.x - o.x, dz = hero.z - o.z, d = Math.hypot(dx, dz); if (o.t > .35 && (o.fly || d < 2.6)) { o.to = hero.id; o.fly += dt; const s = Math.min(d, dt * (5 + o.fly * 30)); o.x += dx / (d || 1) * s; o.z += dz / (d || 1) * s; if (d - s < .4) o.gone = true; } if (o.t > 75) o.old = true; }
    for (const o of this.drops) if (o.gone) this.take(o); this.drops = this.drops.filter(o => !o.gone && !o.old); return this.flush();
  }
  // The monster with the most others around it, ahead of the hero (70 degrees each side) or at arm length. r: size of the blast to place.
  crowd(x, z, yaw, range, r) {
    const near = []; for (const m of this.mobs) { if (m.hp <= 0) continue; const dx = m.x - x, dz = m.z - z, d = Math.hypot(dx, dz); if (d > range + r) continue; let a = Math.atan2(dx, dz) - yaw; a = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); near.push({ m, d, ok: d <= range && (a < 1.22 || d < 3) }); }
    let best = null, top = -1; for (const c of near) { if (!c.ok) continue; let n = -c.d * .06; for (const o of near) if (Math.hypot(o.m.x - c.m.x, o.m.z - c.m.z) < r) n += o.m.K.mass > 3 ? 4 : 1; if (n > top) { top = n; best = c.m; } } return best;
  }
  save() { const { level, xp, gold, gear, kills } = this; return { level, xp, gold, gear, kills }; }
  // Saved text can be old or broken: take only what makes sense, then fill the camps again for this level.
  load(o) { if (!o || typeof o !== 'object') return; Object.assign(this, cleanSave(o)); this.riftAt = this.sigAt = this.kills; this.reset(); }
  // everyone home and healed, as if the hero had just arrived
  reset() { this.mobs = []; this.drops = []; this.out = []; this.ghost = false; this.byId.clear(); this.byDrop.clear(); this.riftAt = this.sigAt = this.kills; for (const c of this.camps) { c.left = 0; this.settle(c, null, 'idle'); } }
  take(o) { this.out.push(this.shared ? { type: 'take', d: o.d, who: o.to } : { ...this.receive(o.d), who: o.to }); }
  // what lands on this hero: gold to the purse, gear worn if it is better
  receive(d) { const e = { type: 'take', d }; if (d.kind === 'gold') this.gold += d.n; if (d.kind === 'gear') { Object.assign(e, wear(this.gear, d)); this.gold += e.gold; } return e; }
  // online: what the server credited to this hero, even though the field itself is shared
  credit(xp, kill = false) { if (kill) this.kills++; const s = this.shared; this.shared = false; this.gain(xp); this.shared = s; }
  // online: the field as the server sent it. Monsters and drops follow the rows: new ones are made, gone ones dropped, and the usual drawing code sees the usual mobs.
  mirror(rows = [], drops = []) {
    this.ghost = true; const seen = new Set();
    for (const [id, kind, x, z, yaw, hp, max, st, awake, chief, size, t, sig] of rows) {
      if (!KINDS[kind]) continue; let m = this.byId.get(id); if (!m) { m = this.spawn(kind, x, z, { chief: !!chief, st, awake: !!awake, sig: !!sig }); m.id = id; m.size = size; m.t = t; this.byId.set(id, m); } else if (st !== m.st) { m.st = st; m.t = t; }
      m.tx = x; m.tz = z; m.yaw = yaw; m.hp = hp; m.max = max; m.awake = !!awake; seen.add(id);
    }
    if (seen.size !== this.mobs.length || this.byId.size !== seen.size) { this.mobs = this.mobs.filter(m => seen.has(m.id)); for (const id of [...this.byId.keys()]) if (!seen.has(id)) this.byId.delete(id); }
    const kept = new Set(); for (const [id, x, z, d, fly] of drops) { if (!d || typeof d !== 'object') continue; let o = this.byDrop.get(id); if (!o) { o = { id, d, x, z, t: 0, fly: 0 }; this.drops.push(o); this.byDrop.set(id, o); } o.tx = x; o.tz = z; o.fly = fly ? 1 : 0; kept.add(id); }
    if (kept.size !== this.drops.length || this.byDrop.size !== kept.size) { this.drops = this.drops.filter(o => kept.has(o.id)); for (const id of [...this.byDrop.keys()]) if (!kept.has(id)) this.byDrop.delete(id); }
  }
  // online: between two snapshots everything slides toward where the server last put it
  follow(dt) {
    const k = 1 - Math.exp(-dt * 12); for (const m of this.mobs) { m.t += dt; m.hurt = Math.max(0, m.hurt - dt * 5); if (m.tx === undefined) continue; const ox = m.x, oz = m.z; m.x += (m.tx - m.x) * k; m.z += (m.tz - m.z) * k; m.sp = dt > 0 ? Math.hypot(m.x - ox, m.z - oz) / dt : 0; }
    for (const o of this.drops) { o.t += dt; if (o.tx === undefined) continue; o.x += (o.tx - o.x) * k; o.z += (o.tz - o.z) * k; if (o.fly) o.fly += dt; }
  }
  flush() { const o = this.out; this.out = []; return o; }
}
