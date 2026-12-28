// The hunt: joins the rules of war.js with the monsters, the field, loot, numbers and bars. It owns its own scene.
import * as THREE from 'three';
import { TIME, clamp, lerp, smooth, extrude, rock, loft } from './kit.js';
import { War, RANKS, KINDS } from './war.js';
import { loadMob, Horde } from './mobs.js';
import { makeField } from './field.js';
const V =(x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rand = (a, b) => a + Math.random() * (b - a), QUAD = () => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };
const inst = (g, name, n, size = 4) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * size), size); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, a); return a; };

// Damage numbers drawn on the graphics card: one quad per number, digits cut from one small picture.
class Numbers {
  constructor(scene, n) {
    const cv = document.createElement('canvas'); cv.width = 640; cv.height = 96; const x = cv.getContext('2d'); x.font = '700 84px Trirong, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; for (let i = 0; i < 10; i++) { x.lineWidth = 13; x.strokeStyle = '#f00'; x.strokeText(i, i * 64 + 32, 52); x.fillStyle = '#ff0'; x.fillText(i, i * 64 + 32, 52); }
    const t = new THREE.CanvasTexture(cv), g = QUAD(); t.anisotropy = 4; this.n = n; this.i = 0; this.a = inst(g, 'nA', n); this.b = inst(g, 'nB', n); this.a.array.fill(-99); g.instanceCount = n;
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { t: { value: t }, uT: TIME }, vertexShader: `attribute vec4 nA, nB; uniform float uT; varying vec2 u; varying vec3 v; varying float a;
      void main(){ float s = uT - nA.w, L = nB.z > .5 ? .95 : .7; u = vec2(position.x + .5, position.y); v = nB.xyz; a = smoothstep(L, L * .6, s) * step(0., s); float pop = nB.z > .5 ? 1. + 1.1 * exp(-s * 16.) : 1. + .5 * exp(-s * 20.), h = (nB.z > 1.5 ? .62 : nB.z > .5 ? .74 : .30) * pop; vec4 p = viewMatrix * vec4(nA.xyz + vec3(nB.w * s * .8, 1.9 * s - 1.5 * s * s, 0.), 1.); h *= clamp(-p.z / 15., .3, 1.); p.xy += vec2(position.x * nB.y * .56, position.y - .5) * h; gl_Position = a > 0. ? projectionMatrix * p : vec4(2., 2., 2., 1.); }`,
      fragmentShader: `uniform sampler2D t; varying vec2 u; varying vec3 v; varying float a; void main(){ float c = min(floor(u.x * v.y), v.y - 1.), p = 1.; for (int i = 0; i < 8; i++) if (float(i) < v.y - 1. - c) p *= 10.; float d = mod(floor(v.x / p + .0005), 10.); vec4 q = texture2D(t, vec2((d + .07 + fract(u.x * v.y) * .86) / 10., u.y)); vec3 k = v.z > 2.5 ? vec3(.35, 1.2, .4) : v.z > 1.5 ? vec3(1.6, .16, .10) : v.z > .5 ? mix(vec3(1.7, .42, .03), vec3(1.9, 1.35, .35), u.y) : vec3(.72, .68, .62); float al = v.z > .5 ? 1. : .6; if (q.a * a * al < .02) discard; gl_FragColor = vec4(k * q.g, q.a * a * al); }` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 9; scene.add(this.mesh);
  }
  // kind: 0 hit, 1 critical, 2 the hero is hurt, 3 heal
  add(x, y, z, v, kind = 0) { const i = this.i = (this.i + 1) % this.n; v = Math.max(1, Math.round(v)); this.a.setXYZW(i, x + rand(-.6, .6), y + rand(-.2, .7), z, TIME.value); this.b.setXYZW(i, v, String(v).length, kind, rand(-1, 1)); this.a.needsUpdate = this.b.needsUpdate = true; }
}
class Bars {
  constructor(scene, n) { const g = QUAD(); this.n = n; this.c = 0; this.g = g; this.a = inst(g, 'nA', n); this.b = inst(g, 'nB', n, 2); this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, vertexShader: 'attribute vec4 nA; attribute vec2 nB; varying vec2 u; varying float k, c; void main(){ u = vec2(position.x + .5, position.y); k = nA.w; c = nB.y; vec4 p = viewMatrix * vec4(nA.xyz, 1.); p.xy += vec2(position.x * nB.x, (position.y - .5) * (.13 + .04 * c)); gl_Position = projectionMatrix * p; }', fragmentShader: 'varying vec2 u; varying float k, c; void main(){ float e = step(.2, u.y) * step(u.y, .8); vec3 f = c > .5 ? vec3(1.2, .55, .08) : vec3(.95, .07, .04); vec3 q = u.x < k ? f * (.55 + .7 * u.y) : vec3(.03, .015, .012); gl_FragColor = vec4(q * e, .82); }' })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 8; scene.add(this.mesh); }
  begin() { this.c = 0; } put(x, y, z, k, w, chief) { if (this.c >= this.n) return; this.a.setXYZW(this.c, x, y, z, k); this.b.setXY(this.c++, w, chief ? 1 : 0); } end() { this.g.instanceCount = this.c; this.mesh.visible = this.c > 0; this.a.needsUpdate = this.b.needsUpdate = true; }
}
// Things on the ground: coins, globes, gear. Gear stands in a pillar of light in the colour of its rank.
class Loot {
  constructor(scene, env, n = 170) {
    const std = o => new THREE.MeshStandardMaterial({ envMap: env, envMapIntensity: 1.2, metalness: 1, roughness: .3, ...o }), mesh = (g, m) => { const x = new THREE.InstancedMesh(g, m, n); x.instanceMatrix.setUsage(THREE.DynamicDrawUsage); x.setColorAt(0, new THREE.Color()); x.frustumCulled = false; x.castShadow = true; x.count = 0; scene.add(x); return x; };
    const coin = new THREE.CylinderGeometry(.13, .13, .035, 12); this.k = { gold: mesh(coin, std({ color: '#ffc24a', emissive: '#5a2c00' })), globe: mesh(new THREE.SphereGeometry(.2, 16, 12), std({ metalness: 0, roughness: .12 })), weapon: mesh(extrude([[-.05, -.42], [.05, -.42], [.05, -.16], [.2, -.14], [.2, -.06], [.08, -.05], [.09, .5], [0, .68], [-.09, .5], [-.08, -.05], [-.2, -.06], [-.2, -.14], [-.05, -.16]], .05, .02), std()), armor: mesh(extrude([[-.18, -.36], [.18, -.36], [.24, .02], [.40, .22], [.26, .40], [.10, .28], [-.10, .28], [-.26, .40], [-.40, .22], [-.24, .02]], .16, .05), std()), wing: mesh(extrude([[0, -.34], [.12, 0], [.5, .44], [.18, .26], [0, .1], [-.18, .26], [-.5, .44], [-.12, 0]], .05, .02), std()), ring: mesh(new THREE.TorusGeometry(.2, .06, 8, 20), std()) };
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0, -.5, -.5, 1, .5, -.5, 1, .5, .5, 1, -.5, .5, 1], 3)); g.setIndex([0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6]); this.a = inst(g, 'nA', n); this.b = inst(g, 'nB', n); this.g = g;
    this.beam = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uT: TIME }, vertexShader: 'attribute vec4 nA, nB; varying vec3 u; varying vec3 c; varying float s; void main(){ u = position; c = nB.rgb; s = nA.w; vec4 p; if (position.z > .5) p = viewMatrix * vec4(nA.xyz + vec3(position.x, 0., position.y) * (1.1 + nB.a * .28), 1.); else { p = viewMatrix * vec4(nA.xyz + vec3(0., position.y * nB.a, 0.), 1.); p.x += position.x * .5; } gl_Position = projectionMatrix * p; }', fragmentShader: 'varying vec3 u; varying vec3 c; varying float s; uniform float uT; void main(){ float o; if (u.z > .5) { float r = length(u.xy) * 2.; o = smoothstep(1., 0., r) * .55 + smoothstep(.1, 0., abs(r - .72)) * .45; } else { float x = abs(u.x) * 2.; o = (exp(-x * x * 22.) * 1.5 + exp(-x * x * 5.) * .35) * pow(1. - u.y, 1.3) * (.85 + .15 * sin(uT * 5. + s * 6.)); } if (o < .01) discard; gl_FragColor = vec4(c * o, 1.); }' })); this.beam.frustumCulled = false; this.beam.renderOrder = 3; scene.add(this.beam); this.col = RANKS.map(r => new THREE.Color(r.col)); this.M = new THREE.Matrix4(); this.Q = new THREE.Quaternion(); this.E = new THREE.Euler(); this.C = new THREE.Color(); this.S = V(); this.P = V();
  }
  draw(drops, x, z, far) {
    for (const k in this.k) this.k[k].count = 0; let n = 0; const { M, Q, E, C, S, P } = this;
    for (const o of drops) { if (Math.abs(o.x - x) > far || Math.abs(o.z - z) > far) continue; const d = o.d, y = ground(o.x, o.z), hop = o.t < .45 ? Math.sin(o.t / .45 * Math.PI) * 1.3 : 0, up = o.fly ? .7 : 0, put = (m, px, py, pz, rx, ry, rz, s, c) => { const i = m.count++; m.setMatrixAt(i, M.compose(P.set(px, py, pz), Q.setFromEuler(E.set(rx, ry, rz)), S.setScalar(s))); m.setColorAt(i, c); };
      if (d.kind === 'gold') { const q = Math.min(4, 1 + Math.floor(d.n / 14)); C.set('#ffffff'); for (let i = 0; i < q && this.k.gold.count < this.k.gold.instanceMatrix.count; i++) put(this.k.gold, o.x + Math.sin(i * 2.4 + o.id) * .16 * i, y + .05 + hop + up + (i % 2) * .05, o.z + Math.cos(i * 2.4 + o.id) * .16 * i, .12 * i, o.id, .1, 1.15, C); }
      else if (d.kind === 'gear') { const c = this.col[d.rank], t = TIME.value; put(this.k[d.slot], o.x, y + .62 + hop + Math.sin(t * 2 + o.id) * .06, o.z, 0, t * 1.4 + o.id, d.slot === 'weapon' ? .35 : 0, 1.05, c); this.a.setXYZW(n, o.x, y + .1, o.z, o.id % 7); this.b.setXYZW(n++, c.r * (.5 + d.rank * .5), c.g * (.5 + d.rank * .5), c.b * (.5 + d.rank * .5), 1 + d.rank * 1.7); }
      else { C.set(d.kind === 'life' ? '#ff2a18' : '#2a7cff'); put(this.k.globe, o.x, y + .45 + hop + up + Math.sin(TIME.value * 3 + o.id) * .05, o.z, 0, 0, 0, 1, C); this.a.setXYZW(n, o.x, y + .1, o.z, 0); this.b.setXYZW(n++, C.r, C.g, C.b, .01); }
      if (n >= this.a.count) break; }
    for (const k in this.k) { const m = this.k[k]; m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } this.g.instanceCount = n; this.beam.visible = n > 0; this.a.needsUpdate = this.b.needsUpdate = true;
  }
}
// ground height of the map the hero stands on, read from a table: hundreds of feet ask every frame. One table per land, made the first time.
const GN = 160, TABLES = new Map(); let GT = null;
const tableOf = L => { let t = TABLES.get(L.id); if (!t) { t = new Float32Array((GN + 1) ** 2); for (let j = 0; j <= GN; j++) for (let i = 0; i <= GN; i++) t[j * (GN + 1) + i] = L.height(i - GN / 2, j - GN / 2); TABLES.set(L.id, t); } return t; };
export function ground(x, z) { if (!GT) return 0; const u = clamp(x + GN / 2, 0, GN - .001), v = clamp(z + GN / 2, 0, GN - .001), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, o = j * (GN + 1) + i; return lerp(lerp(GT[o], GT[o + 1], a), lerp(GT[o + GN + 1], GT[o + GN + 2], a), b); }
// the monster shapes are loaded once and shared by every map
const MOBS = new Map(), mobData = (n, touch) => { const k = n + (touch ? ':t' : ''); if (!MOBS.has(k)) MOBS.set(k, loadMob(n, touch)); return MOBS.get(k); };

const VP = new THREE.Matrix4();
// map: one of MAPS (maps.js): its land gives the ground and the camps, its theme the colours, its base level the strength of the packs
export async function makeFarm({ env, sky, touch, fx, calm, say, map }) {
  const M = map, L = M.land, T = M.theme, KIND = M.burst, { EDGE } = L; GT = tableOf(L);
  const scene = new THREE.Scene(); scene.background = new THREE.Color(T.bg); scene.fog = new THREE.FogExp2(T.fog, T.fogK); scene.environment = sky; scene.environmentIntensity = .2;
  const hemi = new THREE.HemisphereLight(T.hemi[0], T.hemi[1], T.hemi[2]); scene.add(hemi); const M0 = T.moonI ?? 3.5, moon = new THREE.DirectionalLight(T.moon, M0); moon.castShadow = true; moon.shadow.mapSize.setScalar(touch ? 1024 : 2048); moon.shadow.normalBias = .04; moon.shadow.bias = -.0005; moon.shadow.radius = 3; { const c = moon.shadow.camera, r = 24; c.left = c.bottom = -r; c.right = c.top = r; c.near = 1; c.far = 100; } const warm = new THREE.DirectionalLight(T.warm, .55); scene.add(moon, moon.target, warm, warm.target);
  await say(30, 'กำลังเปิดทางไป' + M.n); const field = await makeField(touch, M); scene.add(field.group); await say(55, 'กำลังปลุกฝูงมอนสเตอร์'); const names = ['scuttler', 'hound', 'husk', 'brute', 'boss'], data = Object.fromEntries(await Promise.all(names.map(async n => [n, await mobData(n, touch)]))); await say(80, 'กำลังวางกำลังรอบทุ่ง');
  const horde = new Horde(scene, data, { scuttler: 240, hound: 130, husk: 190, brute: 24, boss: 1 }, env, M.hot, M.sig?.col), war = new War({ camps: field.camps, solids: field.solids, edge: EDGE, base: M.base, harm: M.harm, names: M.loot, sig: M.sig || null }), nums = new Numbers(scene, 220), bars = new Bars(scene, 120), loot = new Loot(scene, env);
  const F = { id: M.id, map: M, land: L, gate: L.GATE, regions: M.regions, scene, field, war, horde, nums, streak: 0, streakT: 0, best: 0, near: [], drawn: 0, boss: null, moon };
  // the hero walks here now: the ground table is this map's
  F.enter = () => { GT = tableOf(L); };
  // Sky lightning: a jagged line far off, a flicker of the lights and the fog, thunder that arrives late by distance
  const BG = scene.background.clone(), FOG = scene.fog.color.clone(), FLASH = new THREE.Color(T.flash[0]), FLASHFOG = new THREE.Color(T.flash[1]), bolt = new THREE.Line(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 12 }, () => new THREE.Vector3())), new THREE.LineBasicMaterial({ color: new THREE.Color(3, 3.6, 6), fog: false, toneMapped: false })); bolt.visible = false; bolt.frustumCulled = false; scene.add(bolt);
  let boltT = 5 + Math.random() * 6, flash = 0, thunderAt = -1, thunderFar = 0; F.strike = me => { const a = rand(0, 6.283), d = rand(46, 70), x0 = me.pos.x + Math.sin(a) * d, z0 = me.pos.z + Math.cos(a) * d, pts = bolt.geometry.attributes.position; let x = x0, z = z0, y = 44; for (let i = 0; i < 12; i++) { pts.setXYZ(i, x, y, z); x += rand(-3.2, 3.2); z += rand(-3.2, 3.2); y -= rand(2.2, 4.6) * (i > 8 ? 1.6 : 1); } pts.needsUpdate = true; flash = 1; thunderAt = .35 + d / 90; thunderFar = (d - 40) / 60; };
  // a small still picture of the field for the round map
  { const S = 512, k = S / (EDGE * 2 + 8), cv = F.chart = document.createElement('canvas'); cv.width = cv.height = S; F.scale = k; const x = cv.getContext('2d'), im = x.createImageData(S, S); for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const wx = (i - S / 2) / k, wz = (j - S / 2) / k, o = (j * S + i) * 4, r = Math.hypot(wx, wz); if (r > EDGE + 2) continue; const l = L.lava(wx, wz), q = i % 2 || j % 2 ? 0 : 1, rd = L.road(wx, wz), c = l > .5 ? T.chart[0] : rd > .5 ? T.chart[1] : T.chart[2]; im.data.set([...c, 255], o); void q; } x.putImageData(im, 0, 0); x.fillStyle = T.chart[3]; x.translate(S / 2, S / 2); for (const o of field.solids) { if (L.lava(o.x, o.z) > .4) continue; if (o.r) { if (o.r < .6) continue; x.beginPath(); x.arc(o.x * k, o.z * k, o.r * k, 0, 7); x.fill(); } else { x.save(); x.translate(o.x * k, o.z * k); x.rotate(-(o.a || 0)); x.fillRect(-o.w * k / 2, -o.d * k / 2, o.w * k, o.d * k); x.restore(); } } }

  // everything a skill touches comes through here
  F.hit = (p, r, { seen, dmg, push, from, col }) => {
    const got = war.hit(p.x, p.z, r, dmg, { seen, push, from }); if (F.net?.on) F.pend.push({ x: +p.x.toFixed(2), z: +p.z.toFixed(2), r, dmg: Math.round(dmg), push: push || 0, from: from ? { x: +from.x.toFixed(1), z: +from.z.toFixed(1) } : undefined }); let shown = 0; for (const g of got) { const m = g.m, y = ground(m.x, m.z), h = m.kind === 'boss' ? 4 : m.kind === 'brute' ? 2.6 : m.kind === 'husk' ? 1.7 : 1.1; if (g.crit || shown < 14) { shown++; nums.add(m.x, y + h * m.size, m.z, g.dmg, g.crit ? 1 : 0); } if (shown < 16) fx.burst(V(m.x, y + h * .5, m.z), col, g.dead ? 7 : 4, 4, { up: 3.5, size: .24, life: .45 }); } return got;
  };
  F.fade = () => { F.streak = 0; F.streakT = 0; };
  // online: the server runs the monsters. Here they slide after its snapshots, and what it says happened becomes the usual events.
  F.net = null; F.pend = []; let sentAt = 0;
  F.sync = (dt, me) => {
    const N = F.net; war.shared = true; war.follow(dt); if (F.pend.length && performance.now() - sentAt > 50) { sentAt = performance.now(); N.hits(F.pend.splice(0, 48)); } const s = N.latest(); if (s && s.map === F.id && s.m) war.mirror(s.m, s.d); const out = [];
    for (const e of N.take()) {
      const m = e.id !== undefined ? war.byId.get(e.id) : null;
      if (e.type === 'die') { if (m && m.st !== 'die') { m.st = 'die'; m.t = 0; m.hp = 0; out.push({ type: 'die', m }); } }
      else if (e.type === 'bite') out.push({ type: 'bite', dmg: e.dmg, m: m || { x: me.pos.x, z: me.pos.z, kind: 'scuttler', K: KINDS.scuttler } });
      else if (e.type === 'slam') out.push({ type: 'slam', x: e.x, z: e.z, r: e.r, m: m || { kind: 'brute', K: KINDS.brute } });
      else if (e.type === 'phase') { if (m) out.push({ type: 'phase', n: e.n, m }); }
      else if (e.type === 'xp') { war.credit(e.xp, !e.share); if (e.share) out.push({ type: 'share', xp: e.xp, by: e.by }); }
      else if (e.type === 'take') out.push(war.receive(e.d));
      else if (e.type === 'rift') { war.riftAt = war.kills; out.push(e); }
      else if (e.type === 'sig' || e.type === 'sigdie') { if (m) out.push({ type: e.type, m }); }
      else out.push(e);
    }
    return out.concat(war.flush());
  };
  // one step of the hunt. me: { pos, alive }. on: what the player must feel.
  F.tick = (dt, t, me, on, view) => {
    let ev; if (F.net?.on) ev = F.sync(dt, me); else { if (war.shared) { war.shared = false; war.ghost = false; } ev = war.tick(dt, { x: me.pos.x, z: me.pos.z, alive: me.alive }); } if (F.streakT > 0 && (F.streakT -= dt) <= 0) F.streak = 0; let falls = 0;
    for (const e of ev) {
      if (e.type === 'die') { const m = e.m, [a, b] = KIND[m.kind], big = m.K.mass > 3 || m.chief || m.sig, y = ground(m.x, m.z); if (falls < 10 || big) on.sfx?.(m.kind === 'boss' ? 'bossdie' : big ? 'bigdie' : 'die', m); if (m.kind === 'boss') { fx.pillar(m, T.big, 2.2, 14, 2.2); fx.burst(V(m.x, y + 1, m.z), T.spark, 90, 9, { up: 12, g: -4, life: 1.6, size: .3 }); on.boss?.(); } F.streak++; F.streakT = 3; F.best = Math.max(F.best, F.streak); if (falls++ < 22) { fx.burst(V(m.x, y + .5, m.z), a, big ? 40 : 9, big ? 8 : 4.6, { up: big ? 8 : 5, size: big ? .42 : .3, life: .8 }); fx.burst(V(m.x, y + .4, m.z), b, big ? 14 : 3, 3, { up: 4, size: .2 }); } if (big) { fx.flat('ring', m, m.kind === 'boss' ? 9 : 3.4, a, .6, y + .16); fx.shake = Math.max(fx.shake, m.kind === 'boss' ? 1 : .35); } on.kill?.(m); }
      else if (e.type === 'sig') { const m = e.m, S = M.sig, y = ground(m.x, m.z); if (S) { fx.pillar(m, S.col, 1.8, 11, 1.4); fx.flat('ring', m, 7, S.col, 1.1, y + .16); fx.burst(V(m.x, y + 1.5, m.z), S.col, 70, 8, { up: 8, size: .32, life: 1.1 }); } fx.shake = Math.max(fx.shake, .5); on.sfx?.('roar', m); on.sig?.(m); }
      else if (e.type === 'sigdie') { const m = e.m, S = M.sig, y = ground(m.x, m.z); if (S) { fx.pillar(m, S.col, 1.4, 9, 1.6); fx.burst(V(m.x, y + 1, m.z), S.col, 60, 8, { up: 10, g: -4, life: 1.4, size: .28 }); } on.sfx?.('bigdie', m); on.sigdie?.(m); }
      else if (e.type === 'warn') { fx.flat('warn', e, e.r, '#ff2a12', e.T, ground(e.x, e.z) + .12); if (e.r >= 6) on.sfx?.('warn', e); }
      else if (e.type === 'phase') { const m = e.m, y = ground(m.x, m.z); fx.shake = Math.max(fx.shake, 1); fx.flat('ring', m, 9, T.rage, 1, y + .16); fx.pillar(m, T.big, 1.6, 10, 1.3); fx.burst(V(m.x, y + 2, m.z), T.flame[1], 60, 8, { up: 7, size: .34, life: 1 }); on.sfx?.('roar', m); on.phase?.(e.n); }
      else if (e.type === 'slam') { const q = V(e.x, 0, e.z), y = ground(e.x, e.z) + .14; fx.flat('crack', q, e.r * 1.15, T.flame[0], 1.2, y); fx.flat('ring', q, e.r * 1.1, T.flame[1], .4, y); fx.burst(V(e.x, y, e.z), T.snow ? T.ash : '#c08a60', 22, 6, { up: 5, size: .34 }); if (Math.hypot(e.x - me.pos.x, e.z - me.pos.z) < 12) fx.shake = Math.max(fx.shake, e.m.kind === 'boss' ? .7 : .4); on.sfx?.(e.r >= 6 ? 'quake' : 'stomp', e); }
      else if (e.type === 'rift') { fx.flat('pull', e, e.r, '#c03aff', 1.5, ground(e.x, e.z) + .14); fx.flat('ring', e, e.r * 1.4, '#8a3aff', .9, ground(e.x, e.z) + .16); fx.shake = Math.max(fx.shake, .5); on.sfx?.('rift', e); on.rift?.(); }
      else on[e.type]?.(e);
    }
    // only what the camera can see is drawn
    horde.begin(); bars.begin(); const far = view.far, near = F.near = [], e = VP.multiplyMatrices(view.cam.projectionMatrix, view.cam.matrixWorldInverse).elements; if (F.sigM && F.sigM.hp > 0 && M.sig && (F.sigT = (F.sigT || 0) - dt) <= 0) { F.sigT = .3; const s = F.sigM; fx.flat('ring', s, s.r * 2.2, M.sig.col, .5, ground(s.x, s.z) + .14); }
    F.boss = null; F.sigM = null; let swarm = 0; for (const m of war.mobs) { if (m.kind === 'boss' && m.hp > 0) F.boss = m; if (m.sig && m.hp > 0) F.sigM = m; const dx = m.x - me.pos.x, dz = m.z - me.pos.z; if (dx * dx + dz * dz > far * far) continue; near.push(m); if (m.awake && m.hp > 0 && dx * dx + dz * dz < 81) swarm++; m.y = ground(m.x, m.z); if (!view.all) { const w = e[3] * m.x + e[7] * m.y + e[11] * m.z + e[15], k = w + 2.6 * m.size + (m.kind === 'boss' ? 4 : 0); if (Math.abs(e[0] * m.x + e[4] * m.y + e[8] * m.z + e[12]) > k * 1.04 || e[1] * m.x + e[5] * m.y + e[9] * m.z + e[13] > k * 1.05 || e[1] * m.x + e[5] * m.y + e[9] * m.z + e[13] < -k * 1.45) continue; } horde.put(m, dt); if (m.hp > 0 && m.st !== 'rise' && (m.chief || (m.hp < m.max && m.kind !== 'boss'))) { const h = { scuttler: 1.05, hound: 1.6, husk: 2.15, brute: 3.2, boss: 5 }[m.kind] * m.size; bars.put(m.x, m.y + h, m.z, m.hp / m.max, (m.kind === 'brute' ? 1.7 : .95) * (m.chief ? 1.35 : 1), m.chief); } } horde.end(); bars.end(); if (F.boss && Math.hypot(F.boss.x - me.pos.x, F.boss.z - me.pos.z) > 34) F.boss = null; F.drawn = horde.drawn; F.swarm = swarm; loot.draw(war.drops, me.pos.x, me.pos.z, far);
    if ((boltT -= dt) < 0) { boltT = calm ? 16 + Math.random() * 12 : 6 + Math.random() * 10; F.strike(me); } if (thunderAt > 0 && (thunderAt -= dt) <= 0) { thunderAt = -1; on.sfx?.('thunder', thunderFar); }
    if (flash > 0 || moon.intensity !== M0) { flash = Math.max(0, flash - dt * 4.5); const k = flash * flash * (.45 + .55 * Math.abs(Math.sin(t * 52 + flash * 9))); moon.intensity = M0 + 8 * k; hemi.intensity = T.hemi[2] + 1.5 * k; scene.background.copy(BG).lerp(FLASH, k); scene.fog.color.copy(FOG).lerp(FLASHFOG, k * .9); bolt.visible = flash > .55 && k > .25; }
    moon.target.position.set(me.pos.x, 0, me.pos.z); moon.position.set(me.pos.x - 17, 27, me.pos.z - 12); warm.target.position.copy(moon.target.position); warm.position.set(me.pos.x + 14, 9, me.pos.z + 12); field.update(t, me.pos.x, me.pos.z);
    for (const f of field.flames) if (Math.abs(f[0] - me.pos.x) < far && Math.abs(f[2] - me.pos.z) < far && Math.random() < dt * 34) fx.p(f[0] + rand(-.3, .3) * f[3], f[1], f[2] + rand(-.3, .3) * f[3], rand(-.2, .2), rand(1.3, 2.7), rand(-.2, .2), Math.random() < .6 ? T.flame[0] : T.flame[1], .62 * f[3], .7, 0, .5);
    // embers (or motes of frost) rise from the cracks; ash drifts across the view, or snow falls
    for (let i = 0; i < 3; i++) if (Math.random() < dt * 40) { const x = me.pos.x + rand(-17, 17), z = me.pos.z + rand(-17, 13); if (L.lava(x, z) > .6) fx.p(x, .1, z, rand(-.3, .3), rand(1, 2.6), rand(-.3, .3), T.ember, rand(.12, .3), rand(1, 2), 0, .3); }
    if (T.snow) { for (let i = 0; i < 3; i++) if (Math.random() < dt * 30) fx.p(me.pos.x + rand(-17, 15), rand(3, 8), me.pos.z + rand(-15, 11), rand(.1, .7), rand(-1.5, -.8), rand(-.3, .3), T.ash, rand(.05, .1), 5, 0, 0); } else if (Math.random() < dt * 24) fx.p(me.pos.x + rand(-16, 14), rand(.3, 5), me.pos.z + rand(-14, 10), 1.3, rand(-.2, .2), .5, T.ash, rand(.07, .13), 4, 0, 0);
  };
  return F;
}
