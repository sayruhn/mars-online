// Modelling kit: seeded random, generated surface textures, armor and masonry shapes, baking, cloth.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const rng = seed => () => {
  seed = seed + 0x6D2B79F5 | 0;
  let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
};
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const lerp = (a, b, t) => a + (b - a) * t;

// ---------- noise ----------
const LAT = (() => { const r = rng(77), a = new Float32Array(65536); for (let i = 0; i < a.length; i++) a[i] = r(); return a; })();
const lat = (x, y, s) => LAT[(Math.imul(x, 374761) + Math.imul(y, 668265) + s * 9176) & 65535];
function vnoise(x, y, per, s) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const w = n => per ? ((n % per) + per) % per : n;
  const x0 = w(xi), x1 = w(xi + 1), y0 = w(yi), y1 = w(yi + 1);
  return lerp(lerp(lat(x0, y0, s), lat(x1, y0, s), u), lerp(lat(x0, y1, s), lat(x1, y1, s), u), v);
}
export function fbm(x, y, oct = 5, per = 0, s = 1) {
  let a = .5, f = 1, n = 0, t = 0;
  for (let i = 0; i < oct; i++) { n += a * vnoise(x * f, y * f, per * f, s + i); t += a; a *= .5; f *= 2; }
  return n / t;
}
function worley(x, y, per, s) {
  const xi = Math.floor(x), yi = Math.floor(y); let f1 = 9, f2 = 9, id = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const cx = ((xi + i) % per + per) % per, cy = ((yi + j) % per + per) % per;
    const dx = xi + i + lat(cx, cy, s) - x, dy = yi + j + lat(cx, cy, s + 5) - y, d = Math.hypot(dx, dy);
    if (d < f1) { f2 = f1; f1 = d; id = lat(cx, cy, s + 9); } else if (d < f2) f2 = d;
  }
  return [f1, f2, id];
}

// Texture channels: rg = slope, b = height, a = a second mask (cracks, block tint or grain).
function makeTex(size, k, fn) {
  const h = new Float32Array(size * size), m = new Float32Array(size * size), d = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const r = fn(x / size, y / size); h[y * size + x] = r[0]; m[y * size + x] = r[1]; }
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = y * size + x, g = (a, b) => h[((b + size) % size) * size + (a + size) % size];
    d[i * 4] = clamp(.5 - (g(x + 1, y) - g(x - 1, y)) * k) * 255;
    d[i * 4 + 1] = clamp(.5 - (g(x, y + 1) - g(x, y - 1)) * k) * 255;
    d[i * 4 + 2] = clamp(h[i]) * 255; d[i * 4 + 3] = clamp(m[i]) * 255;
  }
  const t = new THREE.DataTexture(d, size, size, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
export const TEX = {
  rock: makeTex(512, 5, (u, v) => {
    const wx = fbm(u * 5, v * 5, 3, 5, 21) * .55, wy = fbm(u * 5, v * 5, 3, 5, 31) * .55;
    const [a, b] = worley(u * 6 + wx, v * 6 + wy, 6, 3), crack = (1 - smooth(0, .035, b - a)) * smooth(.32, .62, fbm(u * 4, v * 4, 3, 4, 51));
    return [fbm(u * 6, v * 6, 6, 6, 4) * .85 + .1 - crack * .12, crack];
  }),
  block: (() => {
    const R = rng(5), rows = 6, cols = Array.from({ length: rows }, () => { const e = []; let x = R() * .2; while (x < 1.02) { e.push(x); x += .16 + R() * .15; } return e; });
    return makeTex(512, 3.4, (u, v) => {
      const r = Math.floor(v * rows), fv = v * rows - r, e = cols[r]; let dx = 1, id = r * 17;
      for (let i = 0; i < e.length; i++) { for (const o of [-1, 0, 1]) dx = Math.min(dx, Math.abs(u - e[i] + o)); if (u > e[i]) id = r * 17 + i + 1; }
      const n = fbm(u * 12, v * 12, 4, 12, 8), edge = Math.min(dx * rows, fv, 1 - fv) + (n - .5) * .05;
      return [smooth(.0, .09, edge) * .62 + n * .3, lat(id, 3, 2)];
    });
  })(),
  metal: makeTex(512, 2.2, (u, v) => {
    const [a] = worley(u * 16, v * 16, 16, 6), n = fbm(u * 8, v * 8, 5, 8, 12), s = Math.pow(vnoise(u * 6, v * 160, 160, 40), 6);
    return [.5 + a * a * .22 + n * .22 - s * .18, n * .7 + s * .3];
  }),
  cloth: makeTex(256, 1.8, (u, v) => [.5 + .22 * Math.sin(u * Math.PI * 80) * Math.cos(v * Math.PI * 80) + fbm(u * 6, v * 6, 4, 6, 15) * .3, fbm(u * 5, v * 5, 4, 5, 18)]),
};

// ---------- surface material: triplanar detail, optional forge heat ----------
export const TIME = { value: 0 };
export function surf({ tex = 'rock', scale = .25, tint = .6, bump = .9, crack = .5, local = false, heat = null, ...std }) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, ...std });
  m.defines = { ...m.defines, ...(local ? { D_LOCAL: 1 } : {}), ...(heat ? { D_HEAT: 1 } : {}) };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { tDet: { value: TEX[tex] }, tVein: { value: TEX.rock }, uDet: { value: new THREE.Vector4(scale, tint, bump, crack) }, uTime: TIME }, heat || {});
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vDP; varying vec3 vDN;')
      .replace('#include <project_vertex>', `#include <project_vertex>
      #ifdef D_LOCAL
        vDP = position; vDN = normal;
      #else
        vec4 dp = vec4(transformed, 1.); vec3 dn = normal;
        #ifdef USE_INSTANCING
          dp = instanceMatrix * dp; dn = mat3(instanceMatrix) * dn;
        #endif
        vDP = (modelMatrix * dp).xyz; vDN = mat3(modelMatrix) * dn;
      #endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vDP; varying vec3 vDN; uniform sampler2D tDet, tVein; uniform vec4 uDet; uniform float uTime;
      #ifdef D_LOCAL
        uniform mat3 normalMatrix;
      #endif
      #ifdef D_HEAT
        uniform float uHeat; uniform vec3 uHeatCol;
      #endif`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec3 dw = pow(abs(normalize(vDN)), vec3(5.)); dw /= dot(dw, vec3(1.));
      vec3 dq = vDP * uDet.x;
      vec4 dx = texture2D(tDet, dq.zy), dy = texture2D(tDet, dq.xz), dz = texture2D(tDet, dq.xy);
      vec4 dt = dx * dw.x + dy * dw.y + dz * dw.z;
      vec3 dnn = vec3(0.); dnn.zy += (dx.xy - .5) * dw.x; dnn.xz += (dy.xy - .5) * dw.y; dnn.xy += (dz.xy - .5) * dw.z;
      diffuseColor.rgb *= 1. + (dt.z - .5) * uDet.y * 1.5; diffuseColor.rgb *= 1. - (dt.w - .3) * uDet.w * .6;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = clamp(roughnessFactor + (.5 - dt.z) * uDet.y * .5, .08, 1.);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      #ifdef D_LOCAL
        normal = normalize(normal + normalMatrix * dnn * uDet.z * 1.6);
      #else
        normal = normalize(normal + (viewMatrix * vec4(dnn, 0.)).xyz * uDet.z * 1.6);
      #endif`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      #ifdef D_HEAT
        float fr = pow(1. - saturate(dot(normal, normalize(vViewPosition))), 2.6);
        vec3 vq = vDP * 1.55 + vec3(0., -uTime * .012, 0.);
        float vein = texture2D(tVein, vq.zy).w * dw.x + texture2D(tVein, vq.xz).w * dw.y + texture2D(tVein, vq.xy).w * dw.z; vein = smoothstep(.12, .7, vein);
        totalEmissiveRadiance += uHeatCol * (fr * uHeat * (.4 + uHeat * .5) + vein * uHeat * uHeat * 5.5 * (.65 + .35 * sin(uTime * 2.2 + vDP.y * 7. + vDP.x * 3.)));
      #endif`);
  };
  return m;
}

// ---------- shapes ----------
function gridGeo(nu, nv, at, flip = false) {
  const p = [], ix = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) p.push(...at(i / nu, j / nv));
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1;
    flip ? ix.push(a, c, b, b, c, d) : ix.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
const strip = g => { const n = g.index ? g.toNonIndexed() : g.clone(); for (const k of Object.keys(n.attributes)) if (!['position', 'normal', 'color'].includes(k)) n.deleteAttribute(k); n.morphAttributes = {}; return n; };
export const join = gs => mergeGeometries(gs.map(strip));

// A curved armor plate. rows: [y, radius, angle0, angle1, zShift]; front is +z. userData.rim is its edge.
export function shell(rows, { seg = 10, vs = 8, t = .018, ridge = 0, rw = .2, sx = 1, sz = 1, flare = 0 } = {}) {
  const n = rows.length - 1;
  const row = v => {
    const f = v * n, i = Math.min(n - 1, Math.floor(f)), k = f - i, g = j => rows[clamp(j, 0, n)], a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2);
    return [0, 1, 2, 3, 4].map(q => { const A = a[q] || 0, B = b[q] || 0, C = c[q] || 0, D = d[q] || 0; return .5 * (2 * B + (C - A) * k + (2 * A - 5 * B + 4 * C - D) * k * k + (3 * B - A - 3 * C + D) * k * k * k); });
  };
  const at = (off, u, v) => {
    const [y, r, a0, a1, oz] = row(v), th = lerp(a0, a1, u), w = u * 2 - 1;
    const R = Math.max(.002, r + off + ridge * Math.exp(-((w / rw) ** 2)) + flare * Math.abs(w) ** 4);
    return [Math.sin(th) * R * sx, y, Math.cos(th) * R * sz + oz];
  };
  const out = gridGeo(seg, vs, (u, v) => at(0, u, v)), inn = gridGeo(seg, vs, (u, v) => at(-t, u, v), true);
  const edge = (f, flip) => gridGeo(seg, 1, (u, k) => at(-t * k, ...f(u)), flip);
  const g = join([out, inn, edge(u => [u, 0], true), edge(u => [u, 1]), edge(v => [0, v]), edge(v => [1, v], true)]);
  const rim = [], step = 7;
  for (let i = 0; i < step; i++) rim.push(at(-t / 2, i / step, 0));
  for (let i = 0; i < step; i++) rim.push(at(-t / 2, 1, i / step));
  for (let i = 0; i < step; i++) rim.push(at(-t / 2, 1 - i / step, 1));
  for (let i = 0; i < step; i++) rim.push(at(-t / 2, 0, 1 - i / step));
  g.userData.rim = rim.map(p => new THREE.Vector3(...p)); return g;
}
export const rimTube = (pts, r = .012, seg = 5) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true, 'catmullrom', .2), pts.length * 2, r, seg, true);

export function lathe(pts, { seg = 18, sx = 1, sz = 1, fold = 0, folds = 9 } = {}) {
  const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(Math.max(p[0], .0001), p[1])), seg);
  if (fold) { const a = g.attributes.position, y0 = pts[0][1], y1 = pts.at(-1)[1]; for (let i = 0; i < a.count; i++) { const x = a.getX(i), z = a.getZ(i), th = Math.atan2(x, z), k = 1 + fold * Math.cos(th * folds) * clamp((y1 - a.getY(i)) / (y1 - y0)); a.setX(i, x * k); a.setZ(i, z * k); } g.computeVertexNormals(); }
  g.scale(sx, 1, sz); return g;
}
// Stacked chamfered boxes. secs: [y, width, depth, chamfer, xShift, zShift]
export function loft(secs) {
  const ring = ([y, w, d, c = Math.min(w, d) * .18, ox = 0, oz = 0]) => { const a = w / 2, b = d / 2; return [[a - c, b], [a, b - c], [a, -b + c], [a - c, -b], [-a + c, -b], [-a, -b + c], [-a, b - c], [-a + c, b]].map(([x, z]) => [x + ox, y, z + oz]); };
  const R = secs.map(ring), p = [];
  for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < 8; i++) { const a = R[j][i], b = R[j][(i + 1) % 8], c = R[j + 1][i], d = R[j + 1][(i + 1) % 8]; p.push(...a, ...b, ...c, ...b, ...d, ...c); }
  for (let i = 1; i < 7; i++) { p.push(...R[0][0], ...R[0][i + 1], ...R[0][i]); const T = R.at(-1); p.push(...T[0], ...T[i], ...T[i + 1]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals();
  // the winding above is inward for +y stacks, so turn it when needed
  const n = g.attributes.normal, q = g.attributes.position; let s = 0; for (let i = 0; i < 24; i++) s += n.getX(i) * (q.getX(i) - (secs[0][4] || 0)) + n.getZ(i) * (q.getZ(i) - (secs[0][5] || 0));
  if (s < 0) { flipGeo(g); g.computeVertexNormals(); } return g;
}
export const box = (w, h, d, c) => loft([[-h / 2, w, d, c], [h / 2, w, d, c]]);
function flipGeo(g) { for (const a of Object.values(g.attributes)) for (let i = 0; i < a.count; i += 3) for (let k = 0; k < a.itemSize; k++) { const t = a.array[(i + 1) * a.itemSize + k]; a.array[(i + 1) * a.itemSize + k] = a.array[(i + 2) * a.itemSize + k]; a.array[(i + 2) * a.itemSize + k] = t; } }
export function tube(pts, r0, r1 = r0, seg = 7, n = 14) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), g = new THREE.TubeGeometry(c, n, 1, seg, false), a = g.attributes.position, o = new THREE.Vector3();
  for (let j = 0; j <= n; j++) { c.getPointAt(j / n, o); const r = lerp(r0, r1, j / n); for (let i = 0; i <= seg; i++) { const k = j * (seg + 1) + i; a.setXYZ(k, o.x + (a.getX(k) - o.x) * r, o.y + (a.getY(k) - o.y) * r, o.z + (a.getZ(k) - o.z) * r); } }
  return g;
}
export function rock(r, seed = 1, det = 1, rough = .35) {
  const g = new THREE.IcosahedronGeometry(r, det), a = g.attributes.position, m = new Map(), R = rng(seed);
  for (let i = 0; i < a.count; i++) { const k = [a.getX(i), a.getY(i), a.getZ(i)].map(v => v.toFixed(3)).join(); if (!m.has(k)) m.set(k, 1 - rough / 2 + R() * rough); const s = m.get(k); a.setXYZ(i, a.getX(i) * s, a.getY(i) * s, a.getZ(i) * s); }
  g.computeVertexNormals(); return g;
}
export function wedge(r0, r1, a0, a1, h, bev = .05, seg = 3) {
  const at = (r, a, y) => [Math.sin(a) * r, y, Math.cos(a) * r], p = [], q = (a, b, c, d) => p.push(...a, ...b, ...c, ...b, ...d, ...c), db = bev / ((r0 + r1) / 2 || 1);
  for (let i = 0; i < seg; i++) {
    const u0 = lerp(a0, a1, i / seg), u1 = lerp(a0, a1, (i + 1) / seg), v0 = lerp(a0 + db, a1 - db, i / seg), v1 = lerp(a0 + db, a1 - db, (i + 1) / seg);
    q(at(r0 + bev, v0, h), at(r1 - bev, v0, h), at(r0 + bev, v1, h), at(r1 - bev, v1, h));
    q(at(r1 - bev, v0, h), at(r1, u0, h - bev), at(r1 - bev, v1, h), at(r1, u1, h - bev)); q(at(r1, u0, h - bev), at(r1, u0, 0), at(r1, u1, h - bev), at(r1, u1, 0));
    q(at(r0, u0, h - bev), at(r0 + bev, v0, h), at(r0, u1, h - bev), at(r0 + bev, v1, h));
  }
  q(at(r0, a0, h - bev), at(r1, a0, h - bev), at(r0 + bev, a0 + db, h), at(r1 - bev, a0 + db, h)); q(at(r0 + bev, a1 - db, h), at(r1 - bev, a1 - db, h), at(r0, a1, h - bev), at(r1, a1, h - bev));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g;
}
export function extrude(pts, depth, bev = .01, hole) {
  const s = new THREE.Shape(pts.map(p => new THREE.Vector2(...p))); if (hole) s.holes.push(new THREE.Path(hole.map(p => new THREE.Vector2(...p))));
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bev > 0, bevelSize: bev, bevelThickness: bev, bevelSegments: 2, curveSegments: 10 }); g.translate(0, 0, -depth / 2); return g;
}
export const archPts = (w, h, n = 10) => { const r = w / 2, p = [[-r, 0]]; for (let i = 0; i <= n; i++) { const a = Math.PI - Math.PI * i / n; p.push([Math.cos(a) * r, h - r + Math.sin(a) * r * 1.15]); } p.push([r, 0]); return p; };
export function crescent(R, r, off, n = 26) {
  const p = [], a = Math.acos(clamp((R * R + off * off - r * r) / (2 * R * off), -1, 1)), b = Math.PI - Math.acos(clamp((r * r + off * off - R * R) / (2 * r * off), -1, 1));
  for (let i = 0; i <= n; i++) { const t = lerp(a, 2 * Math.PI - a, i / n); p.push([Math.sin(t) * R, Math.cos(t) * R]); }
  for (let i = 1; i < n; i++) { const t = lerp(2 * Math.PI - b, b, i / n); p.push([Math.sin(t) * r, off + Math.cos(t) * r]); } return p;
}

// ---------- baking: many parts, one mesh per material ----------
const _e = new THREE.Euler(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3();
const mat4 = (x, y, z, rx, ry, rz, s) => new THREE.Matrix4().compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), Array.isArray(s) ? _s.set(...s) : _s.setScalar(s));
export class Bake {
  constructor({ ao = 0, seed = 9 } = {}) { this.g = {}; this.m = [new THREE.Matrix4()]; this.ao = ao; this.r = rng(seed); }
  push(x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, s = 1) { this.m.push(this.m.at(-1).clone().multiply(mat4(x, y, z, rx, ry, rz, s))); return this; }
  pop() { this.m.pop(); return this; }
  add(mat, geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) {
    const g = strip(geo), M = this.m.at(-1).clone().multiply(mat4(x, y, z, rx, ry, rz, s)); g.applyMatrix4(M); if (M.determinant() < 0) flipGeo(g);
    const c = new THREE.Color(Array.isArray(color) ? undefined : color); if (Array.isArray(color)) c.setRGB(...color);
    const n = g.attributes.position.count, a = new Float32Array(n * 3), j = this.ao ? .9 + this.r() * .2 : 1, P = g.attributes.position;
    for (let i = 0; i < n; i++) { const k = this.ao && mat !== 'glow' ? j * lerp(1 - this.ao, 1, smooth(-.1, 1.9, P.getY(i))) : j; a[i * 3] = c.r * k; a[i * 3 + 1] = c.g * k; a[i * 3 + 2] = c.b * k; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); (this.g[mat] ||= []).push(g); return this;
  }
  // an armor plate with a raised edge
  plate(mat, rows, o, color, trim, x, y, z, rx, ry, rz, s) {
    const g = shell(rows, o); this.add(mat, g, color, x, y, z, rx, ry, rz, s);
    if (trim) this.add(o.trimMat || 'metal', rimTube(g.userData.rim, o.tr || .011), trim, x, y, z, rx, ry, rz, s); return this;
  }
  build(mats, parent, { cast = true, receive = true } = {}) {
    const out = {}; for (const k in this.g) { const me = new THREE.Mesh(mergeGeometries(this.g[k]), mats[k]); me.castShadow = cast && k !== 'glow' && k !== 'glass'; me.receiveShadow = receive && k !== 'glow'; parent.add(me); out[k] = me; } this.g = {}; return out;
  }
}
export const glowMat = () => new THREE.MeshBasicMaterial({ vertexColors: true });
export const hdr = (hex, k) => { const c = new THREE.Color(hex); return [c.r * k, c.g * k, c.b * k]; };

// ---------- cloth strip that follows the body ----------
export class Ribbon {
  constructor(scene, { n = 9, len = 1.1, w = .3, w1 = w, mat, color = '#fff', color1 = color, curve = .12, keep = .2, tear = 0 }) {
    this.n = n; this.seg = len / (n - 1); this.w = w; this.w1 = w1; this.curve = curve; this.keep = keep; this.c = 6; this.tear = Array.from({ length: 7 }, (_, i) => ((i * 7919) % 5) / 5 * tear);
    this.p = Array.from({ length: n }, () => new THREE.Vector3()); this.o = this.p.map(p => p.clone());
    const g = this.g = new THREE.BufferGeometry(), N = n * (this.c + 1), ix = [], col = new Float32Array(N * 3), a = new THREE.Color(color), b = new THREE.Color(color1), k = new THREE.Color();
    for (let j = 0; j < n; j++) for (let i = 0; i <= this.c; i++) { k.copy(a).lerp(b, j / (n - 1)).multiplyScalar(i === 0 || i === this.c ? .72 : 1); k.toArray(col, (j * (this.c + 1) + i) * 3); if (j < n - 1 && i < this.c) { const q = j * (this.c + 1) + i, r = q + this.c + 1; ix.push(q, q + 1, r, q + 1, r + 1, r); } }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(ix);
    this.mesh = new THREE.Mesh(g, mat); this.mesh.frustumCulled = false; this.mesh.castShadow = true; scene.add(this.mesh); this.live = false;
  }
  update(dt, a, right, back, body, wind) {
    const P = this.p, O = this.o, t = new THREE.Vector3(); dt = Math.min(dt, .033);
    if (!this.live || P[0].distanceTo(a) > 3) { P.forEach((p, i) => { p.copy(a).addScaledVector(back, i * this.seg * .25); p.y -= i * this.seg * .95; O[i].copy(p); }); this.live = true; }
    for (let i = 1; i < this.n; i++) { t.copy(P[i]).sub(O[i]).multiplyScalar(.93); O[i].copy(P[i]); P[i].add(t); P[i].y -= 7.5 * dt * dt; P[i].addScaledVector(wind, dt * dt * (.5 + i / this.n)); }
    for (let k = 0; k < 5; k++) {
      P[0].copy(a);
      for (let i = 1; i < this.n; i++) {
        t.copy(P[i]).sub(P[i - 1]); const d = t.length() || 1e-4; t.multiplyScalar((d - this.seg) / d); if (i === 1) P[i].sub(t); else { P[i].addScaledVector(t, -.5); P[i - 1].addScaledVector(t, .5); }
        const off = (P[i].x - body.x) * back.x + (P[i].z - body.z) * back.z, need = this.keep + i * .008; if (off < need) { P[i].x += back.x * (need - off); P[i].z += back.z * (need - off); } if (P[i].y < body.y + .05) P[i].y = body.y + .05;
      }
    }
    const A = this.g.attributes.position; for (let j = 0; j < this.n; j++) { const v = j / (this.n - 1), w = lerp(this.w, this.w1, v); for (let i = 0; i <= this.c; i++) { const u = i / this.c * 2 - 1, b = (1 - u * u) * this.curve * w + Math.sin(u * 7 + v * 3) * .03 * w * v * 2; A.setXYZ(j * (this.c + 1) + i, P[j].x + right.x * u * w / 2 + back.x * b, P[j].y + (j === this.n - 1 ? this.tear[i] : 0), P[j].z + right.z * u * w / 2 + back.z * b); } }
    A.needsUpdate = true; this.g.computeVertexNormals();
  }
}
