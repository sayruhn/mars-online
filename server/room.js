// One shared place on the server: the town square and the farming maps, with the players in them. Pure rules, no sockets, so it is tested in Node.
import { War } from '../js/war.js';
import { CLASSES } from '../js/data.js';
import { SHARE_R, SHARE, openTo } from '../js/logic.js';
export { SHARE_R, SHARE };

// a player hears about monsters and drops within this distance (metres)
export const NEAR = 50, MAPS = ['town', 'field', 'away'], MAX_DMG = 2e5;
const num = (v, lo, hi, d) => Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d;
const clean = (s, n) => String(s ?? '').replace(/[<>&"'\\]/g, '').trim().slice(0, n);
const r2 = v => Math.round(v * 100) / 100;

export class Room {
  // maps: { id: { camps, solids, edge, base, harm } }, one War each. The old single-map form (camps, solids, edge) makes one map called 'field'.
  constructor({ maps, camps = [], solids = [], edge = 400, rnd = Math.random, level = 1 } = {}) {
    if (!maps) maps = { field: { camps, solids, edge } };
    this.wars = {}; this.need = {}; for (const id in maps) { const o = maps[id]; if (o.need) this.need[id] = o.need; const w = new War({ camps: o.camps || [], solids: o.solids || [], edge: o.edge ?? 400, base: o.base, harm: o.harm, names: o.names, sig: o.sig || null, rnd, shared: true }); w.level = level; this.wars[id] = w; }
    this.maps = ['town', 'away', ...Object.keys(this.wars)]; this.players = new Map(); this.q = new Map(); this.time = 0;
    // the top-killers board: every kill this server saw, by class and name, on each map; a player who left stays on it
    this.board = {}; for (const id in this.wars) this.board[id] = new Map(); this.dirty = false;
  }
  // the first map's war, for the old single-map callers
  get war() { return this.wars[Object.keys(this.wars)[0]]; }
  join(id, o = {}) {
    const cls = CLASSES.some(c => c.id === o.cls) ? o.cls : CLASSES[0].id, p = { id, name: clean(o.name, 16) || 'นักล่า', cls, job: o.job === 1 ? 1 : 0, level: Math.floor(num(o.level, 1, 99, 1)), kills: Math.floor(num(o.kills, 0, 1e9, 0)), x: 0, z: 0, yaw: 0, run: 0, act: null, alive: true, map: 'town' };
    this.players.set(id, p); this.q.set(id, []); return p;
  }
  leave(id) { this.players.delete(id); this.q.delete(id); }
  move(id, o = {}) {
    const p = this.players.get(id); if (!p) return; if (o.job === 0 || o.job === 1) p.job = o.job; if (this.maps.includes(o.map) && openTo({ need: this.need[o.map] }, p).ok) p.map = o.map; p.x = num(o.x, -500, 500, p.x); p.z = num(o.z, -500, 500, p.z); p.yaw = num(o.yaw, -10, 10, p.yaw); p.run = num(o.run, 0, 1, p.run);
    if (typeof o.alive === 'boolean') p.alive = o.alive; p.act = typeof o.act === 'string' ? o.act.slice(0, 12) : null; if (Number.isFinite(o.level)) p.level = Math.floor(num(o.level, 1, 99, p.level)); if (o.job === 0 || o.job === 1) p.job = o.job; if (Number.isFinite(o.kills)) p.kills = Math.floor(num(o.kills, 0, 1e9, p.kills));
  }
  // a skill of this player touched the ground here: the server decides what it hit, on the map they stand in
  hit(id, o = {}) {
    const p = this.players.get(id), W = p && this.wars[p.map]; if (!W) return []; const x = num(o.x, -500, 500, NaN), z = num(o.z, -500, 500, NaN), r = num(o.r, 0, 12, NaN), dmg = num(o.dmg, 1, MAX_DMG, NaN); if ([x, z, r, dmg].some(v => Number.isNaN(v))) return [];
    const from = o.from && Number.isFinite(o.from.x) && Number.isFinite(o.from.z) ? { x: o.from.x, z: o.from.z } : undefined; return W.hit(x, z, r, dmg, { push: num(o.push, 0, 15, 0), from, by: id });
  }
  cast(id, o = {}) {
    const p = this.players.get(id); if (!p) return; const n = Math.floor(num(o.n, 0, 9, 0)), e = { type: 'cast', id, n, x: num(o.x, -500, 500, p.x), z: num(o.z, -500, 500, p.z), yaw: num(o.yaw, -10, 10, p.yaw) };
    for (const [k, v] of this.players) if (k !== id && v.map === p.map) this.q.get(k).push(e);
  }
  say(id, text) { const p = this.players.get(id); if (!p) return; const t = clean(text, 120); if (!t) return; const e = { type: 'say', id, name: p.name, text: t }; for (const k of this.players.keys()) this.q.get(k).push(e); }
  // how many players stand on each map
  counts() { const c = {}; for (const id in this.wars) c[id] = 0; for (const p of this.players.values()) if (c[p.map] !== undefined) c[p.map]++; return c; }
  tick(dt) {
    this.time += dt;
    for (const id in this.wars) {
      const here = [...this.players.values()].filter(p => p.map === id), ev = this.wars[id].tick(dt, here.map(p => ({ id: p.id, x: p.x, z: p.z, alive: p.alive })));
      for (const e of ev) {
        const o = e.type === 'die' ? { type: 'die', id: e.m.id } : e.type === 'bite' ? { type: 'bite', dmg: e.dmg, id: e.m.id, who: e.who } : e.type === 'slam' ? { type: 'slam', x: e.x, z: e.z, r: e.r, id: e.m.id } : e.type === 'phase' ? { type: 'phase', n: e.n, id: e.m.id } : e.type === 'xp' ? { type: 'xp', xp: e.xp, who: e.who } : e.type === 'take' ? { type: 'take', d: e.d, who: e.who } : e.type === 'warn' ? { type: 'warn', x: e.x, z: e.z, r: e.r, T: e.T } : e.type === 'rift' ? { type: 'rift', x: e.x, z: e.z, r: e.r } : e.type === 'sig' ? { type: 'sig', id: e.m.id } : e.type === 'sigdie' ? { type: 'sigdie', id: e.m.id } : null;
        if (!o) continue; if (o.who !== undefined) { this.q.get(o.who)?.push(o); if (o.type === 'xp') { this.score(id, o.who); this.share(o, id, here); } else if (o.type === 'take') this.callOut(o, here); continue; } for (const p of here) this.q.get(p.id)?.push(o);
      }
    }
  }
  // a kill's experience is shared with the live friends standing within SHARE_R of the striker on the same map
  // a rare piece of gear (rank 2 up) someone picks up is called out to everyone else on that map
  callOut(o, here) { const d = o.d, t = this.players.get(o.who); if (!t || !d || d.kind !== 'gear' || !(d.rank >= 2)) return; const call = { type: 'loot', who: t.name, n: d.n, rank: d.rank }; for (const p of here) if (p.id !== o.who) this.q.get(p.id)?.push(call); }
  share(o, map, here) { const s = this.players.get(o.who); if (!s || s.map !== map) return; const n = Math.round(o.xp * SHARE); if (n < 1) return; for (const p of here) if (p.id !== o.who && p.alive && Math.hypot(p.x - s.x, p.z - s.z) <= SHARE_R) this.q.get(p.id)?.push({ type: 'xp', xp: n, who: p.id, share: true, by: s.name }); }
  // one kill on this map goes on the striker's row; the row keeps the job they had last
  score(map, who) { const p = this.players.get(who), b = this.board[map]; if (!p || !b) return; const k = p.cls + '/' + p.name; let row = b.get(k); if (!row) { row = { name: p.name, cls: p.cls, job: p.job, kills: 0 }; b.set(k, row); } row.kills++; row.job = p.job; this.dirty = true; }
  // the board for the players: the best n on every map and over all maps together, most kills first, an earlier hunter first on a tie
  top(n = 10) {
    const cut = rows => [...rows].sort((a, b) => b.kills - a.kills).slice(0, n).map(r => ({ ...r })), all = new Map(), maps = {};
    for (const id in this.board) { maps[id] = cut(this.board[id].values()); for (const [k, r] of this.board[id]) { const a = all.get(k); if (a) { a.kills += r.kills; a.job = r.job; } else all.set(k, { ...r }); } }
    return { all: cut(all.values()), maps };
  }
  // the board as plain data for a file, and back; a row needs a clean name, a real class and a whole positive count
  save() { const board = {}; for (const id in this.board) board[id] = [...this.board[id].values()]; this.dirty = false; return { board }; }
  load(o) {
    if (!o || typeof o !== 'object' || !o.board || typeof o.board !== 'object') return;
    for (const id in this.board) { const rows = o.board[id]; if (!Array.isArray(rows)) continue; for (const r of rows) { if (!r || typeof r !== 'object') continue; const name = clean(r.name, 16), cls = CLASSES.some(c => c.id === r.cls) ? r.cls : null, kills = Math.floor(num(r.kills, 0, 1e9, 0)); if (!name || !cls || kills < 1) continue; this.board[id].set(cls + '/' + name, { name, cls, job: r.job === 1 ? 1 : 0, kills }); } }
  }
  // what one player needs to draw the next moment: the others in the same place, the monsters and drops near them, and what happened to them
  snapshot(id) {
    const me = this.players.get(id); if (!me) return null; const s = { t: r2(this.time), map: me.map, p: [], ev: this.q.get(id).splice(0) };
    for (const p of this.players.values()) if (p !== me && p.map === me.map) s.p.push({ id: p.id, name: p.name, cls: p.cls, job: p.job, level: p.level, kills: p.kills, x: r2(p.x), z: r2(p.z), yaw: r2(p.yaw), run: r2(p.run), act: p.act, alive: p.alive });
    const W = this.wars[me.map];
    if (W) {
      s.m = []; s.d = []; for (const m of W.mobs) { if (Math.abs(m.x - me.x) > NEAR || Math.abs(m.z - me.z) > NEAR) continue; s.m.push([m.id, m.kind, r2(m.x), r2(m.z), r2(m.yaw), Math.ceil(m.hp), Math.ceil(m.max), m.st, m.awake ? 1 : 0, m.chief ? 1 : 0, r2(m.size), r2(m.t), m.sig ? 1 : 0]); }
      for (const o of W.drops) { if (Math.abs(o.x - me.x) > NEAR || Math.abs(o.z - me.z) > NEAR) continue; s.d.push([o.id, r2(o.x), r2(o.z), o.d, o.fly ? 1 : 0]); }
    }
    return s;
  }
}
