// A playable hero: armor, stance, walking, fighting moves, wings and aura.
import * as THREE from 'three';
import { TIME, clamp, lerp, smooth } from './kit.js';
import { loadFigure, dress, refine, Rig } from './figure.js';
import { Aura } from './aura.js';
import { lunge } from './motion.js';

// Hands: [out, up, forward] in arm lengths from the shoulder. r/l: where the weapon points. t: turn of the chest. y: height. lean: whole body.
const CFG = {
  ironvow: { file: 'knight', step: 4.6, legs: 'idle', grip: 'RL', gear: { blades: [{ side: 'R', from: .10, to: 1.50, w: .62, trail: 1 }, { side: 'L', from: .10, to: 1.50, w: .62, trail: 1 }] },
    idle: { R: [.42, -.76, .30], r: [-.18, -.52, .85], L: [.48, -.70, .24], l: [.62, -.34, .70], t: [.04, 0, 0] }, run: { R: [.42, -.66, -.22], r: [.42, -.16, -.90], L: [.42, -.66, -.22], l: [.42, -.16, -.90], t: [.16, 0, 0] },
    acts: {
      smash: { T: .62, hit: .50, step: .45, k: [[0], [.32, { R: [.30, .92, -.05], r: [.18, .55, -.80], L: [.30, .92, -.05], l: [.18, .55, -.80], t: [-.30, 0, 0], y: .28 }], [.52, { R: [.02, -.30, .90], r: [-.12, -.42, .90], L: [.02, -.30, .90], l: [-.12, -.42, .90], t: [.50, 0, 0], y: -.10 }], [.72, { R: [.02, -.36, .86], r: [-.12, -.46, .88], L: [.02, -.36, .86], l: [-.12, -.46, .88], t: [.48, 0, 0], y: -.10 }], [1]] },
      sweep: { T: .56, hit: .42, step: .35, k: [[0], [.26, { R: [-.55, .10, .55], r: [-.95, .25, .10], L: [-.45, -.05, .65], l: [-.95, .10, .15], t: [.12, .45, 0] }], [.56, { R: [.95, -.05, .28], r: [.80, -.05, -.60], L: [.95, .02, .28], l: [.80, .05, -.60], t: [.05, -.35, 0], y: -.06, spin: 1 }], [.72, { R: [.90, -.10, .20], r: [.75, -.10, -.66], L: [.90, .0, .20], l: [.75, .0, -.66], t: [.05, -.30, 0], y: -.06, spin: 1 }], [1, { spin: 1 }]] },
      cast: { T: .72, hit: .46, k: [[0], [.42, { R: [.22, .96, .18], r: [-.25, .95, .10], L: [.22, .96, .18], l: [-.25, .95, .10], t: [-.22, 0, 0], y: .14 }], [.62, { R: [.55, -.30, .55], r: [.40, -.75, .50], L: [.55, -.30, .55], l: [.40, -.75, .50], t: [.30, 0, 0], y: -.12 }], [.8, { R: [.55, -.34, .52], r: [.40, -.78, .48], L: [.55, -.34, .52], l: [.40, -.78, .48], t: [.28, 0, 0], y: -.12 }], [1]] },
      charge: { T: .40, hit: .1, legs: 'sprint', k: [[0], [.2, { R: [.1, -.05, .95], r: [-.10, .05, 1], L: [.55, -.35, -.65], l: [.35, .05, -.95], t: [.30, .35, 0], lean: .34, y: -.08 }], [.8, { R: [.1, -.05, .95], r: [-.10, .05, 1], L: [.55, -.35, -.65], l: [.35, .05, -.95], t: [.30, .35, 0], lean: .34, y: -.08 }], [1]] } } },
  moonseer: { file: 'mage', step: 4.4, legs: 'idle', grip: 'R', gear: { blades: [{ side: 'R', from: .58, to: 1.36, w: .55 }], orb: { side: 'R', at: .90, r: 1.25 } },
    idle: { R: [.52, -.38, .46], r: [.05, 1, .05], L: [.40, -.78, .22], t: [0, .08, 0] }, run: { R: [.52, -.42, .20], r: [.20, .62, -.72], L: [.42, -.72, -.12], t: [.12, 0, 0] },
    acts: {
      point: { T: .46, hit: .42, step: .15, k: [[0], [.25, { R: [.55, .10, -.20], r: [.10, .75, .55], L: [.20, .02, .85], t: [0, -.40, 0] }], [.5, { R: [-.05, .02, .92], r: [-.10, .30, .95], L: [.55, -.35, -.20], t: [.10, .45, 0] }], [.7, { R: [-.05, .0, .90], r: [-.10, .28, .95], L: [.55, -.35, -.20], t: [.10, .42, 0] }], [1]] },
      cast: { T: .78, hit: .52, k: [[0], [.40, { R: [.12, .92, .28], r: [0, 1, -.05], L: [.62, .55, .42], t: [-.20, 0, 0], y: .34 }], [.58, { R: [.10, .95, .25], r: [0, 1, .05], L: [.70, .45, .45], t: [-.16, 0, 0], y: .38 }], [.78, { R: [.30, -.10, .75], r: [0, .92, .38], L: [.65, .05, .60], t: [.14, 0, 0], y: .10 }], [1]] },
      charge: { T: .36, hit: .1, legs: 'jump', k: [[0], [.2, { R: [.62, -.30, -.40], r: [.10, .30, -.95], L: [.20, .05, .90], t: [.2, 0, 0], lean: .5, y: .22 }], [.8, { R: [.62, -.30, -.40], r: [.10, .30, -.95], L: [.20, .05, .90], t: [.2, 0, 0], lean: .5, y: .22 }], [1]] } } },
  zephyr: { file: 'archer', step: 4.3, legs: 'idle', grip: 'L', gear: { blades: [{ side: 'L', from: -1.05, to: 1.05, w: .50 }] },
    idle: { L: [.66, -.44, .42], l: [.10, .98, .12], R: [.42, -.80, .16], t: [0, -.12, 0] }, run: { L: [.46, -.56, .10], l: [-.10, .42, .90], R: [.42, -.62, -.10], t: [.12, 0, 0] },
    acts: {
      shoot: { T: .50, hit: .56, k: [[0], [.22, { L: [-.02, .02, .97], l: [-.05, 1, .05], R: [-.60, .02, .62], t: [0, -.85, 0] }], [.52, { L: [-.02, .02, .98], l: [-.05, 1, .05], R: [-.05, .10, .10], t: [0, -1.0, 0] }], [.60, { L: [-.02, .02, .98], l: [-.05, 1, .10], R: [.35, .12, -.25], t: [0, -1.0, 0] }], [.80, { L: [-.02, .0, .97], l: [-.05, 1, .10], R: [.35, .10, -.25], t: [0, -.95, 0] }], [1]] },
      rise: { T: .62, hit: .56, k: [[0], [.28, { L: [.05, .78, .60], l: [-.05, .60, -.80], R: [-.45, .55, .50], t: [-.25, -.80, 0], y: .10 }], [.54, { L: [.05, .80, .60], l: [-.05, .60, -.80], R: [.0, .20, .05], t: [-.30, -.95, 0], y: .24 }], [.62, { L: [.05, .80, .60], l: [-.05, .60, -.80], R: [.35, .0, -.25], t: [-.30, -.95, 0], y: .24 }], [.82, { L: [.05, .70, .65], l: [-.05, .68, -.70], R: [.35, .0, -.25], t: [-.2, -.85, 0], y: .10 }], [1]] },
      spin: { T: .66, hit: .38, step: .3, k: [[0], [.2, { L: [.90, .05, .35], l: [0, 1, .1], R: [.80, .10, .30], y: .20 }], [.75, { L: [.95, .05, .20], l: [0, 1, .1], R: [.90, .10, .10], y: .26, spin: 2 }], [1, { spin: 2 }]] },
      cast: { T: .70, hit: .48, k: [[0], [.42, { L: [.20, .95, .20], l: [-.75, .60, .10], R: [.62, .60, .40], t: [-.16, 0, 0], y: .30 }], [.66, { L: [.25, .90, .25], l: [-.75, .60, .10], R: [.75, .25, .45], t: [-.10, 0, 0], y: .30 }], [1]] },
      charge: { T: .38, hit: .1, legs: 'sprint', k: [[0], [.2, { L: [.50, -.35, -.55], l: [.05, .25, -.95], R: [.30, -.20, .75], t: [.25, 0, 0], lean: .36 }], [.8, { L: [.50, -.35, -.55], l: [.05, .25, -.95], R: [.30, -.20, .75], t: [.25, 0, 0], lean: .36 }], [1]] },
      dodge: { T: .48, hit: .1, legs: 'jump', k: [[0], [.18, { L: [.72, .10, -.30], l: [.05, .75, -.65], R: [.70, .0, -.35], t: [.22, 0, 0], lean: .34, y: .30 }], [.76, { L: [.80, .05, -.20], l: [.05, .80, -.55], R: [.78, .0, -.25], t: [.22, 0, 0], lean: .34, y: .34, spin: 1 }], [1, { spin: 1 }]] } } },
};
const ROLL = { T: .50, hit: .1, roll: 1 }, DIE = { T: 2.2, hit: 0, die: 1 }, KEYS = ['R', 'L', 'r', 'l', 't'], NUM = ['y', 'lean', 'spin'];
// The shade of the hero where something hides it: skinned like the body, flat class colour with a bright rim, no depth test, drawn only where the body's stencil mark is not.
const GHOST_V = `#include <common>
#include <skinning_pars_vertex>
varying vec3 vN, vV;
void main(){
  #include <beginnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <defaultnormal_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  #include <project_vertex>
  vN = normalize(transformedNormal); vV = normalize(-mvPosition.xyz); }`;
const GHOST_F = 'uniform vec3 uC, uH; varying vec3 vN, vV; void main(){ float r = pow(1. - abs(dot(normalize(vN), vV)), 1.5); gl_FragColor = vec4(mix(uC * .6, uH, r * .85) * (.8 + r), .14 + r * .6); }';
const NO_GHOST = new Set(['wing', 'lash', 'brow', 'eye']);
const mix = (a, b, k) => { const o = {}; for (const n of KEYS) { const x = a[n], y = b[n]; if (x || y) o[n] = [0, 1, 2].map(i => lerp((x || y)[i], (y || x)[i], k)); } for (const n of NUM) o[n] = lerp(a[n] || 0, b[n] || 0, k); return o; };
const ARMS = Object.fromEntries(['clav', 'arm', 'fore', 'hand'].flatMap(n => [[n + '.L', 1], [n + '.R', 1]]));

export class Hero {
  static async load(cls, env, rich) { const c = CFG[cls.id], data = await loadFigure(new URL(`../models/${c.file}.bin`, import.meta.url)), h = new Hero(cls, c, data); h.parts = await dress(h.rig, c.file, h.ref, env); h.aura = new Aura(h.rig, c.file, { rich, ...c.gear }); h.ghost(); return h; }
  // Where a monster, a tree or a wall hides the hero, the hidden part shows as a thin shade in the class colour (see GHOST_F). The body draws after the world and leaves a stencil mark where it is seen; the shade passes only where that mark is missing.
  ghost() { for (const t in this.parts) { const m = this.parts[t], mt = m.material; m.renderOrder = 1; mt.stencilWrite = true; mt.stencilRef = 1; mt.stencilFunc = THREE.AlwaysStencilFunc; mt.stencilZPass = THREE.ReplaceStencilOp; }
    // the rim leans to white, so the shade stands out even among monsters of the class's own colour (a red knight in a fire camp)
    const U = { uC: { value: new THREE.Color(this.cls.col) }, uH: { value: new THREE.Color(this.cls.col2).lerp(new THREE.Color('#ffffff'), .55) } }; this.ghosts = [];
    for (const t in this.rig.data.geo) { if (NO_GHOST.has(t)) continue; const m = this.rig.mesh(t, new THREE.ShaderMaterial({ uniforms: U, vertexShader: GHOST_V, fragmentShader: GHOST_F, transparent: true, depthTest: false, depthWrite: false, stencilWrite: true, stencilWriteMask: 0, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc }), { cast: false, receive: false, level: 'shade' }); m.renderOrder = 6; m.visible = false; this.ghosts.push(m); } }
  seeThrough(v) { for (const m of this.ghosts) m.visible = !!v; }
  constructor(cls, cfg, data) { this.cls = cls; this.cfg = cfg; this.rig = new Rig(data); this.root = this.rig.root; this.ref = refine(); this.ref.uRefA.value.set(cls.col); this.ref.uRefB.value.set(cls.col2); this.yaw = 0; this.phase = 0; this.run = 0; this.act = null; this.at = 0; this.boost = 0; this.fold = 0; this.cur = mix(cfg.idle, cfg.idle, 0); this.root.visible = false; this.px = 900; }
  attach(scene) { scene.add(this.root); this.aura.attach(scene); }
  setTier(t) { this.tier = t; }
  show(v) { this.root.visible = v; this.aura.show(v); }
  get busy() { return !!this.act; }
  get actName() { return this.act ? this.an : null; }
  play(name) { const a = name === 'roll' ? ROLL : name === 'die' ? DIE : this.cfg.acts[name] || this.cfg.acts.cast; this.act = a; this.at = 0; this.an = (typeof name === 'string' ? name : 'cast') + '#' + ((this.seq = ((this.seq || 0) + 1) % 100));  if (!a.roll && !a.die) this.aura.flare = Math.max(this.aura.flare, name === 'cast' || name === 'rise' ? 1 : .45); return a.T * a.hit * 1000; }
  update(dt, t, vel) {
    const R = this.rig, c = this.cfg, sp = vel.length(), go = clamp(sp / 3.2); this.run = lerp(this.run, go, 1 - Math.exp(-dt * 11)); this.phase += dt * clamp(sp / c.step, .55, 1.6); const run = this.run, a = this.act; let u = 1, roll = 0;
    if (a) { this.at += dt / a.T; u = this.at; if (u >= 1) { if (a.die) u = this.at = 1; else this.act = null; } }
    let p = mix(c.idle, c.run, run), hit = 0;
    if (!this.act) { p.y = Math.sin(t * 1.7) * .004; } else if (a.roll || a.die) roll = u; else { const k = a.k; let i = 0; while (i < k.length - 2 && u > k[i + 1][0]) i++; const f = clamp((u - k[i][0]) / (k[i + 1][0] - k[i][0])); p = mix({ ...p, ...k[i][1] }, { ...p, ...k[i + 1][1] }, f * f * (3 - 2 * f)); hit = smooth(0, .15, u) * smooth(1, .8, u); }
    const spin = p.spin; p.spin = 0; this.cur = mix(this.cur, p, 1 - Math.exp(-dt * (a ? 38 : 13))); p = this.cur;
    // legs and back from recorded motion, arms from the table above
    const act = this.act, die = act?.die ? smooth(0, .07, u) : 0; R.layer(c.legs, t * .8, 1); if (run > .01) { R.layer('run', this.phase * (R.data.clips.run.T), run); if (sp > 6) R.layer('sprint', this.phase * R.data.clips.sprint.T, run * smooth(6, 7.4, sp)); }
    if (act && !roll) R.layer(act.legs || (run > .4 ? 'run' : 'guard'), act.legs === 'jump' ? .3 : act.legs ? this.phase * 1.2 + t : run > .4 ? this.phase * R.data.clips.run.T : t, hit);
    if (die) R.layer('die', u * R.data.clips.die.T, die, false); else if (roll) R.layer('roll', roll * R.data.clips.roll.T, smooth(0, .08, roll) * smooth(1, .86, roll), false); R.apply();
    // a strike steps into the blow (the rune ring and the light stay, so the feet leave them for a moment)
    R.body.position.z = act && !roll && !die && act.step ? lunge(u, act.hit, act.step) : 0;
    const free = die ? 1 - smooth(0, .12, u) : roll ? 1 - smooth(0, .1, roll) * smooth(1, .85, roll) : 1, tt = p.t || [0, 0, 0], tw = free / 3; for (const n of ['sp1', 'sp2', 'sp3']) R.turn(n, tt[0] * tw, tt[1] * tw, tt[2] * tw); R.turn('head', -tt[0] * .5 * free, -tt[1] * .85 * free, 0);
    if (free > .01) { const sway = run > .2 ? Math.sin(this.phase * Math.PI * 2) * .07 * run : Math.sin(t * 1.7) * .008; R.body.updateWorldMatrix(true, true); R.reach('R', [p.R[0], p.R[1] + Math.abs(sway) * .3, p.R[2] + sway], p.r, free); R.reach('L', [p.L[0], p.L[1] + Math.abs(sway) * .3, p.L[2] - sway], p.l, free); }
    for (const s of c.grip) R.fingers('guard', s); R.pauldrons();
    // wings: open when still, swept back when running, wide on a strike
    const fold = act ? (roll ? .9 : -.22) : lerp(-.12, .62, run); this.fold = lerp(this.fold, fold, 1 - Math.exp(-dt * 6)); const w = t * (act ? 5 : lerp(1.5, 5, run)), am = act ? .16 : lerp(.07, .10, run); for (const [s, g] of [['L', 1], ['R', -1]]) for (let i = 0; i < 3; i++) R.b['wing' + (i + 1) + '.' + s].quaternion.setFromEuler(E.set(0, g * this.fold * [.75, .35, .30][i], g * (Math.sin(w - i * .8) * am * (1 + i * .35) - this.fold * [.10, .22, .18][i])));
    this.root.rotation.y = this.yaw; R.body.rotation.set(p.lean * free, spin * Math.PI * 2, 0, 'YXZ'); R.body.position.y = Math.max(0, p.y) * free; if (p.y < 0) R.b.hips.position.y += p.y * free;
    const T = this.tier, k = 1 - Math.exp(-dt * 4); this.ref.uRef.value = lerp(this.ref.uRef.value, T.heat + this.boost * .4, k); const g = T.glow + this.boost * .5 + this.aura.flare * .5; this.ref.uGlow.value.setScalar(lerp(this.ref.uGlow.value.x, g, 1 - Math.exp(-dt * 9))); this.aura.k = lerp(this.aura.k, die ? 0 : T.aura + this.boost * .6, k); this.root.updateMatrixWorld(true); this.aura.update(dt, act && !roll && u > .28 && u < .8 ? 1 : 0, this.px);
  }
}
const E = new THREE.Euler();
