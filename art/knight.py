# A. Ironvow: blood-red dragon plate, horned beast helm, two crystal swords, wings of cooling lava.
from lib import *
import bodies
RED, DEEP, BLACK, GOLD, SILVER, MAIL, CLOTH, EMB, HOT = '#c4060f', '#8c0a14', '#37333a', '#ffc873', '#e6e9f2', '#5a5054', '#3a0608', '#ff4a18', '#ff2a14'
g_ = lambda x, s: math.exp(-(x / s) ** 2)
def hand_frame(b, s):
    J = b.J; d = nrm(J[f'm1.{s}'] - J[f'hand.{s}']); g = J[f'i1.{s}'] - J[f'p1.{s}']; g = nrm(g - d * (g @ d)); n = np.cross(d, g); c = J[f'hand.{s}'] * .28 + J[f'm1.{s}'] * .72; m = J[f'm2.{s}'] - J[f'm1.{s}']; palm = n if n @ m > 0 else -n
    return np.stack([d, g, n], 1), c + palm * .042
def place(gm, M, C): return dict(gm, P=gm['P'] @ M.T + C, n=gm['n'] @ M.T)
def wingfold(p, J):
    a, b, c = J['wing1.L'], J['wing2.L'], J['wing3.L']; q = np.array([abs(p[0]), p[1], p[2]]); x = float(np.clip((q - a) @ (b - a) / ((b - a) @ (b - a)), 0, 1)); y = float(np.clip((q[0] - b[0]) / (c[0] - b[0] + .18), 0, 1)); w2 = float(sst(.55, 1.15, x)); w3 = float(sst(.3, 1, y)); return {'wing1.L': 1 - w2, 'wing2.L': w2 * (1 - w3), 'wing3.L': w2 * w3}
knife = lambda w, k=.75: (lambda v: w * (1 - v) ** k * (.62 + .75 * math.sin(min(1, v * 2.2) * PI / 2)))

def build():
    b = bodies.knight(); up_ = b.J['hips'][1] - 1.109; b.lift(-up_); J = b.J; m = Model(b); T = b.tree(*TORSO); y = lambda h: (h - 1.1) / .6; ar = np.array
    m.J['paul.L'] = J['arm.L'] * 1.; m.J['paul.R'] = J['arm.R'] * 1.
    m.skin(lambda p, n: not (n.startswith('toe') or n.startswith('foot') and p[1] < .10 - up_), MAIL, 'armor', 'mail', sub=0)
    A, B = ar([0, 1.1, -.015]), ar([0, 1.7, -.015]); CH = {'sp3': .8, 'sp2': .2}
    front = lambda h, a, out: ar([math.sin(a) * 1., 0, math.cos(a)]) * 0 + _hit(T, h, a, out)
    def _hit(tr, h, a, out):
        d = ar([math.sin(a), 0, math.cos(a)]); c = ar([0, h, -.015]); r = tr.ray_cast(Vector(c + d * .6), Vector(-d), .6); return c + d * ((.6 - r[3] if r[0] is not None else .16) + out)
    # torso: under-plate, then ribs of overlapping plates, then the breast shield
    m.add(wrap(T, A, B, (0, 0, 1), 'all', lambda a: y(1.19), lambda a: y(1.60 - .16 * g_(abs(a) - PI / 2, .5)), .016, 64, 24, 10), 'enamel', BLACK, {'sp3': .55, 'sp2': .45}, orn=4)
    for k in range(5):  # belly: five narrow plates, each ending in a point
        h = 1.165 + k * .040; m.add(wrap(T, A, B, (0, 0, 1), 'all', lambda a: y(h - .060 * g_(a, .22) - .030 * g_(abs(a) - PI, .22) - .012 * math.cos(a * 3)), lambda a: y(h + .062 - .040 * g_(a, .25) - .020 * g_(abs(a) - PI, .25)), lambda u, v, a, k=k: .011 + .009 * (1 - v) + .008 * np.exp(-(a / .08) ** 2) + .010 * np.exp(-((np.abs(a) - PI) / .10) ** 2), 64, 4, 8), 'enamel', RED if k % 2 == 0 else BLACK, {'sp2': .15 + k * .1, 'sp1': .55 - k * .08, 'hips': .3 - k * .02}, trim=.006, orn=7, glow=.25)
    m.add(wrap(T, A, B, (0, 0, 1), (-1.28, 1.28), lambda a: y(1.325 - .075 * g_(a, .30) + .055 * sst(.6, 1.28, abs(a)) - .020 * g_(abs(a) - .62, .16)), lambda a: y(1.600 - .035 * g_(a, .25) - .085 * sst(.7, 1.28, abs(a))), lambda u, v, a: .034 + .012 * v + .014 * np.exp(-(np.abs(a) / .14)) - .004 * np.exp(-((v - .4) / .3) ** 2), 72, 36, 14), 'enamel', RED, CH, trim=.007, orn=1, glow=.5)
    m.add(wrap(T, A, B, (0, 0, -1), (-1.25, 1.25), lambda a: y(1.27 - .06 * g_(a, .3)), lambda a: y(1.61 - .08 * sst(.6, 1.25, abs(a))), lambda u, v, a: .032 + .012 * np.exp(-(np.abs(a) / .14)), 56, 28, 10), 'enamel', RED, CH, trim=.007, orn=6, glow=.4)
    for k, (h, a0, l) in enumerate([(1.365, .95, .13), (1.415, 1.05, .16), (1.470, 1.12, .19)]):  # blades standing off the ribs
        p = _hit(T, h, a0, .038); q = p + ar([l * .55, .045 + .02 * k, -l * .45]); m.both(leaf([p - (q - p) * .5, (p + q) / 2 + [.018, -.004, .01], q], knife(.026), (.5, .2, 1), 12, 3, thick=.008, one=.35), 'enamel', RED, CH, trim=.005)
    c = _hit(T, 1.475, 0, .050); m.add(gem(c, .026, h=.9, k=6), 'gem', HOT, 'sp3', glow=1); m.add(lathe([(.044, -.014), (.044, .004), (.036, .013), (.026, .010)], c - [0, 0, .004], k=6, ax=(0, 0, 1)), 'gold', GOLD, 'sp3')
    for s in (1, -1):  # gold dragon wings round the heart stone
        for q, w in ([(.02, .020), (.085, .070), (.165, .098)], .016), ([(.025, .006), (.095, .030), (.185, .040)], .014), ([(.018, -.018), (.060, -.055), (.050, -.125)], .014), ([(.012, .030), (.040, .080), (.075, .135)], .012): m.add(leaf([ar([s * x, c[1] + yy, c[2] - .004 - 1.25 * x * x - .10 * max(0, yy)]) for x, yy in q], knife(w, .6), (s * .35, .1, 1), 14, 3, thick=.008), 'gold', GOLD, 'sp3')
    # belt with a beast knot, hip blades in three layers, short war skirt
    m.add(wrap(T, A, B, (0, 0, 1), 'all', lambda a: y(1.095 - .035 * g_(a, .3)), y(1.168), lambda u, v, a: .017 + .007 * np.sin(PI * v), 64, 6, 8), 'enamel', BLACK, 'hips', trim=.010, orn=7); q = _hit(T, 1.125, 0, .050)
    m.add(gem(q, .024, h=.9, k=6), 'gem', HOT, 'hips', glow=1)
    for s in (1, -1):
        for e, w in ([(.02, .02), (.07, .035), (.13, .015)], .018), ([(.018, -.005), (.055, -.045), (.040, -.105)], .018), ([(.012, .025), (.030, .062), (.060, .085)], .011): m.add(leaf([q + [s * x, yy, -.006 - x * .32] for x, yy in e], knife(w, .6), (s * .3, 0, 1), 10, 3, thick=.009), 'gold', GOLD, 'hips')
    hw = {'hips': .45, 'thigh.L': .55}
    for a, l, w in ((.42, .38, .060), (.85, .42, .066), (1.35, .44, .072), (1.90, .44, .072), (2.45, .44, .066), (2.90, .42, .052)):
        d = ar([math.sin(a), 0, math.cos(a)]); p = _hit(T, 1.115, a, .024)
        for lay, (ll, ww, o, col, tl) in enumerate([(1.12, 1.0, .000, BLACK, 6), (.86, .86, .016, RED, 6), (.52, .62, .032, RED, 7)]):
            L_ = l * ll; m.both(leaf([p + d * o, p + d * (o + .044) + [0, -L_ * .5, 0], p + d * (o + .040 + .05 * (lay == 0)) + [0, -L_, 0]], lambda v, ww=ww, w=w: w * ww * (.70 + .34 * math.sin(v * PI * .9)) * (1 - sst(.50, 1, v) * .999) + .0005, d, 18, 3, camber=.28, ridge=.012, thick=.008, teeth=0), 'enamel', col, hw, trim=.006, orn=tl, glow=.3 if col == RED else 0)
    for sg, l in ((1, .52), (-1, .70)):
        P = [ar([0, 1.11, sg * .128]), ar([0, .86, sg * .195]), ar([0, 1.11 - l, sg * .215])]; m.add(leaf(P, lambda v: .070 * (1 + .30 * v) * (1 - sst(.80, 1, v) * .999), (0, 0, sg), 20, 5, camber=-.10, thick=.003), 'cloth', CLOTH, lambda p: {'hips': 1 - .5 * sst(1.12, .5, p[1]), 'thigh.L': .25 * float(sst(1.12, .5, p[1])), 'thigh.R': .25 * float(sst(1.12, .5, p[1]))}, trim=.008, orn=5)
    # collar guard
    N0, N1 = ar([0, 1.56, -.005]), ar([0, 1.75, .020])
    for k, (r0, r1, t0, t1, col) in enumerate([(.100, .118, .1, .72, BLACK), (.128, .150, .0, .52, RED)]): m.add(wrap(None, N0, N1, (0, 0, 1), 'all', t0, lambda a, t1=t1: t1 + .30 * g_(abs(a) - 2.2, .5) - .16 * g_(a, .6) + .02 * math.cos(a * 9), None, 54, 8, rad=lambda t, a, r0=r0, r1=r1: r0 + (r1 - r0) * t + .05 * max(0, .35 - t) ** 1.2), 'enamel', col, {'sp3': .75, 'neck': .25}, trim=.006, orn=7)
    # shoulders
    P0, P1, up = ar([.095, 1.585, .0]), ar([.470, 1.485, .0]), (.12, 1, 0)
    for k, (t0, t1, r, fl, pt, col) in enumerate([(.70, 1.02, .122, .010, .12, BLACK), (.50, .88, .146, .022, .12, RED), (.27, .70, .166, .036, .13, BLACK), (.02, .50, .180, .070, .20, RED)]):
        m.both(wrap(None, P0, P1, up, (-2.0, 2.0), lambda a: t0 + .04 * (a / 2) ** 2, lambda a, t1=t1, pt=pt: t1 + pt * g_(a, .26) + pt * .45 * g_(abs(a) - .95, .22) - .13 * (abs(a) / 2) ** 3, None, 52, 14, rad=lambda t, a, r=r, fl=fl, t0=t0, t1=t1: r * (.66 + .34 * math.sin(min(1, max(0, (t - t0) / (t1 - t0)) * .9 + .12) * PI / 1.7)) * (1 - .12 * (a / 2) ** 2) + fl * max(0, (t - t0) / (t1 - t0)) ** 2.2 * g_(a, 1.1) + .016 * math.exp(-abs(a) / .12)), 'enamel', col, 'paul.L', trim=.007, orn=3, glow=.4 if col == RED else 0)
    spikes = [((.20, 1.735, .0), (.36, 1.86, -.03), (.44, 2.10, -.08), .046, RED), ((.17, 1.735, .055), (.29, 1.87, .07), (.33, 2.03, .045), .034, BLACK), ((.17, 1.735, -.060), (.30, 1.87, -.10), (.34, 2.06, -.18), .034, BLACK), ((.33, 1.695, .035), (.47, 1.745, .05), (.60, 1.86, .035), .034, RED), ((.33, 1.695, -.045), (.47, 1.740, -.09), (.60, 1.85, -.15), .034, RED), ((.40, 1.600, .0), (.52, 1.60, .0), (.66, 1.68, -.02), .030, BLACK), ((.34, 1.52, .115), (.42, 1.44, .150), (.50, 1.32, .150), .028, RED), ((.34, 1.52, -.115), (.42, 1.44, -.155), (.50, 1.32, -.165), .028, RED)]
    for p, q, r, w, col in spikes: p, q, r = ar(p), ar(q), ar(r); m.both(leaf([p, q, r], knife(w), (.2, -.3, 1) if p[2] >= 0 else (-.2, .3, -1), 18, 3, thick=.013, one=.3), 'enamel', col, 'paul.L', trim=.005, glow=.2)
    m.both(gem((.300, 1.725, .0), .022, (.35, 1, 0), .9, 6), 'gem', HOT, 'paul.L', glow=1)
    # arms
    a_, fo, ha = J['arm.L'], J['fore.L'], J['hand.L']; out = (1, .55, -.1)
    for k, (t0, t1) in enumerate([(.42, .62), (.56, .76), (.70, .92)]): m.both(wrap(b.tree('arm.L'), a_, fo, out, 'all', t0, lambda a, t1=t1: t1 + .09 * g_(a, .4), lambda u, v, a: .012 + .014 * v, 32, 6, 3), 'enamel', BLACK if k == 1 else RED, 'arm.L', trim=.005, orn=7)
    th = math.atan2(.75, -.65); eb = b.tree('arm.L', 'fore.L'); EL = {'arm.L': .5, 'fore.L': .5}; m.both(orb(eb, fo, (th - 1.35, th + 1.35), -.95, .95, lambda u, v, a, e: .020 + .016 * np.cos((u - .5) * PI) * np.cos((v - .5) * PI), 20, 14, 3), 'enamel', RED, EL, trim=.006, orn=3)
    for q, r, w in (((.070, .040, -.080), (.150, .175, -.190), .034), ((.080, -.010, -.060), (.165, .050, -.170), .026), ((.060, .050, -.030), (.130, .165, -.080), .022)): m.both(leaf([fo + ar(q) * .4, fo + q, fo + r], knife(w), (.6, -.2, .8), 14, 3, thick=.011, one=.3), 'enamel', BLACK, EL, trim=.005)
    o = nrm(ar([1, .7, .1]) - nrm(ha - fo) * (ar([1, .7, .1]) @ nrm(ha - fo))); FA = ha - fo
    m.both(wrap(b.tree('fore.L'), fo, ha, (1, .7, .1), 'all', lambda a: .22 - .20 * g_(a, .5), .97, lambda u, v, a: .014 + .030 * (1 - v) ** 3 + .010 * np.exp(-((v - .95) / .07) ** 2) + .012 * np.exp(-(np.abs(a) / .12)), 40, 22, 4), 'enamel', RED, 'fore.L', trim=.006, orn=2, glow=.4)
    for k in range(4): p = fo + FA * (.22 + k * .20); m.both(leaf([p + o * .040, p + o * (.095) - FA * .05, p + o * (.165 - k * .012) - FA * (.26)], knife(.022), np.cross(o, FA), 12, 3, thick=.008, one=.3), 'gold' if k % 2 else 'enamel', GOLD if k % 2 else RED, 'fore.L')
    M, C = hand_frame(b, 'L'); bk = nrm(-(C - (ha * .28 + J['m1.L'] * .72))); m.both(wrap(b.tree('hand.L'), ha, J['m1.L'], bk, (-1.2, 1.2), .0, lambda a: 1.0 + .16 * g_(a, .5), lambda u, v, a: .010 + .008 * (1 - v), 18, 8, 2), 'enamel', RED, 'hand.L', trim=.005, orn=7)
    for f in 'timrp':  # finger plates that end in claws
        for k in '123':
            p = J[f'{f}{k}.L']; e = J[f'{f}{int(k)+1}.L'] if k != '3' else p + (p - J[f'{f}2.L']) * 1.25; m.both(leaf([p - (e - p) * .2 + bk * .008, (p + e) / 2 + bk * .017, e + bk * (.008 if k != '3' else -.004)], (lambda v: .0105) if k != '3' else knife(.013, .7), bk, 6, 2, camber=.5, thick=.004), 'enamel' if k != '3' else 'steel', BLACK if k != '3' else SILVER, f'{f}{k}.L')
    # legs
    hp, kn, an, to = J['thigh.L'], J['shin.L'], J['foot.L'], J['toe.L']; TH, SH = b.tree('thigh.L'), b.tree('shin.L', 'foot.L'); KN = {'thigh.L': .45, 'shin.L': .55}
    m.both(wrap(TH, hp, kn, (.35, 0, 1), 'all', .30, lambda a: .90 - .04 * g_(a, .5), lambda u, v, a: .014 + .014 * np.sin(PI * v) + .012 * np.exp(-(np.abs(a) / .12)), 48, 20, 4), 'enamel', RED, 'thigh.L', trim=.006, orn=2, glow=.35)
    KT = b.tree('thigh.L', 'shin.L')
    for k, (e0, e1, of, col) in enumerate([(-.30, 1.15, .020, BLACK), (-.95, .55, .034, RED)]): m.both(orb(KT, kn, (-1.45, 1.55), e0, lambda a, e1=e1: e1 + .35 * g_(a - .05, .3), lambda u, v, a, e, of=of: of + .024 * np.exp(-(np.abs(a - .05) / .30)) * np.cos((v - .5) * PI), 28, 14, 3), 'enamel', col, KN, trim=.006, orn=3 if k else 7)
    kf = kn + [.005, .02, .100]
    for q, r, w, u, col in (((0, .07, .035), (.004, .215, .010), .034, (0, 0, 1), RED), ((.055, .030, .010), (.115, .170, -.040), .030, (.6, 0, 1), BLACK), ((-.050, .030, .010), (-.085, .150, -.030), .024, (-.6, 0, 1), BLACK), ((.075, -.010, -.055), (.175, .110, -.150), .034, (.8, 0, .8), RED)): m.both(leaf([kf + ar(q) * .2 - [0, .03, 0], kf + q, kf + r], knife(w), u, 14, 3, thick=.012), 'enamel', col, KN, trim=.005)
    m.both(wrap(SH, kn, an, (.12, 0, 1), 'all', lambda a: .20 - .16 * g_(a, .4), .93, lambda u, v, a: .015 + .026 * (1 - v) ** 4 + .018 * np.exp(-(np.abs(a) / .12)) + .012 * np.exp(-((v - 1) / .1) ** 2), 52, 30, 4), 'enamel', RED, 'shin.L', trim=.006, orn=2, glow=.4)
    for k in range(3): p = kn + (an - kn) * (.28 + k * .19); m.both(leaf([p + [.048, 0, -.020], p + [.095, .020, -.055], p + [.125 - k * .01, .115, -.125]], knife(.024), (.7, 0, .7), 12, 3, thick=.009, one=.3), 'enamel', BLACK if k % 2 == 0 else RED, 'shin.L', trim=.005)
    FT = b.tree('foot.L', 'toe.L'); fa, fb = an + [0, -.015, -.045], ar([to[0] + .003, .030 - up_, to[2] + .075]); FW = lambda p: {'foot.L': 1 - float(sst(.10, .17, p[2])), 'toe.L': float(sst(.10, .17, p[2]))}
    m.both(orb(b.tree('foot.L', 'toe.L', 'shin.L'), (fa * .55 + fb * .45) + [0, .004, 0], 'all', -PI / 2, PI / 2, .010, 28, 18, 3, lip=False), 'leather', '#2a2022', FW)
    for k, (t0, t1) in enumerate([(.02, .32), (.22, .50), (.40, .68), (.58, .90)]): m.both(wrap(FT, fa, fb, (0, 1, .1), (-1.75, 1.75), t0, lambda a, t1=t1: t1 + .09 * g_(a, .35), lambda u, v, a: .014 + .012 * v + .014 * np.exp(-(np.abs(a) / .2)), 24, 5, 3), 'enamel', RED if k % 2 else BLACK, FW, trim=.005, orn=7)
    for dx, l, w in ((-.030, .135, .021), (.004, .155, .024), (.038, .125, .021)): p = fb + [dx * .8, .018, -.045]; m.both(leaf([p, p + [dx * .35, .030, l * .45], p + [dx * .6, -.030, l]], knife(w), (0, 1, .2), 12, 3, thick=.014), 'gold', GOLD, 'toe.L')
    p = fa + [0, .02, -.03]; m.both(leaf([p, p + [0, .02, -.05], p + [0, .07, -.12]], knife(.020), (1, 0, 0), 10, 3, thick=.010), 'gold', GOLD, 'foot.L')
    # helm of the beast
    C = ar([0, J['head'][1] + .040, J['head'][2] - .004]); H = b.tree('head', 'neck'); fr = lambda a: 1 - float(sst(.80, 1.12, abs(a))); e0 = lambda a, e, r: C + ar([math.sin(a) * math.cos(e), math.sin(e), math.cos(a) * math.cos(e)]) * r; tag = dict(tag='helm')
    m.add(orb(H, C, 'all', lambda a: -.80 + fr(a) * (.95 + .05 * g_(a, .16)), PI / 2, lambda u, v, a, e: .026 + .016 * np.exp(-(np.abs(a) / .12)) * (e > -.2), 56, 24, 5), 'enamel', RED, 'head', trim=.006, orn=6, glow=.3, **tag)
    m.add(orb(H, C, (-1.15, 1.15), lambda a: -1.12 + .16 * abs(a), lambda a: -.10 + .02 * abs(a) - .10 * g_(a, .14), lambda u, v, a, e: .030 + .052 * np.exp(-(np.abs(a) / .30)) * (1 - .45 * v), 48, 16, 6), 'enamel', BLACK, 'head', trim=.005, orn=3, **tag)
    for s in (1, -1):
        m.add(leaf([e0(s * .12, -.035, .121), e0(s * .32, -.010, .120), e0(s * .60, .060, .115)], lambda v: .0055 * math.sin(PI * min(1, .2 + v * .8)), (s * .3, 0, 1), 8, 2, thick=.002), 'glow', '#ff9a30', 'head', glow=1, **tag)
        for pts, w, col, mat in (([(.02, -.07, .160), (.34, .12, .156), (.80, .34, .150), (1.12, .72, .185)], .024, RED, 'enamel'), ([(.05, .06, .158), (.36, .32, .158), (.70, .62, .175), (.95, 1.0, .235)], .020, GOLD, 'gold'),
                                 ([(.62, -.10, .150), (.72, -.50, .168), (.42, -1.02, .185)], .030, RED, 'enamel'), ([(.92, -.16, .148), (1.02, -.58, .166), (.74, -1.05, .190)], .028, RED, 'enamel'), ([(1.20, -.20, .145), (1.34, -.60, .165), (1.10, -1.00, .200)], .026, BLACK, 'enamel'),
                                 ([(.10, -.55, .186), (.16, -.78, .190), (.10, -1.02, .180)], .010, SILVER, 'steel'), ([(.26, -.52, .172), (.33, -.76, .176), (.26, -1.0, .170)], .009, SILVER, 'steel')): m.add(leaf([e0(s * a, e, r) for a, e, r in pts], knife(w, .6), (s * math.sin(pts[1][0]), .15, math.cos(pts[1][0])), 18, 3, thick=.009, camber=.15), mat, col, 'head', trim=.004 if mat == 'enamel' else 0, **tag)
    h0 = C + [.078, .070, .0]
    for q, r, t, w, col in (((.060, .085, -.020), (.105, .200, -.055), (.090, .340, -.060), .034, RED), ((.080, .045, -.050), (.150, .110, -.120), (.185, .220, -.190), .028, BLACK), ((.040, .085, .020), (.060, .165, .020), (.050, .255, .035), .020, GOLD)): m.both(leaf([h0 - [.02, .02, 0], h0 + ar(q) * .8, h0 + r, h0 + t], knife(w, .6), (.35, 0, 1), 24, 3, thick=.014, one=.25), 'gold' if col == GOLD else 'enamel', col, 'head', trim=.005 if col != GOLD else 0, **tag)
    for k in range(5): a = .50 + k * .40; p = e0(0, a, .140); q_ = C + ar([0, math.sin(a + .42), math.cos(a + .42)]) * (.300 - k * .022); m.add(leaf([p, (p + q_) / 2 + [0, .014, 0], q_], knife(.030, .7), (1, 0, 0), 12, 3, thick=.010, one=.3), 'gold' if k == 0 else 'enamel', GOLD if k == 0 else RED, 'head', trim=.004 if k else 0, **tag)
    for k in range(3): m.add(orb(H, C, (PI - 1.75, PI + 1.75), -.64 - k * .20, lambda a, k=k: -.36 - k * .20 - .06 * math.cos((a - PI) * 6), lambda u, v, a, e, k=k: .034 + .012 * k + .028 * (1 - v) ** 2, 40, 6, 6), 'enamel', RED if k != 1 else BLACK, {'head': .7 - k * .2, 'neck': .3 + k * .2}, trim=.005, orn=7, **tag)
    # wings of lava
    W1, W2, W3 = ar([.075, 1.50, -.150]), ar([.38, 1.92, -.40]), ar([.60, 2.32, -.46])
    for n, w in (('wing1', W1), ('wing2', W2), ('wing3', W3)): m.J[n + '.L'] = w; m.J[n + '.R'] = w * [-1, 1, 1]
    wf = lambda p: wingfold(p, m.J); wt = dict(tag='wing')
    m.both(tube([W1 + [-.02, -.03, .02], (W1 + W2) / 2 + [.02, -.03, 0], W2], lambda v: .042 - .010 * v, 14, 9, rings=6, ringh=.14), 'bone', '#4a2a24', wf, **wt); m.both(tube([W2, (W2 + W3) / 2 + [-.02, .02, 0], W3], lambda v: .032 - .008 * v, 14, 9, rings=6, ringh=.14), 'bone', '#4a2a24', wf, **wt)
    for t in (.25, .5, .75, .95):
        for a_0, a_1 in ((W1, W2), (W2, W3)): p = a_0 + (a_1 - a_0) * t; d = nrm(ar([-.75, .55, .1])); m.both(leaf([p, p + d * .06 + [0, .02, 0], p + d * .10 + [.01, .09, 0]], knife(.018), (0, .2, 1), 8, 3, thick=.010), 'gold', GOLD, wf, **wt)
    for p, d, l in ((W2, (-.35, .75, -.25), .20), (W3, (-.35, 1, .05), .34), (W3, (.25, 1, .05), .24)): d = nrm(ar(d)); m.both(leaf([p - d * .03, p + d * l * .5 + [.02, 0, 0], p + d * l + [.09, 0, 0]], knife(.034), (0, .2, 1), 14, 3, thick=.014, one=.3), 'gold', GOLD, wf, **wt)
    tips = [ar(q) for q in ((1.52, 2.42, -.72), (1.60, 1.74, -.78), (1.30, 1.10, -.72), (.86, .66, -.58), (.26, .74, -.28))]; mids = [ar(q) for q in ((1.08, 2.62, -.58), (1.20, 2.16, -.66), (.98, 1.74, -.66), (.66, 1.34, -.56), (.24, 1.20, -.28))]; F = [curve([r, md, tp], 20) for r, md, tp in zip([W3, W3, W3, W2, W1], mids, tips)]
    for k in range(4): m.both(tube(F[k][::4], lambda v: .019 * (1 - v) ** .6 + .002, 24, 7, rings=12, ringh=.10), 'bone', '#4a2a24', wf, **wt); d = nrm(F[k][-1] - F[k][-4]); m.both(leaf([F[k][-3], F[k][-1], F[k][-1] + d * .12 + [0, -.03, 0]], knife(.016), (0, .2, 1), 8, 3, thick=.010), 'gold', GOLD, wf, **wt)
    at = lambda c, t: ar([np.interp(t * 20, np.arange(21), c[:, q]) for q in range(3)])
    for k in range(4):
        nu, nv = 12, 22; P = np.zeros((nv + 1, nu + 1, 3))
        for j in range(nv + 1):
            for i in range(nu + 1): u_ = i / nu; t = j / nv * (1 - .16 * math.sin(PI * u_)); P[j, i] = at(F[k], t) * (1 - u_) + at(F[k + 1], t) * u_ + ar([0, 0, -.06 * math.sin(PI * u_) * math.sin(PI * min(1, t))])
        g = sheet(P, (0, 0, 1), False, 0, False); m.both(g, 'leather', '#ffffff', wf, glow=.15 + k * .2, **wt)
    # two swords of red crystal, held by gold claws
    M, C = hand_frame(b, 'R'); HR = 'hand.R'; bl = 1.26
    def D(gm, *a, **k): g = place(gm, M, C); m.add(g, *a, **k); X = ar([-1, 1, 1]); m.p.append(dict(m.p[-1], P=m.p[-1]['P'] * X, F=m.p[-1]['F'][:, ::-1], n=m.p[-1]['n'] * X, W=m.p[-1]['W'][:, [IX[MIR[q]] for q in NAMES]]))
    saw = lambda v: 1 - .34 * ((v * 5.0) % 1) ** 1.5 * (v < .8)
    wd = lambda v: (.050 + .062 * float(sst(0, .12, v)) - .030 * v) * saw(v) * (1 - max(0, (v - .60) / .40) ** 1.7)
    D(leaf([(0, .15, 0), (0, .15 + bl * .5, 0), (0, .15 + bl, 0)], wd, (0, 0, 1), 60, 5, thick=.021), 'gem', '#e00a08', HR, orn=8, glow=.62)
    D(leaf([(0, .16, 0), (0, .15 + bl * .45, 0), (0, .15 + bl * .90, 0)], lambda v: .030 * (1 - v ** 2.2) + .001, (0, 0, 1), 24, 3, thick=.027), 'gem', '#ff1808', HR, orn=8, glow=1)
    for s in (1, -1):
        for k, (z, w_, l) in enumerate(((.17, .150, .22), (.34, .118, .20))): D(leaf([(s * .020, z, 0), (s * w_ * .72, z + l * .30, .003), (s * w_, z + l, 0)], knife(.040 - k * .006, .6), (0, 0, 1), 12, 3, thick=.016, one=.25 * s), 'gem', '#e00a08', HR, orn=8, glow=.55)
        for e, w in ([(.012, .120), (.105, .110), (.185, .205)], .034), ([(.015, .100), (.080, .060), (.125, -.010)], .024), ([(.018, .150), (.050, .230), (.040, .340)], .022), ([(.10, .125), (.165, .100), (.215, .045)], .016): D(leaf([(s * x, z, 0) for x, z in e], knife(w, .6), (0, 0, 1), 16, 3, thick=.017), 'gold', GOLD, HR)
        D(gem((0, .128, s * .018), .026, (0, 0, s), .8, 6), 'gem', '#ff3010', HR, glow=1)
    D(leaf([(0, .18, 0), (0, .60, 0), (0, 1.18, 0)], lambda v: .0060 * (1 - v) ** .5 + .001, (0, 0, 1), 20, 1, thick=.0285), 'glow', '#ff8a3a', HR, glow=.7)
    D(lathe([(.024, -.03), (.040, -.01), (.044, .01), (.030, .04)], (0, .112, 0), k=10, sx=1.5), 'gold', GOLD, HR); D(tube([(0, -.24, 0), (0, -.06, 0), (0, .12, 0)], .0165, 26, 9, rings=20, ringh=.14), 'leather', '#4a201a', HR); D(lathe([(0, -.090), (.016, -.050), (.036, -.010), (.030, .020), (.018, .034)], (0, -.25, 0), k=8), 'gold', GOLD, HR)
    return m.lift(up_)
