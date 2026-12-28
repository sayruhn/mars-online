# Sculpts the armor reliefs as height maps, then stores normals, crevices and gold as grey pictures. Also packs photo surfaces and reflections.
import bpy, os, math, numpy as np
H_ = os.path.dirname(os.path.abspath(__file__)); O = H_ + '/../models/tex/'; W, HH = 512, 1024
X, Y = np.meshgrid((np.arange(W) + .5) / W, (np.arange(HH) + .5) / W)  # x 0 centre .. 1 edge, y 0 .. 2 along the plate
def smooth(a, b, x): x = np.clip((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x)
def blurf(a, s):
    fy = np.fft.fftfreq(a.shape[0] * 2)[:, None]; fx = np.fft.rfftfreq(a.shape[1] * 2)[None]; p = np.pad(a, ((0, a.shape[0]), (0, a.shape[1])), 'symmetric'); return np.fft.irfft2(np.fft.rfft2(p) * np.exp(-2 * (math.pi * s) ** 2 * (fx ** 2 + fy ** 2)), p.shape)[:a.shape[0], :a.shape[1]]
def spline(p, n=26):
    p = np.asarray(p, float); p = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]]); m = len(p) - 3; o = []
    for i in range(n + 1): x = i / n * m; k = min(int(x), m - 1); t = x - k; a, b, c, d = p[k:k + 4]; o.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(o)
class Tile:
    def __init__(s, seed=1): s.h = np.zeros((HH, W)); s.g = np.zeros((HH, W)); s.r = np.random.default_rng(seed)
    def blade(s, pts, w, lift=1., bev=.05, gold=0, rim=.018, base=.35, ridge=.0, one=0.):
        """One forged blade laid over what is there. w: half width at the root, or function(t). gold: 0 none, 1 rim, 2 all. one: shifts the crest to a side, for a knife shape."""
        P = spline(pts); wf = w if callable(w) else (lambda t: w * (1 - t) ** .75 * (.55 + .45 * np.minimum(1, t * 5)) + .001); r = float(max(wf(np.linspace(0, 1, 9)))) + .02; x0, x1 = P[:, 0].min() - r, P[:, 0].max() + r; y0, y1 = P[:, 1].min() - r, P[:, 1].max() + r; a, b, c, d = max(0, int(x0 * W)), min(W, int(x1 * W) + 1), max(0, int(y0 * W)), min(HH, int(y1 * W) + 1)
        if a >= b or c >= d: return s
        x, y = X[c:d, a:b], Y[c:d, a:b]; D = np.full(x.shape, -9.); T = np.zeros(x.shape); S = np.zeros(x.shape); n = len(P) - 1
        for i in range(n):
            u = P[i + 1] - P[i]; l = u @ u + 1e-12; k = np.clip(((x - P[i, 0]) * u[0] + (y - P[i, 1]) * u[1]) / l, 0, 1); dx, dy = x - P[i, 0] - k * u[0], y - P[i, 1] - k * u[1]; q = np.hypot(dx, dy); t = (i + k) / n; m = wf(t) - q; o = m > D; D = np.where(o, m, D); T = np.where(o, t, T); S = np.where(o, np.sign(u[0] * dy - u[1] * dx) * q / (wf(t) + 1e-6), S)
        ins = D > 0; prof = np.clip(D / bev, 0, 1) ** .7; ww = np.maximum(wf(T), 1e-4); tent = 1 - np.clip(np.abs(S - one) / (1 + abs(one)), 0, 1); z = lift * (base + (1 - base) * T) * (prof * (1 - ridge) + tent * ridge * np.minimum(1, ww / .05)); Hh = s.h[c:d, a:b]; G = s.g[c:d, a:b]
        if gold == 1: rm = smooth(rim * 1.15, rim * .85, D); z = z + lift * .22 * rm - lift * .16 * np.exp(-((D - rim * 1.45) / (rim * .3)) ** 2)
        Hh[ins] = z[ins]; G[ins] = (0 if gold == 0 else rm if gold == 1 else np.ones_like(z))[ins] if gold else 0; return s
    def groove(s, pts, w=.006, d=.35):
        P = spline(pts); D = np.full(X.shape, 9.)
        for i in range(len(P) - 1): u = P[i + 1] - P[i]; k = np.clip(((X - P[i, 0]) * u[0] + (Y - P[i, 1]) * u[1]) / (u @ u + 1e-12), 0, 1); D = np.minimum(D, np.hypot(X - P[i, 0] - k * u[0], Y - P[i, 1] - k * u[1]))
        s.h -= d * np.exp(-(D / w) ** 2); return s
    def out(s, k=26., wear=.02):
        n = sum(blurf(s.r.normal(size=s.h.shape), q) * q for q in (1.2, 4, 14)); h = blurf(s.h, .9) + n * wear; gy, gx = np.gradient(h); f = k * 1.; nx, ny = -gx * f, -gy * f; l = np.sqrt(nx * nx + ny * ny + 1); cav = .5 + 1.5 * (h - blurf(h, 7)) + 1.1 * (h - blurf(h, 26)); return nx / l * .5 + .5, ny / l * .5 + .5, np.clip(cav, 0, 1), np.clip(blurf(s.g, .8), 0, 1)
B = {}
# 1 chest: ribs of blades sweeping up and out, a crest of gold feathers in the middle
t = Tile(1)
for k in range(9): y = -.10 + k * .20; t.blade([(-.05, y), (.35, y + .06), (.75, y + .26), (1.08, y + .62)], lambda q: .115 * (1 - q * .55), 1, .06, 0, ridge=.55, one=-.45)
for k in range(5): y = .30 + k * .24; t.blade([(1.05, y + .10), (.72, y + .02), (.42, y + .10), (.22, y + .30)], .075, 1.25, .035, 1, .014, ridge=.5, one=.3)
for k in range(6): a = .15 + k * .26; t.blade([(0, 1.02 - k * .03), (.16 * math.sin(a) + .04, 1.02 + .20 * math.cos(a)), (.40 * math.sin(a), 1.05 + .55 * math.cos(a) - .10 * a)], .040, 1.7, .03, 2, ridge=.7)
t.blade([(0, .35), (0, .75), (0, 1.12)], lambda q: .05 * np.sin(np.pi * np.clip(q, .02, .98)) ** .8, 1.9, .04, 2, ridge=.8); B[1] = t
# 2 long plates of arms and legs: nested spear heads
t = Tile(2)
for k in range(8): y = -.35 + k * .30; t.blade([(1.12, y - .12), (.80, y + .10), (.38, y + .36), (-.02, y + .78)], lambda q: .15 * (1 - q * .5), 1, .05, 1 if k % 2 else 0, .015, ridge=.5, one=.4)
t.blade([(0, -.1), (0, 1), (0, 2.1)], lambda q: .060 + .03 * np.sin(q * 9.4) ** 2, 1.35, .05, 0, ridge=.9)
for k in range(4): y = .15 + k * .48; t.blade([(.02, y), (.12, y + .16), (.10, y + .40)], .035, 1.75, .025, 2, ridge=.7)
B[2] = t
# 3 shoulders: claws running to the outer rim
t = Tile(3)
for k in range(3):
    for j in range(5): a = 1.05 - j * .25 + (k % 2) * .1; t.blade([(a * .85, .05 + k * .42), (a * 1.0, .40 + k * .42), (a * .96 - .03, .92 + k * .44)], .125, 1 + k * .12, .05, 1 if (j + k) % 2 == 0 else 0, .015, ridge=.6, one=.35)
t.blade([(0, 0), (0, .9), (0, 1.95)], lambda q: .10 * (1 - q) ** .6 + .004, 1.6, .05, 1, .016, ridge=.8)
for s_ in (.9, 1.25): t.blade([(.03, s_ - .3), (.20, s_ - .05), (.24, s_ + .30)], .035, 1.8, .025, 2, ridge=.7)
B[3] = t
# 4 dragon scales
t = Tile(4)
for j in range(17, -2, -1):
    for i in range(-1, 6): cx = (i + (j % 2) * .5) * .22; y = j * .125; t.blade([(cx, y + .19), (cx, y + .08), (cx, y - .04)], lambda q: .118 * np.sqrt(np.clip(1 - q ** 2.4, 0, 1)) + .001, 1, .04, 0, base=.25, ridge=.6)
B[4] = t
# 5 woven gold on cloth: border, vine, small stars
t = Tile(5)
for e in (.90, .80): t.blade([(e, -.05), (e, 1), (e, 2.05)], .010 if False else (lambda q: .009 + 0 * q), .5, .008, 2)
for e in (.10, .16): t.blade([(-.05, e), (.4, e), (.88, e)], (lambda q: .008 + 0 * q), .5, .008, 2)
for k in range(11): y = .28 + k * .17; t.blade([(.85, y - .06), (.845 + .03 * (-1) ** k, y), (.85, y + .06)], .018, .5, .012, 2)
for k in range(5):
    y = .45 + k * .34
    for a, l in ((.3, .22), (.75, .28), (1.25, .24), (1.9, .18)): t.blade([(.0, y), (math.sin(a) * l * .6, y + math.cos(a) * l * .4), (math.sin(a) * l, y + math.cos(a) * l + .05)], .017, .6, .012, 2)
    t.blade([(.62, y - .12), (.45, y), (.62, y + .14)], .014, .5, .01, 2); t.blade([(.62, y + .14), (.50, y + .22), (.40, y + .16)], .012, .5, .01, 2)
B[5] = t
# 6 pointed leaves: a spine with barbs, a thin inner line of gold
t = Tile(6)
for k in range(9): y = -.15 + k * .23; t.blade([(-.02, y), (.35, y + .13), (.72, y + .36), (.96, y + .72)], .095, 1, .045, 0, ridge=.6, one=-.4)
t.blade([(0, -.1), (0, .9), (0, 2.02)], lambda q: .075 * (1 - q) ** .5 + .006, 1.6, .04, 1, .016, ridge=.9)
for k in range(3): y = .2 + k * .4; t.blade([(.04, y), (.24, y + .10), (.34, y + .36)], .036, 1.8, .025, 2, ridge=.7)
B[6] = t
# 7 plain forged plate with a few panel lines
t = Tile(7); t.blade([(.5, -.2), (.5, 1), (.5, 2.2)], lambda q: .9 + 0 * q, .4, .3); t.groove([(-.1, .5), (.5, .62), (1.1, 1.0)]); t.groove([(-.1, 1.45), (.5, 1.5), (1.1, 1.75)]); t.groove([(.62, -.1), (.55, .6), (.7, 2.1)]); B[7] = t
# 8 crystal sword: broken facets
t = Tile(8); r = np.random.default_rng(9); pts = r.random((90, 2)) * [1.1, 2.1]; g = r.normal(size=(90, 2)); d = np.stack([np.hypot(X - p[0], (Y - p[1]) * .6) for p in pts]); i = d.argmin(0); s2 = np.sort(d, 0); t.h = (X - pts[i, 0]) * g[i, 0] * 1.6 + (Y - pts[i, 1]) * g[i, 1] * 1.0 + g[i, 0] * .12; t.h += .25 * smooth(.0, .012, s2[1] - s2[0]) + .7 * np.abs(X - .28); t.g = np.exp(-((s2[1] - s2[0]) / .012) ** 2); B[8] = t
maps = [np.zeros((HH * 2, W * 4)) + v for v in (.5, .5, .5, 0)]
for k, t in B.items():
    q = t.out(wear=.05 if k != 8 else .01); r0, c0 = ((k - 1) // 4) * HH, ((k - 1) % 4) * W
    for m, a in zip(maps, q): m[r0:r0 + HH, c0:c0 + W] = a
def save(a, name, q, ext='WEBP'):
    h, w = a.shape[:2]; px = np.ones((h, w, 4), np.float32); px[..., :3] = a[..., None] if a.ndim == 2 else a; i = bpy.data.images.new(name, w, h, alpha=False); i.colorspace_settings.name = 'Non-Color'; i.pixels.foreach_set(px.ravel()); i.file_format = ext; i.save(filepath=O + name + ('.webp' if ext == 'WEBP' else '.png'), quality=q); print(name, w, h, os.path.getsize(O + name + '.webp') // 1024, 'KB')
save(np.vstack([maps[0], maps[1]]), 'relief-n', 90); save(np.vstack([maps[2], maps[3]]), 'relief-m', 80)
# photo surfaces: scratched metal, leather, cloth. Grey: normal x, normal y, roughness
def load(p, size):
    i = bpy.data.images.load(p); i.colorspace_settings.name = 'Non-Color'; i.scale(size, size); a = np.zeros(size * size * 4, np.float32); i.pixels.foreach_get(a); return a.reshape(size, size, 4)
P = H_ + '/src/ph/'; n = [load(P + f, 512) for f in ('metal_plate-n.jpg', 'leather_red_02-n.jpg', 'denim_fabric-n.jpg')]; ro = [load(P + f, 512)[..., 0] for f in ('metal_plate-r.jpg', 'leather_red_02-r.jpg', 'denim_fabric-r.jpg')]
nz = lambda a: np.clip((a - a.mean()) / (a.std() * 5) + .5, 0, 1)
save(np.vstack([np.hstack([a[..., 0], a[..., 1], nz(b)]) for a, b in zip(n, ro)]), 'photo', 84)
# reflections from a real room, stored as RGBE bytes
for name in ('studio_small_08',):
    i = bpy.data.images.load(P + name + '.hdr'); i.scale(512, 256); a = np.zeros(512 * 256 * 4, np.float32); i.pixels.foreach_get(a); a = a.reshape(256, 512, 4)[..., :3]; print(name, 'mean %.2f max %.1f' % (a.mean(), a.max())); a = a / a.mean() * .5; m = np.maximum(a.max(-1), 1e-6); e = np.ceil(np.log2(m)); q = np.clip(a / (2. ** e)[..., None] * 255, 0, 255); np.concatenate([q, np.clip(e + 128, 0, 255)[..., None]], -1).astype(np.uint8).tofile(O + name + '.rgbe'); s = np.clip(a, 0, 4) ** .45; save(s / s.max(), 'prev-' + name, 80)
