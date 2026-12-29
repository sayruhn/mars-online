// Pure curves for how a body moves through a strike. No three.js here, so the tests can run in Node.
const s = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// How far (in metres, forward) the body has stepped at fraction u of a move whose blow lands at fraction hit.
// It draws back a tenth of a metre while winding up, snaps forward to the full step just after the blow and settles back to rest by the end.
export const lunge = (u, hit, step = 1) => {
  if (!step || u <= 0 || u >= 1) return 0;
  const a = hit - .04, b = hit + .10;
  if (u < a) return -.1 * s(0, a, u) * step;
  if (u < b) return (-.1 + .55 * s(a, b, u)) * step;
  return .45 * (1 - s(b, 1, u)) * step;
};
