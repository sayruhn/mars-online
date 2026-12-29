// Draws the monsters: one mesh per kind, hundreds of copies. Every copy reads its pose from a picture of bone matrices.
import * as THREE from 'three';
import { TEX, TIME, clamp, smooth } from './kit.js';
import { ART } from './figure.js';

export async function loadMob(name, touch = false) {
  const b = await (await fetch(new URL(`../models/mobs/${name}.bin`, import.meta.url))).arrayBuffer(), n = new DataView(b).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), o = 4 + n, cut = (T, at, len) => new T(b.slice(o + at, o + at + len * T.BYTES_PER_ELEMENT)), N = head.n;
  const tex = new THREE.DataTexture(cut(Uint16Array, head.anim, head.rows * head.bones * 12), head.bones * 3, head.rows, THREE.RGBAFormat, THREE.HalfFloatType); tex.needsUpdate = true;
  const at = { position: [Float32Array, head.pos, 3], normal: [Int8Array, head.nor, 4, true], uv: [Float32Array, head.uv, 2], aA: [Uint8Array, head.a, 4, true], color: [Uint8Array, head.col, 4, true], bw: [Uint8Array, head.bw, 4] }, geo = {}; for (const k in at) { const [T, p, s, norm] = at[k]; geo[k] = new THREE.BufferAttribute(cut(T, p, N * s), s, norm); }
  // Rougher shapes: points of one bone that share a small box become one point. low is for shadows, mid for phones. All index lists sit in one buffer.
  const full = cut(Uint16Array, head.idx, head.tri * 3), P = geo.position.array, W = geo.bw.array, rough = k => { const g = head.h * k, seen = new Map(), to = new Uint16Array(N), had = new Set(), out = []; for (let i = 0; i < N; i++) { const q = `${Math.round(P[i * 3] / g)},${Math.round(P[i * 3 + 1] / g)},${Math.round(P[i * 3 + 2] / g)},${W[i * 4]}`; if (!seen.has(q)) seen.set(q, i); to[i] = seen.get(q); }
    for (let i = 0; i < full.length; i += 3) { const a = to[full[i]], b = to[full[i + 1]], c = to[full[i + 2]]; if (a === b || b === c || a === c) continue; const q = [a, b, c].sort((x, y) => x - y).join(); if (!had.has(q)) { had.add(q); out.push(a, b, c); } } return out; };
  const low = rough(.045), mid = touch ? rough(.016) : [], all = new Uint16Array(full.length + low.length + mid.length); all.set(full); all.set(low, full.length); all.set(mid, full.length + low.length);
  return { head, tex, geo, index: new THREE.BufferAttribute(all, 1), low: [full.length, low.length], main: touch ? [full.length + low.length, mid.length] : [0, full.length] };
}

// iA: x y z yaw. iB: size, flash, melt 0..1, leader. iC: old pose, new pose, blend, seed.
const HEAD = `attribute vec4 iA, iB, iC, bw; uniform highp sampler2D tAnim;
  mat4 poseAt(float b, float r){ ivec2 p = ivec2(int(b) * 3, int(r)); vec4 x = texelFetch(tAnim, p, 0), y = texelFetch(tAnim, p + ivec2(1, 0), 0), z = texelFetch(tAnim, p + ivec2(2, 0), 0); return mat4(x.x, y.x, z.x, 0., x.y, y.y, z.y, 0., x.z, y.z, z.z, 0., x.w, y.w, z.w, 1.); }
  mat4 mobPose(){ mat4 m = poseAt(bw.x, iC.y) * (bw.z / 255.) + poseAt(bw.y, iC.y) * (bw.w / 255.); if (iC.z < .99) { mat4 o = poseAt(bw.x, iC.x) * (bw.z / 255.) + poseAt(bw.y, iC.x) * (bw.w / 255.); m = o * (1. - iC.z) + m * iC.z; } return m; }
  vec3 mobTurn(vec3 v){ float c = cos(iA.w), s = sin(iA.w); return vec3(v.x * c + v.z * s, v.y, v.z * c - v.x * s); }`;
// a hit squashes the body for a moment: wider and shorter while the flash is bright
const PLACE = 'float sq = clamp(iB.y, 0., 1.); sq *= sq; transformed = mobTurn((mobM * vec4(transformed, 1.)).xyz * iB.x * vec3(1. + sq * .11, 1. - sq * .09, 1. + sq * .11)) + iA.xyz;';
const MELT = `float mq = texture2D(tVein, vM.xy * .9 + vM.z * .37 + vI.w).z * .8 + .12; if (mq < vI.z * 1.05) discard;`;
function mobMat(tex, env, tint, sigCol = '#ffd040') {
  const m = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, vertexColors: true, metalness: 1, roughness: .5, envMap: env, envMapIntensity: 1 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { tAnim: { value: tex }, tDet: { value: TEX.metal }, tVein: { value: TEX.rock }, tRel: ART.relief, uT: TIME, uHot: { value: new THREE.Color(tint) }, uSig: { value: new THREE.Color(sigCol) } });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n attribute vec4 aA; varying vec4 vA, vI; varying vec2 vU; varying vec3 vM, vMN; ${HEAD}`)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n mat4 mobM = mobPose(); vMN = objectNormal; objectNormal = mobTurn(mat3(mobM) * objectNormal);').replace('#include <begin_vertex>', `#include <begin_vertex>\n vA = aA; vI = vec4(iB.yzw, iC.w); vU = uv; vM = position; ${PLACE}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec4 vA, vI; varying vec2 vU; varying vec3 vM, vMN; uniform sampler2D tDet, tVein, tRel; uniform float uT; uniform vec3 uHot, uSig; float gM, gR, gA; vec3 gE, gN;`)
      .replace('#include <color_fragment>', `${MELT}
        vec3 base = vColor.rgb * vColor.rgb; float e = vA.x * 9.107, kind = floor(vA.y * 15.94 + .5), tile = floor(vA.z * 8. + .5); gA = vColor.a; gE = vec3(0.); vec3 an = abs(vMN); vec2 q = an.z > an.x && an.z > an.y ? vM.xy : an.x > an.y ? vM.zy : vM.xz; vec4 d = texture2D(tDet, q * 1.3), v = texture2D(tVein, q * .85);
        gN = an.z > an.x && an.z > an.y ? vec3(d.xy - .5, 0.) : an.x > an.y ? vec3(0., d.y - .5, d.x - .5) : vec3(d.x - .5, 0., d.y - .5); float cav = .5, gold = 0.;
        if (tile > .5) { vec2 p = clamp(vec2(abs(vU.x * 2. - 1.), vU.y), .004, .996); p = (p + vec2(mod(tile - 1., 4.), floor((tile - 1.) / 4.))) * vec2(.25, .5); vec4 r = textureGrad(tRel, p, dFdx(vU) * .5, dFdy(vU) * .5); cav = r.z; gold = smoothstep(.35, .65, r.a) * .7; }
        float wear = d.z, dirt = smoothstep(.62, .25, v.z);
        if (kind < .5) { gM = .92; gR = .36; } else if (kind < 1.5) { gM = 1.; gR = .30; } else if (kind < 2.5) { gM = 1.; gR = .30; } else if (kind < 3.5) { gM = .8; gR = .5; base *= .7 + .6 * step(.5, fract(vM.y * 34.)); } else if (kind < 4.5) { gM = 0.; gR = .9; base *= .6 + .8 * v.z; }
        else if (kind < 6.5) { gM = 0.; gR = .4; gE = base * (1.5 + .5 * sin(uT * 3. + vI.w * 40.)); } else if (kind < 7.5) { gM = 0.; gR = .48; base *= .55 + .75 * v.z; } else { gM = .15; gR = .52; base *= .55 + v.z; float c = smoothstep(.06, .5, texture2D(tVein, q * 1.9 + vI.w).w); gE = uHot * vA.w * (c * 1.9 * (.75 + .25 * sin(uT * 2.4 + vM.y * 6. + vI.w * 30.)) + .05); }
        if (kind < 2.5) { float hol = smoothstep(.46, .12, cav), rim = kind < .5 || kind > 1.5 ? smoothstep(1.15, .75, e) : 0.; base = mix(base * (.55 + .9 * wear), base * vec3(.55, .30, .18), dirt * .75); gR += dirt * .35 + (wear - .5) * .3; gM *= 1. - dirt * .45; base = mix(base, vec3(.33, .19, .085) * (.35 + 1.1 * wear), max(rim * .8, gold)); gR = mix(gR, .46, rim * .7); base *= 1. - hol * .8; if (vA.w > .01) gE += uHot * hol * hol * vA.w * (.35 + .75 * smoothstep(.45, .75, v.z)); }
        base = mix(base, vec3(.95, .55, .16) * (.35 + dot(base, vec3(1.))), vI.z * 0. + step(.5, vI.y * 0. + vI.z) * 0.); float hk = clamp(vI.x, 0., 1.); hk *= hk; base *= 1. + hk * .6; gM *= 1. - hk * .6; diffuseColor = vec4(base * (.35 + .65 * gA), 1.);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(gR, .12, 1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = gM;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = normalize(normal + (viewMatrix * vec4(gN, 0.)).xyz * 1.1);')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= gA; reflectedLight.indirectSpecular *= gA * gA; reflectedLight.directSpecular *= .3 + .7 * gA;')
      .replace('#include <emissivemap_fragment>', `float fr = pow(1. - saturate(abs(dot(normal, normalize(vViewPosition)))), 2.2); totalEmissiveRadiance += gE + vec3(1., .62, .38) * hk * (.035 + fr * .32) + vec3(1., .62, .12) * vI.z * 0.;
        float eg = smoothstep(vI.y * 1.05 + .10, vI.y * 1.05, mq) * step(.001, vI.y); totalEmissiveRadiance += uHot * eg * 5. + vec3(.9, .82, .75) * pow(vI.y, 3.) * .7;`);
    // vI is (flash, melt, leader, seed)
    s.fragmentShader = s.fragmentShader.replace('mq < vI.z * 1.05', 'mq < vI.y * 1.05').replace("base = mix(base, vec3(.95, .55, .16) * (.35 + dot(base, vec3(1.))), vI.z * 0. + step(.5, vI.y * 0. + vI.z) * 0.);", 'if (vI.z > .5 && kind < 2.5) base = mix(base, vec3(.80, .40, .07) * (.12 + 1.1 * wear * wear), .62); if (vI.z > 1.5) { base = mix(base, uSig * (.25 + .9 * wear), .34); gE += uSig * (.26 + .22 * sin(uT * 5. + vI.w * 20. + vM.y * 4.)); }').replace('vec3(1., .62, .12) * vI.z * 0.', 'vec3(1., .55, .10) * vI.z * fr * (.55 + .25 * sin(uT * 4. + vM.y * 5.))');
  };
  return m;
}
function depthMat(tex) { const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); m.onBeforeCompile = s => { Object.assign(s.uniforms, { tAnim: { value: tex }, tVein: { value: TEX.rock } }); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n varying vec4 vI; varying vec3 vM; ${HEAD}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n mat4 mobM = mobPose(); vI = vec4(0., 0., iB.z, iC.w); vM = position; ${PLACE}`); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n varying vec4 vI; varying vec3 vM; uniform sampler2D tVein;').replace('void main() {', `void main() { ${MELT}`); }; return m; }

const HOT = { scuttler: '#ff5a14', hound: '#ff3c0c', husk: '#ff5018', brute: '#ff6a18', boss: '#ff3410' };
export class Horde {
  // max: how many copies can be drawn at once, per kind. hot: the glow in their cracks, per kind (the map's colours)
  constructor(scene, data, max, env, hot = HOT, sigCol = '#ffd040') {
    this.k = {}; this.drawn = 0; for (const name in data) { const D = data[name], n = max[name] || 8, g = new THREE.InstancedBufferGeometry(); for (const a in D.geo) g.setAttribute(a, D.geo[a]); g.setIndex(D.index); const I = ['iA', 'iB', 'iC'].map(q => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(q, a); return a; });
      const mesh = new THREE.Mesh(g, mobMat(D.tex, env, hot[name] || HOT[name], sigCol)); mesh.customDepthMaterial = depthMat(D.tex); mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true; g.setDrawRange(...D.main); mesh.onBeforeShadow = () => g.setDrawRange(...D.low); mesh.onAfterShadow = () => g.setDrawRange(...D.main); g.instanceCount = 0; scene.add(mesh); this.k[name] = { D, I, n, mesh, c: 0 }; }
  }
  begin() { for (const k in this.k) this.k[k].c = 0; }
  // m: a monster from war.js; its picture state lives in m.v
  put(m, dt) {
    const K = this.k[m.kind], H = K.D.head, v = m.v ||= { clip: 'idle', t: m.id * .37 % 1, row: 0, old: 0, mix: 1, seed: m.id * .618 % 1 }; if (K.c >= K.n) return; let clip = 'idle', u = null, y = 0, melt = 0;
    if (m.st === 'run' || m.st === 'walk') clip = 'run'; else if (m.st === 'wind') { clip = 'attack'; u = m.t / m.K.wind * .56; } else if (m.st === 'rest' && m.t < .5) { clip = 'attack'; u = .56 + m.t / .5 * .44; } else if (m.st === 'hurt') { clip = 'hurt'; u = m.t / .24; } else if (m.st === 'die') { clip = 'die'; u = m.t * (H.clips.die.f > 40 ? 1.9 : 1.2) / (H.clips.die.f / H.clips.die.fps); melt = smooth(1.0, 2.15, m.t); } else if (m.st === 'rise') { const k = clamp(m.t / .9); y = -(1 - smooth(0, 1, k)) * H.h * m.size * .8; melt = 1 - smooth(.1, .8, k); }
    if (clip !== v.clip) { v.clip = clip; v.old = v.row; v.mix = 0; if (clip === 'run') v.t = m.id * .37 % 1; } v.mix = Math.min(1, v.mix + dt / (m.st === 'die' ? .08 : .13)); const c = H.clips[clip];
    if (u === null) { v.t += clip === 'run' ? dt * clamp(m.sp, 1, 9) / (H.step * m.size) : dt * c.fps / c.f; v.row = c.at + Math.floor((v.t % 1) * c.f); } else v.row = c.at + Math.min(c.f - 1, Math.max(0, Math.floor(clamp(u) * (c.f - 1) + .5)));
    // the death flash: the body goes white for a moment as it drops, then the melt takes over (a corpse keeps its last hurt value, so it is not read here)
    const flash = m.st === 'die' ? 1 - clamp(m.t / .14) : m.hurt;
    const i = K.c++, [A, B, C] = K.I; A.setXYZW(i, m.x, y + (m.y || 0), m.z, m.yaw); B.setXYZW(i, m.size, flash, melt, m.sig ? 2 : m.chief ? 1 : 0); C.setXYZW(i, v.old, v.row, v.mix, v.seed);
  }
  end() { this.drawn = 0; for (const k in this.k) { const K = this.k[k]; K.mesh.geometry.instanceCount = K.c; K.mesh.visible = K.c > 0; this.drawn += K.c; for (const a of K.I) { a.clearUpdateRanges(); a.addUpdateRange(0, K.c * 4); a.needsUpdate = true; } } }
}
