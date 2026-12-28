// Rustbone Field as pure numbers: where the fire runs, where the road goes, how high the ground is, what blocks the way and where the packs live.
// The browser draws it from this, the server runs the monsters on it. No three.js here, so it loads in Node.
import { fbm, smooth, clamp, lerp, rng } from './noise.js';
const sin = Math.sin, cos = Math.cos;
export const EDGE = 76, GATE = { x: 0, z: 66 }, THRONE = { x: 0, z: -56 };
export const RIFTS = [[-38, 26, -22, 14, -24, -2, 1.5], [26, 30, 40, 16, 37, -4, 1.7], [-44, -26, -30, -34, -18, -30, 1.3], [24, -30, 40, -34, 52, -24, 1.4], [6, 8, 14, 0, 12, -14, .8]];
const near2 = (x, z, a, b, c, d) => { const u = c - a, v = d - b, t = clamp(((x - a) * u + (z - b) * v) / (u * u + v * v)); return Math.hypot(x - a - u * t, z - b - v * t); };
export const lava = (x, z) => { const j = (fbm(x * .22 + 3, z * .22, 3) - .5) * 5; let k = 0; for (const [a, b, c, d, e, f, w] of RIFTS) k = Math.max(k, 1 - smooth(w * .55, w * 1.9, Math.min(near2(x + j, z - j, a, b, c, d), near2(x + j, z - j, c, d, e, f)))); return k; };
const ROAD = [[0, 78], [0, 58], [-5, 44], [3, 28], [0, 10], [-4, -10], [2, -28], [0, -44]]; export const road = (x, z) => { let d = 99; for (let i = 0; i < ROAD.length - 1; i++) d = Math.min(d, near2(x, z, ...ROAD[i], ...ROAD[i + 1])); return Math.max(1 - smooth(2.6, 5.2, d + (fbm(x * .3, z * .3, 3) - .5) * 3.4), 1 - smooth(9, 13, Math.hypot(x - THRONE.x, z - THRONE.z) + (fbm(x * .3, z * .3, 3) - .5) * 4)); };
export function height(x, z) { const r = Math.hypot(x, z), n = fbm(x * .05 + 4, z * .05 + 8, 4), up = smooth(EDGE - 2, EDGE + 34, r + (n - .5) * 12); return up * (10 + n * 13) + (fbm(x * .11, z * .11, 4) - .5) * lerp(.34, 3.2, up) - lava(x, z) * .5 * (1 - up) - .1; }
// the ruined walls (x, z, width, height, angle, arch) and the pillars (x, z, height, size, angle, lean) of the field
export const WALLS = [[-14, 44, 9, 5, .5, 2.6], [16, 46, 8, 4.4, -.6], [28, 40, 7, 3.6, .5], [-34, 40, 8, 4.8, -.3, 2.4], [44, 2, 9, 5.4, 1.4, 2.8], [20, -14, 8, 4.4, .9], [-40, 4, 9, 5, 1.8, 2.6], [-24, -46, 8, 4.8, .7], [30, -48, 9, 5.2, -.5, 2.6], [56, -30, 8, 4.6, 1.1], [-58, -18, 8, 4.6, 1.2], [-16, -14, 6, 3.4, -.4]];
export const PILLARS = [[14, 30, 7.5], [19, 26, 2.4], [24, 22, 5.8, 1, 0, .05], [-28, -8, 7.5], [-32, -14, 2.6], [-36, -19, 6], [50, 22, 7], [54, 15, 2.6], [-52, 22, 6.6], [-54, 30, 2.2], [12, -30, 2.6], [-13, -31, 6.8], [36, 54, 2.8], [-26, 58, 6.4]];
const circ = (S, x, z, r) => S.push({ x, z, r }), obb = (S, x, z, w, d, a = 0) => S.push({ x, z, w, d, a });
// fire is not walkable: a row of circles along each crack
export function fireSolids(S = []) { for (const [a, b, c, d, e, f, w] of RIFTS) for (const [x0, z0, x1, z1] of [[a, b, c, d], [c, d, e, f]]) { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 1.2); for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n), z = lerp(z0, z1, i / n); let bx = x, bz = z, best = 0; for (let k = 0; k < 24; k++) { const px = x + (k % 5 - 2) * .9, pz = z + (Math.floor(k / 5) - 2) * .9, v = lava(px, pz); if (v > best) { best = v; bx = px; bz = pz; } } if (best > .85 && w > 1) circ(S, bx, bz, w * .62); } } return S; }
export function wallSolids(S = []) { for (const [x, z, w, , a, hole] of WALLS) if (hole) { const q = (w - hole) / 2, o = (hole + q) / 2; for (const s of [-1, 1]) obb(S, x + cos(a) * o * s, z - sin(a) * o * s, q, 1.2, a); } else obb(S, x, z, w, 1.2, a); return S; }
export function pillarSolids(S = []) { for (const [x, z, , s = 1] of PILLARS) circ(S, x, z, .95 * s); return S; }
// everything the server knows blocks the way (the browser adds its loose rocks and trees on top)
export const solids = () => pillarSolids(wallSolids(fireSolids()));
// where the packs live: spread out, off the road mouth, away from fire
export function layCamps(touch = false, R = rng(90211)) {
  const camps = [], free = (x, z, r) => Math.hypot(x, z) < EDGE - r - 1 && Math.hypot(x - GATE.x, z - GATE.z) > 19 && Math.hypot(x - THRONE.x, z - THRONE.z) > 21 && lava(x, z) < .3 && camps.every(c => Math.hypot(c.x - x, c.z - z) > 11.5), MIX = touch ? [{ scuttler: 14, hound: 3 }, { husk: 12, scuttler: 6 }, { hound: 11 }, { husk: 11, brute: 1 }] : [{ scuttler: 24, hound: 5 }, { husk: 18, scuttler: 10 }, { hound: 16, scuttler: 6 }, { husk: 16, hound: 4, brute: 2 }];
  camps.push({ x: THRONE.x, z: THRONE.z, r: 9.5, mix: touch ? { boss: 1, brute: 2, husk: 8 } : { boss: 1, brute: 4, husk: 16 }, refill: 40, boss: true }); for (const [x, z] of [[-6, 38], [8, 22], [-4, 2]]) camps.push({ x, z, r: 6.5, mix: MIX[camps.length % 2] }); for (let i = 0; i < 3000 && camps.length < 24; i++) { const a = R() * 6.283, r = Math.sqrt(R()) * (EDGE - 8), x = sin(a) * r, z = cos(a) * r; if (free(x, z, 7)) camps.push({ x, z, r: 7, mix: MIX[camps.length % 4] }); }
  return camps;
}
