// The Mars Online server: hands out the game files and runs the shared town and field over WebSocket at /ws.
// No dependencies. Run: node server/index.js [port]   (PORT env also works)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Room } from './room.js';
import { attach } from './ws.js';
import { MAPS } from '../js/maps.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MIME = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', svg: 'image/svg+xml', glb: 'model/gltf-binary', ogg: 'audio/ogg', mp3: 'audio/mpeg', wav: 'audio/wav', ico: 'image/x-icon', md: 'text/plain; charset=utf-8', txt: 'text/plain; charset=utf-8' };
const SERVED = ['index.html', 'js', 'css', 'vendor', 'models', 'README.md'], MAX_MSG = 8192, RATE = 60;
const num = (v, lo, hi, d) => Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d;

// only the game's own files, nothing hidden, nothing above the folder, nothing from server/ or test/
function fileOf(url) {
  let p; try { p = decodeURIComponent(url.split('?')[0]); } catch { return null; }
  if (p === '/') p = '/index.html'; if (p.includes('\0') || p.split('/').some(s => s === '..' || s.startsWith('.'))) return null;
  const rel = p.replace(/^\/+/, ''); if (!SERVED.includes(rel.split('/')[0])) return null;
  const full = path.resolve(ROOT, rel); if (!full.startsWith(ROOT + path.sep)) return null; return full;
}
function serve(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405, { Allow: 'GET, HEAD' }); return res.end(); }
  const full = fileOf(req.url || '/'); if (!full) { res.writeHead(404); return res.end('not found'); }
  fs.stat(full, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(full).slice(1)] || 'application/octet-stream', 'Content-Length': st.size, 'Cache-Control': 'no-cache' });
    if (req.method === 'HEAD') return res.end(); fs.createReadStream(full).pipe(res);
  });
}

// data: the file that keeps the top-killers board between runs (null: keep it in memory only, as the tests do)
export const DATA = path.join(ROOT, '.data', 'top.json');
export function start({ port = Number(process.env.PORT) || 5200, host = '127.0.0.1', tick = 50, snap = 100, quiet = false, touch = false, data = null } = {}) {
  // every farming map runs here at once, each with its own packs
  const room = new Room({ maps: Object.fromEntries(MAPS.map(m => [m.id, { camps: m.land.layCamps(touch), solids: m.land.solids(), edge: m.land.EDGE, base: m.base, harm: m.harm, names: m.loot, sig: m.sig, need: m.need }])) }), socks = new Map(), all = new Set(); let n = 0, last = Date.now();
  if (data) { try { room.load(JSON.parse(fs.readFileSync(data, 'utf8'))); } catch {} }
  // the board goes to its file when it changed, every half minute and at the end; written beside and renamed, so a crash leaves the old file whole
  const keep = () => { if (!data || !room.dirty) return; try { fs.mkdirSync(path.dirname(data), { recursive: true }); fs.writeFileSync(data + '.new', JSON.stringify(room.save())); fs.renameSync(data + '.new', data); } catch (e) { if (!quiet) console.error('board not saved:', e.message); } };
  const server = http.createServer((req, res) => { if ((req.url || '').split('?')[0] === '/online') { res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*' }); return res.end(JSON.stringify({ ok: true, n: room.players.size, maps: room.counts(), top: room.top().all })); } serve(req, res); });
  attach(server, '/ws', sock => {
    let id = null, count = 0, since = Date.now(); all.add(sock); const hello = setTimeout(() => { if (!id) sock.close(1008); }, 10000); hello.unref();
    sock.on('message', text => {
      const now = Date.now(); if (now - since > 1000) { since = now; count = 0; } if (++count > RATE || text.length > MAX_MSG) return sock.close(1008);
      let m; try { m = JSON.parse(text); } catch { return; } if (!m || typeof m !== 'object') return;
      if (!id) { if (m.t !== 'hi') return; id = 'g' + (++n); const p = room.join(id, m); socks.set(id, sock); sock.send(JSON.stringify({ t: 'ok', id, name: p.name, snap, n: room.players.size })); return; }
      if (m.t === 'me') { sock.heard = now; room.move(id, m); } else if (m.t === 'hit') room.hit(id, m); else if (m.t === 'hits') { if (Array.isArray(m.h)) for (const h of m.h.slice(0, 48)) room.hit(id, h); } else if (m.t === 'cast') room.cast(id, m); else if (m.t === 'say') room.say(id, m.text); else if (m.t === 'top') sock.send(JSON.stringify({ t: 'top', ...room.top() })); else if (m.t === 'ping') sock.send('{"t":"pong","at":' + num(m.at, 0, 1e15, 0) + '}');
    });
    sock.on('close', () => { clearTimeout(hello); all.delete(sock); if (id) { room.leave(id); socks.delete(id); } });
  });
  const T = setInterval(() => { const now = Date.now(), dt = Math.min(.25, (now - last) / 1000); last = now; room.tick(dt); }, tick);
  const S = setInterval(() => { const all = room.players.size, c = room.counts(); for (const [id, sock] of socks) { const s = room.snapshot(id); if (!s) continue; s.t = 'snap'; s.n = all; s.c = c; sock.send(JSON.stringify(s)); } }, snap);
  // a ping every 20 s, and whoever has said nothing about where they are for 40 s is gone (a tab left in the browser's back cache, a lost phone)
  const P = setInterval(() => { const now = Date.now(); for (const sock of socks.values()) { if (now - (sock.heard || now) > 40000) sock.close(1001); else sock.ping(); } }, 20000); P.unref();
  const K = setInterval(keep, 30000); K.unref();
  return new Promise((res, rej) => {
    server.once('error', rej);
    server.listen(port, host, () => {
      const at = server.address(); if (!quiet) console.log(`Mars Online server: http://${host}:${at.port}/  (ws at /ws)`);
      res({ port: at.port, room, server, close: () => new Promise(done => { clearInterval(T); clearInterval(S); clearInterval(P); clearInterval(K); keep(); for (const s of all) s.close(1001); server.close(() => done()); server.closeAllConnections?.(); setTimeout(() => { for (const s of all) s.s.destroy(); done(); }, 800).unref(); }) });
    });
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) start({ port: Number(process.argv[2]) || Number(process.env.PORT) || 5200, host: process.env.HOST || '0.0.0.0', data: process.env.TOP_FILE || DATA });
