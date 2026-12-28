import test from 'node:test';
import assert from 'node:assert/strict';
import { start } from '../server/index.js';

// every wait gives up after a few seconds, so a server that never answers fails the test instead of hanging it
const W = [], open = (url, ms = 4000) => new Promise((res, rej) => { const w = new WebSocket(url), t = setTimeout(() => rej(new Error('no open in ' + ms + ' ms')), ms); w.onopen = () => { clearTimeout(t); W.push(w); res(w); }; w.onerror = () => { clearTimeout(t); rej(new Error('could not open ' + url)); }; });
const next = (w, want, n = 40, ms = 4000) => new Promise((res, rej) => { let k = 0; const t = setTimeout(() => { w.removeEventListener('message', h); rej(new Error('waited ' + ms + ' ms for ' + want)); }, ms); const h = e => { const m = JSON.parse(e.data); if (!want || m.t === want) { clearTimeout(t); w.removeEventListener('message', h); res(m); } else if (++k > n) { clearTimeout(t); w.removeEventListener('message', h); rej(new Error('no ' + want)); } }; w.addEventListener('message', h); });
const until = async (w, want, ok, n = 30) => { let m; for (let i = 0; i < n; i++) { m = await next(w, want); if (ok(m)) return m; } return m; };
const say = (w, o) => w.send(JSON.stringify(o));

test('two players meet in town, one goes out to a map and gets its monsters; every map has its own count', { timeout: 8000 }, async () => {
  const S = await start({ port: 0, tick: 50, snap: 40, quiet: true }); try {
    const url = `ws://127.0.0.1:${S.port}/ws`, a = await open(url), b = await open(url);
    say(a, { t: 'hi', name: 'Ann', cls: 'ironvow', level: 3 }); const oa = await next(a, 'ok'); assert.ok(oa.id);
    say(b, { t: 'hi', name: 'Bob', cls: 'zephyr', job: 1, level: 51 }); const ob = await next(b, 'ok'); assert.notEqual(oa.id, ob.id);
    let s = await until(a, 'snap', m => m.p.length === 1); assert.equal(s.p[0].name, 'Bob'); assert.equal(s.p[0].cls, 'zephyr'); assert.equal(s.map, 'town'); assert.equal(s.n, 2, 'two online');
    say(b, { t: 'me', map: 'rust', x: 0, z: 40, yaw: 1, run: 0, alive: true }); s = await until(a, 'snap', m => m.p.length === 0); assert.equal(s.p.length, 0, 'Bob left town'); assert.deepEqual(s.c, { rust: 1, frost: 0, star: 0, tomb: 0 }, 'every snapshot says who is where');
    s = await until(b, 'snap', m => Array.isArray(m.m) && m.m.length > 0); assert.ok(s.m.length > 0, 'the field sends monsters'); assert.equal(s.map, 'rust'); const on = await (await fetch(`http://127.0.0.1:${S.port}/online`)).json(); assert.deepEqual(on.maps, { rust: 1, frost: 0, star: 0, tomb: 0 });
    say(b, { t: 'hits', h: Array.from({ length: 60 }, () => ({ x: 0, z: 40, r: 9, dmg: 1e6 })) }); s = await until(b, 'snap', m => m.ev.some(e => e.type === 'xp')); assert.ok(s.ev.some(e => e.type === 'xp'), 'a batch of hits is applied and credited');
    say(b, { t: 'top' }); const tp = await next(b, 'top'); assert.ok(tp.all.length >= 1 && tp.all[0].name === 'Bob' && tp.all[0].cls === 'zephyr' && tp.all[0].kills >= 1, 'the board names Bob: ' + JSON.stringify(tp)); assert.equal(tp.maps.rust[0].name, 'Bob'); assert.deepEqual(tp.maps.frost, []); assert.equal((await (await fetch(`http://127.0.0.1:${S.port}/online`)).json()).top[0].name, 'Bob', 'the probe shows the board too');
    say(b, { t: 'cast', n: 2, x: 0, z: 40 }); say(a, { t: 'me', map: 'rust', x: 1, z: 41, yaw: 0, run: 0, alive: true }); say(b, { t: 'say', text: 'hello' });
    s = await until(a, 'snap', m => m.ev.some(e => e.type === 'say')); assert.ok(s.ev.some(e => e.type === 'say' && e.text === 'hello' && e.name === 'Bob'));
    b.close(); s = await until(a, 'snap', m => m.p.length === 0 && m.n === 1); assert.equal(s.n, 1, 'Bob is gone'); a.close();
  } finally { for (const w of W.splice(0)) try { w.close(); } catch {} await S.close(); }
});
test('bad input does not take the server down: garbage, oversize and messages before hello', { timeout: 8000 }, async () => {
  const S = await start({ port: 0, tick: 50, snap: 40, quiet: true }); try {
    const url = `ws://127.0.0.1:${S.port}/ws`, a = await open(url); a.send('not json'); a.send('{"t":"me","x":1}'); a.send('x'.repeat(70000)); say(a, { t: 'hi', name: 'A' });
    const b = await open(url); say(b, { t: 'hi', name: 'B' }); const ob = await next(b, 'ok'); assert.ok(ob.id); const s = await until(b, 'snap', m => m.n >= 1); assert.ok(s.n >= 1); a.close(); b.close();
    const c = await open(url); say(c, { t: 'hi' }); assert.ok((await next(c, 'ok')).id); c.close();
  } finally { for (const w of W.splice(0)) try { w.close(); } catch {} await S.close(); }
});
test('the same server hands out the game files and refuses what is not the game', { timeout: 8000 }, async () => {
  const S = await start({ port: 0, quiet: true }); try {
    const u = `http://127.0.0.1:${S.port}`; const r = await fetch(u + '/'); assert.equal(r.status, 200); assert.match(r.headers.get('content-type'), /text\/html/); assert.match(await r.text(), /<title>/);
    const r0 = await fetch(u + '/online'), o = await r0.json(); assert.equal(o.ok, true); assert.equal(r0.headers.get('access-control-allow-origin'), '*', 'a page on another host (GitHub Pages) may read /online'); assert.equal(typeof o.n, 'number');
    const j = await fetch(u + '/js/land.js'); assert.equal(j.status, 200); assert.match(j.headers.get('content-type'), /javascript/);
    for (const p of ['/%2e%2e/%2e%2e/etc/hosts', '/server/index.js', '/test/ws.test.js', '/.server.pid', '/nothing.js']) assert.equal((await fetch(u + p)).status, 404, p);
    assert.equal((await fetch(u + '/', { method: 'POST' })).status, 405);
  } finally { for (const w of W.splice(0)) try { w.close(); } catch {} await S.close(); }
});
