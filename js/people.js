// The townspeople. All shapes are our own.
import * as THREE from 'three';
import { Bake, hdr, shell, lathe, loft, box, tube, extrude, crescent } from './kit.js';
const PI = Math.PI;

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
