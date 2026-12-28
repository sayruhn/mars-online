// A farming map as pure numbers: where the cracks run, where the road goes, how high the ground is, what blocks the way and where the packs live.
// The browser draws it from this, the server runs the monsters on it. No three.js here, so it loads in Node.
import { fbm, smooth, clamp, lerp, rng } from './noise.js';
const sin = Math.sin, cos = Math.cos;
const near2 = (x, z, a, b, c, d) => { const u = c - a, v = d - b, t = clamp(((x - a) * u + (z - b) * v) / (u * u + v * v)); return Math.hypot(x - a - u * t, z - b - v * t); };
const circ = (S, x, z, r) => S.push({ x, z, r }), obb = (S, x, z, w, d, a = 0) => S.push({ x, z, w, d, a });

// edge: radius of the walkable ground. gate: where the hero comes in. throne: the boss. rifts: cracks (x0 z0 x1 z1 x2 z2 width). road: points from the gate to the throne.
// walls: (x, z, width, height, angle, arch). pillars: (x, z, height, size, angle, lean). seed: the camp layout. hill, relief, dune: the shape of the ground. camps0: the first camps by the road. mix: the packs, boss: the court.
export function makeLand({ id, edge, gate, throne, rifts, road: ROAD, walls, pillars, seed, hill = [4, 8], relief = 1, dune = 0, camps0, mix, boss, graves = [40, 34], spires = false }) {
  const EDGE = edge, GATE = gate, THRONE = throne, RIFTS = rifts, WALLS = walls, PILLARS = pillars;
  const lava = (x, z) => { const j = (fbm(x * .22 + 3, z * .22, 3) - .5) * 5; let k = 0; for (const [a, b, c, d, e, f, w] of RIFTS) k = Math.max(k, 1 - smooth(w * .55, w * 1.9, Math.min(near2(x + j, z - j, a, b, c, d), near2(x + j, z - j, c, d, e, f)))); return k; };
  const road = (x, z) => { let d = 99; for (let i = 0; i < ROAD.length - 1; i++) d = Math.min(d, near2(x, z, ...ROAD[i], ...ROAD[i + 1])); return Math.max(1 - smooth(2.6, 5.2, d + (fbm(x * .3, z * .3, 3) - .5) * 3.4), 1 - smooth(9, 13, Math.hypot(x - THRONE.x, z - THRONE.z) + (fbm(x * .3, z * .3, 3) - .5) * 4)); };
  function height(x, z) { const r = Math.hypot(x, z), n = fbm(x * .05 + hill[0], z * .05 + hill[1], 4), up = smooth(EDGE - 2, EDGE + 34, r + (n - .5) * 12); return up * (10 + n * 13) + (fbm(x * .11, z * .11, 4) - .5) * lerp(.34, 3.2, up) * relief + (dune ? (fbm(x * .03 + hill[1], z * .03 + hill[0], 3) - .5) * dune * (1 - up) : 0) - lava(x, z) * .5 * (1 - up) - .1; }
  // fire is not walkable: a row of circles along each crack
  function fireSolids(S = []) { for (const [a, b, c, d, e, f, w] of RIFTS) for (const [x0, z0, x1, z1] of [[a, b, c, d], [c, d, e, f]]) { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 1.2); for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n), z = lerp(z0, z1, i / n); let bx = x, bz = z, best = 0; for (let k = 0; k < 24; k++) { const px = x + (k % 5 - 2) * .9, pz = z + (Math.floor(k / 5) - 2) * .9, v = lava(px, pz); if (v > best) { best = v; bx = px; bz = pz; } } if (best > .85 && w > 1) circ(S, bx, bz, w * .62); } } return S; }
  function wallSolids(S = []) { for (const [x, z, w, , a, hole] of WALLS) if (hole) { const q = (w - hole) / 2, o = (hole + q) / 2; for (const s of [-1, 1]) obb(S, x + cos(a) * o * s, z - sin(a) * o * s, q, 1.2, a); } else obb(S, x, z, w, 1.2, a); return S; }
  function pillarSolids(S = []) { for (const [x, z, , s = 1] of PILLARS) circ(S, x, z, .95 * s); return S; }
  // the loose things that block the way: graves in rows by the old wall, dead trees, big rocks and (on a cold or starlit map) crystal spires. Seeded, so the browser draws them where the server blocks
  let SC = null;
  function scatter() {
    if (SC) return SC; const R = rng(seed + 7), S = pillarSolids(wallSolids(fireSolids())), out = { graves: [], trees: [], rocks: [], spires: [] }, near = (x, z, pad) => S.some(s => Math.hypot(s.x - x, s.z - z) < (s.r || 5) + pad), take = (o, x, z, r) => { o.x = x; o.z = z; S.push({ x, z, r }); return o; };
    if (spires) { for (let i = 0, n = 0; i < 600 && n < 34; i++) { const a = R() * 6.283, r = 12 + Math.sqrt(R()) * 62, x = sin(a) * r, z = cos(a) * r; if (road(x, z) > .05 || lava(x, z) > .05 || Math.hypot(x - THRONE.x, z - THRONE.z) < 19 || Math.hypot(x - GATE.x, z - GATE.z) < 12 || near(x, z, 3)) continue; n++; const s = .8 + R() * .9; out.spires.push(take({ h: 3.5 + R() * 4.5, s }, x, z, 1.15 * s)); } for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 + .3, x = THRONE.x + sin(a) * 21, z = THRONE.z + cos(a) * 21; if (road(x, z) > .05 || lava(x, z) > .05) continue; out.spires.push(take({ h: 5 + (i % 3) * 2, s: 1.1 }, x, z, 1.15 * 1.1)); } }
    for (let i = 0; i < 26; i++) { const x = graves[0] + (i % 6) * 3.1 + (R() - .5) * 1.2, z = graves[1] - Math.floor(i / 6) * 3.8 + (R() - .5) * 1.4, h = 1.1 + R() * .9; if (Math.hypot(x, z) > EDGE - 4 || lava(x, z) > .1) continue; out.graves.push(take({ h }, x, z, .4)); }
    for (let i = 0, n = 0; i < 400 && n < 46; i++) { const a = R() * 6.283, r = 14 + Math.sqrt(R()) * 66, x = sin(a) * r, z = cos(a) * r; if (road(x, z) > .05 || lava(x, z) > .02 || Math.hypot(x - THRONE.x, z - THRONE.z) < 19 || Math.hypot(x - GATE.x, z - GATE.z) < 10 || near(x, z, 2.5)) continue; n++; out.trees.push(take({ s: .85 + R() * .75, a: R() * 6 }, x, z, .4)); }
    for (let i = 0, k = 0; i < 700 && k < 70; i++) { const a = R() * 6.283, r = 10 + Math.sqrt(R()) * 64, x = sin(a) * r, z = cos(a) * r; if (road(x, z) > .1 || Math.hypot(x - THRONE.x, z - THRONE.z) < 17 || Math.hypot(x, z - GATE.z) < 9 || near(x, z, 2.4)) continue; k++; const s = .8 + R() * 1.3; out.rocks.push(take({ s }, x, z, s * .95)); }
    return SC = out;
  }
  function scatterSolids(S = []) { const o = scatter(); for (const p of o.spires) circ(S, p.x, p.z, 1.15 * p.s); for (const g of o.graves) circ(S, g.x, g.z, .4); for (const t of o.trees) circ(S, t.x, t.z, .4); for (const r of o.rocks) circ(S, r.x, r.z, r.s * .95); return S; }
  // everything the server knows blocks the way: fire rows, walls, pillars and the scatter (the browser adds only small cosmetic stones on top)
  const solids = () => scatterSolids(pillarSolids(wallSolids(fireSolids())));
  // where the packs live: spread out, off the road mouth, away from fire. On a phone every pack is lighter.
  function layCamps(touch = false, R = rng(seed)) {
    const lite = m => touch ? Object.fromEntries(Object.entries(m).map(([k, n]) => [k, Math.max(1, Math.round(n * .6))])) : m;
    const camps = [], free = (x, z, r) => Math.hypot(x, z) < EDGE - r - 1 && Math.hypot(x - GATE.x, z - GATE.z) > 19 && Math.hypot(x - THRONE.x, z - THRONE.z) > 21 && lava(x, z) < .3 && camps.every(c => Math.hypot(c.x - x, c.z - z) > 11.5);
    camps.push({ x: THRONE.x, z: THRONE.z, r: 9.5, mix: lite(boss), refill: 40, boss: true }); for (const [x, z] of camps0) camps.push({ x, z, r: 6.5, mix: lite(mix[camps.length % 2]) }); for (let i = 0; i < 3000 && camps.length < 24; i++) { const a = R() * 6.283, r = Math.sqrt(R()) * (EDGE - 8), x = sin(a) * r, z = cos(a) * r; if (free(x, z, 7)) camps.push({ x, z, r: 7, mix: lite(mix[camps.length % 4]) }); }
    return camps;
  }
  return { id, EDGE, GATE, THRONE, RIFTS, WALLS, PILLARS, lava, road, height, fireSolids, wallSolids, pillarSolids, scatter, scatterSolids, solids, layCamps };
}

// Rustbone Field: the burnt plain outside the north gate. Ruins of an older war, a giant's ribs, cracks of fire, the Rust King's court.
export const RUST = makeLand({ id: 'rust', edge: 76, gate: { x: 0, z: 66 }, throne: { x: 0, z: -56 },
  rifts: [[-38, 26, -22, 14, -24, -2, 1.5], [26, 30, 40, 16, 37, -4, 1.7], [-44, -26, -30, -34, -18, -30, 1.3], [24, -30, 40, -34, 52, -24, 1.4], [6, 8, 14, 0, 12, -14, .8]],
  road: [[0, 78], [0, 58], [-5, 44], [3, 28], [0, 10], [-4, -10], [2, -28], [0, -44]],
  walls: [[-14, 44, 9, 5, .5, 2.6], [16, 46, 8, 4.4, -.6], [28, 40, 7, 3.6, .5], [-34, 40, 8, 4.8, -.3, 2.4], [44, 2, 9, 5.4, 1.4, 2.8], [20, -14, 8, 4.4, .9], [-40, 4, 9, 5, 1.8, 2.6], [-24, -46, 8, 4.8, .7], [30, -48, 9, 5.2, -.5, 2.6], [56, -30, 8, 4.6, 1.1], [-58, -18, 8, 4.6, 1.2], [-16, -14, 6, 3.4, -.4]],
  pillars: [[14, 30, 7.5], [19, 26, 2.4], [24, 22, 5.8, 1, 0, .05], [-28, -8, 7.5], [-32, -14, 2.6], [-36, -19, 6], [50, 22, 7], [54, 15, 2.6], [-52, 22, 6.6], [-54, 30, 2.2], [12, -30, 2.6], [-13, -31, 6.8], [36, 54, 2.8], [-26, 58, 6.4]],
  seed: 90211, camps0: [[-6, 38], [8, 22], [-4, 2]],
  mix: [{ scuttler: 24, hound: 5 }, { husk: 18, scuttler: 10 }, { hound: 16, scuttler: 6 }, { husk: 16, hound: 4, brute: 2 }], boss: { boss: 1, brute: 4, husk: 16 } });

// Blackfang Glacier: the frozen shelf beyond the eastern ridge. Ice spires, cracks that breathe cold light, a bigger giant under the snow, the Frost Queen's court. Rolling ground, faster and heavier packs.
export const FROST = makeLand({ id: 'frost', edge: 80, gate: { x: 0, z: 70 }, throne: { x: -30, z: -48 },
  rifts: [[-50, 30, -34, 14, -40, -6, 1.5], [30, 36, 46, 20, 44, 0, 1.6], [-20, -20, -6, -34, 8, -30, 1.3], [40, -26, 54, -40, 62, -22, 1.4], [14, 12, 22, 2, 18, -12, .9], [-62, -8, -56, -24, -44, -36, 1.2]],
  road: [[0, 82], [0, 60], [6, 44], [-2, 28], [-10, 12], [-18, -6], [-26, -24], [-30, -40]],
  walls: [[18, 48, 8, 4.2, .4, 2.4], [-26, 44, 9, 5, -.5], [48, 10, 8, 4.6, 1.2, 2.6], [-48, 12, 9, 5.2, 1.6], [28, -10, 7, 3.8, .8], [-6, -56, 8, 4.6, .3, 2.6], [56, -34, 8, 4.4, 1], [-58, -40, 7, 4, .6], [10, 26, 6, 3.4, -.3]],
  pillars: [[20, 34, 8.2], [26, 28, 2.6], [-36, 26, 7], [-40, 20, 2.4], [52, 30, 6.4, 1, 0, .06], [-12, 6, 7.8], [-8, 0, 2.6], [38, -48, 6.8], [-50, 40, 6], [-54, 46, 2.2], [8, -36, 7.2], [60, 6, 2.8], [-66, -6, 6.2], [30, 56, 2.6]],
  seed: 71331, hill: [40, 17], relief: 1.5, dune: 2.4, graves: [46, -14], spires: true, camps0: [[4, 42], [-4, 24], [-14, 4]],
  mix: [{ hound: 22, scuttler: 8 }, { husk: 18, hound: 8 }, { scuttler: 20, brute: 2 }, { husk: 14, brute: 3, hound: 4 }], boss: { boss: 1, brute: 5, husk: 14, hound: 6 } });

// Starfall Chasm: the crater south of the city where a star fell long ago. Violet crystal grown from the star's dust, cracks that breathe its light, the Starfall Warlord's court. Steep broken ground, the heaviest packs, giants in every camp.
export const STAR = makeLand({ id: 'star', edge: 84, gate: { x: 0, z: 74 }, throne: { x: 28, z: -52 },
  rifts: [[-46, 36, -30, 18, -36, -4, 1.6], [34, 40, 50, 24, 48, 4, 1.7], [-26, -24, -10, -38, 4, -32, 1.4], [-60, 0, -52, -20, -40, -38, 1.3], [12, 16, 20, 4, 14, -10, 1.0], [50, -6, 62, -18, 58, -36, 1.5], [-6, 52, 8, 44, 6, 32, .9]],
  road: [[0, 86], [0, 62], [-6, 46], [2, 30], [10, 14], [14, -4], [20, -22], [26, -40]],
  walls: [[-20, 50, 9, 5, .4, 2.6], [22, 52, 8, 4.4, -.5], [-44, 24, 8, 4.6, 1.5, 2.4], [40, 14, 9, 5.2, 1.1], [-12, 6, 7, 3.8, -.3], [52, -40, 8, 4.6, .7, 2.6], [-28, -50, 8, 4.4, .9], [-60, -22, 7, 4, 1.3], [8, -46, 6, 3.4, -.6], [30, 30, 7, 3.8, .2]],
  pillars: [[-16, 34, 8.4], [-22, 28, 2.6], [30, 24, 7.2], [34, 18, 2.4], [-40, 8, 6.6, 1, 0, .07], [6, -2, 8], [2, -8, 2.6], [-14, -36, 7], [48, 40, 6.2], [54, 46, 2.2], [40, -24, 7.4], [-62, 14, 2.8], [-50, -42, 6.4], [-30, 60, 2.6], [62, 8, 6.8]],
  seed: 55817, hill: [23, 61], relief: 1.8, dune: 3.2, graves: [52, 44], spires: true, camps0: [[-4, 46], [6, 28], [10, 8]],
  mix: [{ brute: 5, husk: 14, hound: 4 }, { hound: 20, brute: 3 }, { husk: 16, scuttler: 10, brute: 3 }, { brute: 6, hound: 10, husk: 8 }], boss: { boss: 1, brute: 8, husk: 12, hound: 8 } });

// Sunken Tomb of the Sand King: the eastern sand pit where the dunes swallowed a whole necropolis. Amber light through the dust, rows of buried sentinels, the widest field, the heaviest packs, the Sand King's court. Second-job heroes only.
export const TOMB = makeLand({ id: 'tomb', edge: 88, gate: { x: 0, z: 78 }, throne: { x: -26, z: -58 },
  rifts: [[-40, 36, -26, 22, -30, 4, 1.6], [30, 40, 46, 24, 42, 2, 1.8], [-50, -20, -36, -32, -20, -36, 1.4], [28, -22, 44, -30, 58, -18, 1.5], [4, 12, 14, 2, 10, -14, .9], [-66, 8, -58, -8, -62, -26, 1.2]],
  road: [[0, 90], [0, 64], [-6, 48], [4, 30], [-2, 12], [-8, -8], [-14, -26], [-20, -44]],
  walls: [[-18, 52, 9, 5, .4, 2.6], [20, 54, 8, 4.4, -.5], [-46, 26, 9, 5, 1.5, 2.4], [44, 16, 9, 5.2, 1.1], [-12, 8, 7, 3.8, -.3], [54, -42, 8, 4.6, .7, 2.6], [30, -52, 8, 4.4, .9], [-62, -24, 7, 4, 1.3], [8, -48, 6, 3.4, -.6], [32, 32, 7, 3.8, .2], [-30, -4, 8, 4.6, 1, 2.4], [60, 38, 7, 4, -.8]],
  pillars: [[-14, 36, 8.4], [-20, 30, 2.6], [32, 26, 7.2], [36, 20, 2.4], [-42, 10, 6.6, 1, 0, .07], [8, 0, 8], [4, -6, 2.6], [-16, -38, 7], [50, 42, 6.2], [56, 48, 2.2], [42, -26, 7.4], [-64, 16, 2.8], [-52, -44, 6.4], [-32, 62, 2.6], [64, 10, 6.8], [-46, -56, 2.4], [20, -36, 2.8]],
  seed: 77319, hill: [57, 29], relief: 1.4, dune: 4.2, graves: [48, 50], spires: true, camps0: [[-6, 50], [8, 32], [-2, 12]],
  mix: [{ husk: 18, brute: 6, hound: 6 }, { hound: 22, brute: 4 }, { husk: 20, scuttler: 8, brute: 4 }, { brute: 8, husk: 12, hound: 10 }], boss: { boss: 1, brute: 10, husk: 14, hound: 8 } });

export const LANDS = { rust: RUST, frost: FROST, star: STAR, tomb: TOMB };
// Rustbone Field by name, as the first version of the game exported it
export const { EDGE, GATE, THRONE, RIFTS, WALLS, PILLARS, lava, road, height, fireSolids, wallSolids, pillarSolids, scatter, solids, layCamps } = RUST;
