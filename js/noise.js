// Pure numbers shared by the browser and the server: a seeded random, easing and the value and cell noise the land is drawn with.
import { rng } from './rng.js'; export { rng };
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const lerp = (a, b, t) => a + (b - a) * t;

// ---------- noise ----------
const LAT = (() => { const r = rng(77), a = new Float32Array(65536); for (let i = 0; i < a.length; i++) a[i] = r(); return a; })();
export const lat = (x, y, s) => LAT[(Math.imul(x, 374761) + Math.imul(y, 668265) + s * 9176) & 65535];
export function vnoise(x, y, per, s) {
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
export function worley(x, y, per, s) {
  const xi = Math.floor(x), yi = Math.floor(y); let f1 = 9, f2 = 9, id = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const cx = ((xi + i) % per + per) % per, cy = ((yi + j) % per + per) % per;
    const dx = xi + i + lat(cx, cy, s) - x, dy = yi + j + lat(cx, cy, s + 5) - y, d = Math.hypot(dx, dy);
    if (d < f1) { f2 = f1; f1 = d; id = lat(cx, cy, s + 9); } else if (d < f2) f2 = d;
  }
  return [f1, f2, id];
}
