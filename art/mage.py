# B. Moonseer: midnight-blue plate with gold vines, a helm crowned by the two moons, long war coat, ice-crystal wings and staff.
from parts import *
import bodies
BLUE, NAVY, DARK, GOLD, SILVER, CLOTH, ICE, BONE = '#0a55c8', '#0a2c78', '#23283c', '#ffc873', '#dfe8ff', '#0a3486', '#2a9cff', '#1b2140'

def build():
    b = bodies.mage(); J = b.J; m = Model(b); K = Kit(b, m, BLUE, NAVY, GOLD, SILVER, trim=.0085, glow=.3, long=2, small=7, claw=3); H0, S, y, hit = K.h0, J['sp3'][1], K.y, K.hit
    m.J['paul.L'] = J['arm.L'] * 1.; m.J['paul.R'] = J['arm.R'] * 1.
    m.skin(lambda p, n: not (n.startswith('toe') or n.startswith('foot') and p[1] < .10), DARK, 'armor', 'mail', sub=0); CH = {'sp3': .8, 'sp2': .2}
    # body: long ribbed cuirass, breast shield with a gold sun-moon, layered waist
    K.ring(H0 + .06, lambda a: S + .10 - .13 * g_(abs(a) - PI / 2, .5), .008, NAVY, {'sp3': .5, 'sp2': .5}, nv=14, orn=7)
    for k in range(4): h = H0 + .055 + k * .040; K.ring(lambda a: h - .045 * g_(a, .25) - .025 * g_(abs(a) - PI, .22), lambda a: h + .056 - .030 * g_(a, .28), lambda u, v, a, k=k: .011 + .007 * (1 - v) + .009 * np.exp(-(a / .10) ** 2), BLUE if k % 2 else NAVY, {'sp2': .15 + k * .12, 'sp1': .55 - k * .09, 'hips': .3 - k * .03}, nu=60, nv=3, orn=7, glow=.2)
    m.add(wrap(K.T, K.A, K.B, (0, 0, 1), (-1.30, 1.30), lambda a: y(S - .120 - .085 * g_(a, .34) + .060 * sst(.6, 1.3, abs(a))), lambda a: y(S + .150 - .030 * g_(a, .25) - .080 * sst(.7, 1.3, abs(a))), lambda u, v, a: .022 + .010 * v + .014 * np.exp(-(np.abs(a) / .14)), 64, 28, 12), 'enamel', BLUE, CH, trim=.010, orn=1, glow=.45)
    m.add(wrap(K.T, K.A, K.B, (0, 0, -1), (-1.25, 1.25), lambda a: y(S - .15 - .05 * g_(a, .3)), lambda a: y(S + .16 - .07 * sst(.6, 1.25, abs(a))), lambda u, v, a: .022 + .012 * np.exp(-(np.abs(a) / .14)), 48, 20, 10), 'enamel', BLUE, CH, trim=.009, orn=6, glow=.3)
    c = hit(S + .020, 0, .040); m.add(gem(c, .027, h=.9, k=8), 'gem', ICE, 'sp3', glow=1); m.add(lathe([(.046, -.014), (.046, .004), (.038, .013), (.028, .010)], c - [0, 0, .004], k=16, ax=(0, 0, 1)), 'gold', GOLD, 'sp3')
    for q, w in (([(.02, .030), (.075, .085), (.150, .070), (.175, .015)], .013), ([(.030, .005), (.090, .020), (.140, -.020)], .012), ([(.020, -.025), (.055, -.075), (.030, -.150)], .013), ([(.010, .040), (.030, .085), (.020, .130)], .010), ([(.055, -.055), (.100, -.075), (.120, -.125)], .009)): K.curl(c, q, w)
    # belt, long coat panels in cloth with plate tassets on top
    K.ring(lambda a: H0 - .015 - .030 * g_(a, .3), H0 + .062, lambda u, v, a: .015 + .008 * np.sin(PI * v), GOLD, 'hips', mat='gold', nv=4, trim=0, orn=5); q = hit(H0 + .020, 0, .034); m.add(gem(q, .026, h=.9, k=8), 'gem', ICE, 'hips', glow=1)
    for e, w in (([(.02, .02), (.07, .040), (.125, .010)], .016), ([(.018, -.010), (.060, -.040), (.045, -.100)], .015)): K.curl(q, e, w, .32, 'hips')
    W = skirt(H0)
    for a, l, w, fl in ((0, .62, .085, .10), (PI, .74, .110, .16)): g = K.panel(a, H0 + .01, l, w, CLOTH, W, .022, fl, n=22, m=5, tip=.90); m.add(g[0], *g[1:4], **g[4])
    for a, l, w, fl in ((.78, .60, .080, .15), (1.45, .66, .090, .17), (2.10, .70, .092, .18), (2.68, .72, .085, .17)): g = K.panel(a, H0 + .005, l, w, CLOTH, W, .016, fl, n=20, m=4, tip=.92, sway=.02); m.both(g[0], *g[1:4], **g[4])
    for a, l, w in ((.52, .30, .058), (1.05, .34, .066), (1.62, .36, .070), (2.20, .34, .066), (2.75, .30, .056)):
        for lay, (lk, wk, o, col, tl) in enumerate(((1, 1, .030, NAVY, 2), (.64, .72, .044, BLUE, 7))): g = K.panel(a, H0 + .015, l * lk, w * wk, col, {'hips': .55, 'thigh.L': .45}, o, .045, 'enamel', tl, 14, 3, .22, .55, .009, .009, .3); m.both(g[0], *g[1:4], **g[4])
    # high collar like a fan behind the jaw
    N0, N1 = J['neck'] + [0, -.075, -.016], J['neck'] + [0, .115, .006]
    for k, (r0, r1, t1, col) in enumerate(((.082, .098, .66, NAVY), (.106, .140, .50, BLUE))): m.add(wrap(None, N0, N1, (0, 0, 1), 'all', .0, lambda a, t1=t1: t1 + .55 * float(sst(.9, 2.4, abs(a))) - .22 * g_(a, .6), None, 48, 7, rad=lambda t, a, r0=r0, r1=r1: r0 + (r1 - r0) * t + .06 * max(0, .3 - t) ** 1.2), 'enamel', col, {'sp3': .8, 'neck': .2}, trim=.008, orn=7)
    # shoulders: a round plate, then two tall blades standing like tower shields
    A_ = J['arm.L']; P0, P1, up = A_ + [-.150, .055, -.02], A_ + [.190, -.030, -.02], (.12, 1, 0)
    for k, (t0, t1, r, fl, pt, col) in enumerate(((.62, 1.00, .098, .008, .10, NAVY), (.38, .82, .118, .016, .10, BLUE), (.02, .56, .142, .040, .16, BLUE))):
        m.both(wrap(None, P0, P1, up, (-1.9, 1.9), lambda a: t0 + .04 * (a / 2) ** 2, lambda a, t1=t1, pt=pt: t1 + pt * g_(a, .30) - .12 * (abs(a) / 2) ** 3, None, 44, 10, rad=lambda t, a, r=r, fl=fl, t0=t0, t1=t1: r * (.68 + .32 * math.sin(min(1, max(0, (t - t0) / (t1 - t0)) * .9 + .12) * PI / 1.7)) * (1 - .12 * (a / 2) ** 2) + fl * max(0, (t - t0) / (t1 - t0)) ** 2.2 * g_(a, 1.1) + .012 * math.exp(-abs(a) / .12)), 'enamel', col, 'paul.L', trim=.009, orn=3 if k == 2 else 7, glow=.35)
    for x, z, l, w, col, ti in ((-.035, .045, .30, .062, BLUE, 6), (.040, -.010, .36, .072, NAVY, 6), (.105, -.065, .28, .056, BLUE, 6)):
        p = A_ + [x, .135, z]; m.both(leaf([p, p + [.028, l * .5, -.012], p + [.075, l, -.045]], petal(w, .42), (.55, .10, 1), 18, 4, camber=.18, thick=.012), 'enamel', col, 'paul.L', trim=.010, orn=ti, glow=.35)
    for s_, pts, w in ((0, [(-.09, .125, .085), (.0, .185, .105), (.11, .150, .090)], .016), (0, [(-.02, .150, .100), (.05, .255, .105), (.03, .360, .060)], .016), (0, [(.12, .110, .02), (.20, .150, .0), (.27, .260, -.03)], .018), (0, [(.10, .02, .120), (.17, -.04, .115), (.18, -.13, .09)], .015)): m.both(leaf([A_ + ar(q_) for q_ in pts], knife(w, .6), (.3, .1, 1), 14, 3, thick=.011), 'gold', GOLD, 'paul.L')
    m.both(gem(A_ + [.020, .150, .112], .022, (.2, .3, 1), .9, 8), 'gem', ICE, 'paul.L', glow=1)
    # arms and legs
    K.hand(NAVY, GOLD); fo, FA, o = K.arm(BLUE, NAVY)
    for k in range(3): p = fo + FA * (.20 + k * .24); m.both(leaf([p + o * .030, p + o * .075 - FA * .05, p + o * (.125 - k * .015) - FA * .24], knife(.020), np.cross(o, FA), 10, 3, thick=.008, one=.3), 'gold', GOLD, 'fore.L')
    hp, kn, an, fa, fb = K.leg(BLUE, NAVY, '#15182a')
    for q, r, w, u in (((0, .06, .030), (.004, .175, .005), .028, (0, 0, 1)), ((.048, .030, .005), (.085, .130, -.035), .020, (.6, 0, 1)), ((-.045, .030, .005), (-.075, .120, -.028), .018, (-.6, 0, 1))): kf = kn + [.004, .015, .078]; m.both(leaf([kf + ar(q) * .2 - [0, .03, 0], kf + q, kf + r], knife(w), u, 12, 3, thick=.010), 'gold', GOLD, {'thigh.L': .45, 'shin.L': .55})
    p = fb + [.003, .012, -.030]; m.both(leaf([p, p + [.002, .020, .040], p + [.004, .055, .085]], knife(.026), (0, 1, -.4), 10, 3, thick=.014), 'gold', GOLD, 'toe.L')
    # helm: smooth mask, and the two moons as horns
    C = ar([0, J['head'][1] + .040, J['head'][2] - .004]); H = b.tree('head', 'neck'); fr = lambda a: 1 - float(sst(.80, 1.10, abs(a))); e0 = lambda a, e, r: C + ar([math.sin(a) * math.cos(e), math.sin(e), math.cos(a) * math.cos(e)]) * r; tag = dict(tag='helm')
    m.add(orb(H, C, 'all', lambda a: -.95 + fr(a) * (1.05 - .22 * g_(a, .16)), PI / 2, lambda u, v, a, e: .022 + .013 * np.exp(-(np.abs(a) / .10)) * (e > -.2), 52, 20, 5), 'enamel', BLUE, 'head', trim=.008, orn=6, glow=.3, **tag)
    m.add(orb(H, C, (-1.12, 1.12), lambda a: -1.10 + .25 * abs(a) - .10 * g_(a, .2), lambda a: -.14 + .04 * abs(a) - .08 * g_(a, .14), lambda u, v, a, e: .024 + .034 * np.exp(-(np.abs(a) / .26)) * (1 - .5 * v), 44, 14, 6), 'enamel', DARK, 'head', trim=.007, orn=7, **tag)
    for s in (1, -1):
        m.add(leaf([e0(s * .10, -.085, .116), e0(s * .32, -.030, .116), e0(s * .62, .055, .110)], lambda v: .0062 * math.sin(PI * min(1, .2 + v * .8)), (s * .3, 0, 1), 8, 2, thick=.002), 'glow', '#7fd8ff', 'head', glow=1, **tag)
        for pts, w, col, mat in (([(.02, -.10, .150), (.32, .07, .145), (.80, .28, .138), (1.15, .62, .165)], .017, GOLD, 'gold'), ([(.03, .10, .146), (.30, .34, .148), (.75, .60, .160)], .014, GOLD, 'gold'), ([(.66, -.12, .138), (.74, -.52, .150), (.30, -1.02, .165)], .026, BLUE, 'enamel'), ([(.98, -.16, .136), (1.06, -.58, .150), (.66, -1.05, .172)], .024, NAVY, 'enamel'), ([(.06, -.32, .168), (.09, -.62, .176), (.05, -.98, .172)], .009, GOLD, 'gold')): m.add(leaf([e0(s * a, e, r) for a, e, r in pts], knife(w, .6), (s * math.sin(pts[1][0]), .15, math.cos(pts[1][0])), 16, 3, thick=.008, camber=.12), mat, col, 'head', trim=.006 if mat == 'enamel' else 0, orn=7 if mat == 'enamel' else 0, **tag)
    h0 = C + [.062, .085, .012]  # horns bend out, then in: a crescent each side
    m.both(tube([h0 - [.012, .02, 0], h0 + [.085, .040, -.012], h0 + [.145, .135, -.020], h0 + [.125, .235, -.012], h0 + [.060, .305, .004]], lambda v: .019 * (1 - v) ** .75 + .0012, 34, 9, rings=16, ringh=.16), 'gold', GOLD, 'head', **tag)
    m.both(tube([h0 - [.02, .01, -.01], h0 + [.030, .070, .018], h0 + [.030, .150, .030], h0 + [.008, .205, .040]], lambda v: .012 * (1 - v) ** .75 + .001, 20, 8, rings=9, ringh=.14), 'gold', GOLD, 'head', **tag)
    for q, r, w in (((.120, .055, -.03), (.215, .115, -.06), .020), ((.150, .130, -.02), (.235, .215, -.03), .017)): m.both(leaf([h0 + ar(q) * .7, h0 + q, h0 + r], knife(w), (.2, .3, 1), 10, 3, thick=.009), 'gold', GOLD, 'head', **tag)
    p = e0(0, .42, .142); m.add(leaf([p - [0, .03, 0], p + [0, .10, .012], p + [0, .22, -.02]], petal(.026, .4), (0, 0, 1), 14, 3, thick=.011), 'enamel', BLUE, 'head', trim=.007, orn=7, glow=.4, **tag); m.add(gem(e0(0, .24, .146), .018, (0, .25, 1), .9, 8), 'gem', ICE, 'head', glow=1, **tag)
    for k in range(3): m.add(orb(H, C, (PI - 1.7, PI + 1.7), -.70 - k * .18, lambda a, k=k: -.42 - k * .18 - .05 * math.cos((a - PI) * 6), lambda u, v, a, e, k=k: .028 + .010 * k + .022 * (1 - v) ** 2, 34, 5, 6), 'enamel', BLUE if k != 1 else NAVY, {'head': .7 - k * .2, 'neck': .3 + k * .2}, trim=.007, orn=7, **tag)
    # wings: plates of blue ice on a gold spine, each shard apart from the next
    W1, W2, W3 = ar([.070, S + .06, -.155]), ar([.34, S + .40, -.34]), ar([.56, S + .78, -.40]); wt = dict(tag='wing')
    for n, w in (('wing1', W1), ('wing2', W2), ('wing3', W3)): m.J[n + '.L'] = w; m.J[n + '.R'] = w * [-1, 1, 1]
    wf = lambda n: {n + '.L': 1}
    for a_, b_, n in ((W1, W2, 'wing1'), (W2, W3, 'wing2')): m.both(tube([a_, (a_ + b_) / 2 + [.02, -.02, .01], b_], lambda v: .026 - .006 * v, 12, 8, rings=5, ringh=.25), 'gold', GOLD, wf(n), **wt); m.both(leaf([b_ - (b_ - a_) * .1, b_ + (b_ - a_) * .12 + [.02, .04, 0], b_ + (b_ - a_) * .30 + [.06, .12, .02]], knife(.026), (0, .2, 1), 10, 3, thick=.014), 'gold', GOLD, wf(n), **wt)
    for k in range(9):
        f = k / 8; root = (W1 + (W2 - W1) * f * 2 if f < .5 else W2 + (W3 - W2) * (f * 2 - 1)); an_ = -.95 + f * 2.05; l = (.62, .74, .86, .98, 1.08, 1.12, 1.06, .92, .70)[k]; d = ar([math.cos(an_), math.sin(an_), -.30]); n = 'wing1' if k < 3 else 'wing2' if k < 6 else 'wing3'; r = root + d * .03
        m.both(leaf([r, r + d * l * .5 + [0, -.02, .02], r + d * l], petal(.066 + .020 * math.sin(f * PI), .30), (0, 0, 1), 18, 4, thick=.020), 'gem', '#0a62e8', wf(n), orn=8, glow=.55, **wt); m.both(leaf([r + d * l * .10 + [0, 0, .020], r + d * l * .42 + [0, -.02, .042], r + d * l * .80 + [0, 0, .012]], petal(.022, .3), (0, 0, 1), 10, 2, thick=.010), 'gem', '#58c4ff', wf(n), orn=8, glow=1, **wt)
        m.both(leaf([r - d * .05, r + d * .06, r + d * .20], knife(.036), (0, 0, 1), 8, 3, thick=.026), 'gold', GOLD, wf(n), **wt)
    # staff: dark shaft, gold claws, a crown of ice
    M, C = hand_frame(b, 'R'); HR = 'hand.R'; D = lambda g, *a, **k: m.add(place(g, M, C), *a, **k); top = .62
    D(tube([(0, -.92, 0), (0, -.2, 0), (0, top, 0)], lambda v: .0145, 40, 9, rings=9, ringh=.10), 'bone', BONE, HR); D(lathe([(0, -.16), (.018, -.09), (.030, -.02), (.022, .03), (.030, .05), (.016, .08)], (0, -.95, 0), k=8), 'gold', GOLD, HR)
    for z in (-.45, .22, .46): D(lathe([(.016, -.03), (.024, -.012), (.029, 0), (.024, .012), (.016, .03)], (0, z, 0), k=10), 'gold', GOLD, HR)
    D(lathe([(.016, -.06), (.034, -.02), (.046, .02), (.036, .05), (.050, .07), (.030, .09)], (0, top, 0), k=8), 'gold', GOLD, HR)
    for k in range(6):
        a = k * PI / 3; d = ar([math.cos(a), 0, math.sin(a)]); u = ar([0, 1, 0]); t = ar([0, top + .06, 0]); big = k % 3 == 0
        D(leaf([t + d * .030, t + d * (.130 if big else .095) + u * .07, t + d * (.150 if big else .085) + u * (.24 if big else .19), t + d * (.070 if big else .045) + u * (.40 if big else .30)], knife(.024 if big else .018, .6), np.cross(d, u), 18, 3, thick=.013, one=.2), 'gold', GOLD, HR)
        if big: D(leaf([t + d * .10 + u * .03, t + d * .20 + u * .05, t + d * .27 + u * .16], knife(.020), np.cross(d, u), 10, 3, thick=.010), 'gold', GOLD, HR)
    for x, z, h, l, w, tx in ((0, 0, .05, .50, .062, 0), (.030, .012, .08, .30, .036, .10), (-.032, -.010, .07, .27, .034, -.11), (.004, .034, .08, .24, .032, .02), (0, -.036, .08, .25, .032, -.02)):
        p = ar([x, top + h, z])
        for up in ((0, 0, 1), (1, 0, 0)): D(leaf([p, p + [tx * .4, l * .45, z * .8], p + [tx, l, z * 2.2]], petal(w, .38), up, 14, 3, thick=w * .75), 'gem', '#0c6cff' if x == 0 and z == 0 else '#2f9cff', HR, orn=8, glow=.8)
    return m
