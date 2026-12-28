// The three playable heroes and the townspeople: shapes, poses and movement. All shapes are our own.
import * as THREE from 'three';
import { Bake, Ribbon, surf, glowMat, hdr, shell, lathe, loft, box, tube, rock, extrude, crescent, rimTube, clamp, smooth, lerp, TIME, rng } from './kit.js';

const PI = Math.PI, V = (x, y, z) => new THREE.Vector3(x, y, z);
const JOINTS = ['hips', 'chest', 'head', 'aL', 'eL', 'hL', 'aR', 'eR', 'hR', 'tL', 'kL', 'tR', 'kR', 'w'];

function rig(d) {
  const g = (p, x, y, z) => { const o = new THREE.Group(); o.rotation.order = 'YXZ'; o.position.set(x, y, z); p.add(o); return o; };
  const root = new THREE.Group(), body = g(root, 0, 0, 0), hips = g(body, 0, d.hip, 0), chest = g(hips, 0, d.waist, 0), head = g(chest, 0, d.neck, 0);
  const aL = g(chest, d.sh, d.shY, 0), eL = g(aL, 0, -d.ua, 0), hL = g(eL, 0, -d.fa, 0), aR = g(chest, -d.sh, d.shY, 0), eR = g(aR, 0, -d.ua, 0), hR = g(eR, 0, -d.fa, 0);
  const pL = g(chest, d.sh, d.shY, 0), pR = g(chest, -d.sh, d.shY, 0);
  const tL = g(hips, d.hw, -.04, 0), kL = g(tL, 0, -d.th, 0), tR = g(hips, -d.hw, -.04, 0), kR = g(tR, 0, -d.th, 0), w = g(hR, 0, -.05, .02), w2 = g(hL, 0, -.05, .02);
  return { root, body, hips, chest, head, aL, eL, hL, aR, eR, hR, pL, pR, tL, kL, tR, kR, w, w2, d };
}
const each = (R, fn) => { const parts = {}; return { b: n => parts[n] ||= new Bake(), done: mats => { for (const n in parts) parts[n].build(mats, R[n]); fn?.(); } }; };
const fist = (B, m, c, k = 1) => { B.add(m, loft([[-.105 * k, .075 * k, .085 * k], [-.05 * k, .095 * k, .1 * k], [0, .075 * k, .08 * k]]), c); for (let i = 0; i < 4; i++) B.add(m, box(.021 * k, .05 * k, .045 * k), c, (-.034 + i * .0225) * k, -.075 * k, .05 * k, .25); B.add(m, box(.025 * k, .06 * k, .03 * k), c, .045 * k, -.045 * k, .035 * k, .5, 0, .3); };
const openHand = (B, m, c, s) => { B.add(m, loft([[-.09, .07, .03], [-.03, .075, .035], [0, .045, .04]]), c); for (let i = 0; i < 4; i++) B.add(m, tube([[-.027 + i * .018, -.085, 0], [-.03 + i * .02, -.125, .008], [-.033 + i * .022, -.16 + Math.abs(i - 1.5) * .01, .03]], .009, .005, 5, 5), c); B.add(m, tube([[s * .03, -.03, .01], [s * .055, -.07, .025], [s * .05, -.1, .045]], .011, .006, 5, 5), c); };

// ---------- A. Ironvow: a walking furnace ----------
function ironvow(R, H) {
  const I = '#6d6a72', D = '#3a383f', C = '#d08a55', L = '#33251f', k = each(R); let B;
  const FIRE = hdr('#ff6a1c', 5), HOT = hdr('#ffb04a', 7);
  B = k.b('hips');
  B.add('leather', lathe([[.0, -.16], [.13, -.15], [.2, -.06], [.21, .05], [.19, .16], [.0, .2]], { sx: 1.15, sz: .86 }), L);
  B.add('leather', lathe([[.215, .0], [.235, .015], [.235, .075], [.215, .09]], { sx: 1.15, sz: .9, seg: 24 }), '#5a3a28');
  B.add('metal', loft([[-.06, .1, .035], [.06, .12, .04]]), C, 0, .045, .215); B.add('glow', box(.03, .05, .01), FIRE, 0, .045, .238);
  for (const [a, w, l] of [[0, .46, .3], [.95, .44, .36], [-.95, .44, .36], [1.95, .42, .3], [-1.95, .42, .3], [PI, .6, .34]]) {
    if (a === 0) continue;
    B.plate('metal', [[-l, .285, a - w * .8, a + w * .8], [-l * .5, .27, a - w, a + w], [.02, .225, a - w * .95, a + w * .95]], { sx: 1.12, sz: .95, ridge: .012, tr: .009 }, I, C);
    B.plate('metal', [[-l * .45, .292, a - w * .7, a + w * .7], [.03, .24, a - w * .8, a + w * .8]], { sx: 1.12, sz: .95, vs: 4, tr: .007 }, D, C);
  }
  B = k.b('chest');
  B.add('leather', lathe([[.0, -.12], [.19, -.1], [.22, 0], [.27, .16], [.27, .3], [.13, .42], [.09, .5], [0, .5]], { sx: 1.12, sz: .82 }), L);
  for (let i = 0; i < 3; i++) B.plate('metal', [[-.13 + i * .055, .225 + i * .012, -1.3, 1.3], [-.065 + i * .055, .222 + i * .014, -1.35, 1.35]], { sx: 1.12, sz: .88, vs: 2, ridge: .016, tr: .006 }, D, C);
  B.plate('metal', [[.03, .275, -1.15, 1.15], [.14, .325, -1.3, 1.3], [.27, .335, -1.32, 1.32], [.38, .27, -1.05, 1.05], [.43, .19, -.8, .8]], { sx: 1.12, sz: .88, ridge: .03, seg: 16, vs: 10, tr: .013 }, I, C);
  B.plate('metal', [[-.06, .25, PI - 1.2, PI + 1.2], [.14, .32, PI - 1.35, PI + 1.35], [.3, .32, PI - 1.3, PI + 1.3], [.43, .2, PI - .9, PI + .9]], { sx: 1.12, sz: .88, seg: 14, tr: .012 }, I, C);
  // the furnace in the chest
  B.add('metal', new THREE.TorusGeometry(.095, .022, 8, 22), C, 0, .2, .315, -.1); B.add('metal', new THREE.TorusGeometry(.125, .012, 6, 22), D, 0, .2, .305, -.1);
  B.add('glow', new THREE.CircleGeometry(.09, 20), HOT, 0, .2, .312, -.1);
  for (const x of [-.05, 0, .05]) B.add('metal', box(.014, .18, .02), D, x, .2, .325, -.1); B.add('metal', box(.18, .014, .02), D, 0, .2, .327, -.1);
  for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; B.add('metal', new THREE.SphereGeometry(.011, 6, 5), C, Math.sin(a) * .124, .2 + Math.cos(a) * .124, .318); }
  B.plate('metal', [[.36, .2, -2.7, 2.7], [.47, .165, -2.7, 2.7], [.55, .185, -2.5, 2.5]], { sx: 1.05, sz: .98, seg: 20, tr: .011 }, D, C, 0, 0, -.01);
  for (const s of [1, -1]) { // chimneys
    B.add('metal', tube([[s * .12, .1, -.25], [s * .16, .32, -.35], [s * .24, .6, -.43], [s * .27, .8, -.45]], .05, .07, 10), D);
    for (const [y, x, z, r] of [[.33, .16, -.35, .064], [.6, .24, -.43, .072], [.79, .268, -.45, .084]]) B.add('metal', new THREE.TorusGeometry(r, .014, 6, 14), C, s * x, y, z, PI / 2 - .2, 0, s * .15);
    B.add('glow', new THREE.CircleGeometry(.062, 12), FIRE, s * .271, .803, -.451, -PI / 2);
  }
  B.add('metal', loft([[-.1, .2, .12], [.12, .24, .14]]), D, 0, .16, -.3);
  B = k.b('pL'); // left shoulder: an anvil
  const a0 = PI / 2;
  B.plate('metal', [[-.3, .235, a0 - 1.2, a0 + 1.2], [-.12, .24, a0 - 1.35, a0 + 1.35]], { sx: 1, sz: 1.02, vs: 4, tr: .01 }, D, C, .02);
  B.plate('metal', [[-.2, .27, a0 - 1.3, a0 + 1.3], [-.02, .265, a0 - 1.45, a0 + 1.45]], { sz: 1.02, vs: 4, tr: .01 }, D, C, .02);
  B.plate('metal', [[-.1, .305, a0 - 1.45, a0 + 1.45], [.02, .3, a0 - 1.7, a0 + 1.7], [.12, .25, a0 - 1.9, a0 + 1.9], [.19, .13, a0 - 2.2, a0 + 2.2], [.205, .02, a0 - 2.4, a0 + 2.4]], { seg: 16, vs: 10, tr: .015 }, I, C, .02);
  B.add('metal', loft([[.14, .16, .16], [.19, .1, .12], [.24, .11, .13], [.28, .24, .19, .03], [.35, .25, .2, .03]]), I, .06, .01, 0); B.add('metal', tube([[.17, .325, 0], [.29, .335, 0], [.39, .39, 0]], .058, .008, 8), I, .0, .0, 0);
  B.add('metal', box(.26, .016, .21), C, .06, .36, 0); B.add('glow', box(.14, .012, .05), FIRE, .05, .366, 0);
  B = k.b('pR');
  const b0 = -PI / 2;
  B.plate('metal', [[-.2, .2, b0 - 1.2, b0 + 1.2], [-.05, .2, b0 - 1.35, b0 + 1.35]], { vs: 4, tr: .009 }, D, C);
  B.plate('metal', [[-.08, .235, b0 - 1.35, b0 + 1.35], [.04, .22, b0 - 1.6, b0 + 1.6], [.12, .13, b0 - 2, b0 + 2], [.14, .02, b0 - 2.2, b0 + 2.2]], { seg: 14, tr: .012 }, I, C);
  for (const i of [-1, 0, 1]) B.add('metal', tube([[-.16, .08, i * .1], [-.23, .15, i * .13], [-.26, .25 - Math.abs(i) * .05, i * .15]], .026, .003, 6, 6), C);
  for (const [s, a, e, h] of [[1, 'aL', 'eL', 'hL'], [-1, 'aR', 'eR', 'hR']]) {
    B = k.b(a); B.add('leather', lathe([[.0, -.33], [.07, -.32], [.085, -.16], [.095, 0], [.0, .05]]), L); B.plate('metal', [[-.27, .092, -2, 2], [-.1, .105, -2.1, 2.1]], { seg: 12, vs: 3, tr: .007 }, D, C, 0, 0, 0, 0, s * PI / 2);
    B = k.b(e); B.add('leather', new THREE.SphereGeometry(.078, 12, 9), L); B.plate('metal', [[-.05, .09, -1.1, 1.1], [.03, .1, -1.3, 1.3], [.08, .05, -1.2, 1.2]], { vs: 5, tr: .008, ridge: .02 }, I, C, 0, 0, 0, 0, PI);
    B.add('leather', lathe([[.0, -.3], [.055, -.29], [.07, -.1], [.07, 0], [0, .02]]), L); B.plate('metal', [[-.29, .078, -2.7, 2.7], [-.2, .085, -2.8, 2.8], [-.07, .115, -2.6, 2.6]], { seg: 16, tr: .009, ridge: .012 }, I, C, 0, 0, 0, 0, s * PI / 2);
    B.plate('metal', [[-.22, .1, -1, 1], [-.06, .14, -1.1, 1.1]], { vs: 4, tr: .008, ridge: .015 }, D, C, 0, 0, 0, 0, s * PI / 2);
    fist(k.b(h), 'metal', D, 1.15); k.b(h).plate('metal', [[-.06, .07, -1.2, 1.2], [.01, .075, -1.3, 1.3]], { vs: 3, tr: .006 }, I, C, 0, 0, 0, 0, s * PI / 2);
  }
  for (const [t, n, s] of [['tL', 'kL', 1], ['tR', 'kR', -1]]) {
    B = k.b(t); B.add('leather', lathe([[0, -.47], [.085, -.45], [.12, -.18], [.125, 0], [0, .06]]), L); B.plate('metal', [[-.4, .115, -1.5, 1.5], [-.2, .14, -1.6, 1.6], [-.05, .145, -1.4, 1.4]], { seg: 12, ridge: .014, tr: .009 }, D, C, 0, 0, 0, 0, s * .25);
    B = k.b(n); B.add('leather', lathe([[0, -.46], [.07, -.44], [.095, -.16], [.08, 0], [0, .04]]), L);
    B.plate('metal', [[-.06, .11, -1.2, 1.2], [.02, .125, -1.3, 1.3], [.09, .1, -1, 1]], { vs: 6, ridge: .035, tr: .009 }, I, C);
    B.plate('metal', [[-.42, .1, -2.4, 2.4], [-.25, .12, -2.4, 2.4], [-.07, .115, -2, 2]], { seg: 16, ridge: .025, rw: .14, tr: .01 }, I, C);
    B.add('metal', loft([[-.53, .15, .33, .04, 0, .06], [-.49, .15, .33, .04, 0, .06], [-.43, .13, .2, .04, 0, .01], [-.38, .12, .15, .04]]), D); B.add('metal', loft([[-.53, .155, .09, .03, 0, .19], [-.475, .13, .07, .03, 0, .185]]), C);
  }
  B = k.b('head'); // a kiln for a helm
  B.add('leather', lathe([[.0, -.02], [.08, 0], [.08, .1], [0, .12]]), L);
  B.add('metal', lathe([[.13, .04], [.15, .06], [.155, .16], [.145, .27], [.11, .34], [.05, .375], [0, .38]], { sx: .9, sz: 1.06, seg: 24 }), I);
  B.plate('metal', [[.03, .165, -1.2, 1.2], [.13, .17, -1.15, 1.15], [.2, .168, -1.1, 1.1]], { sx: .9, sz: 1.08, ridge: .035, rw: .28, tr: .008 }, D, C);
  B.plate('metal', [[.23, .168, -1.35, 1.35], [.3, .15, -1.2, 1.2], [.35, .1, -1, 1]], { sx: .9, sz: 1.08, ridge: .03, rw: .2, vs: 5, tr: .009 }, I, C);
  B.add('glow', shell([[.203, .158, -.95, .95], [.232, .158, -.95, .95]], { sx: .9, sz: 1.08, vs: 1 }), HOT);
  for (const x of [-.05, 0, .05]) B.add('glow', box(.01, .075, .01), FIRE, x, .115, .187 - Math.abs(x) * .3);
  for (const s of [1, -1]) { B.add('metal', new THREE.CylinderGeometry(.045, .05, .03, 12), C, s * .142, .2, 0, 0, 0, PI / 2); B.add('metal', tube([[s * .15, .22, -.01], [s * .2, .32, -.05], [s * .19, .45, -.1]], .024, .004, 6, 8), C); }
  B.add('metal', extrude([[-.17, .2], [-.13, .34], [-.02, .42], [.1, .43], [.16, .36], [.1, .385], [-.02, .36], [-.12, .28]], .018, .006), C, 0, 0, 0, 0, -PI / 2);
  B = k.b('w'); // the long hammer; handle runs along y, it strikes toward +z
  B.add('leather', tube([[0, -1.08, 0], [0, 0, 0], [0, .92, 0]], .021, .024, 9, 6), '#4a3024'); for (let i = 0; i < 7; i++) B.add('leather', new THREE.TorusGeometry(.026, .008, 5, 10), '#7a4c30', 0, -.42 + i * .075, 0, PI / 2);
  B.add('metal', lathe([[0, -1.18], [.02, -1.15], [.045, -1.1], [.03, -1.05], [.028, -.98]]), C);
  B.add('metal', lathe([[.03, .62], [.055, .66], [.04, .7], [.045, .76]]), C);
  B.add('metal', loft([[-.2, .13, .19], [-.12, .17, .24], [.1, .17, .24], [.14, .21, .3], [.27, .24, .33], [.31, .2, .29]]), I, 0, .9, 0, PI / 2);
  B.add('metal', loft([[.155, .218, .308], [.185, .222, .312]]), C, 0, .9, 0, PI / 2); B.add('metal', loft([[-.15, .16, .235], [-.12, .18, .25]]), C, 0, .9, 0, PI / 2);
  B.add('metal', tube([[0, .92, -.18], [0, .95, -.34], [0, .87, -.52]], .075, .005, 7, 9), I); B.add('metal', tube([[0, 1.0, 0], [0, 1.1, 0], [0, 1.26, .0]], .05, .003, 6, 6), C);
  for (const s of [1, -1]) { B.add('glow', box(.012, .13, .15), HOT, s * .084, .9, 0); for (const z of [-.05, 0, .05]) B.add('metal', box(.02, .16, .014), D, s * .09, .9, z); }
  k.done(H.mats);
  H.ribs.push({ r: new Ribbon(H.scene, { n: 9, len: .62, w: .2, w1: .24, mat: H.mats.cloth, color: '#8e2f1d', color1: '#4a1812', keep: .27, tear: .06 }), at: R.hips, o: V(0, .02, .25), front: true });
  H.ribs.push({ r: new Ribbon(H.scene, { n: 10, len: 1.05, w: .46, w1: .62, mat: H.mats.cloth, color: '#7d2a1b', color1: '#35130f', keep: .34, tear: .16 }), at: R.chest, o: V(0, .3, -.36) });
}

// ---------- B. Moonseer: two moons, no staff ----------
function moonseer(R, H) {
  const W = '#e9e2d4', N = '#26306b', S = '#c9ccd8', G = '#d8b98a', k = each(R); let B;
  const ICE = hdr('#7cc6ff', 4.5), FULL = hdr('#cfe9ff', 6);
  B = k.b('hips');
  B.add('cloth', lathe([[.15, -.12], [.155, 0], [.125, .14], [.115, .22]], { sx: 1.08, sz: .82, seg: 22 }), N);
  B.plate('metal', [[.06, .165, -PI + .01, PI - .01], [.12, .145, -PI + .01, PI - .01]], { sx: 1.08, sz: .85, seg: 24, vs: 3, tr: .007 }, S, G);
  B.add('metal', extrude(crescent(.075, .062, .03), .014, .005), G, 0, .07, .16, 0, 0, PI); B.add('glow', new THREE.SphereGeometry(.022, 12, 9), FULL, 0, .085, .165);
  for (const s of [1, -1]) for (const [a, w, l] of [[.62, .34, .86], [1.5, .4, .9], [2.45, .42, .94]]) // long outer panels
    B.plate('cloth', [[-l, .46, s * a - w * .62, s * a + w * .62], [-l * .6, .335, s * a - w * .75, s * a + w * .75], [-.12, .2, s * a - w, s * a + w], [.07, .15, s * a - w * .9, s * a + w * .9]], { sx: 1.04, sz: .94, t: .012, vs: 12, seg: 8, ridge: -.012, flare: .02, tr: .008 }, W, G);
  B = k.b('chest');
  B.add('cloth', lathe([[.115, -.06], [.125, .04], [.16, .17], [.165, .25], [.12, .35], [.055, .42], [.045, .5]], { sx: 1.1, sz: .84, seg: 22 }), N);
  B.plate('cloth', [[-.05, .125, .22, 2.9], [.12, .165, .18, 2.9], [.26, .175, .2, 2.9], [.37, .12, .35, 2.7]], { sx: 1.1, sz: .86, t: .01, seg: 12, tr: .007 }, W, G);
  B.plate('cloth', [[-.05, .125, -2.9, -.22], [.12, .165, -2.9, -.18], [.26, .175, -2.9, -.2], [.37, .12, -2.7, -.35]], { sx: 1.1, sz: .86, t: .01, seg: 12, tr: .007 }, W, G);
  for (let i = 0; i < 4; i++) B.add('metal', extrude(crescent(.032 - i * .004, .027 - i * .003, .012), .008, .003), S, 0, .28 - i * .075, .148 - i * .012, -.1, 0, PI);
  B.plate('metal', [[.33, .15, -2.6, 2.6], [.4, .1, -2.6, 2.6], [.5, .1, -2.4, 2.4], [.55, .125, -2.3, 2.3]], { sz: .95, seg: 20, vs: 9, tr: .008 }, S, G);
  for (const [s, p] of [[1, 'pL'], [-1, 'pR']]) { // petal mantle
    B = k.b(p); for (let i = 2; i >= 0; i--) B.plate('cloth', [[-.2 - i * .1, .155 + i * .022, s * PI / 2 - .75, s * PI / 2 + .75], [-.08 - i * .06, .15 + i * .012, s * PI / 2 - 1.2, s * PI / 2 + 1.2], [.03 - i * .02, .115, s * PI / 2 - 1.5, s * PI / 2 + 1.5], [.075 - i * .01, .03, s * PI / 2 - 1.7, s * PI / 2 + 1.7]], { t: .01, seg: 12, vs: 9, ridge: .02, rw: .25, tr: .007 }, i % 2 ? N : W, G);
    B.add('metal', extrude(crescent(.085, .07, .035), .012, .004), S, s * .13, .07, 0, 0, PI / 2, s * -.25);
  }
  for (const [s, a, e, h] of [[1, 'aL', 'eL', 'hL'], [-1, 'aR', 'eR', 'hR']]) {
    k.b(a).add('cloth', lathe([[0, -.29], [.05, -.27], [.062, -.1], [.07, .02], [0, .06]]), N);
    B = k.b(e); B.add('cloth', lathe([[0, -.25], [.036, -.24], [.05, 0], [0, .04]]), N); B.plate('metal', [[-.23, .046, -2.8, 2.8], [-.1, .056, -2.8, 2.8]], { seg: 14, vs: 3, tr: .005 }, S, G);
    B.plate('cloth', [[-.4, .15, PI - 1.9, PI + 1.9, -.05], [-.26, .115, PI - 2.3, PI + 2.3, -.025], [-.08, .075, PI - 2.8, PI + 2.8], [.02, .062, PI - 2.9, PI + 2.9]], { t: .008, seg: 14, tr: .006 }, W, G);
    B = k.b(h); openHand(B, 'bone', '#2c3044', s); B.add('metal', new THREE.TorusGeometry(.04, .007, 6, 14), G, 0, -.01, 0, PI / 2); B.add('glow', new THREE.SphereGeometry(.013, 8, 6), ICE, 0, -.05, .022);
  }
  B = k.b('head');
  B.add('cloth', lathe([[.05, -.03], [.11, .02], [.128, .12], [.125, .2], [.09, .27], [0, .3]], { sx: .95, sz: 1.12, seg: 22 }), N, 0, 0, -.015);
  B.add('bone', shell([[.0, .045, -1, 1, .055], [.045, .085, -1.05, 1.05, .035], [.12, .115, -1.1, 1.1, .015], [.19, .12, -1.05, 1.05, .01], [.245, .1, -.95, .95, .008]], { sx: .9, sz: 1.08, ridge: .016, rw: .16, seg: 16, vs: 14, t: .012 }), '#f7f3ea');
  for (const s of [1, -1]) { B.add('dark', new THREE.SphereGeometry(.024, 14, 9), '#0b0d18', s * .043, .14, .127, 0, s * .32, s * .16, [1.4, .6, .5]); B.add('glow', new THREE.SphereGeometry(.011, 10, 7), FULL, s * .043, .139, .137, 0, s * .32, s * .16, [1.7, .4, .45]); B.add('dark', box(.006, .062, .006), '#26306b', s * .045, .09, .128, -.12, 0, s * .06); B.add('metal', tube([[s * .012, .185, .138], [s * .04, .176, .131], [s * .078, .19, .108]], .004, .002, 5, 6), G); }
  B.plate('metal', [[.215, .135, -2, 2], [.25, .13, -2, 2]], { sx: .95, sz: 1.1, vs: 2, seg: 20, tr: .006, ridge: .015 }, S, G);
  B.add('metal', extrude(crescent(.27, .225, .11, 34), .018, .007), S, 0, .36, -.05, -.12); B.add('metal', extrude(crescent(.2, .175, .075, 30), .012, .004), G, 0, .345, -.02, -.12);
  B.add('dark', new THREE.OctahedronGeometry(.013), '#7a2438', 0, .055, .116, 0, 0, 0, [1.3, .9, .5]); B.add('glow', new THREE.OctahedronGeometry(.036), FULL, 0, .335, .0, 0, 0, 0, [.8, 1.5, .8]);
  for (let i = -2; i <= 2; i++) if (i) B.add('metal', tube([[i * .055, .25, .1 - Math.abs(i) * .02], [i * .075, .32, .08], [i * .085, .37 - Math.abs(i) * .015, .06]], .007, .002, 5, 5), G);
  k.done(H.mats);
  // inner skirt that swings: rebuilt every frame
  const g = lathe([[.44, -.97], [.4, -.8], [.34, -.6], [.27, -.4], [.2, -.2], [.15, -.05]], { seg: 40, sz: .92, fold: .085, folds: 11 }); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3));
  const c = new THREE.Color(), P = g.attributes.position; for (let i = 0; i < P.count; i++) c.set('#18204e').lerp(new THREE.Color('#3b4e9e'), smooth(-.3, -1, P.getY(i))).toArray(g.attributes.color.array, i * 3);
  const sk = new THREE.Mesh(g, H.mats.cloth); sk.castShadow = true; R.hips.add(sk); const base = P.array.slice(); let lag = V(0, 0, 0);
  // the moons
  const orbit = new THREE.Group(); R.body.add(orbit); const O1 = new THREE.Group(), O2 = new THREE.Group(); orbit.add(O1, O2);
  const mb = new Bake(), mc = new Bake(); mb.add('rock', rock(.12, 4, 2, .3), '#a5705a', 0, 0, 0, 0, 0, 0, [1.25, .9, 1]); mb.add('glow', rock(.108, 4, 1, .3), hdr('#ff8a45', 3)); for (let i = 0; i < 5; i++) mb.add('rock', rock(.024, 8 + i, 0), '#8a5a48', Math.cos(i * 1.3) * .2, Math.sin(i * 2.1) * .05, Math.sin(i * 1.3) * .2);
  mc.add('rock', rock(.08, 9, 2, .12), '#cfd8e6'); mc.add('metal', new THREE.TorusGeometry(.13, .007, 6, 30), G, 0, 0, 0, 1.1, .3); mc.add('glow', new THREE.TorusGeometry(.105, .004, 5, 26), ICE, 0, 0, 0, 1.1, .3);
  mb.build(H.mats, O1); mc.build(H.mats, O2); H.moons = [O1, O2];
  H.extra = (dt, t, vel) => {
    lag.lerp(vel, 1 - Math.exp(-dt * 6)); const y = -H.yaw, lx = lag.x * Math.cos(y) + lag.z * Math.sin(y), lz = -lag.x * Math.sin(y) + lag.z * Math.cos(y);
    for (let i = 0; i < P.count; i++) { const by = base[i * 3 + 1], q = clamp(-by - .1), th = Math.atan2(base[i * 3], base[i * 3 + 2]), w = Math.sin(t * 2.3 + th * 3 + by * 5) * .018 * q; P.array[i * 3] = base[i * 3] * (1 + w) - lx * .055 * q * q; P.array[i * 3 + 2] = base[i * 3 + 2] * (1 + w) - lz * .055 * q * q; P.array[i * 3 + 1] = by + Math.hypot(lx, lz) * .012 * q * q; } P.needsUpdate = true; g.computeVertexNormals();
    const sp = H.act ? 5.5 : 1.1; H.oa = (H.oa || 0) + dt * sp; const cast = H.act ? .35 : 0;
    O1.position.set(Math.cos(H.oa) * (.72 + cast), 1.32 + Math.sin(H.oa * .7) * .12, Math.sin(H.oa) * (.6 + cast)); O2.position.set(Math.cos(-H.oa * 1.5 + 2) * (.55 + cast), 1.72 + Math.sin(H.oa) * .1, Math.sin(-H.oa * 1.5 + 2) * (.5 + cast)); O1.rotation.set(t * .5, t * .7, 0); O2.rotation.set(0, t, .3);
  };
  for (const s of [1, -1]) H.ribs.push({ r: new Ribbon(H.scene, { n: 11, len: 1.15, w: .13, w1: .2, mat: H.mats.cloth, color: '#e9e2d4', color1: '#5f7ad8', keep: .2, tear: .1 }), at: R.head, o: V(s * .075, .2, -.13), side: s * .1 });
}

// ---------- C. Dustrunner: goggles, scarf, two great rings ----------
function ringBlade(B, r, G) {
  B.add('metal', lathe([[r * .74, -.004], [r * .78, -.014], [r * .9, -.012], [r, 0], [r * .9, .012], [r * .78, .014], [r * .74, .004]], { seg: 40 }), '#b9c2c4', 0, 0, 0, 0, 0, PI / 2);
  B.add('glow', new THREE.TorusGeometry(r * .81, .006, 5, 40), G, 0, 0, 0, 0, PI / 2);
  for (let i = 0; i < 3; i++) { const a = i / 3 * PI * 2 + .5; B.push(0, 0, 0, 0, a).add('metal', extrude([[-.05, r * .93], [.02, r * .97], [.12, r * .88], [.1, r * 1.03], [.02, r * 1.26], [-.0, r * 1.05]], .012, .004), '#d8dcd8', 0, 0, 0, 0, PI / 2).pop(); }
  B.add('leather', tube([[0, 0, -r * .76], [0, 0, 0], [0, 0, r * .76]], .017, .017, 8, 4), '#5b3b2a'); for (const z of [-.055, .055]) B.add('metal', new THREE.TorusGeometry(.021, .007, 5, 12), '#c07a4a', 0, 0, z);
}
function dustrunner(R, H) {
  const T = '#c2925f', K = '#4a3226', E = '#2f8f7d', C = '#c98450', D = '#2b2623', k = each(R); let B; const G = hdr('#48f0c0', 4.5);
  B = k.b('hips');
  B.add('leather', lathe([[0, -.13], [.11, -.12], [.15, -.03], [.145, .08], [.125, .2], [0, .22]], { sx: 1.08, sz: .84 }), D);
  for (const [r, y, x] of [[.162, .02, .1], [.158, .075, -.12]]) B.add('leather', lathe([[r, y], [r + .012, y + .008], [r + .012, y + .036], [r, y + .044]], { sx: 1.06, sz: .86, seg: 22 }), K, 0, 0, 0, 0, 0, x);
  B.add('metal', new THREE.TorusGeometry(.036, .009, 6, 16), C, .03, .04, .15); for (const [a, h] of [[.8, .11], [1.35, .13], [-1.1, .1], [-1.6, .14]]) { const x = Math.sin(a) * .185, z = Math.cos(a) * .155; B.add('leather', loft([[-h, .075, .05], [-.01, .085, .06], [.01, .08, .055]]), '#6b4530', x, .03, z, 0, a); B.add('metal', new THREE.SphereGeometry(.009, 6, 5), C, x * 1.18, -.01, z * 1.2); }
  for (const [a, w, l, r] of [[1.15, .5, .62, .33], [2.2, .5, .74, .36], [-2.6, .55, .86, .38], [-1.3, .42, .4, .25]]) B.plate('cloth', [[-l, r, a - w * .55, a + w * .5], [-l * .5, r * .78, a - w * .85, a + w * .85], [.04, .155, a - w, a + w]], { sx: 1.05, sz: .92, t: .01, flare: .02, tr: .007, trimMat: 'leather' }, T, K);
  B = k.b('chest');
  B.add('leather', lathe([[0, -.08], [.125, -.06], [.145, .06], [.185, .2], [.185, .28], [.11, .37], [.06, .42], [0, .44]], { sx: 1.1, sz: .8, seg: 20 }), D);
  B.plate('cloth', [[-.08, .14, .35, 5.4], [.08, .165, .3, 5.6], [.24, .2, .28, 5.7], [.35, .14, .4, 5.6]], { sx: 1.1, sz: .84, t: .012, seg: 24, tr: .008, trimMat: 'leather' }, T, K);
  B.plate('metal', [[.12, .2, .15, 1.35], [.24, .215, .1, 1.4], [.34, .165, .25, 1.2]], { sx: 1.1, sz: .86, ridge: .015, tr: .008 }, E, C);
  B.add('leather', rimTube([V(.17, .3, .06), V(.08, .2, .175), V(-.06, .06, .16), V(-.16, -.04, .03), V(-.12, .02, -.12), V(.04, .18, -.17), V(.15, .3, -.08)], .016, 6), '#7a4c30'); for (let i = 0; i < 5; i++) B.add('metal', new THREE.CylinderGeometry(.011, .011, .055, 7), C, .115 - i * .046, .225 - i * .036, .182 - Math.abs(i - 1.5) * .004, .1, 0, -.6);
  for (let i = 0; i < 3; i++) B.add('cloth', new THREE.TorusGeometry(.105 + (i === 1 ? .018 : 0), .036, 8, 22), i % 2 ? '#2a8272' : E, 0, .35 + i * .038, .01, PI / 2 - .12 + i * .1, 0, i * .12);
  B.push(0, .16, -.2, 0, .15).add('leather', loft([[-.15, .2, .09], [.1, .22, .11], [.14, .18, .09]]), '#6b4530').add('leather', tube([[-.15, .17, 0], [0, .175, 0], [.15, .17, 0]], .05, .05, 8, 4), '#8a7a5a').pop();
  B = k.b('pL'); const q = PI / 2; for (let i = 2; i >= 0; i--) B.plate('metal', [[-.13 - i * .06, .13 + i * .008, q - 1, q + 1], [-.02 - i * .05, .13, q - 1.3, q + 1.3], [.05 - i * .03, .07, q - 1.7, q + 1.7]], { vs: 6, ridge: .012, tr: .007 }, i ? '#5a5552' : E, C);
  B = k.b('pR'); B.add('cloth', lathe([[.1, -.13], [.095, -.05], [.075, .03], [0, .065]]), T); B.add('leather', new THREE.TorusGeometry(.1, .012, 6, 16), K, 0, -.12, 0, PI / 2);
  for (const [s, a, e, h] of [[1, 'aL', 'eL', 'hL'], [-1, 'aR', 'eR', 'hR']]) {
    k.b(a).add('cloth', lathe([[0, -.29], [.052, -.28], [.062, -.12], [.07, .01], [0, .05]]), s > 0 ? D : T);
    B = k.b(e); B.add('leather', lathe([[0, -.26], [.038, -.25], [.056, -.06], [.052, .02], [0, .05]]), D); for (let i = 0; i < 6; i++) B.add('cloth', new THREE.TorusGeometry(.049 + i * .0022, .011, 5, 12), i % 2 ? '#a99270' : '#c9b18a', 0, -.23 + i * .032, 0, PI / 2 + .2, 0, i * .2);
    B.plate('metal', [[-.21, .062, s * q - 1, s * q + 1], [-.02, .076, s * q - 1.1, s * q + 1.1]], { vs: 4, ridge: .014, tr: .006 }, s > 0 ? E : '#5a5552', C);
    fist(k.b(h), 'leather', K, .92);
  }
  for (const [t, n, s] of [['tL', 'kL', 1], ['tR', 'kR', -1]]) {
    B = k.b(t); B.add('cloth', lathe([[0, -.46], [.064, -.44], [.092, -.2], [.098, 0], [0, .05]]), '#6a5442'); if (s > 0) { B.add('leather', lathe([[.094, -.2], [.1, -.19], [.102, -.16], [.095, -.15]]), K); B.add('leather', loft([[-.12, .03, .07], [.05, .045, .08]]), K, .1, -.2, .01); B.add('metal', tube([[.1, -.14, .01], [.103, -.06, .01]], .012, .01, 6, 3), C); }
    B = k.b(n); B.add('leather', lathe([[0, -.45], [.054, -.43], [.076, -.2], [.066, 0], [0, .04]]), K); B.plate('metal', [[-.05, .08, -1.1, 1.1], [.03, .086, -1.2, 1.2], [.08, .06, -.9, .9]], { vs: 5, ridge: .022, tr: .006 }, s > 0 ? E : '#5a5552', C);
    for (let i = 0; i < 5; i++) B.add('cloth', new THREE.TorusGeometry(.066 + i * .003, .011, 5, 14), i % 2 ? '#a99270' : '#c9b18a', 0, -.36 + i * .042, 0, PI / 2 + .15, 0, i);
    B.add('leather', loft([[-.52, .1, .27, .03, 0, .045], [-.48, .105, .27, .03, 0, .045], [-.42, .09, .15, .03, 0, .01], [-.36, .085, .11, .03]]), '#3b2a22'); B.add('metal', loft([[-.52, .104, .06, .02, 0, .155], [-.475, .09, .05, .02, 0, .15]]), C);
  }
  B = k.b('head');
  B.add('leather', lathe([[.05, -.04], [.075, .0], [.1, .08], [.105, .16], [.08, .22], [0, .245]], { sx: .92, sz: 1.08 }), '#1d1917');
  B.add('cloth', shell([[-.03, .085, -1.4, 1.4, .005], [.04, .112, -1.4, 1.4, .008], [.105, .118, -1.3, 1.3, .008]], { sx: .92, sz: 1.08, ridge: .02, rw: .22, seg: 14 }), E); for (let i = 0; i < 3; i++) B.add('cloth', shell([[-.015 + i * .036, .122, -1.3, 1.3, .006], [.008 + i * .036, .124, -1.3, 1.3, .006]], { sx: .92, sz: 1.08, ridge: .02, rw: .22, vs: 2 }), '#2a8272', 0, 0, 0, 0, 0, i % 2 ? .06 : -.05);
  for (const s of [1, -1]) { B.add('metal', new THREE.CylinderGeometry(.04, .046, .04, 16), C, s * .045, .142, .112, PI / 2, s * .28); B.add('metal', new THREE.TorusGeometry(.04, .008, 6, 18), '#8a8782', s * .05, .142, .131, 0, s * .28); B.add('glow', new THREE.CircleGeometry(.034, 18), hdr('#28b890', 1.5), s * .051, .142, .134, 0, s * .28); B.add('glow', new THREE.CircleGeometry(.009, 8), hdr('#e8fff6', 2.2), s * .042, .154, .137, 0, s * .28); }
  B.add('leather', shell([[.122, .125, .5, 5.78], [.16, .125, .5, 5.78]], { sx: .92, sz: 1.06, vs: 2, seg: 20 }), K);
  B.plate('cloth', [[-.05, .15, .85, 5.43, -.03], [.06, .152, .72, 5.56, -.02], [.17, .15, .66, 5.62, -.005], [.245, .115, .5, 5.78, .008], [.285, .04, .2, 6.08, .012]], { sx: .98, sz: 1.14, t: .014, seg: 26, vs: 14, tr: .009, trimMat: 'cloth' }, T, '#8a6240');
  B.add('cloth', tube([[0, .26, -.07], [0, .27, -.16], [0, .2, -.25]], .07, .012, 8, 8), T);
  ringBlade(k.b('w'), .37, G); ringBlade(k.b('w2'), .37, G); k.done(H.mats);
  for (const s of [1, -1]) H.ribs.push({ r: new Ribbon(H.scene, { n: 13, len: 1.45 - (s > 0 ? 0 : .3), w: .13, w1: .19, mat: H.mats.cloth, color: '#2f8f7d', color1: '#7fe0c4', keep: .27, tear: .1 }), at: R.chest, o: V(s * .06, .4, -.13), side: s * .06, wind: 2.2 });
}

// ---------- poses ----------
const DIM = {
  ironvow: { hip: 1.03, waist: .2, neck: .5, sh: .335, shY: .32, ua: .33, fa: .3, hw: .13, th: .46 },
  moonseer: { hip: 1.06, waist: .22, neck: .47, sh: .2, shY: .3, ua: .28, fa: .25, hw: .09, th: .44 },
  dustrunner: { hip: .96, waist: .2, neck: .4, sh: .225, shY: .28, ua: .28, fa: .26, hw: .095, th: .45 },
};
const STAND = {
  ironvow: t => ({ y: Math.sin(t * 1.6) * .006, chest: [.02 + Math.sin(t * 1.6) * .015, .12, 0], head: [.02, -.1 + Math.sin(t * .5) * .08, 0], aL: [.12, 0, .3], eL: [-.55, 0, 0], aR: [-.38, 0, -.72], eR: [-1.0, -.25, 0], tL: [-.08, .2, .13], kL: [.12, 0, 0], tR: [.1, -.25, -.13], kR: [.1, 0, 0], w: [0, .35, -.03] }),
  moonseer: t => ({ y: .05 + Math.sin(t * 1.3) * .03, chest: [0, Math.sin(t * .7) * .05, 0], head: [.05, Math.sin(t * .6) * .1, 0], aL: [-.35, 0, .42], eL: [-1.0 + Math.sin(t * 1.3) * .06, 0, 0], hL: [-.7, 0, 0], aR: [-.35, 0, -.42], eR: [-1.0 - Math.sin(t * 1.3) * .06, 0, 0], hR: [-.7, 0, 0], tL: [0, 0, 0], tR: [0, 0, 0], kL: [.2, 0, 0], kR: [.2, 0, 0] }),
  dustrunner: t => ({ y: -.05 + Math.sin(t * 2) * .008, hips: [0, .3, 0], chest: [.16, -.12, 0], head: [-.1, -.15 + Math.sin(t * .8) * .15, 0], aL: [-.25, 0, .38], eL: [-.7, 0, 0], aR: [.2, 0, -.42], eR: [-.6, 0, 0], tL: [-.42, .1, .1], kL: [.55, 0, 0], tR: [.22, -.2, -.12], kR: [.38, 0, 0], w: [.5, 0, -.12], w2: [.3, 0, .12] }),
};
const MOVE = {
  ironvow: p => { const s = Math.sin(p), c = Math.cos(p); return { y: Math.abs(c) * .05 - .03, hips: [.05, s * .1, 0], chest: [.12, -s * .14, 0], head: [-.08, 0, 0], aL: [s * .5, 0, .25], eL: [-.7, 0, 0], aR: [-.5 - s * .1, 0, -.22], eR: [-1.75, 0, 0], tL: [-s * .68, 0, .05], kL: [Math.max(0, Math.cos(p + .4)) * .95 + .1, 0, 0], tR: [s * .68, 0, -.05], kR: [Math.max(0, -Math.cos(p + .4)) * .95 + .1, 0, 0], w: [-1.05 + s * .04, .15, 0] }; },
  moonseer: p => ({ y: .09 + Math.sin(p) * .02, hips: [.16, 0, 0], chest: [.05, Math.sin(p * .5) * .06, 0], head: [-.14, 0, 0], aL: [.3, 0, .5], eL: [-.5, 0, 0], hL: [.3, 0, 0], aR: [.3, 0, -.5], eR: [-.5, 0, 0], hR: [.3, 0, 0], tL: [.2, 0, 0], tR: [.2, 0, 0], kL: [.3, 0, 0], kR: [.3, 0, 0] }),
  dustrunner: p => { const s = Math.sin(p), c = Math.cos(p); return { y: Math.abs(c) * .07 - .07, hips: [.14, s * .14, 0], chest: [.3, -s * .24, 0], head: [-.36, 0, 0], aL: [.65 + s * .3, 0, .4], eL: [-.4, 0, 0], aR: [.65 - s * .3, 0, -.4], eR: [-.4, 0, 0], tL: [-s * .95 - .15, 0, .03], kL: [Math.max(0, Math.cos(p + .4)) * 1.35 + .2, 0, 0], tR: [s * .95 - .15, 0, -.03], kR: [Math.max(0, -Math.cos(p + .4)) * 1.35 + .2, 0, 0], w: [1.2, 0, -.25], w2: [1.2, 0, .25] }; },
};
const S1 = { aR: [-2.7, 0, -.25], eR: [-.7, 0, 0], aL: [-2.6, 0, .35], eL: [-.8, 0, 0], chest: [-.3, .1, 0], head: [-.1, 0, 0], w: [-1.3, 0, 0], w2: [-1, 0, 0], y: .04 };
const S2 = { aR: [-1.0, .15, -.05], eR: [-.25, 0, 0], aL: [-1.0, -.1, .1], eL: [-.3, 0, 0], chest: [.6, 0, 0], head: [-.35, 0, 0], w: [1.95, 0, 0], w2: [1.6, 0, 0], y: -.17, tL: [-.75, .1, .1], kL: [.8, 0, 0], tR: [.35, -.1, -.1], kR: [.5, 0, 0] };
const ACTS = {
  smash: { T: .62, hit: .5, two: 1, k: [[0], [.33, S1], [.5, S2], [.72, S2], [1]] },
  sweep: { T: .52, hit: .42, two: 1, k: [[0], [.25, { chest: [.1, -.9, 0], hips: [0, -.3, 0], aR: [-1.2, -.6, -.5], eR: [-.4, 0, 0], aL: [-1.2, -.7, .2], eL: [-.6, 0, 0], w: [1.5, -1.7, 0], w2: [1.5, -1.2, 0] }], [.6, { chest: [.15, .95, 0], hips: [0, .35, 0], aR: [-1.35, .7, -.1], eR: [-.3, 0, 0], aL: [-1.1, .8, .7], eL: [-.4, 0, 0], w: [1.5, 1.9, 0], w2: [1.5, 1.9, 0], y: -.08 }], [1]] },
  cast: { T: .66, hit: .45, k: [[0], [.4, { aL: [-2.5, 0, .55], eL: [-.35, 0, 0], hL: [-.5, 0, 0], aR: [-2.5, 0, -.55], eR: [-.35, 0, 0], hR: [-.5, 0, 0], chest: [-.18, 0, 0], head: [-.25, 0, 0], w: [0, 0, -.1], w2: [0, 0, .1], y: .1 }], [.7, { aL: [-1.6, 0, .7], eL: [-.2, 0, 0], aR: [-1.6, 0, -.7], eR: [-.2, 0, 0], chest: [.12, 0, 0], w: [0, 0, -.1], y: .02 }], [1]] },
  point: { T: .42, hit: .4, k: [[0], [.25, { aR: [-.6, -.3, -.5], eR: [-1.7, 0, 0], chest: [0, -.4, 0], w: [0, 0, 0] }], [.5, { aR: [-1.6, .3, -.02], eR: [-.05, 0, 0], hR: [-1.2, 0, 0], aL: [.3, 0, .6], chest: [.12, .4, 0], w: [0, 0, 0] }], [1]] },
  throw: { T: .5, hit: .42, k: [[0], [.25, { aR: [-1.1, -1.2, -.7], eR: [-1, 0, 0], aL: [-1.1, 1.2, .7], eL: [-1, 0, 0], chest: [-.1, -.25, 0], w: [1.5, -.6, 0], w2: [1.5, .6, 0] }], [.5, { aR: [-1.5, .55, -.1], eR: [-.1, 0, 0], aL: [-1.5, -.55, .1], eL: [-.1, 0, 0], chest: [.35, .1, 0], w: [1.5, .4, 0], w2: [1.5, -.4, 0], y: -.06 }], [1]] },
  spin: { T: .6, hit: .35, spin: 2, k: [[0], [.2, { aR: [0, 0, -1.5], eR: [0, 0, 0], aL: [0, 0, 1.5], eL: [0, 0, 0], w: [1.57, 0, 0], w2: [1.57, 0, 0], y: -.1 }], [.8, { aR: [0, 0, -1.5], eR: [0, 0, 0], aL: [0, 0, 1.5], eL: [0, 0, 0], w: [1.57, 0, 0], w2: [1.57, 0, 0], y: -.1 }], [1]] },
  charge: { T: .36, hit: .1, k: [[0], [.2, { hips: [.35, 0, 0], chest: [.35, .5, 0], head: [-.5, 0, 0], tL: [-1.1, 0, 0], kL: [1.1, 0, 0], tR: [.7, 0, 0], kR: [.4, 0, 0], y: -.18, w: [-1.4, .3, 0], w2: [1.4, 0, .3] }], [.8, { hips: [.35, 0, 0], chest: [.35, .5, 0], head: [-.5, 0, 0], tL: [-1.1, 0, 0], kL: [1.1, 0, 0], tR: [.7, 0, 0], kR: [.4, 0, 0], y: -.18, w: [-1.4, .3, 0], w2: [1.4, 0, .3] }], [1]] },
  roll: { T: .46, hit: .1, roll: 1, k: [[0], [.2, { chest: [.9, 0, 0], head: [.5, 0, 0], tL: [-1.7, 0, 0], kL: [2, 0, 0], tR: [-1.5, 0, 0], kR: [2, 0, 0], aL: [-1, 0, .2], eL: [-1.5, 0, 0], aR: [-1, 0, -.2], eR: [-1.5, 0, 0], y: -.45, w: [1.2, 0, 0], w2: [1.2, 0, 0] }], [.8, { chest: [.9, 0, 0], head: [.5, 0, 0], tL: [-1.7, 0, 0], kL: [2, 0, 0], tR: [-1.5, 0, 0], kR: [2, 0, 0], aL: [-1, 0, .2], eL: [-1.5, 0, 0], aR: [-1, 0, -.2], eR: [-1.5, 0, 0], y: -.45, w: [1.2, 0, 0], w2: [1.2, 0, 0] }], [1]] },
};
const Z = [0, 0, 0], mix = (a, b, k) => { const o = {}; for (const n of [...JOINTS, 'w2']) { const A = a[n] || Z, B = b[n] || Z; o[n] = [lerp(A[0], B[0], k), lerp(A[1], B[1], k), lerp(A[2], B[2], k)]; } o.y = lerp(a.y || 0, b.y || 0, k); return o; };
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler(), _a = V(), _b = V(), _w = V();

export class Hero {
  constructor(scene, cls) {
    this.scene = scene; this.cls = cls; this.ribs = []; this.yaw = 0; this.phase = 0; this.run = 0; this.act = null; this.hidden = false;
    this.heat = { uHeat: { value: 0 }, uHeatCol: { value: new THREE.Color(cls.col) } }; const o = { local: true, heat: this.heat };
    this.mats = {
      metal: surf({ ...o, tex: 'metal', scale: 2.1, tint: .5, bump: .4, crack: .5, metalness: .9, roughness: .36 }), dark: surf({ ...o, tex: 'metal', scale: 2, metalness: .2, roughness: .3, tint: .2, bump: .1 }),
      leather: surf({ local: true, tex: 'rock', scale: 2.4, tint: .5, bump: .35, crack: .5, metalness: .05, roughness: .68 }), cloth: surf({ local: true, tex: 'cloth', scale: 3.2, tint: .5, bump: .3, crack: .35, metalness: 0, roughness: .88, side: THREE.DoubleSide }),
      bone: surf({ ...o, tex: 'metal', scale: 1.4, tint: .1, bump: .06, crack: .1, metalness: .05, roughness: .22 }), rock: surf({ ...o, tex: 'rock', scale: 3, tint: .8, bump: 1, metalness: 0, roughness: .85 }), glow: glowMat() };
    const R = this.R = rig(DIM[cls.id]); this.root = R.root; scene.add(R.root); ({ ironvow, moonseer, dustrunner })[cls.id](R, this);
    // +13 only: a broken planetary ring floating behind the back
    const h = this.halo = new THREE.Group(), B = new Bake(), rr = rng(cls.id.length); R.chest.add(h); h.position.set(0, .3, -.42); h.rotation.x = -.18;
    for (let i = 0; i < 18; i++) { if (i > 7 && i < 11) continue; const a = i / 18 * PI * 2, r = .74 + rr() * .1, l = .07 + rr() * .1; B.push(0, 0, 0, 0, 0, -a).add('rock', loft([[r - l, .05, .03], [r, .1 + rr() * .05, .045], [r + l * 1.4, .02, .015]]), '#7a6a64').add('glow', loft([[r - l * .4, .02, .05], [r + l * .5, .012, .05]]), hdr(cls.col, 4)).pop(); }
    B.build(this.mats, h); h.visible = false; this.cur = STAND[cls.id](0); this.setTier(TIER0);
  }
  setTier(t) { this.tier = t; this.halo.visible = !!t.ring; }
  play(name) { const a = ACTS[name]; this.act = a; this.at = 0; return a.T * a.hit * 1000; }
  get busy() { return !!this.act; }
  show(v) { this.root.visible = v; this.ribs.forEach(r => { r.r.mesh.visible = v; if (!v) r.r.live = false; }); }
  update(dt, t, vel) {
    const R = this.R, id = this.cls.id, sp = vel.length(); this.run = lerp(this.run, clamp(sp / 4), 1 - Math.exp(-dt * 12)); this.phase += dt * (id === 'ironvow' ? 8.6 : 11) * clamp(sp / this.cls.speed, .4, 1.3);
    let p = mix(STAND[id](t), MOVE[id](this.phase), this.run), roll = 0, spin = 0;
    if (this.act) {
      this.at += dt / this.act.T; const k = this.act.k, u = this.at; if (u >= 1) this.act = null; else { let i = 0; while (i < k.length - 2 && u > k[i + 1][0]) i++; const f = clamp((u - k[i][0]) / (k[i + 1][0] - k[i][0])), e = f * f * (3 - 2 * f), pa = { ...p, ...(k[i][1] || {}) }, pb = { ...p, ...(k[i + 1][1] || {}) }; p = mix(pa, pb, e); if (this.act.roll) roll = u * PI * 2; if (this.act.spin) spin = u * PI * 2 * this.act.spin; }
    }
    const act = this.act; this.cur = mix(this.cur, p, 1 - Math.exp(-dt * (act ? 40 : 16))); p = this.cur;
    R.root.rotation.y = this.yaw; R.body.rotation.y = spin; R.hips.position.y = R.d.hip + p.y;
    for (const n of JOINTS) if (n !== 'w') R[n].rotation.set(...p[n]); if (roll) { R.hips.rotation.x += roll; }
    R.pL.rotation.set(p.aL[0] * .3, 0, Math.max(0, p.aL[2] - .3) * .5); R.pR.rotation.set(p.aR[0] * .3, 0, Math.min(0, p.aR[2] + .3) * .5);
    const free = (hand, w, e) => { _q.identity(); let o = hand; const ch = []; while (o && o !== R.body) { ch.push(o); o = o.parent; } for (let i = ch.length - 1; i >= 0; i--) _q.multiply(ch[i].quaternion); w.quaternion.copy(_q.invert()).multiply(_q2.setFromEuler(_e.set(e[0], e[1], e[2], 'YXZ'))); };
    if (id !== 'moonseer') { free(R.hR, R.w, p.w); free(R.hL, R.w2, p.w2); if (roll) R.w.rotation.x += 0; }
    R.root.updateMatrixWorld(true);
    if (id === 'ironvow' && act?.two) { // the left hand holds the handle too
      _w.set(0, -.38, 0); R.w.localToWorld(_w); R.chest.worldToLocal(_w); _w.sub(R.aL.position); const a = R.d.ua, b = R.d.fa + .05, d = clamp(_w.length(), .12, a + b - .01), fl = PI - Math.acos(clamp((a * a + b * b - d * d) / (2 * a * b), -1, 1));
      _a.set(0, -a - b * Math.cos(fl), b * Math.sin(fl)).normalize(); _b.copy(_w).normalize(); R.aL.quaternion.setFromUnitVectors(_a, _b); R.eL.rotation.set(-fl, 0, 0); R.root.updateMatrixWorld(true);
    }
    this.heat.uHeat.value = lerp(this.heat.uHeat.value, this.tier.heat + (this.boost || 0), 1 - Math.exp(-dt * 4)); this.halo.rotation.z = Math.sin(t * .4) * .25; this.halo.position.y = .3 + Math.sin(t * 1.2) * .02;
    this.extra?.(dt, t, vel);
    const back = _a.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)).clone(), right = V(Math.cos(this.yaw), 0, -Math.sin(this.yaw)), s = this.root.scale.x;
    for (const r of this.ribs) { if (!r.r.mesh.visible) continue; const a = r.at.localToWorld(r.o.clone()), bk = r.front ? back.clone().negate() : back; const w = V(Math.sin(t * 1.7 + (r.side || 0) * 30) * 1.2, .4 + Math.sin(t * 2.6) * .6, Math.cos(t * 1.3) * 1).multiplyScalar(r.wind || .7).addScaledVector(bk, r.front ? 0 : 1.2 * (r.wind || 1)); r.r.update(dt, a, right, bk, this.root.position, w); }
  }
}
const TIER0 = { heat: 0, ring: 0 };

// ---------- townspeople: everyone covers up against the dust ----------
const FOLK = {
  smith: { robe: '#5b3a2c', cape: '#8a4a2e', trim: '#c07a4a', w: 1.25, hat: 'mask', glow: '#ff8a3a' }, keeper: { robe: '#2e3140', cape: '#4b4f66', trim: '#b9bcc8', w: 1.05, hat: 'tall', glow: '#a9d2ff' }, herbal: { robe: '#4d5a3c', cape: '#7f9160', trim: '#d8c79a', w: .95, hat: 'wide', glow: '#8dffb0' },
  trader: { robe: '#7a4a34', cape: '#c58a4a', trim: '#e6cf9a', w: 1.05, hat: 'wrap', glow: '#ffc46a' }, seer: { robe: '#2b2650', cape: '#5a4f94', trim: '#d0c6ff', w: .92, hat: 'hood', glow: '#c4b2ff' }, guard: { robe: '#4a3430', cape: '#8e2f1d', trim: '#b0673a', w: 1.12, hat: 'helm', glow: '#ff9a50', pole: true },
};
export function makePerson(kind, mats, seed = 1) {
  const F = FOLK[kind] || { robe: ['#6b4a38', '#4b4a50', '#75603f', '#5a3440'][seed % 4], cape: ['#a07850', '#7a6a60', '#8a4630', '#5f7568'][(seed >> 1) % 4], trim: '#c9b18a', w: .9 + seed % 3 * .1, hat: ['wrap', 'hood', 'wide'][seed % 3], glow: '#ffc98a' };
  const g = new THREE.Group(), B = new Bake(), w = F.w, G = hdr(F.glow, 3);
  B.add('cloth', lathe([[.3 * w, .03], [.26 * w, .4], [.2 * w, .85], [.17 * w, 1.05], [.22 * w, 1.3], [.17 * w, 1.45], [.07, 1.52]], { seg: 24, sz: .85, fold: .1, folds: 8 }), F.robe);
  B.add('leather', lathe([[.19 * w, .98], [.205 * w, 1], [.205 * w, 1.06], [.185 * w, 1.08]], { sz: .88 }), '#4a3024');
  B.plate('cloth', [[.75, .31 * w, .55, 5.73], [1.1, .28 * w, .5, 5.78], [1.38, .23 * w, .45, 5.83], [1.5, .1, .4, 5.88]], { seg: 22, sz: .9, t: .015, tr: .013, trimMat: 'leather', flare: .02 }, F.cape, F.trim);
  B.add('leather', loft([[0, .11, .24], [.07, .1, .2]]), '#2b1f1a', .1, 0, .08); B.add('leather', loft([[0, .11, .24], [.07, .1, .2]]), '#2b1f1a', -.1, 0, .08);
  B.add('leather', new THREE.SphereGeometry(.115, 16, 12), '#1f1916', 0, 1.64, 0); B.add('cloth', shell([[1.52, .11, -1.6, 1.6], [1.62, .128, -1.5, 1.5]], { ridge: .015 }), F.cape); for (const s of [1, -1]) B.add('glow', new THREE.SphereGeometry(.016, 8, 6), G, s * .04, 1.665, .11);
  if (F.hat === 'wide') B.add('cloth', lathe([[.34, 1.68], [.2, 1.73], [.12, 1.76], [.1, 1.86], [0, 1.9]], { seg: 22 }), F.cape).add('cloth', lathe([[0, 1.7], [.2, 1.7], [.34, 1.672]].map(p => [p[0], p[1]]), { seg: 22 }), F.robe);
  if (F.hat === 'hood' || F.hat === 'wrap') B.plate('cloth', [[1.5, .16, .8, 5.48, -.02], [1.65, .16, .7, 5.58, -.01], [1.76, .11, .5, 5.78], [1.8, .03, .2, 6.08]], { seg: 18, sz: 1.1, tr: .01, trimMat: 'cloth' }, F.cape, F.trim);
  if (F.hat === 'wrap') for (let i = 0; i < 3; i++) B.add('cloth', new THREE.TorusGeometry(.115 - i * .012, .035, 7, 18), i % 2 ? F.trim : F.cape, 0, 1.73 + i * .04, 0, PI / 2 + .1 * (i - 1));
  if (F.hat === 'tall') B.add('metal', loft([[1.7, .2, .22], [1.78, .22, .24], [1.98, .15, .17]]), F.cape).add('metal', extrude(crescent(.06, .05, .025), .015, .004), F.trim, 0, 1.85, .11);
  if (F.hat === 'mask') B.add('metal', shell([[1.53, .1, -1.1, 1.1], [1.65, .14, -1.2, 1.2], [1.78, .1, -1, 1]], { ridge: .03 }), '#6a6468').add('leather', lathe([[.12, 1.68], [.115, 1.74], [.06, 1.78], [0, 1.79]]), '#3a2a22').add('leather', shell([[.45, .29, -.7, .7], [.9, .24, -.7, .7], [1.3, .245, -.5, .5]], { sz: .95 }), '#3a2820');
  if (F.hat === 'helm') B.add('metal', lathe([[.13, 1.55], [.14, 1.66], [.11, 1.77], [0, 1.84]]), '#5f5c62').add('metal', extrude([[-.15, 1.7], [-.05, 1.93], [.12, 1.9], [.03, 1.82]], .02, .005), F.trim, 0, 0, 0, 0, -PI / 2).plate('metal', [[1.05, .25, -1.2, 1.2], [1.25, .275, -1.2, 1.2], [1.4, .22, -.9, .9]], { sz: .9, ridge: .03, tr: .012 }, '#5f5c62', F.trim);
  const arm = s => { B.add('cloth', tube([[s * .2 * w, 1.38, 0], [s * .3 * w, 1.2, .05], [s * .24 * w, 1.05, .2]], .07, .06, 8, 8), F.robe); B.add('leather', new THREE.SphereGeometry(.045, 8, 6), '#2b1f1a', s * .23 * w, 1.04, .23); };
  arm(1); arm(-1);
  if (F.pole) B.add('leather', tube([[-.3, .02, .24], [-.3, 1, .24], [-.3, 2.1, .24]], .018, .018, 7, 3), '#4a3024').add('metal', extrude([[-.1, 0], [0, .42], [.06, .1], [.16, .06], [.05, 0], [0, -.12]], .014, .006), '#8d8a90', -.3, 2.12, .24).add('cloth', extrude([[0, 0], [.32, -.04], [.24, -.16], [.3, -.3], [0, -.26]], .006, 0), F.cape, -.29, 2.02, .24);
  if (kind === 'smith') B.push(.32, 1.0, .28, 0, .4).add('leather', tube([[0, -.12, 0], [0, .1, 0], [0, .3, 0]], .016, .016, 6, 3), '#5a3a28').add('metal', box(.09, .08, .18), '#77747c', 0, .3, 0).pop();
  if (kind === 'herbal') B.add('glass', new THREE.SphereGeometry(.07, 12, 9), '#8dffb0', .24, 1.12, .27).add('glow', new THREE.SphereGeometry(.04, 10, 8), hdr('#6dffa0', 3), .24, 1.11, .27);
  if (kind === 'seer') B.add('glow', new THREE.OctahedronGeometry(.055), G, .22, 1.2, .28).add('metal', new THREE.TorusGeometry(.1, .006, 5, 22), F.trim, .22, 1.2, .28, .8);
  B.build(mats, g); return g;
}
