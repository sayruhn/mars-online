// Playing together: one socket to the server, the other players as the server lists them, and what happened to this hero.
// The pure parts (the address, the list of others) run in Node and are tested there; connect() needs a browser.
import { CLASSES } from './data.js';

const num = (v, d = 0) => Number.isFinite(v) ? v : d;
const clean = (s, n) => String(s ?? '').replace(/[<>&"'\\]/g, '').trim().slice(0, n);

// where the server is: the page's own host unless ?server= says otherwise; the public GitHub Pages site looks on Render (RENDER); ?server=off or a file:// page plays alone
export const RENDER = 'wss://mars-online.onrender.com/ws';
// the http address that says whether that server is up: GET /online answers { ok, n, maps }
export const probeUrl = ws => ws.replace(/^ws/, 'http').replace(/\/ws$/, '/online');
export function serverUrl(u = new URL(location.href)) {
  const s = u.searchParams.get('server'); if (s === 'off') return null;
  if (s) { let v = s.trim().replace(/^http(s?):/, 'ws$1:'); if (!/^wss?:/.test(v)) v = 'wss://' + v; return v.replace(/\/+$/, '').replace(/\/ws$/, '') + '/ws'; }
  if (u.protocol === 'file:') return null; if (/\.github\.io$/.test(u.hostname)) return RENDER; return (u.protocol === 'https:' ? 'wss://' : 'ws://') + u.host + '/ws';
}

// the other players in the same place, sliding between two snapshots so they move smoothly at any snapshot rate
export class Others {
  constructor() { this.m = new Map(); this.gone = []; }
  get(id) { return this.m.get(id); }
  list() { return [...this.m.values()]; }
  absorb(players = [], map = 'town') {
    const seen = new Set();
    for (const q of players) {
      if (!q || typeof q !== 'object' || typeof q.id !== 'string') continue; seen.add(q.id); let p = this.m.get(q.id);
      const x = num(q.x), z = num(q.z), yaw = num(q.yaw), cls = CLASSES.some(c => c.id === q.cls) ? q.cls : CLASSES[0].id;
      if (!p) { p = { id: q.id, name: clean(q.name, 16) || 'นักล่า', cls, job: q.job === 1 ? 1 : 0, level: Math.max(1, Math.floor(num(q.level, 1))), kills: Math.max(0, Math.floor(num(q.kills, 0))), x, z, yaw, tx: x, tz: z, run: 0, act: null, actAt: 0, alive: true, vx: 0, vz: 0, map, hero: null, tag: null, t: 0 }; this.m.set(q.id, p); }
      p.tx = x; p.tz = z; p.yaw = yaw; p.run = num(q.run); p.alive = q.alive !== false; p.job = q.job === 1 ? 1 : 0; p.level = Math.max(1, Math.floor(num(q.level, p.level))); p.kills = Math.max(0, Math.floor(num(q.kills, p.kills))); p.map = map; p.t = 0;
      const act = typeof q.act === 'string' ? q.act : null; if (act !== p.act) { p.act = act; p.actAt = act ? performance.now() : 0; }
    }
    for (const [id, p] of this.m) if (!seen.has(id)) { this.m.delete(id); this.gone.push(p); }
  }
  follow(dt) {
    const k = 1 - Math.exp(-dt * 10); for (const p of this.m.values()) { p.t += dt; const ox = p.x, oz = p.z; p.x += (p.tx - p.x) * k; p.z += (p.tz - p.z) * k; p.vx = dt > 0 ? (p.x - ox) / dt : 0; p.vz = dt > 0 ? (p.z - oz) / dt : 0; }
  }
}

// the socket. hello: { name, cls, job, level }. Events for this hero pile up in ev until take() empties them; the newest snapshot waits in snap.
export class Net {
  constructor() { this.ws = null; this.id = null; this.on = false; this.others = new Others(); this.snap = null; this.ev = []; this.n = 0; this.ping = 0; this.tries = 0; this.url = null; this.hello = null; this.map = 'town'; this.state = 'off'; this.onState = null; this.counts = {}; this.top = null; }
  connect(url, hello) {
    if (this.ws) { const old = this.ws; this.ws = null; try { old.close(); } catch {} }
    this.url = url; this.hello = hello; this.on = false; this.state = 'connecting'; this.onState?.(this.state); let ws; try { ws = new WebSocket(url); } catch { this.state = 'off'; this.onState?.(this.state); return; } this.ws = ws;
    ws.onopen = () => { this.tries = 0; ws.send(JSON.stringify({ t: 'hi', ...hello })); };
    // a socket that was replaced by a newer one says nothing more
    ws.onmessage = e => { if (this.ws !== ws) return; let m; try { m = JSON.parse(e.data); } catch { return; } if (!m || typeof m !== 'object') return;
      if (m.t === 'ok') { this.id = m.id; this.name = m.name || this.name; this.on = true; this.n = m.n || 1; this.state = 'on'; this.onState?.(this.state); this.at = performance.now(); return; }
      if (m.t === 'snap') { this.snap = m; this.n = m.n || this.n; if (m.c && typeof m.c === 'object') this.counts = m.c; if (m.map === this.map) this.others.absorb(m.p, m.map); else this.others.absorb([], this.map); if (Array.isArray(m.ev) && m.ev.length) this.ev.push(...m.ev); if (this.ev.length > 400) this.ev.splice(0, this.ev.length - 400); return; }
      if (m.t === 'top') { this.top = m; return; }
      if (m.t === 'pong') this.ping = Math.round(performance.now() - m.at); };
    ws.onclose = () => { if (this.ws !== ws) return; const was = this.on; this.on = false; this.ws = null; this.others.absorb([], this.map); this.state = 'off'; this.onState?.(this.state, was); if (this.tries++ < 5) setTimeout(() => { if (!this.ws && this.url) this.connect(this.url, this.hello); }, 1500 * this.tries); };
    ws.onerror = () => {};
  }
  send(o) { if (this.on && this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify(o)); }
  // where this hero is, ten times a second is plenty
  me(o) { this.map = o.map || this.map; const now = performance.now(); if (now - (this.meAt || 0) < 95) return; this.meAt = now; this.send({ t: 'me', ...o }); }
  hit(o) { this.send({ t: 'hit', ...o }); }
  hits(list) { this.send({ t: 'hits', h: list }); }
  cast(n, x, z, yaw) { this.send({ t: 'cast', n, x, z, yaw }); }
  say(text) { this.send({ t: 'say', text }); }
  // ask for the top-killers board; the answer lands in top
  askTop() { this.send({ t: 'top' }); }
  pingNow() { this.send({ t: 'ping', at: performance.now() }); }
  take() { const e = this.ev; this.ev = []; return e; }
  latest() { const s = this.snap; this.snap = null; return s; }
  leave() { this.tries = 99; this.url = null; try { this.ws?.close(); } catch {} }
}

// who is where: me first, then everyone on my map by level, then the other maps and the town with how many are there.
// me and others: { name, cls, job, level, kills, alive, map }; counts: players per field map from the server; names: map id to Thai name; n: everyone online
const role = p => { const c = CLASSES.find(c => c.id === p.cls) || CLASSES[0]; return p.job && c.job2 ? c.job2.role : c.role; };
export function roster(me, others = [], counts = {}, names = {}, n = 1) {
  const row = (p, mine) => ({ name: p.name, role: role(p), level: p.level, kills: Number.isFinite(p.kills) ? p.kills : 0, alive: p.alive !== false, me: mine });
  const here = [row(me, true), ...others.filter(p => p.map === me.map).sort((a, b) => b.level - a.level).map(p => row(p, false))];
  const away = []; let onFields = 0;
  for (const id in counts) { onFields += counts[id]; if (id !== me.map && counts[id] > 0) away.push({ id, n: names[id] || id, count: counts[id] }); }
  // the server counts me on my field map; without a server (or in town) I am not in those counts
  const mine = me.map !== 'town' && counts[me.map] === undefined ? 1 : 0, town = Math.max(0, n - onFields - mine); if (me.map !== 'town' && town > 0) away.push({ id: 'town', n: 'เมือง', count: town });
  return { here, away };
}

// the top-killers board as rows to draw: pick is 'all' or a map id; me: { name, cls } marks my own row
export function board(top, pick, me) {
  const rows = !top ? null : pick === 'all' ? top.all : top.maps?.[pick]; if (!Array.isArray(rows)) return [];
  return rows.map((p, i) => ({ rank: i + 1, name: p.name, role: role(p), kills: Number.isFinite(p.kills) ? p.kills : 0, me: !!me && p.name === me.name && p.cls === me.cls }));
}
