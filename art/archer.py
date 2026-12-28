# C. Zephyr: wind archer of the high gardens. Ivory and emerald leaf plate, winged tiara, long fair hair, great gold bow, wings of light.
from parts import *
import bodies
GREEN, PINE, IVORY, GOLD, SILVER, CLOTH, LIT, MAIL, BOW = '#0a7a36', '#0a4a26', '#b4ab90', '#ffc873', '#f2f4ea', '#0c5a2c', '#3dff8a', '#1d3a2a', '#d8b070'

def ears(b):
    """Pull the ears up and back into points."""
    V = b.V; J = b.J; h = [i for i in b.groups['body'] if NAMES[b.lab[i]] == 'head']; H = V[h]; side = np.abs(H[:, 0]); band = (H[:, 1] > J['head'][1] - .03) & (H[:, 1] < J['head'][1] + .07) & (H[:, 2] < J['head'][2] + .02); lim = np.sort(side[band])[-60]
    lo, hi = J['head'][1] - .01, J['head'][1] + .045
    for i in h:
        x, y_, z = V[i]; k = float(sst(lim - .006, lim + .004, abs(x))) * float(sst(lo, hi, y_)) if lo < y_ < hi + .03 and z < J['head'][2] + .03 else 0
        if k > 0: V[i] = V[i] + ar([math.copysign(.034, x), .040, -.052]) * k ** 1.3
    # larger eyes and a finer jaw, moved on every point so eyes and lashes follow
    hd = J['head']; ec = eye_at(b)
    for s_ in (1, -1):
        c = ec * [s_, 1, 1]; d = V - c; r = np.linalg.norm(d * [1, 1, .6], axis=1); k = np.exp(-(r / .026) ** 2) * .16; V += d * k[:, None] * [1, 1, .35]
    low = sst(ec[1] - .030, ec[1] - .105, V[:, 1]) * (V[:, 1] > J['neck'][1] + .02) * sst(hd[2] - .02, hd[2] + .05, V[:, 2]); V[:, 0] *= 1 - .13 * low
    b.trees = {}
def eye_at(b):
    P, *_ = b.fit(f'{SRC}/mh/eye.mhclo', f'{SRC}/mh/eye.obj'); L = P[P[:, 0] > 0]; return (L.min(0) + L.max(0)) / 2

def build():
    b = bodies.archer(); ears(b); J = b.J; m = Model(b); K = Kit(b, m, GREEN, PINE, GOLD, SILVER, trim=.0065, glow=.25, long=6, small=7, claw=6); H0, S, y, hit = K.h0, J['sp3'][1], K.y, K.hit; ny = J['neck'][1]
    m.J['paul.L'] = J['arm.L'] * 1.; m.J['paul.R'] = J['arm.R'] * 1.; CH = {'sp3': .8, 'sp2': .2}
    m.skin(lambda p, n: n in ('head', 'neck') and p[1] > ny - .035 or n in ('sp3', 'clav.L', 'clav.R') and p[1] > S + .085, tag='skin', sub=1)
    m.skin(lambda p, n: p[1] < S + .10 and n not in ('head', 'neck') and not (n.startswith('toe') or n.startswith('foot') and p[1] < .10) or n.startswith(('arm', 'fore', 'hand')) or n[0] in 'timrp' and n[1] in '123', MAIL, 'armor', 'mail', sub=0)
    m.item('../mh/eye', 'eye', 'head'); m.item('eyebrow001', 'brow', 'head'); m.item('eyelashes02', 'lash', 'head'); m.item('long01', 'hair', lambda p: {'head': float(sst(ny - .10, ny + .06, p[1])), 'sp3': 1 - float(sst(ny - .10, ny + .06, p[1]))})
    # cuirass: ivory under-plate up to the collar bones, emerald leaves folded over it
    K.ring(H0 + .05, lambda a: S + .095 - .085 * g_(abs(a) - PI / 2, .5) + .015 * g_(a, .5), .006, IVORY, {'sp3': .45, 'sp2': .55}, nv=20, orn=5, trim=.007, glow=.1)
    for k in range(4): h = H0 + .055 + k * .034; K.ring(lambda a: h - .040 * g_(a, .25) - .020 * g_(abs(a) - PI, .22), lambda a: h + .046 - .026 * g_(a, .28), lambda u, v, a, k=k: .009 + .005 * (1 - v) + .006 * np.exp(-(a / .10) ** 2), GREEN if k % 2 else IVORY, {'sp2': .15 + k * .12, 'sp1': .55 - k * .09, 'hips': .3 - k * .03}, nu=52, nv=3, orn=7, glow=.1)
    m.add(wrap(K.T, K.A, K.B, (0, 0, 1), (-1.30, 1.30), lambda a: y(S - .125 - .060 * g_(a, .30) + .050 * sst(.6, 1.3, abs(a))), lambda a: y(S + .060 - .070 * g_(a, .34) - .045 * sst(.7, 1.3, abs(a)) + .02 * g_(abs(a) - .75, .2)), lambda u, v, a: .015 + .006 * v + .008 * np.exp(-(np.abs(a) / .12)), 56, 22, 14), 'enamel', GREEN, CH, trim=.008, orn=1, glow=.3)
    m.add(wrap(K.T, K.A, K.B, (0, 0, -1), (-1.2, 1.2), lambda a: y(S - .13 - .05 * g_(a, .3)), lambda a: y(S + .095 - .05 * sst(.6, 1.2, abs(a))), lambda u, v, a: .015 + .008 * np.exp(-(np.abs(a) / .14)), 40, 16, 10), 'enamel', GREEN, CH, trim=.007, orn=6, glow=.2)
    c = hit(S + .010, 0, .026); m.add(gem(c, .019, h=.9, k=8), 'gem', LIT, 'sp3', glow=.8); m.add(lathe([(.032, -.010), (.032, .003), (.026, .009), (.019, .007)], c - [0, 0, .003], k=14, ax=(0, 0, 1)), 'gold', GOLD, 'sp3')
    for q, w in (([(.014, .020), (.055, .060), (.110, .050)], .010), ([(.022, .004), (.070, .012), (.112, -.018)], .009), ([(.014, -.018), (.040, -.055), (.020, -.110)], .010), ([(.008, .028), (.020, .060), (.012, .085)], .008)): K.curl(c, q, w, .9, thick=.006)
    # belt, leaf skirt in three layers, long train behind
    K.ring(lambda a: H0 - .012 - .030 * g_(a, .3), H0 + .050, lambda u, v, a: .011 + .006 * np.sin(PI * v), GOLD, 'hips', mat='gold', nv=4, trim=0, orn=5); q = hit(H0 + .012, 0, .026); m.add(gem(q, .020, h=.9, k=8), 'gem', LIT, 'hips', glow=.8)
    for e, w in (([(.015, .015), (.050, .034), (.095, .012)], .012), ([(.014, -.008), (.044, -.034), (.030, -.080)], .012)): K.curl(q, e, w, .3, 'hips', thick=.007)
    W = skirt(H0); sw = {'hips': .55, 'thigh.L': .45}
    g = K.panel(0, H0 - .005, .34, .058, CLOTH, W, .014, .05, n=16, m=4, tip=.62); m.add(g[0], *g[1:4], **g[4]); g = K.panel(PI, H0 + .01, .80, .110, CLOTH, W, .014, .24, n=24, m=5, tip=.80); m.add(g[0], *g[1:4], **g[4])
    for a, l, w, fl in ((2.45, .74, .085, .22), (1.95, .62, .075, .17)): g = K.panel(a, H0 + .005, l, w, IVORY if a > 2.2 else CLOTH, W, .012, fl, n=20, m=4, tip=.72, sway=.03); m.both(g[0], *g[1:4], **g[4])
    for a, l, w in ((.45, .24, .046), (.95, .28, .052), (1.50, .30, .056), (2.05, .30, .054), (2.62, .28, .050)):
        for (lk, wk, o, col, tl) in ((1, 1, .016, PINE, 6), (.72, .84, .026, GREEN, 6), (.42, .62, .036, IVORY, 6)): g = K.panel(a, H0 + .008, l * lk, w * wk, col, sw, o, .045, 'enamel', tl, 12, 3, .24, .45, .006, .007, .2); m.both(g[0], *g[1:4], **g[4])
    # collar: gold torque and two leaves up the neck
    N0, N1 = J['neck'] + [0, -.050, -.004], J['neck'] + [0, .070, .012]; m.add(wrap(b.tree('neck', 'sp3', 'head'), N0, N1, (0, 0, 1), 'all', lambda a: .0 - .12 * g_(a, .5), lambda a: .42 + .20 * float(sst(1.4, 2.8, abs(a))) - .10 * g_(a, .6), .006, 40, 5, 6), 'enamel', PINE, {'sp3': .5, 'neck': .5}, trim=.007, orn=7)
    # shoulders: light, three leaves and a gold wing
    A_ = J['arm.L']; P0, P1, up = A_ + [-.070, .030, -.01], A_ + [.120, -.045, -.01], (.12, 1, 0)
    for k, (t0, t1, r, fl, pt, col) in enumerate(((.60, 1.02, .058, .006, .16, IVORY), (.32, .84, .067, .010, .16, GREEN), (.0, .58, .076, .018, .20, GREEN))):
        m.both(wrap(None, P0, P1, up, (-1.8, 1.8), lambda a: t0 + .04 * (a / 2) ** 2, lambda a, t1=t1, pt=pt: t1 + pt * g_(a, .34) - .14 * (abs(a) / 2) ** 3, None, 36, 9, rad=lambda t, a, r=r, fl=fl, t0=t0, t1=t1: r * (.68 + .32 * math.sin(min(1, max(0, (t - t0) / (t1 - t0)) * .9 + .12) * PI / 1.7)) * (1 - .12 * (a / 2) ** 2) + fl * max(0, (t - t0) / (t1 - t0)) ** 2 * g_(a, 1.1) + .008 * math.exp(-abs(a) / .12)), 'enamel', col, 'paul.L', trim=.007, orn=6, glow=.25)
    for pts, w, col, mat in (([(-.02, .085, .0), (.05, .150, -.03), (.13, .235, -.085)], .030, GREEN, 'enamel'), ([(.03, .070, -.01), (.10, .115, -.05), (.19, .165, -.12)], .026, IVORY, 'enamel'), ([(.07, .045, -.02), (.135, .065, -.06), (.215, .085, -.13)], .022, GREEN, 'enamel'), ([(-.05, .075, .060), (.02, .115, .068), (.09, .090, .058)], .011, GOLD, 'gold'), ([(-.01, .100, .060), (.03, .155, .045), (.05, .215, .0)], .011, GOLD, 'gold')): m.both(leaf([A_ + ar(q_) for q_ in pts], petal(w, .4) if mat == 'enamel' else knife(w, .6), (.3, .6, 1) if mat == 'enamel' else (.3, .1, 1), 14, 3, thick=.008, camber=.1), mat, col, 'paul.L', trim=.006 if mat == 'enamel' else 0, orn=6 if mat == 'enamel' else 0, glow=.3)
    m.both(gem(A_ + [.005, .080, .072], .014, (.2, .3, 1), .9, 8), 'gem', LIT, 'paul.L', glow=.8)
    # arms and legs
    K.hand(IVORY); fo, FA, o = K.arm(GREEN, IVORY, 2, .018, .007); K.trim = .0065
    for k in range(3): p = fo + FA * (.16 + k * .22); m.both(leaf([p + o * .022, p + o * .050 - FA * .06, p + o * (.085 - k * .01) - FA * .26], petal(.020, .4), np.cross(o, FA) * 0 + o, 10, 3, thick=.006), 'enamel', IVORY if k % 2 else GREEN, 'fore.L', trim=.005, orn=6)
    hp, kn, an, fa, fb = K.leg(GREEN, IVORY, '#1a2a1c', .008, .44)
    kf = kn + [.004, .010, .062]
    for q, r, w, u, col in (((0, .06, .020), (.004, .150, .004), .024, (0, 0, 1), GREEN), ((.042, .035, .002), (.080, .125, -.030), .018, (.6, 0, 1), GOLD), ((-.040, .035, .002), (-.062, .112, -.022), .015, (-.6, 0, 1), GOLD)): m.both(leaf([kf + ar(q) * .2 - [0, .03, 0], kf + q, kf + r], petal(w, .4) if col == GREEN else knife(w), u, 12, 3, thick=.008), 'enamel' if col == GREEN else 'gold', col, {'thigh.L': .45, 'shin.L': .55}, trim=.006 if col == GREEN else 0, orn=6)
    for k in range(3): p = kn + (an - kn) * (.42 + k * .17); m.both(leaf([p + [.036, 0, -.018], p + [.066, .025, -.045], p + [.095 - k * .01, .095, -.100]], petal(.020, .4), (.7, 0, .7), 10, 3, thick=.006), 'enamel', IVORY if k % 2 == 0 else GREEN, 'shin.L', trim=.005, orn=6)
    # tiara: brow band, heart stone, three wing feathers over each ear
    C = ar([0, J['head'][1] + .036, J['head'][2] - .006]); H = b.tree('head', 'neck'); e0 = lambda a, e, r: C + ar([math.sin(a) * math.cos(e), math.sin(e), math.cos(a) * math.cos(e)]) * r; tag = dict(tag='helm')
    m.add(orb(H, C, (-1.75, 1.75), lambda a: .46 - .20 * g_(a, .22) - .05 * abs(a), lambda a: .60 + .18 * g_(a, .20) - .06 * abs(a), lambda u, v, a, e: .013 + .005 * np.sin(PI * v), 44, 5, 8), 'enamel', GREEN, 'head', trim=.006, orn=7, glow=.3, **tag)
    p = e0(0, .55, .128); m.add(gem(p, .015, (0, .35, 1), .9, 8), 'gem', LIT, 'head', glow=.9, **tag); m.add(leaf([p + [0, .008, .002], p + [0, .055, .006], p + [0, .125, -.018]], petal(.017, .35), (0, .2, 1), 12, 3, thick=.008), 'enamel', GREEN, 'head', trim=.005, orn=7, glow=.3, **tag)
    for s in (1, -1):
        for pts, w in (([(.05, .44, .127), (.35, .62, .128), (.95, .66, .128)], .010), ([(.06, .70, .126), (.24, .98, .134), (.38, 1.10, .160)], .009)): m.add(leaf([e0(s * a, e, r) for a, e, r in pts], knife(w, .6), (s * math.sin(pts[1][0]), .3, math.cos(pts[1][0])), 14, 3, thick=.006), 'gold', GOLD, 'head', **tag)
        for k, (l, w, a, rise, col) in enumerate(((.235, .030, 1.05, .74, IVORY), (.205, .027, 1.22, .56, GREEN), (.165, .023, 1.38, .36, IVORY), (.125, .019, 1.50, .16, GREEN))):
            p = e0(s * a, .52 - k * .10, .118); d = nrm(ar([s * (.42 + k * .05), rise, -.62])); m.add(leaf([p, p + d * l * .5 + [s * .012, -.010, 0], p + d * l], petal(w, .42), (s, .1, .35), 14, 3, camber=.10, thick=.007), 'enamel', col, 'head', trim=.005, orn=6, glow=.3, **tag)
        p = e0(s * 1.12, .42, .128); m.add(gem(p, .012, (s, .1, .4), .9, 8), 'gem', LIT, 'head', glow=.9, **tag)
    # wings of light: two fans, ivory quills with green light between
    W1, W2, W3 = ar([.050, S + .03, -.115]), ar([.24, S + .30, -.27]), ar([.34, S + .56, -.31]); wt = dict(tag='wing')
    for n, w in (('wing1', W1), ('wing2', W2), ('wing3', W3)): m.J[n + '.L'] = w; m.J[n + '.R'] = w * [-1, 1, 1]
    wf = lambda n: {n + '.L': 1}
    for a_, b_, n in ((W1, W2, 'wing1'), (W2, W3, 'wing2')): m.both(tube([a_, (a_ + b_) / 2 + [.018, -.018, .008], b_], lambda v: .016 - .005 * v, 12, 7, rings=5, ringh=.2), 'gold', GOLD, wf(n), **wt)
    for k in range(15):
        f = k / 14; root = (W1 + (W2 - W1) * f * 2 if f < .5 else W2 + (W3 - W2) * (f * 2 - 1)); an_ = -1.35 + f * 2.62; l = .58 + .62 * float(sst(.25, .85, f)) - .20 * float(sst(.85, 1, f)); d = ar([math.cos(an_), math.sin(an_), -.34]); n = 'wing1' if k < 5 else 'wing2' if k < 10 else 'wing3'; sag = ar([-.10 * math.sin(an_), -.12 * abs(math.cos(an_)) - .03, 0]); z = ar([0, 0, .006 * (k % 2)])
        m.both(leaf([root, root + d * l * .5 - sag * .5, root + d * l + sag], petal(.040, .78), (0, 0, 1), 20, 3, camber=.12, thick=.004), 'gem', '#2fae68' if k % 2 else '#8fcfa6', wf(n), orn=6, glow=.20, **wt)
        m.both(leaf([root + z + [0, 0, .012], root + d * l * .27 - sag * .25 + z + [0, 0, .018], root + d * l * .52 + z + [0, 0, .010]], petal(.034, .74), (0, 0, 1), 12, 3, camber=.1, thick=.005), 'enamel', IVORY, wf(n), trim=.004, orn=6, glow=.3, **wt)
        m.both(leaf([root + z + [0, 0, .022], root + d * l * .13 + z + [0, 0, .030], root + d * l * .26 + z + [0, 0, .020]], petal(.030, .7), (0, 0, 1), 8, 3, camber=.1, thick=.006), 'enamel', GREEN if k % 2 else IVORY, wf(n), trim=.004, orn=6, glow=.3, **wt)
    # great bow, held in the left hand: x points at the target, y runs along the bow
    M, C2 = hand_frame(b, 'L'); HL = 'hand.L'; D = lambda g, *a, **k: m.add(place(g, M, C2), *a, **k)
    D(tube([(0, -.09, 0), (.004, 0, 0), (0, .09, 0)], .0165, 14, 9, rings=9, ringh=.12), 'leather', '#3a2a1a', HL)
    for s in (1, -1):
        L_ = [ar([x, s * z, 0]) for x, z in ((.0, .08), (.055, .22), (.030, .44), (-.075, .64), (-.150, .80), (-.115, .93), (-.050, 1.00))]
        D(leaf(L_, lambda v: .034 * (1 - v) ** .5 * (.75 + .5 * math.sin(v * PI)) + .003, (0, 0, 1), 46, 3, thick=.017), 'gold', BOW, HL, orn=0); D(leaf([L_[1] + [.022, 0, 0], L_[2] + [.036, 0, 0], L_[3] + [.030, s * .02, 0], L_[4] + [.012, s * .03, 0]], petal(.026, .5), (0, 0, 1), 30, 3, thick=.013), 'gem', '#10b058', HL, orn=8, glow=.8)
        for (x, z), (x1, z1), (x2, z2), w in (((.03, .12), (.105, .20), (.145, .36), .024), ((.045, .28), (.105, .40), (.120, .56), .020), ((.0, .52), (.050, .66), (.045, .82), .017), ((-.10, .72), (-.060, .86), (-.075, 1.02), .014), ((.0, .10), (-.040, .17), (-.030, .28), .014)): D(leaf([(x, s * z, 0), (x1, s * z1, 0), (x2, s * z2, 0)], knife(w, .6), (0, 0, 1), 16, 3, thick=.012), 'gold', GOLD, HL)
        for k in range(4): z = .30 + k * .10; x = .055 - k * .035; D(leaf([(x + .03, s * z, 0), (x + .075, s * (z + .06), .0), (x + .085, s * (z + .15), 0)], petal(.017, .35), (0, 0, 1), 10, 2, thick=.008), 'enamel', IVORY, HL, trim=.004, orn=6)
        D(gem((.040, s * .145, 0), .017, (0, 0, 1), .8, 8), 'gem', LIT, HL, glow=.9); D(gem((.040, s * .145, 0), .017, (0, 0, -1), .8, 8), 'gem', LIT, HL, glow=.9)
        D(tube([(-.050, s * 1.0, 0), (-.105, s * .5, 0), (-.110, 0, 0)], .0022, 10, 5), 'glow', '#b8ffd0', HL, glow=.5)
    return m
