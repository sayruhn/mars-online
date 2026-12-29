// Loads a figure made by art/make.py, draws its armor and plays its clips.
import * as THREE from 'three';
import { TIME, clamp, lerp, smooth } from './kit.js';
import { roughIndex } from './rough.js';

// ---------- pictures ----------
const DIR = new URL('../models/tex/', import.meta.url).href, img = async n => { const i = new Image(); i.src = DIR + n + '.webp'; await i.decode(); return i; };
const pixels = i => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0); return x.getImageData(0, 0, i.width, i.height).data; };
const dataTex = (d, w, h, wrap, aniso = 8) => { const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat); t.wrapS = t.wrapT = wrap; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true; return t; };
export const ART = { relief: { value: null }, metal: { value: null }, leather: { value: null }, cloth: { value: null } };
let artJob; export const loadArt = () => artJob ||= (async () => {
  const [n, m, p] = await Promise.all(['relief-n', 'relief-m', 'photo'].map(img)), W = n.width, H = n.height / 2, a = pixels(n), b = pixels(m), o = new Uint8Array(W * H * 4);
  // both halves of each picture are stored bottom up: the lower half is the first map
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = (y * W + x) * 4, lo = ((2 * H - 1 - y) * W + x) * 4, hi = ((H - 1 - y) * W + x) * 4; o[k] = a[lo]; o[k + 1] = a[hi]; o[k + 2] = b[lo]; o[k + 3] = b[hi]; } ART.relief.value = dataTex(o, W, H, THREE.ClampToEdgeWrapping);
  const q = pixels(p), S = 512, PW = p.width, PH = p.height; ['metal', 'leather', 'cloth'].forEach((k, r) => { const d = new Uint8Array(S * S * 4); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = (y * S + x) * 4, row = (PH - 1 - (r * S + y)) * PW; for (let c = 0; c < 3; c++) d[i + c] = q[(row + x + c * S) * 4]; d[i + 3] = 255; } ART[k].value = dataTex(d, S, S, THREE.RepeatWrapping); });
})();

// ---------- materials ----------
const GLSL = `
  vec3 tilt(vec3 N, vec3 P, vec2 uv, vec2 b){ vec3 q0 = dFdx(P), q1 = dFdy(P); vec2 a = dFdx(uv), c = dFdy(uv); vec3 e1 = cross(q1, N), e0 = cross(N, q0); vec3 T = e1 * a.x + e0 * c.x, B = e1 * a.y + e0 * c.y; float t = dot(T, T), s = dot(B, B); T *= t > 0. ? inversesqrt(t) : 0.; B *= s > 0. ? inversesqrt(s) : 0.; return normalize(N * sqrt(max(.05, 1. - dot(b, b))) + T * b.x + B * b.y); }
  vec3 bend(vec3 N, vec3 P, float e, float slope){ vec3 q0 = dFdx(P), q1 = dFdy(P), e1 = cross(q1, N), e0 = cross(N, q0); vec3 g = e1 * dFdx(e) + e0 * dFdy(e); float l = dot(g, g); return l > 0. ? normalize(N - g * inversesqrt(l) * slope) : N; }
  float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); } float fb(vec2 p){ return ns(p) * .5 + ns(p * 2.1 + 3.) * .28 + ns(p * 4.3 + 9.) * .15 + ns(p * 9.1) * .07; }`;
export function armorMat(ref) {
  const m = new THREE.MeshPhysicalMaterial({ vertexColors: true, side: THREE.DoubleSide, metalness: 1, roughness: .4, clearcoat: .6, clearcoatRoughness: .12 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { tRel: ART.relief, tMet: ART.metal, tLea: ART.leather, tClo: ART.cloth, uT: TIME }, ref);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aA; varying vec4 vA; varying vec2 vUv2; varying vec3 vR, vRN;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vA = aA; vUv2 = uv; vR = position; vRN = normal.xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec4 vA; varying vec2 vUv2; varying vec3 vR, vRN; uniform sampler2D tRel, tMet, tLea, tClo; uniform float uT, uRef; uniform vec3 uRefA, uRefB, uGlow, uEdge; ${GLSL}
      float gMetal, gRough, gKind, gAO, gCoat, gSlope, gE; vec3 gEm; vec2 gRelN, gMicN, gMicUv;`)
      .replace('#include <color_fragment>', `
        vec3 base = diffuse * vColor.rgb * vColor.rgb; float e = vA.x * 9.107, kind = floor(vA.y * 15.94 + .5), tile = floor(vA.z * 8. + .5); gKind = kind; gAO = vColor.a; gEm = vec3(0.); gRelN = vec2(0.); gCoat = 0.; gE = e; gSlope = 0.; float aa = max(fwidth(e), .001);
        float cav = .5, gold = 0.; if (tile > .5) { vec2 q = clamp(vec2(abs(vUv2.x * 2. - 1.), vUv2.y), .004, .996); q = (q + vec2(mod(tile - 1., 4.), floor((tile - 1.) / 4.))) * vec2(.25, .5); vec2 gx = dFdx(vUv2) * vec2(.5, .5), gy = dFdy(vUv2) * vec2(.5, .5); vec4 r = textureGrad(tRel, q, gx, gy); gRelN = r.xy * 2. - 1.; gRelN.x *= sign(vUv2.x - .5); cav = r.z; gold = smoothstep(.3, .6, r.a); }
        vec3 an = abs(vRN); gMicUv = an.z > an.x && an.z > an.y ? vR.xy : an.x > an.y ? vR.zy : vR.xz; bool soft = kind > 3.5 && kind < 4.5, hide = kind > 7.5; vec3 mic; if (soft) { gMicUv *= 9.; mic = texture2D(tClo, gMicUv).rgb; } else if (hide) { gMicUv *= 4.; mic = texture2D(tLea, gMicUv).rgb; } else { gMicUv *= 3.1; mic = texture2D(tMet, gMicUv).rgb; }
        gMicN = mic.xy * 2. - 1.; float big = fb(vR.xy * 7. + vR.z * 5.);
        if (kind < .5) { gMetal = .96; gRough = .20 + .20 * mic.z; gCoat = .55; } else if (kind < 1.5) { gMetal = 1.; gRough = .20 + .22 * mic.z; } else if (kind < 2.5) { gMetal = 1.; gRough = .16 + .26 * mic.z; }
        else if (kind < 3.5) { gMetal = .85; gRough = .42; vec2 q = vec2(atan(vR.x - sign(vR.x) * .16, vR.z) * 30., vR.y * 210.); q.x += step(1., mod(q.y, 2.)) * .5; float c = length(fract(vec2(q.x, q.y * .5)) - .5), fade = clamp(1.4 - fwidth(q.y) * 1.6, 0., 1.); cav = mix(.3, smoothstep(.5, .3, abs(c - .1)), fade); base *= .5 + cav; }
        else if (soft) { gMetal = 0.; gRough = .82; } else if (kind < 5.5) { gMetal = 0.; gRough = .4; gEm = base * uGlow * (.5 + vA.w * 5.) * (.8 + .2 * sin(uT * 3. + vR.y * 9.)); }
        else if (kind < 6.5) { bool blade = tile > .5; float f = pow(max(1. - abs(dot(normalize(vNormal), normalize(vViewPosition))), 0.), 1.6), edge = blade ? pow(abs(vUv2.x * 2. - 1.), 2.2) : 0., pulse = .86 + .14 * sin(uT * 2.3 - vUv2.y * 7.); gMetal = blade ? .75 : .25; gRough = blade ? .20 : .07; gCoat = blade ? .25 : 1.;
          float k = blade ? .10 + .55 * smoothstep(.35, .75, fb(vR.xy * 9. + vec2(0., -uT * .25))) + .9 * edge + .35 * gold : 1.; gEm = (base * uGlow * k * vA.w * 1.55 + (blade ? uGlow * uEdge * edge * edge * vA.w * .6 : base * uGlow * f)) * pulse; base *= blade ? .22 : .55; }
        else if (kind < 7.5) { gMetal = .0; gRough = .38; base *= .55 + .9 * big; } else { gMetal = 0.; gRough = .45 + .25 * mic.z; }
        if (hide && vA.w > .01) { // wing skin: cooled crust over running lava
          vec2 q = vec2(vUv2.x * 3.2 + vA.w * 7., vUv2.y * 4.2); float a = fb(q * 1.5 + vec2(0., -uT * .05)), b = fb(q * 3.1 + a * 2.4 + vec2(uT * .03, -uT * .09)), c = smoothstep(.44, .74, b + (vUv2.y - .5) * .22); if (vUv2.y > .80 + .22 * fb(q * vec2(5., 1.) + 4.)) discard;
          base = mix(vec3(.018, .008, .007), vec3(.09, .02, .01), a); cav = .3 + a * .5; gEm = uGlow * (vec3(1.25, .085, .006) * c + vec3(1.6, .42, .04) * pow(c, 5.)) * (.8 + .8 * smoothstep(.5, .95, vUv2.y)); gRough = .6; }
        bool plate = kind < .5 || (kind > 1.5 && kind < 2.5) || soft; float tr = plate ? smoothstep(1. + aa * .7, 1. - aa * .7, e) : 0., gd = max(tr, plate || kind < 5.5 && kind > 4.5 ? gold : 0.);
        // forged look: worn bright edges, dirt and dark in the hollows
        float hollow = smoothstep(.48, .12, cav), high = smoothstep(.56, .86, cav) * (.45 + .8 * mic.z), rimw = plate && !soft ? smoothstep(1.9, 1.15, e) * smoothstep(.95, 1.1, e) : 0.; vec3 goldC = mix(vec3(.60, .29, .06), vec3(1., .68, .30), clamp(high + mic.z * .35, 0., 1.));
        if (!soft && kind < 2.5) base = mix(base * (.72 + .5 * big), base * 1.25 + .16, high * .55); base = mix(base, goldC, gd); gMetal = mix(gMetal, 1., gd); gRough = mix(gRough, .17 + .24 * mic.z, gd); gCoat *= 1. - gd;
        float dirt = max(hollow, rimw * .85); base *= 1. - dirt * .86; gRough = mix(gRough, .8, dirt * .7); gCoat *= 1. - dirt; gAO *= 1. - hollow * .55; if (vA.w > .01 && kind < .5) gEm += uGlow * base * hollow * vA.w * 2.2;
        if (tr > 0.) gSlope = (clamp(e, 0., 1.) * 2. - 1.) * 1.15 * tr; diffuseColor = vec4(base, 1.);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(gRough, .05, 1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = gMetal;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        vec3 vp = -vViewPosition; normal = tilt(normal, vp, gMicUv, gMicN * (gKind > 3.5 && gKind < 4.5 ? .5 : .10) * clamp(1.5 - fwidth(gMicUv.x) * 60., 0., 1.)); if (dot(gRelN, gRelN) > .0001) normal = tilt(normal, vp, vUv2, gRelN * .95); if (gSlope != 0.) normal = bend(normal, vp, gE, gSlope * clamp(1.6 - fwidth(gE) * 1.2, 0., 1.));`)
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n material.clearcoat = gCoat;')
      .replace('#include <aomap_fragment>', 'float ao2 = gAO * gAO; reflectedLight.indirectDiffuse *= gAO; reflectedLight.indirectSpecular *= mix(ao2, 1., .06); clearcoatSpecularIndirect *= ao2; reflectedLight.directSpecular *= .35 + .65 * gAO; reflectedLight.directDiffuse *= .5 + .5 * gAO;')
      .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance += gEm;
        if (uRef > 0. && (gKind < 2.5 || gKind > 6.5 && gKind < 7.5)) { vec3 v = normalize(vViewPosition); float f = pow(1. - saturate(dot(normal, v)), 2.4); vec2 q = normal.xy * vec2(1.1, 1.7) + vec2(uT * .10, -uT * .34) + vR.y * .8; float a = pow(fb(q * 2.2), 3.) * 3.2, b = fb(q * 1.3 + 7.);
          totalEmissiveRadiance += gAO * (uRefA * f * uRef * .55 + mix(uRefA, uRefB, b) * a * uRef * uRef * .8); }`);
  }; return m;
}
// Vertex colours are stored as square roots with shade in the fourth value.
const shaded = (m, k = 1) => { m.vertexColors = true; m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `diffuseColor.rgb *= mix(vec3(1.), vColor.rgb * vColor.rgb, 1.) * mix(1., vColor.a, ${k.toFixed(2)});`); }; return m; };
const colorTex = async n => { const t = await new THREE.TextureLoader().loadAsync(DIR + n + '.webp'); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
export async function skinMat(name) { return shaded(new THREE.MeshPhysicalMaterial({ map: await colorTex(name), roughness: .46, sheen: .35, sheenRoughness: .5, sheenColor: new THREE.Color('#ff8a6a'), envMapIntensity: .8 }), .8); }
export async function hairMat(name, tint, gain = 1.6) { const m = new THREE.MeshPhysicalMaterial({ map: await colorTex(name), roughness: .42, metalness: 0, alphaTest: .32, side: THREE.DoubleSide, alphaToCoverage: true, anisotropy: .8, vertexColors: true, envMapIntensity: .9 }), c = new THREE.Color(tint); m.anisotropyRotation = Math.PI / 2; m.anisotropy = 0; m.onBeforeCompile = s => { s.uniforms.uTint = { value: c }; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uTint;').replace('#include <color_fragment>', `float lum = dot(diffuseColor.rgb, vec3(.35, .5, .15)); diffuseColor.rgb = uTint * (.18 + ${gain.toFixed(2)} * sqrt(lum)) * (.25 + .75 * vColor.a);`); }; return m; }
export async function eyeMat(tint = '#3fd07a') { const m = new THREE.MeshPhysicalMaterial({ map: await colorTex('eye'), roughness: .08, transparent: true, clearcoat: 1, envMapIntensity: 1.1 }), c = new THREE.Color(tint); m.onBeforeCompile = s => { s.uniforms.uTint = { value: c }; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uTint;').replace('#include <color_fragment>', 'float ir = smoothstep(.25, .7, (diffuseColor.r - diffuseColor.b) / (diffuseColor.r + .002)); diffuseColor.rgb = mix(diffuseColor.rgb * 1.15, uTint * (.02 + diffuseColor.r * 9.), ir);'); }; return m; }

// ---------- file ----------
export async function loadFigure(url) {
  const b = await (await fetch(url)).arrayBuffer(), n = new DataView(b).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), o = 4 + n, geo = {};
  for (const p of head.parts) { const g = new THREE.BufferGeometry(), at = (T, k, off, norm, s = k) => new THREE.BufferAttribute(new T(b.slice(o + off, o + off + p.n * s * T.BYTES_PER_ELEMENT)), s, norm); g.setAttribute('position', at(Float32Array, 3, p.pos)); g.setAttribute('normal', at(Int8Array, 4, p.nor, true)); g.setAttribute('uv', at(Float32Array, 2, p.uv)); g.setAttribute('aA', at(Uint8Array, 4, p.a, true)); g.setAttribute('color', at(Uint8Array, 4, p.col, true)); g.setAttribute('skinIndex', at(Uint8Array, 4, p.si)); g.setAttribute('skinWeight', at(Uint8Array, 4, p.sw, true)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(b.slice(o + p.idx, o + p.idx + p.tri * 12)), 1)); geo[p.tag] = g; }
  const clips = {}; for (const c of head.clips) clips[c.n] = { f: c.f, T: (c.f - 1) / 30, hip: c.hip, fin: c.fin, q: new Int16Array(b.slice(o + c.q, o + c.q + c.f * head.main.length * 8)) };
  return { head, geo, clips };
}

// ---------- skeleton and playing ----------
const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qc = new THREE.Quaternion(), ID = new THREE.Quaternion(), EU = new THREE.Euler(), Qp = new THREE.Quaternion(), Ru = new THREE.Quaternion(), Rf = new THREE.Quaternion(), Rh = new THREE.Quaternion(), M1 = new THREE.Matrix4(), M2 = new THREE.Matrix4(), [X1, X2, X3, X4, X5, X6, X7] = Array.from({ length: 7 }, () => new THREE.Vector3());
// rotation whose first axis is d and second is n (both unit, at right angles)
const frame = (q, d, n) => q.setFromRotationMatrix(M2.makeBasis(d, n, X7.crossVectors(d, n)));
export class Rig {
  constructor(data) {
    this.data = data; const H = data.head; this.at = {}; this.b = {}; this.bones = H.bones.map(q => { const o = new THREE.Bone(); o.name = q.n; this.b[q.n] = o; this.at[q.n] = new THREE.Vector3(...q.at); return o; });
    this.root = new THREE.Group(); this.body = new THREE.Group(); this.root.add(this.body); H.bones.forEach((q, i) => { const o = this.bones[i], p = q.p && this.at[q.p]; o.position.copy(this.at[q.n]); if (p) { o.position.sub(p); this.b[q.p].add(o); } else this.body.add(o); });
    this.root.updateMatrixWorld(true); this.skel = new THREE.Skeleton(this.bones); this.hipAt = this.b.hips.position.clone(); this.main = H.main; this.fin = H.fin; this.Q = H.main.map(() => new THREE.Quaternion()); this.FQ = H.fin.map(() => new THREE.Quaternion()); this.hip = new THREE.Vector3(); this.hold = null; this.lods = {}; this.lodGeo = {}; this.lod();
  }
  // Rougher indices for the same vertices, built once per figure (the knight's armor: 144k triangles in full, 49k as 'hull', 14k as 'shade'): 'hull' (boxes of a hundredth of the figure's height) for the fire that clings to the armor, 'shade' (a fiftieth) for the hero's shade in a crowd and for the shadow pass. The three index lists sit in one buffer; a draw range picks one.
  lod() { let lo = Infinity, hi = -Infinity; for (const t in this.data.geo) { const g = this.data.geo[t]; g.computeBoundingBox(); lo = Math.min(lo, g.boundingBox.min.y); hi = Math.max(hi, g.boundingBox.max.y); } const H = hi - lo || 1;
    for (const t in this.data.geo) { const g = this.data.geo[t]; if (!g.index) continue; if (g.userData.lod) { this.lods[t] = g.userData.lod; continue; } const full = g.index.array, P = g.attributes.position.array, S = g.attributes.skinIndex ? g.attributes.skinIndex.array : null, hull = roughIndex(P, S, full, H * .01, 4), shade = roughIndex(P, S, full, H * .02, 4), all = new Uint32Array(full.length + hull.length + shade.length); all.set(full); all.set(hull, full.length); all.set(shade, full.length + hull.length);
      g.setIndex(new THREE.BufferAttribute(all, 1)); g.setDrawRange(0, full.length); this.lods[t] = g.userData.lod = { full: [0, full.length], hull: [full.length, hull.length], shade: [full.length + hull.length, shade.length] }; } }
  // the same vertices and index buffer as the part, with the draw range of one rough level
  geoAt(tag, level) { const L = this.lods[tag]; if (!L || !L[level]) return this.data.geo[tag]; const k = tag + ':' + level; if (!this.lodGeo[k]) { const g = this.data.geo[tag], q = new THREE.BufferGeometry(); for (const a in g.attributes) q.setAttribute(a, g.attributes[a]); q.setIndex(g.index); q.setDrawRange(...L[level]); this.lodGeo[k] = q; } return this.lodGeo[k]; }
  // level: draw this mesh with a rough index ('hull' or 'shade'); without one the part is drawn in full and casts its shadow with the 'shade' index
  mesh(tag, mat, { cast = true, receive = true, level = null } = {}) { const g = level ? this.geoAt(tag, level) : this.data.geo[tag], m = new THREE.SkinnedMesh(g, mat); m.bind(this.skel, new THREE.Matrix4()); m.frustumCulled = false; m.castShadow = cast; m.receiveShadow = receive; const L = !level && this.lods[tag]; if (L && cast) { m.onBeforeShadow = () => g.setDrawRange(...L.shade); m.onAfterShadow = () => g.setDrawRange(...L.full); } this.body.add(m); return m; }
  // blend one clip on top of what is already there. mask: weight per bone name
  layer(name, t, w, loop = true, mask = null) {
    const c = this.data.clips[name]; if (!c || w <= 0) return; const T = c.f - 1; let x = t * 30; x = loop ? ((x % T) + T) % T : clamp(x, 0, T - .001); const i = Math.floor(x), k = x - i, n = this.main.length, j = Math.min(i + 1, T);
    for (let b = 0; b < n; b++) { const ww = mask ? w * (mask[this.main[b]] ?? 0) : w; if (ww <= 0) continue; const o = (i * n + b) * 4, p = (j * n + b) * 4; qa.set(c.q[o], c.q[o + 1], c.q[o + 2], c.q[o + 3]).normalize(); qb.set(c.q[p], c.q[p + 1], c.q[p + 2], c.q[p + 3]).normalize(); qa.slerp(qb, k); ww >= 1 ? this.Q[b].copy(qa) : this.Q[b].slerp(qa, ww); }
    const hw = mask ? w * (mask.hips ?? 0) : w; if (hw > 0) for (let a = 0; a < 3; a++) this.hip.setComponent(a, lerp(this.hip.getComponent(a), lerp(c.hip[i * 3 + a], c.hip[j * 3 + a], k), hw));
    for (let f = 0; f < this.fin.length; f++) { const ww = mask ? w * (mask['hand.' + this.fin[f].slice(-1)] ?? 0) : w; if (ww <= 0) continue; qa.set(c.fin[f * 4], c.fin[f * 4 + 1], c.fin[f * 4 + 2], c.fin[f * 4 + 3]); ww >= 1 ? this.FQ[f].copy(qa) : this.FQ[f].slerp(qa, ww); }
  }
  apply() { this.main.forEach((n, i) => this.b[n].quaternion.copy(this.Q[i])); this.fin.forEach((n, i) => this.b[n].quaternion.copy(this.FQ[i])); this.b.hips.position.copy(this.hipAt).add(this.hip); this.pauldrons(); }
  pauldrons() { for (const s of 'LR') { qc.copy(this.b['clav.' + s].quaternion).multiply(this.b['arm.' + s].quaternion); this.b['paul.' + s].quaternion.copy(ID).slerp(qc, .42); } }
  // turns the held weapon in the palm: + lifts the point, - lowers it
  wrist(side, a) { const k = '_n' + side, g = n => this.at[n + '.' + side]; if (!this[k]) { const d = g('m1').clone().sub(g('hand')).normalize(), u = g('i1').clone().sub(g('p1')); u.addScaledVector(d, -u.dot(d)).normalize(); this[k] = d.cross(u).normalize(); } this.b['hand.' + side].quaternion.multiply(qc.setFromAxisAngle(this[k], a)); }
  // Put a hand at v = [out, up, forward] arm lengths from its shoulder, with the weapon pointing along aim (body axes, out is away from the body).
  reach(side, v, aim, w = 1, pole = null) {
    const sg = side === 'L' ? 1 : -1, A = this.b['arm.' + side], F = this.b['fore.' + side], H = this.b['hand.' + side], c = (this._ik ||= {})[side] ||= this.restArm(side);
    A.parent.updateWorldMatrix(true, false); this.body.updateWorldMatrix(false, false); this.body.getWorldQuaternion(qa).invert(); A.parent.getWorldQuaternion(Qp).premultiply(qa); X1.copy(A.position).applyMatrix4(A.parent.matrixWorld).applyMatrix4(M1.copy(this.body.matrixWorld).invert());
    const L = c.la + c.lf, D = X2.set(v[0] * sg, v[1], v[2]).multiplyScalar(L), d = clamp(D.length(), Math.abs(c.la - c.lf) + .02, L * .995); D.normalize(); const pl = X3.set(...(pole || [.55, -.75, -.45])); pl.x *= sg; pl.addScaledVector(D, -pl.dot(D)).normalize();
    const ca = clamp((c.la * c.la + d * d - c.lf * c.lf) / (2 * c.la * d), -1, 1), sa = Math.sqrt(1 - ca * ca), u = X4.copy(D).multiplyScalar(ca).addScaledVector(pl, sa), f = X5.copy(D).multiplyScalar(d).addScaledVector(u, -c.la).normalize(), n = X6.crossVectors(u, f).normalize();
    frame(Ru, u, n).multiply(c.ai); frame(Rf, f, n).multiply(c.fi); const la = qb.copy(Qp).invert().multiply(Ru); A.quaternion.slerp(la, w); const lf = qb.copy(Ru).invert().multiply(Rf); F.quaternion.slerp(lf, w);
    if (aim) { const g = X4.set(aim[0] * sg, aim[1], aim[2]).normalize(), k = X6.copy(f).addScaledVector(g, -f.dot(g)); if (k.lengthSq() < .02) k.set(0, 0, 1).addScaledVector(g, -g.z); frame(Rh, g, k.normalize()).multiply(c.hi); H.quaternion.slerp(qb.copy(Rf).invert().multiply(Rh), w); } else H.quaternion.slerp(ID, w * .8);
  }
  restArm(s) { const g = n => this.at[n + '.' + s], a = g('fore').clone().sub(g('arm')), f = g('hand').clone().sub(g('fore')), n = a.clone().cross(f).normalize(), h = this.grip(s), q = (d, k) => frame(new THREE.Quaternion(), d.clone().normalize(), k).invert(); return { la: a.length(), lf: f.length(), ai: q(a, n), fi: q(f, n), hi: q(h.y, h.x) }; }
  // axes and centre of the held weapon at rest: x along the hand, y along the weapon
  grip(s) { const g = n => this.at[n + '.' + s], x = g('m1').clone().sub(g('hand')).normalize(), y = g('i1').clone().sub(g('p1')); y.addScaledVector(x, -y.dot(x)).normalize(); const z = x.clone().cross(y), c = g('hand').clone().multiplyScalar(.28).addScaledVector(g('m1'), .72), palm = z.clone(); if (z.dot(g('m2').clone().sub(g('m1'))) <= 0) palm.negate(); return { x, y, z, c: c.addScaledVector(palm, .042).sub(g('hand')) }; }
  add(bone, x, y, z) { qc.setFromEuler(EU.set(x, y, z)); this.b[bone].quaternion.multiply(qc); }
  // a turn given in the figure's own axes, whatever the pose of the parents
  turn(bone, x, y, z) { const o = this.b[bone]; o.parent.updateWorldMatrix(true, false); this.body.getWorldQuaternion(qa).invert(); o.parent.getWorldQuaternion(qb).premultiply(qa); qc.setFromEuler(EU.set(x, y, z)); o.quaternion.premultiply(qa.copy(qb).invert().multiply(qc).multiply(qb)); }
  fingers(clip, side) { const c = this.data.clips[clip]; this.fin.forEach((n, f) => { if (n.endsWith(side)) this.b[n].quaternion.set(c.fin[f * 4], c.fin[f * 4 + 1], c.fin[f * 4 + 2], c.fin[f * 4 + 3]); }); }
}
export const refine = () => ({ uRef: { value: 0 }, uRefA: { value: new THREE.Color() }, uRefB: { value: new THREE.Color() }, uGlow: { value: new THREE.Vector3(1, 1, 1) }, uEdge: { value: new THREE.Vector3(.9, .22, .03) } });
// what each figure wears besides armor, and the light inside its crystals
export const LOOK = {
  knight: { edge: [.9, .22, .03] }, mage: { edge: [.10, .55, 1] },
  archer: { edge: [.45, 1, .35], skin: 'skin-f', hair: ['long01', '#f0cf8a', 1.9], brow: ['eyebrow010', '#9a7440', 1], lash: ['eyelashes02', '#1a1210', .6], eye: '#46e08a' },
};
export async function dress(rig, name, ref, env = null) {
  const L = LOOK[name] || LOOK.knight, armor = armorMat(ref), out = {}; ref.uEdge.value.set(...L.edge); await loadArt();
  for (const t in rig.data.geo) { const mat = t === 'skin' ? await skinMat(L.skin) : t === 'eye' ? await eyeMat(L.eye) : Array.isArray(L[t]) ? await hairMat(...L[t]) : armor; if (env) { mat.envMap = env; mat.envMapIntensity = .62; } out[t] = rig.mesh(t, mat, { cast: t !== 'lash' && t !== 'brow' && t !== 'eye' }); } return out;
}
// Reflections of a real room (photo, CC0), so metal looks like metal.
export async function roomEnv(R, name = 'studio_small_08', tint = [1, 1, 1]) {
  const b = new Uint8Array(await (await fetch(DIR + name + '.rgbe')).arrayBuffer()), W = 512, H = 256, o = new Float32Array(W * H * 4); for (let i = 0; i < W * H; i++) { const e = 2 ** (b[i * 4 + 3] - 128) / 255; for (let c = 0; c < 3; c++) o[i * 4 + c] = Math.min(60, b[i * 4 + c] * e * tint[c]); o[i * 4 + 3] = 1; }
  const t = new THREE.DataTexture(o, W, H, THREE.RGBAFormat, THREE.FloatType); t.mapping = THREE.EquirectangularReflectionMapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true; const p = new THREE.PMREMGenerator(R), r = p.fromEquirectangular(t).texture; t.dispose(); p.dispose(); return r;
}
