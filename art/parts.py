# Armor pieces that fit any body. Every hero passes its own colours, cuts and thickness.
from lib import *
g_ = lambda x, s: math.exp(-(x / s) ** 2)
ar = np.array
knife = lambda w, k=.75: (lambda v: w * (1 - v) ** k * (.62 + .75 * math.sin(min(1, v * 2.2) * PI / 2)))
petal = lambda w, t=.55: (lambda v: w * (.55 + .45 * math.sin(min(1, v / t) * PI / 2)) * (1 - sst(t, 1, v) * .999) + .0005)
def hand_frame(b, s):
    J = b.J; d = nrm(J[f'm1.{s}'] - J[f'hand.{s}']); g = J[f'i1.{s}'] - J[f'p1.{s}']; g = nrm(g - d * (g @ d)); n = np.cross(d, g); c = J[f'hand.{s}'] * .28 + J[f'm1.{s}'] * .72; m = J[f'm2.{s}'] - J[f'm1.{s}']; palm = n if n @ m > 0 else -n
    return np.stack([d, g, n], 1), c + palm * .042
def place(gm, M, C): return dict(gm, P=gm['P'] @ M.T + C, n=gm['n'] @ M.T)
class Kit:
    """c: main, dark, gold, bright (steel) colours. o: tiles for long plates, small plates, chest."""
    def __init__(s, b, m, main, dark, gold, bright, trim=.006, glow=.3, long=2, small=7, claw=3):
        s.b, s.m, s.main, s.dark, s.gold, s.bright, s.trim, s.glow, s.long, s.small, s.claw = b, m, main, dark, gold, bright, trim, glow, long, small, claw; s.T = b.tree(*TORSO); s.h0 = b.J['hips'][1]; s.A, s.B = ar([0, s.h0, -.012]), ar([0, s.h0 + .6, -.012]); s.y = lambda h: (h - s.h0) / .6
    def hit(s, h, a, out, tree=None):
        d = ar([math.sin(a), 0, math.cos(a)]); c = ar([0, h, -.012]); r = (tree or s.T).ray_cast(Vector(c + d * .6), Vector(-d), .6); return c + d * ((.6 - r[3] if r[0] is not None else .14) + out)
    def ring(s, h0, h1, off, col, bone, front=(0, 0, 1), th='all', nu=64, nv=6, soft=8, **k): s.m.add(wrap(s.T, s.A, s.B, front, th, (lambda a: s.y(h0(a))) if callable(h0) else s.y(h0), (lambda a: s.y(h1(a))) if callable(h1) else s.y(h1), off, nu, nv, soft), k.pop('mat', 'enamel'), col, bone, trim=k.pop('trim', s.trim), **k)
    def curl(s, c, pts, w, z=1.25, bone='sp3', mat='gold', col=None, thick=.008, **k):
        """Gold scroll on the chest or belt, both sides."""
        for q in (1, -1): s.m.add(leaf([ar([q * x, c[1] + yy, c[2] - .004 - z * x * x - .10 * max(0, yy)]) for x, yy in pts], knife(w, .6), (q * .35, .1, 1), 12, 3, thick=thick), mat, col or s.gold, bone, **k)
    def hand(s, col, claw=None):
        J, b, m = s.b.J, s.b, s.m; M, C = hand_frame(b, 'L'); ha = J['hand.L']; bk = nrm(-(C - (ha * .28 + J['m1.L'] * .72))); m.both(wrap(b.tree('hand.L'), ha, J['m1.L'], bk, (-1.2, 1.2), .0, lambda a: 1.0 + .16 * g_(a, .5), lambda u, v, a: .007 + .006 * (1 - v), 14, 5, 2), 'enamel', col, 'hand.L', trim=s.trim * .8, orn=s.small)
        for f in 'timrp':
            for k in '123':
                p = J[f'{f}{k}.L']; e = J[f'{f}{int(k)+1}.L'] if k != '3' else p + (p - J[f'{f}2.L']) * 1.15; tip = k == '3' and claw; m.both(leaf([p - (e - p) * .2 + bk * .007, (p + e) / 2 + bk * .014, e + bk * .006], (lambda v: .0095) if not tip else knife(.012, .7), bk, 5, 1, thick=.004), 'gold' if tip else 'enamel', claw if tip else col, f'{f}{k}.L')
        return bk
    def arm(s, c1, c2, rings=3, flare=.026, off=.010):
        J, b, m = s.b.J, s.b, s.m; a_, fo, ha = J['arm.L'], J['fore.L'], J['hand.L']
        for k in range(rings): t0 = .42 + k * .15; m.both(wrap(b.tree('arm.L'), a_, fo, (1, .55, -.1), 'all', t0, lambda a, t0=t0: t0 + .20 + .08 * g_(a, .4), lambda u, v, a: off + .010 * v, 28, 4, 3), 'enamel', c2 if k == 1 else c1, 'arm.L', trim=s.trim, orn=s.small)
        th = math.atan2(.75, -.65); m.both(orb(b.tree('arm.L', 'fore.L'), fo, (th - 1.25, th + 1.25), -.85, .85, lambda u, v, a, e: off + .004 + .014 * np.cos((u - .5) * PI) * np.cos((v - .5) * PI), 16, 10, 3), 'enamel', c1, {'arm.L': .5, 'fore.L': .5}, trim=s.trim, orn=s.claw)
        o = nrm(ar([1, .7, .1]) - nrm(ha - fo) * (ar([1, .7, .1]) @ nrm(ha - fo))); m.both(wrap(b.tree('fore.L'), fo, ha, (1, .7, .1), 'all', lambda a: .22 - .20 * g_(a, .5), .97, lambda u, v, a: off + flare * (1 - v) ** 3 + .008 * np.exp(-((v - .95) / .07) ** 2) + .010 * np.exp(-(np.abs(a) / .12)), 36, 16, 4), 'enamel', c1, 'fore.L', trim=s.trim, orn=s.long, glow=s.glow)
        return fo, ha - fo, o
    def leg(s, c1, c2, sole, off=.011, high=.30, thigh=True, toe='gold', heel=0.):
        J, b, m = s.b.J, s.b, s.m; hp, kn, an, to = J['thigh.L'], J['shin.L'], J['foot.L'], J['toe.L']; TH, SH, KT = b.tree('thigh.L'), b.tree('shin.L', 'foot.L'), b.tree('thigh.L', 'shin.L'); KN = {'thigh.L': .45, 'shin.L': .55}; low = b.V[:, 1].min()
        if thigh: m.both(wrap(TH, hp, kn, (.35, 0, 1), 'all', lambda a: high - .07 * g_(a, .5), lambda a: .90 - .04 * g_(a, .5), lambda u, v, a: off + .010 * np.sin(PI * v) + .010 * np.exp(-(np.abs(a) / .12)), 44, 16, 4), 'enamel', c1, 'thigh.L', trim=s.trim, orn=s.long, glow=s.glow)
        for k, (e0, e1, of, col) in enumerate([(-.30, 1.10, off + .005, c2), (-.90, .50, off + .016, c1)]): m.both(orb(KT, kn, (-1.40, 1.50), e0, lambda a, e1=e1: e1 + .35 * g_(a - .05, .3), lambda u, v, a, e, of=of: of + .018 * np.exp(-(np.abs(a - .05) / .30)) * np.cos((v - .5) * PI), 24, 10, 3), 'enamel', col, KN, trim=s.trim, orn=s.claw if k else s.small)
        m.both(wrap(SH, kn, an, (.12, 0, 1), 'all', lambda a: .20 - .16 * g_(a, .4), .95, lambda u, v, a: off + .018 * (1 - v) ** 4 + .014 * np.exp(-(np.abs(a) / .12)) + .008 * np.exp(-((v - 1) / .1) ** 2), 44, 22, 4), 'enamel', c1, 'shin.L', trim=s.trim, orn=s.long, glow=s.glow)
        FT = b.tree('foot.L', 'toe.L'); fa, fb = an + [0, -.015, -.045], ar([to[0] + .003, low + .028, to[2] + .070]); FW = lambda p: {'foot.L': 1 - float(sst(.10, .17, p[2])), 'toe.L': float(sst(.10, .17, p[2]))}
        m.both(orb(b.tree('foot.L', 'toe.L', 'shin.L'), fa * .55 + fb * .45 + [0, .004, 0], 'all', -PI / 2, PI / 2, .008, 24, 14, 3, lip=False), 'leather', sole, FW)
        for k, (t0, t1) in enumerate([(.02, .34), (.24, .56), (.44, .76), (.64, 1.02)]): m.both(wrap(FT, fa, fb, (0, 1, .1), (-1.7, 1.7), t0, lambda a, t1=t1: t1 + .10 * g_(a, .35), lambda u, v, a: off + .009 * v + .010 * np.exp(-(np.abs(a) / .2)), 20, 4, 3), 'gold' if k == 3 and toe == 'gold' else 'enamel', s.gold if k == 3 and toe == 'gold' else c1 if k % 2 else c2, FW, trim=0 if k == 3 and toe == 'gold' else s.trim, orn=s.small)
        return hp, kn, an, fa, fb
    def panel(s, a, h, l, w, col, bone, out=.03, flare=.09, mat='cloth', orn=5, n=18, m=4, camber=.12, tip=.80, trim=None, thick=.003, glow=0., sway=0.):
        """A hanging cloth or plate at angle a round the hips."""
        d = ar([math.sin(a), 0, math.cos(a)]); p = s.hit(h, a, out); t = ar([math.cos(a), 0, -math.sin(a)]) * sway; f = lambda v: w * (1 + .25 * v) * (1 - sst(tip, 1, v) * .999)
        return leaf([p, p + d * flare * .7 + [0, -l * .5, 0] + t * .4, p + d * flare + [0, -l, 0] + t], f, d, n, m, camber=camber, thick=thick), mat, col, bone, dict(trim=s.trim * 1.2 if trim is None else trim, orn=orn, glow=glow)
def skirt(hip, knee=.45, legs=.82):
    """Weights for hanging things: hips on top, the nearer leg below."""
    def f(p):
        k = float(sst(hip, hip - .55, p[1])) * legs; s = float(sst(-.10, .10, p[0])); lo = float(sst(hip - .40, hip - .75, p[1])) * knee
        return {'hips': 1 - k, 'thigh.L': k * s * (1 - lo), 'thigh.R': k * (1 - s) * (1 - lo), 'shin.L': k * s * lo, 'shin.R': k * (1 - s) * lo}
    return f
