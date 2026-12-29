// Pure game rules: no drawing, so they can be tested in Node.
import { KEYS } from './data.js';

// Held keys to a direction. Opposite keys cancel, diagonals are not faster.
export function moveDir(held) {
  let x = 0, z = 0;
  for (const k of held) { const m = KEYS.move[k]; if (m) { x += m[0]; z += m[1]; } }
  x = Math.sign(x); z = Math.sign(z);
  const l = Math.hypot(x, z) || 1;
  return [x / l, z / l];
}
// Turn a screen direction into a world one for the current camera angle.
export const turn = ([x, z], yaw) => [x * Math.cos(yaw) + z * Math.sin(yaw), z * Math.cos(yaw) - x * Math.sin(yaw)];

// e.code is the physical key, so a Thai keyboard layout works too.
export function actionFor(code) {
  const s = KEYS.skill.indexOf(code); if (s >= 0) return { type: 'skill', slot: s };
  const i = KEYS.item.indexOf(code); if (i >= 0) return { type: 'item', slot: i };
  return { Space: { type: 'roll' }, KeyF: { type: 'talk' }, KeyQ: { type: 'camera', by: 1 }, KeyE: { type: 'camera', by: -1 }, KeyC: { type: 'heroes' }, KeyT: { type: 'tour' }, KeyG: { type: 'field' }, KeyB: { type: 'bag' }, KeyK: { type: 'skills' }, KeyP: { type: 'tree' }, Tab: { type: 'who' }, ShiftLeft: { type: 'rush' }, ShiftRight: { type: 'rush' }, Enter: { type: 'enter' }, Escape: { type: 'close' } }[code] || null;
}

// Push a round body out of circles {x,z,r} and turned boxes {x,z,w,d,a}, and keep it inside the town.
export function collide(x, z, r, solids, edge = 40.5) {
  for (let pass = 0; pass < 2; pass++) for (const s of solids) {
    let dx = x - s.x, dz = z - s.z;
    if (s.r) { const d = Math.hypot(dx, dz), m = s.r + r; if (d < m) { if (d < 1e-6) { dx = 0; dz = 1; } const k = m / (d || 1); x = s.x + dx * k; z = s.z + dz * k; } continue; }
    const c = Math.cos(s.a || 0), n = Math.sin(s.a || 0), lx = dx * c - dz * n, lz = dx * n + dz * c, hx = s.w / 2, hz = s.d / 2;
    const qx = Math.max(-hx, Math.min(hx, lx)), qz = Math.max(-hz, Math.min(hz, lz)), ex = lx - qx, ez = lz - qz, d = Math.hypot(ex, ez);
    let nx = lx, nz = lz;
    if (d === 0) { const px = hx - Math.abs(lx), pz = hz - Math.abs(lz); if (px < pz) nx = (lx < 0 ? -1 : 1) * (hx + r); else nz = (lz < 0 ? -1 : 1) * (hz + r); }
    else if (d < r) { nx = qx + ex / d * r; nz = qz + ez / d * r; } else continue;
    x = s.x + nx * c + nz * n; z = s.z - nx * n + nz * c;
  }
  const R = Math.hypot(x, z); if (R > edge) { x *= edge / R; z *= edge / R; }
  return [x, z];
}

// No mouse aim: pick the nearest target ahead (70 degrees each side), or any target within arm's reach.
export function aim(x, z, yaw, targets, range) {
  let best = null, bd = range;
  for (const t of targets) {
    const dx = t.x - x, dz = t.z - z, d = Math.hypot(dx, dz); if (d > bd) continue;
    let a = Math.atan2(dx, dz) - yaw; a = Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
    if (a < 1.22 || d < 3) { best = t; bd = d; }
  }
  return best;
}

// Mouse aim: the ground point under the cursor, held within range, and the way to face it. A cursor on the hero keeps the old facing.
export function pointAim(x, z, cx, cz, range, yaw0 = 0) {
  const dx = cx - x, dz = cz - z, d = Math.hypot(dx, dz); if (d < .3) return { x, z, yaw: yaw0, d };
  const k = Math.min(1, range / d); return { x: x + dx * k, z: z + dz * k, yaw: Math.atan2(dx, dz), d: d * k };
}
// The monster under the aim: the living one whose edge is nearest the aim point, if that edge is within reach of it.
export function pickTarget(mobs, x, z, reach = 1.2) {
  let best = null, bd = reach;
  for (const m of mobs) { if (m.hp <= 0) continue; const d = Math.hypot(m.x - x, m.z - z) - (m.r || 0); if (d <= bd) { bd = d; best = m; } }
  return best;
}
// How a skill uses the cursor: placed on the ground there, aimed toward it, or cast around the hero.
// how a skill is aimed: placed on the ground under the cursor (or on the densest crowd), round the hero, or along a direction
// playing together: a friend within SHARE_R metres of the striker gets SHARE of a kill's experience (the striker keeps all of it)
export const SHARE_R = 20, SHARE = .6;
export const PLACED = ['meteor', 'rain', 'comet', 'arrowstorm'], CENTRED = ['nova', 'aura', 'pull', 'eclipse', 'lavaquake'];
// loot plates on the screen: each plate is pushed up until it covers no plate below it. items [{x, y, w}] in px (y the plate's bottom), h the plate height; gives one y per item, in the same order
export function stackLabels(items, h) { const out = items.map(o => o.y), order = items.map((o, i) => i).sort((a, b) => items[b].y - items[a].y), placed = []; for (const i of order) { const o = items[i]; let y = o.y; for (let guard = 0; guard < 64; guard++) { const hit = placed.find(p => Math.abs(p.x - o.x) < (p.w + o.w) / 2 && Math.abs(p.y - y) < h); if (!hit) break; y = hit.y - h; } out[i] = y; placed.push({ x: o.x, y, w: o.w }); } return out; }
export const aimKind = s => PLACED.includes(s.fx) || s.far ? 'place' : s.ring || CENTRED.includes(s.fx) ? 'self' : 'dir';

// Which skill to fire now: a fresh press is remembered for a moment, a held key keeps firing.
export class Presses {
  constructor(keep = .45) { this.keep = keep; this.held = []; this.q = null; this.t = 0; }
  down(n) { this.held = this.held.filter(k => k !== n).concat(n); this.q = n; this.t = this.keep; }
  up(n) { this.held = this.held.filter(k => k !== n); }
  clear() { this.held = []; this.q = null; }
  tick(dt) { if (this.q !== null && (this.t -= dt) <= 0) this.q = null; }
  next(ready) { if (this.q !== null) return this.q; for (let i = this.held.length; i--;) if (ready(this.held[i])) return this.held[i]; return null; }
  done(n) { if (this.q === n) this.q = null; }
}

// Mana, waiting times and potions for one hero.
// potions by brew level (bought from the herbalist): life back, mana back, seconds of haste
export const BREW = { hp: { base: 50, step: 10 }, mp: { base: 60, step: 8 }, haste: { base: 6, step: 1 } }, BREW_MAX = 5;
export const brewOf = (kind, lv) => BREW[kind].base + BREW[kind].step * Math.min(BREW_MAX, Math.max(0, lv | 0));

export class Slots {
  constructor(cls, items) { this.cls = cls; this.items = items; this.hp = 100; this.mp = 100; this.s = new Array(10).fill(0); this.i = new Array(4).fill(0); this.haste = 0; this.guard = 0; this.brew = { hp: 0, mp: 0, haste: 0 }; this.tune(); }
  // what the power tree adds: life and mana per second, and how much of a skill's cost and cooldown is left
  tune({ regen = 0, mana = 0, cost = 1, cd = 1 } = {}) { this.more = { regen, mana, cost, cd }; }
  tick(dt) { this.mp = Math.min(100, this.mp + dt * (6 + this.more.mana)); if (this.hp > 0) this.hp = Math.min(100, this.hp + dt * (1 + this.more.regen)); this.guard = Math.max(0, this.guard - dt); this.haste = Math.max(0, this.haste - dt); this.s = this.s.map(v => Math.max(0, v - dt)); this.i = this.i.map(v => Math.max(0, v - dt)); }
  skill(n) { const k = this.cls.skills[n]; if (!k) return 'none'; if (this.s[n] > 0) return 'wait'; const mp = k.mp * this.more.cost; if (this.mp < mp) return 'mana'; this.mp -= mp; this.s[n] = k.cd * this.more.cd; return 'ok'; }
  item(n) { const k = this.items[n]; if (!k) return 'none'; if (this.i[n] > 0) return 'wait'; this.i[n] = k.cd; if (k.kind === 'hp') this.hp = Math.min(100, this.hp + brewOf('hp', this.brew.hp)); if (k.kind === 'mp') this.mp = Math.min(100, this.mp + brewOf('mp', this.brew.mp)); if (k.kind === 'haste') this.haste = brewOf('haste', this.brew.haste); return 'ok'; }
  // true when this blow brings the hero down
  hurt(d) { if (this.hp <= 0) return false; this.hp = Math.max(0, this.hp - d * (this.guard > 0 ? .5 : 1)); return this.hp === 0; }
  heal(n) { if (this.hp > 0) this.hp = Math.min(100, this.hp + n); }
  rise() { this.hp = this.mp = 100; }
}

// is this map open to this hero? A map may need the second job (need.job) or a level (need.level). The server asks the same question, so the client cannot talk its way in.
export function openTo(map, hero = {}) {
  const n = map && map.need; if (!n) return { ok: true };
  if (n.job && (hero.job || 0) < n.job) return { ok: false, why: 'เฉพาะอาชีพ 2 ถึงระดับ 50 แล้วไปเปลี่ยนอาชีพกับไซลาที่แท่นกลุ่มดาวก่อน' };
  if (n.level && (hero.level || 1) < n.level) return { ok: false, why: 'ต้องระดับ ' + n.level + ' ขึ้นไป' };
  return { ok: true };
}
