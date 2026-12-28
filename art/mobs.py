# Monsters of the farming map: light models (a few thousand triangles) with their moves baked into a picture of bone matrices.
# blender -b --factory-startup -P art/mobs.py -- scuttler hound husk brute boss
import sys, os, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
from parts import *
from mathutils.kdtree import KDTree
import bpy
OUT = os.path.join(HERE, '..', 'models', 'mobs'); L = Lib(); UP = ar([0, 1, 0]); sin, cos = math.sin, math.cos
MATS = MAT

# ---------- light meshes ----------
def evald(ob):
    dg = bpy.context.evaluated_depsgraph_get(); ev = ob.evaluated_get(dg); m = ev.to_mesh(); m.calc_loop_triangles(); P = ar([v.co[:] for v in m.vertices]); n = ar([v.normal[:] for v in m.vertices]); F = ar([t.vertices[:] for t in m.loop_triangles]); return P, F, n
def obj(P, F, E=()):
    me = bpy.data.meshes.new('o'); me.from_pydata([tuple(p) for p in P], [tuple(e) for e in E], [tuple(int(i) for i in f) for f in F]); ob = bpy.data.objects.new('o', me); bpy.context.scene.collection.objects.link(ob); return ob
def reduce(q, ratio):
    """Fewer triangles; every new point copies the paint and bones of the closest old one."""
    if ratio >= .98 or len(q['F']) < 24: return q
    key, inv = np.unique(np.round(q['P'], 5), axis=0, return_inverse=True); inv = inv.ravel(); F = inv[q['F']]; F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]
    ob = obj(key, F); m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = ratio; P, F, n = evald(ob); bpy.data.objects.remove(ob); k = KDTree(len(q['P']))
    for i, p in enumerate(q['P']): k.insert(Vector(p), i)
    k.balance(); ix = ar([k.find(Vector(p))[1] for p in P]); s = np.sign((n * q['n'][ix]).sum(1)); n = n * np.where(s == 0, 1, s)[:, None]
    return dict(q, P=P, F=F, n=n, uv=q['uv'][ix], A=q['A'][ix], c=q['c'][ix], W=q['W'][ix])
def organic(nodes, edges, sub=2, root=0):
    """Living shape from a stick figure: nodes [(x, y, z, rx, ry)]."""
    ob = obj([n[:3] for n in nodes], [], edges); m = ob.modifiers.new('k', 'SKIN'); m.use_smooth_shade = True; d = ob.data.skin_vertices[0].data
    for i, n in enumerate(nodes): d[i].radius = n[3:5]; d[i].use_root = i == root
    s = ob.modifiers.new('s', 'SUBSURF'); s.levels = sub; P, F, n = evald(ob); bpy.data.objects.remove(ob); return dict(P=P, F=F, n=n, uv=np.zeros((len(P), 2)), e=np.full(len(P), 9.))

class Mob:
    """A model on its own small skeleton. bones: {name: (parent, (x, y, z))}, parents first."""
    def __init__(s, bones): s.B = {k: (p, ar(v, dtype=float)) for k, (p, v) in bones.items()}; s.N = list(bones); s.ix = {n: i for i, n in enumerate(s.N)}; s.J = {k: v[1] for k, v in s.B.items()}; s.p = []; s.kids = {n: [k for k in s.N if s.B[k][0] == n] for n in s.N}
    def near(s, P, bones=None, w=.07):
        """Weights by distance to each bone."""
        P = np.asarray(P); D = []; N = bones or s.N
        for n in N:
            a = s.J[n]; ends = [s.J[k] for k in s.kids[n]] or [a]; D.append(np.min([np.linalg.norm(P - a - np.clip((P - a) @ (b - a) / max((b - a) @ (b - a), 1e-9), 0, 1)[:, None] * (b - a), axis=1) for b in ends], 0))
        D = np.stack(D, 1); X = np.exp(-((D - D.min(1, keepdims=True)) / w) ** 2); W = np.zeros((len(P), len(s.N)))
        for i, n in enumerate(N): W[:, s.ix[n]] = X[:, i]
        return W / W.sum(1, keepdims=True)
    def add(s, g, mat, col, bone, trim=0., orn=0., glow=0., mirror=False):
        n = len(g['P']); W = np.zeros((n, len(s.N)))
        if bone is None: W = s.near(g['P'])
        elif isinstance(bone, tuple): W = s.near(g['P'], list(bone))
        else:
            for k, x in ({bone: 1} if isinstance(bone, str) else bone).items(): W[:, s.ix[k]] = x
        A = np.c_[np.clip(g['e'] / trim, 0, 9) if trim else np.full(n, 9.), np.full(n, float(MATS[mat])), np.full(n, orn / 8), np.full(n, glow)]; q = dict(P=g['P'], F=g['F'], n=g['n'], uv=g['uv'], A=A, c=np.broadcast_to(rgb(col), (n, 3)).copy(), W=W); s.p.append(q)
        if mirror: X = ar([-1, 1, 1]); mi = [s.ix[k[:-1] + ('R' if k[-1] == 'L' else 'L') if k[-2:] in ('.L', '.R') else k] for k in s.N]; s.p.append(dict(q, P=q['P'] * X, F=q['F'][:, ::-1], n=q['n'] * X, W=W[:, mi]))
        return s
    def both(s, *a, **k): return s.add(*a, mirror=True, **k)
def from_model(m):
    """Take the parts of a hero style model over to the light format."""
    keep = [n for n in NAMES if n in BONES]; o = Mob({n: (BONES[n][0], m.b.J[n]) for n in keep})
    for q in m.p:
        W = q['W'].copy()
        for s in 'LR': W[:, IX[f'clav.{s}']] += .58 * W[:, IX[f'paul.{s}']]; W[:, IX[f'arm.{s}']] += .42 * W[:, IX[f'paul.{s}']]
        o.p.append(dict(q, W=W[:, [IX[n] for n in keep]]))
    return o
def ao(m, n=28, dist=.3, floor=.10):
    P = np.vstack([q['P'] for q in m.p]); o = 0; F = []
    for q in m.p: F.append(q['F'] + o); o += len(q['P'])
    t = BVHTree.FromPolygons([Vector(p) for p in P], np.vstack(F).tolist()); r = np.random.default_rng(3); D = nrm(r.normal(size=(n * 2, 3))); D[:, 1] = np.where(np.random.default_rng(1).random(n * 2) < .35, np.abs(D[:, 1]), D[:, 1])
    for q in m.p:
        k = np.ones(len(q['P'])); d = D @ q['n'].T
        for i in range(len(k)):
            p = q['P'][i] + q['n'][i] * .006; h = c = 0
            for a in np.nonzero(d[:, i] > .15)[0]: x = t.ray_cast(Vector(p), Vector(D[a]), dist); c += 1; h += 0 if x[0] is None else 1 - (x[3] / dist) ** 1.5
            k[i] = 1 - h / max(c, 1)
        q['ao'] = floor + (1 - floor) * k ** 1.2

# ---------- moves ----------
def euler(x=0., y=0., z=0.): return axrot((0, 1, 0), y) @ axrot((1, 0, 0), x) @ axrot((0, 0, 1), z)
def fk(m, R, root=(0, 0, 0), world={}):
    """Local turns to skin matrices. world: bones whose turn is given in world axes."""
    W, P, M = {}, {}, np.zeros((len(m.N), 3, 4))
    for i, n in enumerate(m.N):
        p, at = m.B[n]
        if p: P[n] = P[p] + W[p] @ (at - m.B[p][1]); W[n] = W[p] @ R.get(n, np.eye(3))
        else: P[n] = at + ar(root); W[n] = R.get(n, np.eye(3))
        if n in world: W[n] = world[n](W, P) if callable(world[n]) else world[n]
        M[i, :, :3] = W[n]; M[i, :, 3] = P[n] - W[n] @ at
    return M
def bake(m, name, n, f, fps=30, loop=True): return dict(n=name, fps=fps, loop=loop, M=np.stack([f(i / n if loop else i / (n - 1)) for i in range(n)]))
def human(m, name, src, tweak=None, stride=1, cut=None, loop=True, speed=1.):
    """A library clip for a two legged monster. tweak(u, R, hip, world) may bend it."""
    c = L.clip(src, m.J); q, hip = c['q'], c['hip']; ix = {b: i for i, b in enumerate(BONES)}; N = len(q) - (1 if loop else 0); a, b = cut or (0, 1); fr = np.arange(int(a * N), int(b * N), stride); out = []
    for i in fr:
        R = {k: qmat(q[i][ix[k]]) for k in m.N}; h = hip[i].copy(); w = {}
        if tweak: tweak((i - fr[0]) / max(1, fr[-1] - fr[0]), R, h, w)
        out.append(fk(m, R, h, w))
    return dict(n=name, fps=30 / stride * speed, loop=loop, M=np.stack(out))
def aimed(m, bone, kid, d): return lambda W, P: rot(m.J[kid] - m.J[bone], nrm(d))
def gripped(m, s, y, d): # hand turned so the weapon points along y while the hand itself looks along d
    M, _ = hand_frame(m, s); y = nrm(y); d = ar(d, dtype=float); d = nrm(d - y * (d @ y)); return np.stack([d, y, np.cross(d, y)], 1) @ M.T
def key(u, ks):
    """Smooth value through [(time, value)]."""
    for (a, x), (b, y) in zip(ks, ks[1:]):
        if u <= b: t = float(sst(a, b, u)); return ar(x, dtype=float) * (1 - t) + ar(y, dtype=float) * t
    return ar(ks[-1][1], dtype=float)

def save(m, name, clips, tris, info):
    T = sum(len(q['F']) for q in m.p); fine = [q for q in m.p if q.get('fine')]; keep = sum(len(q['F']) for q in fine); r = min(1, max(.05, (tris - keep) / max(1, T - keep))); m.p = [q if q.get('fine') else reduce(q, min(1, max(r, 40 / max(1, len(q['F']))))) for q in m.p]; ao(m)
    P = np.vstack([q['P'] for q in m.p]); F = []; o = 0
    for q in m.p: F.append(q['F'] + o); o += len(q['P'])
    F = np.vstack(F); c = lambda k: np.vstack([q[k] for q in m.p]); A = c('A'); A = np.c_[np.clip(A[:, 0] * 28, 0, 255), A[:, 1] * 16, np.clip(A[:, 2], 0, 1) * 255, np.clip(A[:, 3], 0, 1) * 255]; W = c('W'); ix = np.argsort(-W, 1)[:, :2]; w = np.take_along_axis(W, ix, 1); w = w / (w.sum(1, keepdims=True) + 1e-9); wb = np.round(w[:, 0] * 255)
    M = np.concatenate([k['M'] for k in clips]).astype('<f2'); rows = len(M); tex = M.reshape(rows, len(m.N) * 3, 4)
    blob = bytearray()
    def put(a):
        while len(blob) % 4: blob.append(0)
        q = len(blob); blob.extend(a.tobytes()); return q
    at = 0; head = dict(name=name, bones=len(m.N), rows=rows, clips={}, n=len(P), tri=len(F), h=round(float(P[:, 1].max()), 3), **info)
    for k in clips: head['clips'][k['n']] = dict(at=at, f=len(k['M']), fps=round(k['fps'], 2), loop=k['loop']); at += len(k['M'])
    assert len(P) < 65536; head.update(pos=put(P.astype('<f4')), nor=put(np.c_[np.round(c('n') * 127), np.zeros(len(P))].astype('i1')), uv=put(c('uv').astype('<f4')), a=put(np.round(A).astype('u1')), col=put(np.c_[np.clip(np.sqrt(np.clip(c('c'), 0, 1)) * 255, 0, 255), np.round(np.concatenate([q['ao'] for q in m.p]) * 255)].astype('u1')), bw=put(np.c_[ix, wb, 255 - wb].astype('u1')), idx=put(F.astype('<u2')), anim=put(tex))
    h = json.dumps(head, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4); os.makedirs(OUT, exist_ok=True); open(f'{OUT}/{name}.bin', 'wb').write(struct.pack('<I', len(h)) + h + bytes(blob)); print(f'{name}: {T} -> {len(F)} triangles, {len(P)} points, {len(m.N)} bones, {rows} poses, {(len(h) + len(blob)) / 1e6:.2f} MB, height {head["h"]}')

# ---------- 1. rust scuttler: a low beetle of rusted plates ----------
RUST, RUST2, IRON, COAL, BONE_, EMBER, EMB2, GOLDM = '#a8481c', '#6e2f16', '#4a4548', '#241d1e', '#c9b48c', '#ff6a18', '#ff3a10', '#c08a48'
def egg(C, r, th, e0, e1, off=0, nu=20, nv=10, tilt=0.): # part of an egg shaped shell
    g = orb(None, (0, 0, 0), th, e0, e1, off, nu, nv, rad=lambda e, t: 1., squash=(1, 1, 1), lip=False); M = axrot((1, 0, 0), tilt); g = dict(g, P=(g['P'] * ar(r)) @ M.T + ar(C)); g['n'] = nrm((g['n'] / ar(r))) @ M.T; g['e'] = g['e'] * min(r); return g
def scuttler():
    B = {'body': (None, (0, .40, .0)), 'head': ('body', (0, .40, .40)), 'tail': ('body', (0, .44, -.18)), 'jaw.L': ('head', (.10, .34, .56)), 'jaw.R': ('head', (-.10, .34, .56))}
    legs = [(.22, .24, .62, .52), (.25, .02, .80, .04), (.22, -.18, .68, -.52)]  # hip x, z, foot x, z
    for i, (x, z, fx, fz) in enumerate(legs):
        for s, g in (('L', 1), ('R', -1)): B[f'a{i}.{s}'] = ('body', (g * x, .38, z)); B[f'b{i}.{s}'] = (f'a{i}.{s}', (g * (x + (fx - x) * .52), .66 - .05 * i, z + (fz - z) * .52))
    m = Mob(B); rid = lambda u, v, a, e: .06 * np.exp(-(np.abs(u - .5) / .05) ** 1.) + .03 * np.cos(v * 26)
    m.add(egg((0, .34, .02), (.27, .15, .42), 'all', -PI / 2, PI / 2, 0, 16, 8), 'leather', COAL, 'body', glow=.5)
    for k, (z, r, h, t) in enumerate([(-.36, .30, .30, -.30), (-.16, .37, .33, -.12), (.08, .36, .30, .10)]): m.add(egg((0, .38, z), (r, h, .34), 'all', .05 + .05 * k, 1.5, lambda u, v, a, e: .05 * np.exp(-(np.abs(np.cos(a)) / .18)) * 0 + .035 * np.cos(a * 9) * (1 - v), 28, 9, t), 'enamel', RUST if k != 1 else RUST2, 'tail' if k == 0 else 'body', trim=.03, orn=6 if k == 1 else 3)
    m.add(egg((0, .40, .36), (.22, .19, .24), 'all', -.5, 1.4, lambda u, v, a, e: .04 * np.cos(a * 5), 20, 8, .25), 'enamel', RUST2, 'head', trim=.03, orn=7)
    for z, h, l in ((-.34, .66, .26), (-.16, .70, .34), (.04, .67, .30), (.20, .60, .20)):
        m.add(leaf([(0, h - .06, z), (0, h + l * .5, z - .10), (0, h + l * .8, z - .30)], knife(.05), (1, 0, 0), 8, 2, thick=.016), 'steel', IRON, 'body' if z > -.3 else 'tail', trim=.008)
        m.both(leaf([(.16, h - .10, z), (.27, h + l * .28, z - .08), (.36, h + l * .42, z - .24)], knife(.04), (1, -.6, 0), 7, 2, thick=.014), 'steel', IRON, 'body' if z > -.3 else 'tail', trim=.008)
    m.both(gem((.11, .47, .56), .034, (.5, .3, 1), .8, 6), 'glow', EMBER, 'head', glow=1); m.both(gem((.165, .43, .50), .022, (.9, .2, .6), .8, 6), 'glow', EMBER, 'head', glow=1)
    for y, z, r in ((.44, -.62, .075), (.36, -.58, .055)): m.add(gem((0, y, z), r, (0, .1, -1), .9, 7), 'glow', EMB2, 'tail', glow=.7)
    m.both(tube([(.09, .34, .52), (.20, .31, .68), (.15, .28, .84), (.04, .28, .90)], lambda v: .040 * (1 - v) ** .6 + .004, 9, 6), 'bone', BONE_, 'jaw.L')
    for i, (x, z, fx, fz) in enumerate(legs):
        a, k, f = ar([x, .38, z]), B[f'b{i}.L'][1], ar([fx, .0, fz]); k = ar(k); o = nrm(ar([fx - x, 0, fz - z]))
        m.both(tube([a, a * .5 + k * .5 + [0, .05, 0], k], lambda v: .045 + .012 * sin(v * PI), 5, 6), 'enamel', RUST2, f'a{i}.L', trim=0); m.both(leaf([k - o * .02 + [0, .10, 0], k + o * .10 + [0, -.06, 0], f * .6 + k * .4 + o * .05, f], lambda v: .050 * (1 - v) ** .7 + .006, o, 7, 2, thick=.030, ridge=.01), 'steel', IRON, f'b{i}.L', trim=.012)
        m.both(leaf([k + [0, -.02, 0], k + o * .06 + [0, .09, 0], k + o * .05 + [0, .22, 0]], knife(.030), o, 5, 2, thick=.012), 'enamel', RUST, f'b{i}.L')
    def gait(ph, k, lift=1.): # two groups of three legs
        R = {}
        for i in range(3):
            for s, g in (('L', 1), ('R', -1)):
                t = 2 * PI * (ph + (.5 if (i + (g > 0)) % 2 else 0)); R[f'a{i}.{s}'] = euler(0, -g * k * .50 * sin(t) * 1., 0) @ axrot((0, 0, 1), g * lift * .30 * max(0, cos(t))); R[f'b{i}.{s}'] = axrot((0, 0, 1), -g * lift * .28 * max(0, cos(t)))
        return R
    J = lambda o: {'jaw.L': axrot((0, 1, 0), o), 'jaw.R': axrot((0, 1, 0), -o)}
    idle = lambda u: fk(m, {'body': euler(.02 * sin(2 * PI * u)), 'head': euler(.05 * sin(2 * PI * u + 1), .12 * sin(2 * PI * u)), 'tail': euler(.05 * sin(4 * PI * u)), **J(.12 + .12 * sin(4 * PI * u))}, (0, .015 * sin(2 * PI * u), 0))
    run = lambda u: fk(m, {**gait(u, 1.), 'body': euler(.03 * sin(4 * PI * u), .05 * sin(2 * PI * u), .05 * sin(2 * PI * u)), 'tail': euler(.06 * cos(4 * PI * u), -.08 * sin(2 * PI * u)), **J(.2)}, (0, .02 * abs(sin(2 * PI * u)), 0))
    def bite(u): b = key(u, [(0, (0, 0, 0)), (.42, (-.34, .10, -.16)), (.58, (.22, .06, .34)), (.75, (.12, 0, .20)), (1, (0, 0, 0))]); o = key(u, [(0, .1), (.42, .85), (.56, -.25), (1, .1)]); r = gait(0, 0, 0); r['a0.L'] = r['a0.R'] = euler(b[0] * 2.0); return fk(m, {**r, 'body': euler(b[0]), 'head': euler(-b[0] * .6), **J(float(o))}, (0, b[1], b[2]))
    def die(u): k = float(sst(0, .55, u)); h = .55 * sin(min(1, u / .5) * PI); R = {'body': euler(.2 * k, .5 * k, PI * .98 * k), **J(.5 * k)}; [R.update({f'a{i}.{s}': axrot((0, 0, 1), g * .75 * k), f'b{i}.{s}': axrot((0, 0, 1), -g * (1.25 * k + .15 * sin(u * 40 + i) * (1 - u) * k))}) for i in range(3) for s, g in (('L', 1), ('R', -1))]; return fk(m, R, (0, h - .12 * k, 0))
    hurt = lambda u: fk(m, {'body': euler(-.25 * sin(u * PI), .2 * sin(u * PI)), **J(.6 * sin(u * PI))}, (0, .05 * sin(u * PI), -.08 * sin(u * PI)))
    return m, [bake(m, 'idle', 30, idle, 20), bake(m, 'run', 14, run, 34), bake(m, 'attack', 26, bite, 40, False), bake(m, 'hurt', 8, hurt, 30, False), bake(m, 'die', 22, die, 30, False)], 2600, dict(step=.9)

# ---------- 2. ash hound: burnt hide over glowing ribs, a bare horned skull ----------
def hound():
    B = {'pel': (None, (0, .84, -.52)), 'sp1': ('pel', (0, .88, -.22)), 'sp2': ('sp1', (0, .92, .12)), 'chest': ('sp2', (0, .90, .38)), 'neck': ('chest', (0, 1.0, .60)), 'head': ('neck', (0, 1.12, .84)), 'jaw': ('head', (0, 1.04, .88)), 't1': ('pel', (0, .86, -.68)), 't2': ('t1', (0, .76, -.94)), 't3': ('t2', (0, .62, -1.16))}
    for s, g in (('L', 1), ('R', -1)): B.update({f'fa.{s}': ('chest', (g * .15, .80, .42)), f'fb.{s}': (f'fa.{s}', (g * .18, .46, .32)), f'fc.{s}': (f'fb.{s}', (g * .18, .10, .40)), f'ha.{s}': ('pel', (g * .15, .80, -.50)), f'hb.{s}': (f'ha.{s}', (g * .19, .50, -.32)), f'hc.{s}': (f'hb.{s}', (g * .19, .28, -.64)), f'hd.{s}': (f'hc.{s}', (g * .19, .07, -.56))})
    m = Mob(B); N = [(0, .84, -.60, .10, .11), (0, .86, -.42, .155, .17), (0, .87, -.16, .115, .135), (0, .90, .10, .150, .185), (0, .87, .36, .185, .225), (0, .96, .56, .125, .15), (0, 1.08, .76, .095, .11), (0, 1.12, .90, .08, .08), (0, .86, -.72, .06, .06), (0, .76, -.94, .038, .038), (0, .62, -1.16, .022, .022), (0, .54, -1.32, .008, .008)]; E = [(i, i + 1) for i in range(7)] + [(0, 8), (8, 9), (9, 10), (10, 11)]
    for g in (1, -1):
        a = len(N); N += [(g * .14, .80, .42, .10, .12), (g * .18, .48, .32, .058, .066), (g * .18, .28, .37, .036, .040), (g * .18, .09, .40, .036, .036), (g * .18, .045, .50, .050, .034)]; E += [(4, a), (a, a + 1), (a + 1, a + 2), (a + 2, a + 3), (a + 3, a + 4)]
        a = len(N); N += [(g * .14, .78, -.48, .115, .15), (g * .19, .52, -.32, .068, .080), (g * .19, .29, -.63, .036, .040), (g * .19, .08, -.56, .036, .036), (g * .19, .045, -.46, .050, .034)]; E += [(1, a), (a, a + 1), (a + 1, a + 2), (a + 2, a + 3), (a + 3, a + 4)]
    m.add(organic(N, E, 1, 4), 'leather', '#1d1a1b', None, glow=1.)
    # skull: brow plate, cheeks, long upper jaw with teeth, horns swept back
    sk = lambda pts, w, up, **k: m.add(leaf(pts, w, up, k.pop('n', 9), 3, **k), 'bone', BONE_, 'head')
    m.add(egg((0, 1.15, .90), (.115, .10, .17), 'all', -.35, 1.5, lambda u, v, a, e: -.12 * np.exp(-((np.abs(a) - .75) / .25) ** 2) * np.exp(-((e - .25) / .25) ** 2), 22, 8, .1), 'bone', BONE_, 'head'); sk([(0, 1.17, .92), (0, 1.15, 1.08), (0, 1.08, 1.26)], lambda v: .075 * (1 - v) ** .5 + .018, (0, 1, .3), thick=.035)
    m.both(gem((.066, 1.175, 1.005), .024, (.6, .3, 1), .7, 6), 'glow', EMBER, 'head', glow=1)
    m.add(leaf([(0, 1.03, .88), (0, 1.0, 1.04), (0, 1.0, 1.20)], lambda v: .062 * (1 - v) ** .5 + .014, (0, -1, .2), 7, 2, thick=.022), 'bone', '#9a8464', 'jaw')
    for i in range(4): m.both(leaf([(.055 - i * .009, 1.10, 1.02 + i * .06), (.055 - i * .009, 1.05 - .02 * (i == 3), 1.03 + i * .06)], knife(.014), (1, 0, .3), 3, 1, thick=.006), 'bone', '#e8dcc0', 'head'); m.both(leaf([(.045 - i * .007, 1.02, 1.0 + i * .055), (.045 - i * .007, 1.07, 1.01 + i * .055)], knife(.012), (1, 0, .3), 3, 1, thick=.005), 'bone', '#e8dcc0', 'jaw')
    m.both(tube([(.07, 1.22, .88), (.15, 1.33, .76), (.20, 1.38, .58), (.19, 1.50, .42)], lambda v: .034 * (1 - v) ** .7 + .003, 10, 6, rings=9, ringh=.10), 'bone', '#6d5c48', 'head'); m.both(tube([(.10, 1.14, .88), (.19, 1.17, .78), (.24, 1.22, .66)], lambda v: .022 * (1 - v) + .002, 6, 5), 'bone', '#6d5c48', 'head')
    # spine blades, ribs, iron on the shoulders
    for z, y, h, b in ((.58, 1.09, .20, 'neck'), (.42, 1.11, .28, 'chest'), (.24, 1.10, .30, 'chest'), (.06, 1.08, .28, 'sp2'), (-.12, 1.02, .24, 'sp1'), (-.30, 1.02, .22, 'sp1'), (-.48, 1.00, .20, 'pel'), (-.64, .92, .16, 'pel'), (-.84, .84, .12, 't1')): m.add(leaf([(0, y - .07, z + .03), (0, y + h * .5, z - .06), (0, y + h * .85, z - .24)], knife(.050), (1, 0, 0), 7, 2, thick=.014), 'steel', IRON, b, trim=.008)
    for i in range(5): z = .34 - i * .115; r = .205 - .012 * i; m.both(tube([(.02, .90 + .19 - i * .01, z), (r * .85, 1.0, z + .01), (r * 1.04, .86, z + .03), (r * .72, .72, z + .07)], lambda v: .017 * (1 - v * .7), 8, 5), 'bone', BONE_, 'chest' if i < 2 else 'sp2' if i < 4 else 'sp1')
    for c, r, b in (((.17, .84, .42), (.075, .20, .17), 'fa.L'), ((.17, .80, -.48), (.075, .20, .18), 'ha.L')): m.both(egg(c, r, (-.2, 3.3), -1.1, 1.2, lambda u, v, a, e: .10 * np.cos(e * 6), 12, 9), 'enamel', '#5c2618', b, trim=.02, orn=3); m.both(leaf([ar(c) + [.05, .10, 0], ar(c) + [.16, .22, -.06], ar(c) + [.20, .36, -.18]], knife(.040), (1, -.5, 0), 7, 2, thick=.013), 'steel', IRON, b, trim=.008)
    for b, x, z in (('fc.L', .18, .50), ('hd.L', .19, -.46)):
        for k in (-1, 0, 1): m.both(leaf([(x + k * .034, .06, z), (x + k * .045, .05, z + .07), (x + k * .05, .005, z + .12)], knife(.013), (0, 1, .2), 4, 1, thick=.008), 'bone', '#4a4038', b)
    x = lambda a: axrot((1, 0, 0), a); s2 = lambda t: sin(2 * PI * t)
    def legs(f, h): # f, h: (swing, fold) per side
        R = {}
        for i, s in enumerate('LR'): a, b = f[i]; c, d = h[i]; R.update({f'fa.{s}': x(-a), f'fb.{s}': x(-b), f'fc.{s}': x(b * .8 + a * .4), f'ha.{s}': x(-c), f'hb.{s}': x(d), f'hc.{s}': x(-d * 1.1), f'hd.{s}': x(d * .3 + c * .4)})
        return R
    tail = lambda t, up=0.: {'t1': euler(up, .22 * s2(t)), 't2': euler(up * .5, .3 * s2(t - .15)), 't3': euler(0, .35 * s2(t - .3))}
    idle = lambda u: fk(m, {**tail(u, -.1), 'chest': x(.03 * s2(u)), 'neck': x(.10 + .05 * s2(u)), 'head': euler(.08 + .05 * s2(u + .2), .16 * s2(u)), 'jaw': x(.10 + .06 * s2(2 * u))}, (0, .008 * s2(u), 0))
    def run(u): # gallop: fronts together, hinds together, the back bends
        fr = [(.75 * s2(u + d), .55 * max(0, cos(2 * PI * (u + d))) + .1) for d in (0, .09)]; hd = [(.80 * s2(u + .42 + d), .60 * max(0, cos(2 * PI * (u + .42 + d))) + .05) for d in (0, .09)]; b = s2(u + .1)
        return fk(m, {**legs(fr, hd), **tail(u, .35), 'pel': x(.16 * b), 'sp1': x(-.14 * b), 'sp2': x(-.12 * b), 'chest': x(-.08 * b), 'neck': x(.18 + .10 * b), 'head': x(-.05 - .08 * b), 'jaw': x(.25)}, (0, .07 * s2(u + .35), 0))
    def bite(u): b = key(u, [(0, (0, 0, 0, 0)), (.40, (.16, -.10, -.24, .1)), (.56, (-.34, .16, .52, .75)), (.64, (-.20, .06, .46, .0)), (1, (0, 0, 0, .05))]); f = (-b[0] * 2.6, .3 * max(0, -b[0] * 3)); return fk(m, {**legs([f, (f[0] * .8, f[1])], [(b[2] * -.7, max(0, -b[1]) * 3)] * 2), **tail(u, .2), 'pel': x(b[0]), 'neck': x(-b[0] * .5 + .1), 'head': x(-b[0] * .5), 'jaw': x(b[3])}, (0, b[1], b[2]))
    def die(u): k = float(sst(0, .5, u)); q = .3 * (1 - k); return fk(m, {**legs([(-.5 * k, .5 * k), (.2 * k, .7 * k)], [(.5 * k, .5 * k), (-.2 * k, .3 * k)]), **tail(.2, .1), 'pel': euler(0, .25 * k, 1.45 * k), 'sp2': euler(-.12 * k, .12 * k), 'neck': euler(.35 * k, .3 * k), 'head': euler(.2 * k, .2 * k), 'jaw': x(.5 * k)}, (.25 * k, .10 * sin(min(1, u / .3) * PI) - .60 * k, 0))
    hurt = lambda u: fk(m, {**legs([(.4 * sin(u * PI), .2)] * 2, [(.4 * sin(u * PI), .3 * sin(u * PI))] * 2), **tail(u), 'pel': x(-.14 * sin(u * PI)), 'neck': euler(-.4 * sin(u * PI), .5 * sin(u * PI)), 'jaw': x(.6 * sin(u * PI))}, (0, .05 * sin(u * PI), -.12 * sin(u * PI)))
    return m, [bake(m, 'idle', 30, idle, 18), bake(m, 'run', 16, run, 34), bake(m, 'attack', 26, bite, 36, False), bake(m, 'hurt', 8, hurt, 30, False), bake(m, 'die', 24, die, 30, False)], 4600, dict(step=2.3)

# ---------- shared by the two legged ones ----------
def blade(l, w, teeth=0, hook=0.): return leaf([(0, .06, 0), (0, l * .5, hook * .35), (0, l, hook)], lambda v: w * (.8 + .35 * math.sin(v * PI)) * (1 - sst(.72, 1, v) * .999) + .001, (1, 0, 0), 12, 3, thick=.018, teeth=teeth, tooth=.28)
def hold(m, b, s, items):
    """Things in a hand: y runs along the grip."""
    M, C = hand_frame(b, s)
    for g, mat, col, k in items: m.add(place(g, M, C), mat, col, f'hand.{s}', **k)
def hunch(a, head=.6): # a tired or beastly back
    def f(u, R, h, w): [R.__setitem__(k, R[k] @ axrot((1, 0, 0), a / 3)) for k in ('sp1', 'sp2', 'sp3')]; R['neck'] = R['neck'] @ axrot((1, 0, 0), -a * head * .5); R['head'] = R['head'] @ axrot((1, 0, 0), -a * head * .5)
    return f
def fist(m): # closed fingers for every clip: curl round the grip
    J = m.J; ax = {}
    for s in 'LR':
        M, C = hand_frame(m, s); g = M[:, 1]; palm = nrm(C - (J[f'hand.{s}'] * .28 + J[f'm1.{s}'] * .72))
        d = M[:, 0]; sg = 1 if np.cross(g, d) @ palm > 0 else -1; ax[s] = (g, sg)
    def f(R):
        for s in 'LR':
            g, sg = ax[s]
            for q in 'imrp':
                for k, a in (('1', 1.0), ('2', 1.35), ('3', .8)): R[f'{q}{k}.{s}'] = axrot(g, sg * a)
    return f
def moves(m, idle, run, attack, hurt, die, bend=.3, arms=None):
    F = fist(m); H = hunch(bend); out = []
    def tw(extra=None, k=1.):
        def f(u, R, h, w):
            F(R); (hunch(bend * k))(u, R, h, w)
            if extra: extra(u, R, h, w)
        return f
    for name, (src, o) in dict(idle=idle, run=run, attack=attack, hurt=hurt, die=die).items(): o = dict(o); ex = o.pop('ex', None); k = o.pop('k', 1.); out.append(human(m, name, src, tw(ex, k), **o))
    return out

# ---------- 3. husk warrior: a burnt legionary in broken plate ----------
def husk():
    b = Body({'cau-male': .6, 'asi-male': .4, 'u-male-minmuscle-minweight': .75, 'u-male-averagemuscle-minweight': .25, 'p-male-averagemuscle-averageweight': .3}, seg={'thigh': 1.1, 'shin': 1.1, 'arm': 1.08, 'fore': 1.12, 'clav>arm': (1.12, 1, 1)}, fat={'head': .94, 'arm': .86, 'fore': .84, 'thigh': .84, 'shin': .86, 'sp1': (.86, 1, .84), 'hand': 1.12}); m = Model(b); J = b.J; k = Kit(b, m, '#4d3a30', '#2a2526', '#8a5a30', '#8d8a88', trim=.010, glow=.4)
    m.skin(lambda p, n: not (n.startswith('toe') or n == 'head' and p[1] > J['head'][1] + .10), '#3a2c28', 'armor', 'leather', sub=0); m.p[-1]['A'][:, 3] = .55
    T, y = k.T, k.y; h = k.h0; ch = J['sp3'][1]
    m.add(wrap(T, k.A, k.B, (0, 0, 1), (-1.35, 1.35), lambda a: y(ch - .13 - .05 * g_(a, .3) + .03 * math.cos(a * 7)), lambda a: y(ch + .20 - .05 * g_(a, .3) - .06 * sst(.7, 1.3, abs(a))), lambda u, v, a: .030 + .012 * np.exp(-(np.abs(a) / .14)), 36, 14, 8, lip=False), 'enamel', '#5e4030', {'sp3': .8, 'sp2': .2}, trim=.012, orn=6)
    m.add(wrap(T, k.A, k.B, (0, 0, -1), (-1.3, 1.3), y(ch - .10), lambda a: y(ch + .20 - .06 * sst(.7, 1.3, abs(a))), .028, 24, 10, 8, lip=False), 'enamel', '#3b2f2c', {'sp3': .8, 'sp2': .2}, trim=.012); m.add(wrap(T, k.A, k.B, (0, 0, 1), 'all', y(h - .03), y(h + .06), .022, 36, 4, 6, lip=False), 'leather', '#2a1c16', 'hips', trim=.01); m.add(gem(k.hit(h + .01, 0, .03), .045, h=.4, k=6), 'gold', '#a06a34', 'hips')
    for a, l, w in ((0, .50, .10), (PI, .58, .12), (.75, .36, .075), (-.75, .40, .075), (1.7, .34, .08), (-1.7, .30, .08)): g, mt, c, bn, o = k.panel(a, h, l, w, '#3a1512' if abs(a) < .1 or a == PI else '#4d3a30', skirt(h), mat='cloth' if abs(a) < .1 or a == PI else 'enamel', n=8, m=2, trim=.010, orn=5 if a == 0 else 7); m.add(g, mt, c, bn, **o)
    k.arm('#4d3a30', '#2a2526', rings=1, flare=.03); k.leg('#4d3a30', '#2a2526', '#221c1b', thigh=False, toe='enamel')
    # left shoulder: a heap of plates with spikes; right shoulder: bare with a chain ring
    for s, big in (('L', 1), ('R', .62)):
        g = 1 if s == 'L' else -1; c = J[f'arm.{s}'] + ar([g * .02, .03, 0])
        for i in range(3 if big == 1 else 2): m.add(orb(None, c + ar([g * .025 * i, -.045 * i, 0]), 'all', .02, 1.5, lambda u, v, a, e: .012 * np.cos(a * 8), 22, 7, rad=lambda e, t, i=i: (.150 - .012 * i) * big, squash=(1, .92, 1.05), lip=False), 'enamel', '#5e4030' if i % 2 == 0 else '#2f2829', f'paul.{s}', trim=.016, orn=3)
        for px, pz, l in ((.05, .05, .24), (.09, -.04, .28), (.0, 0, .20)) if big == 1 else ((.05, 0, .16),): q = c + ar([g * px, .10 * big, pz]); m.add(leaf([q - [0, .05, 0], q + ar([g * l * .4, l * .5, 0]), q + ar([g * l * .7, l, -.05])], knife(.034), (0, 0, 1), 7, 2, thick=.015), 'steel', '#6a6264', f'paul.{s}', trim=.008)
    # helm: a cracked skull cap with a slit of cold light
    hc = J['head'] + ar([0, .085, .022]); m.add(orb(None, hc, 'all', lambda a: -.50 + .28 * g_(a, .5), 1.5, lambda u, v, a, e: .010 * np.exp(-(np.abs(np.sin(a)) / .1)) - .030 * np.exp(-((e - .02) / .12) ** 2) * (np.abs(a) < .9), 32, 16, rad=lambda e, t: .128, squash=(.92, 1.15, 1.08), lip=False), 'enamel', '#55433a', 'head', trim=.012, orn=7)
    m.both(gem(hc + [.040, .005, .112], .019, (.2, 0, 1), .5, 6), 'glow', '#48d8ff', 'head', glow=1); m.add(leaf([hc + [0, .13, .10], hc + [0, .22, .0], hc + [0, .20, -.16]], lambda v: .045 * (1 - v * .7), (1, 0, 0), 8, 2, thick=.014, teeth=4), 'steel', '#6a6264', 'head', trim=.008)
    m.both(tube([hc + [.10, .05, .02], hc + [.20, .10, .01], hc + [.25, .21, .03]], lambda v: .026 * (1 - v) + .003, 7, 5), 'bone', '#7a6a54', 'head'); m.add(leaf([hc + [0, -.03, .135], hc + [0, -.10, .135], hc + [0, -.17, .115]], lambda v: .055 * (1 - v * .5), (0, 0, 1), 5, 2, thick=.02), 'bone', BONE_, 'head')
    hold(m, b, 'R', [(blade(.98, .062, 7, .06), 'steel', '#7d7674', dict(trim=.010, orn=2, glow=.2)), (tube([(0, -.14, 0), (0, .08, 0)], .016, 2, 6), 'leather', '#2a1c16', {}), (leaf([(0, .07, -.15), (0, .085, 0), (0, .07, .15)], lambda v: .026, (1, 0, 0), 6, 1, thick=.018), 'gold', '#8a5a30', {}), (gem((0, -.15, 0), .024, (0, -1, 0), 1, 6), 'gold', '#8a5a30', {})])
    M, C = hand_frame(b, 'L'); fo, ha = J['fore.L'], J['hand.L']; ax = nrm(ha - fo); o = nrm(ar([.35, .55, .75]) - ax * (ar([.35, .55, .75]) @ ax)); c = fo * .35 + ha * .65 + o * .085; S = np.stack([ax, np.cross(o, ax), o], 1)
    sh = lathe([(.335, -.028), (.330, .004), (.285, .016), (.26, .012), (.10, .040), (.085, .070), (0, .085)], (0, 0, 0), (0, 0, 1), 18); sh['P'] = sh['P'] * (1 + .05 * np.sin(np.arctan2(sh['P'][:, 1], sh['P'][:, 0]) * 7))[:, None]; sh['uv'][:, 1] = 1 - sh['uv'][:, 1]; m.add(place(sh, S, c), 'enamel', '#5e4030', 'fore.L', orn=0); m.add(place(gem((0, 0, .06), .045, (0, 0, 1), 1.6, 6), S, c), 'steel', '#8d8a88', 'fore.L')
    for i in range(6): a = i / 6 * 2 * PI; m.add(place(leaf([(.27 * cos(a), .27 * sin(a), .01), (.36 * cos(a), .36 * sin(a), .02), (.44 * cos(a), .44 * sin(a), .03)], knife(.030), (0, 0, 1), 4, 1, thick=.012), S, c), 'steel', '#6a6264', 'fore.L')
    o = from_model(m)
    def guard(u, R, h, w): R['arm.L'] = R['arm.L'] @ euler(-.25, 0, 0); R['fore.L'] = R['fore.L'] @ euler(0, -.55, 0)
    return o, moves(o, ('Sword_Idle', dict(stride=2, ex=guard)), ('Jog_Fwd_Loop', dict(ex=guard)), ('Sword_Attack', dict(loop=False)), ('Hit_Chest', dict(loop=False)), ('Death01', dict(loop=False, k=.4)), bend=.42), 6200, dict(step=2.4)

# ---------- 4. horned brute: a furnace on legs with an anvil for a hammer ----------
def brute():
    b = Body({'cau-male': 1, 'u-male-maxmuscle-maxweight': .8, 'u-male-maxmuscle-averageweight': .3, 'p-male-maxmuscle-averageweight': 1}, seg={'sp3>clav': (1.25, 1, 1), 'clav>arm': (1.55, 1, 1), 'arm': 1.15, 'fore': 1.18, 'thigh': .96, 'shin': .94, 'neck>head': (1, .55, 1)}, fat={'head': .92, 'arm': 1.55, 'fore': 1.55, 'hand': 1.5, 'sp3': (1.35, 1, 1.35), 'sp2': (1.18, 1, 1.18), 'clav': 1.3, 'thigh': 1.22, 'shin': 1.25, 'foot': 1.2, 'neck': 1.5}, move={'neck': (0, -.02, .05)}); m = Model(b); J = b.J; k = Kit(b, m, '#4a3228', '#2a2526', '#a8642c', '#8d8a88', trim=.014, glow=.8)
    m.skin(lambda p, n: True, '#4a2a22', 'armor', 'leather', sub=0); m.p[-1]['A'][:, 3] = .9; T, y, h = k.T, k.y, k.h0; ch = J['sp3'][1]
    # belly plate with a grate of fire, chains over the chest, wide belt
    m.add(wrap(T, k.A, k.B, (0, 0, 1), (-1.1, 1.1), lambda a: y(h + .06 - .05 * g_(a, .4)), lambda a: y(ch + .02 - .08 * g_(a, .5)), .035, 28, 10, 8, lip=False), 'enamel', '#4a3228', {'sp1': .5, 'sp2': .5}, trim=.018, orn=1)
    for i in range(4): c = k.hit(h + .13 + i * .055, 0, .055); m.add(leaf([c + [-.10 + .015 * i, 0, -.02], c, c + [.10 - .015 * i, 0, -.02]], .012, (0, 0, 1), 5, 1, thick=.008), 'glow', EMBER, {'sp1': .5, 'sp2': .5}, glow=1)
    m.add(wrap(T, k.A, k.B, (0, 0, 1), 'all', y(h - .07), y(h + .07), .045, 36, 4, 6, lip=False), 'enamel', '#2f2829', 'hips', trim=.018, orn=7); m.add(gem(k.hit(h, 0, .05), .09, h=.35, k=8), 'gold', '#a8642c', 'hips')
    for a, l, w in ((0, .46, .17), (PI, .50, .20), (.8, .38, .13), (-.8, .38, .13), (1.8, .36, .14), (-1.8, .36, .14)): g, mt, c, bn, o = k.panel(a, h - .02, l, w, '#4a3228' if a else '#6e2a18', skirt(h), out=.05, mat='enamel', n=8, m=2, trim=.018, orn=1 if a == 0 else 6); m.add(g, mt, c, bn, **o)
    k.arm('#4a3228', '#2a2526', rings=1, flare=.05, off=.02); k.leg('#4a3228', '#2a2526', '#221c1b', thigh=False, toe='enamel', off=.02)
    for s, g in (('L', 1), ('R', -1)):
        c = J[f'arm.{s}'] + ar([g * .03, .06, 0])
        for i in range(3): m.add(orb(None, c + ar([g * .06 * i, -.08 * i, 0]), 'all', -.05, 1.5, lambda u, v, a, e: .02 * np.cos(a * 7), 24, 8, rad=lambda e, t, i=i: .29 - .025 * i, squash=(1, .85, 1.1), lip=False), 'enamel', ('#5a3a2a', '#2f2829', '#5a3a2a')[i], f'paul.{s}', trim=.028, orn=3)
        for px, pz, l in ((.06, .12, .34), (.12, 0, .44), (.06, -.13, .36)): q = c + ar([g * px, .20, pz]); m.add(tube([q - [0, .06, 0], q + ar([g * l * .35, l * .45, 0]), q + ar([g * l * .45, l, -.04])], lambda v: .050 * (1 - v) ** .8 + .004, 7, 6), 'bone', '#6d5c48', f'paul.{s}')
    # head: iron mask, tusks and a wide pair of horns
    hc = J['head'] + ar([0, .08, .04]); m.add(orb(None, hc, 'all', -.8, 1.5, lambda u, v, a, e: .016 * np.exp(-(np.abs(np.sin(a)) / .12)) - .035 * np.exp(-((e - .12) / .14) ** 2) * (np.abs(a) < .8), 28, 14, rad=lambda e, t: .142, squash=(1, 1.08, 1.05), lip=False), 'enamel', '#5a4a44', 'head', trim=.014, orn=7); m.both(gem(hc + [.052, .022, .125], .024, (.2, 0, 1), .5, 6), 'glow', EMBER, 'head', glow=1)
    m.add(leaf([hc + [-.10, .060, .090], hc + [0, .098, .122], hc + [.10, .060, .090]], lambda v: .036 * (1 - .35 * abs(v - .5) * 2), (0, 1, .3), 12, 2, thick=.020), 'enamel', '#3a302c', 'head', trim=.012, orn=3)
    m.add(leaf([hc + [0, .050, .150], hc + [0, -.020, .162], hc + [0, -.075, .145]], .024, (0, .2, 1), 8, 2, thick=.014), 'steel', '#7a7074', 'head', trim=0)
    m.both(leaf([hc + [.095, .010, .110], hc + [.115, -.060, .080], hc + [.090, -.110, .045]], lambda v: .046 * (1 - .25 * v), (1, 0, .35), 8, 2, thick=.016), 'enamel', '#3a302c', 'head', trim=.012, orn=3)
    for i in range(4): x = -.045 + .030 * i; m.add(leaf([hc + [x, -.055, .138], hc + [x, -.128, .082]], knife(.011), (0, 0, 1), 3, 1, thick=.008), 'steel', '#8a8488', 'head')
    m.both(tube([hc + [.10, .08, .0], hc + [.27, .12, .02], hc + [.42, .24, .06], hc + [.44, .46, .12]], lambda v: .064 * (1 - v) ** .65 + .004, 14, 8, rings=12, ringh=.10), 'bone', '#8a765a', 'head'); m.both(tube([hc + [.06, -.09, .10], hc + [.10, -.08, .20], hc + [.10, .02, .25]], lambda v: .024 * (1 - v) ** .7 + .002, 7, 6), 'bone', '#e8dcc0', 'head')
    ham = [(tube([(0, -.55, 0), (0, .95, 0)], .034, 5, 7, rings=14, ringh=.1), 'leather', '#2a1c16', {})]
    for z in (1, -1): ham += [(lathe([(.135, 0), (.175, .10), (.175, .22), (.215, .27), (.215, .33), (.12, .36), (0, .35)], (0, 1.0, 0), (0, 0, z), 8), 'enamel', '#3f3a3e', dict(trim=0, orn=0)), (lathe([(.18, .125), (.186, .14), (.186, .18), (.18, .195)], (0, 1.0, 0), (0, 0, z), 8), 'glow', EMBER, dict(glow=.9))]
    ham += [(leaf([(0, 1.10, 0), (0, 1.26, 0), (0, 1.44, 0)], knife(.07), (0, 0, 1), 6, 2, thick=.03), 'steel', '#6a6264', {}), (gem((0, -.57, 0), .055, (0, -1, 0), 1, 6), 'gold', '#a8642c', {})]; hold(m, b, 'R', ham)
    o = from_model(m); S = 1.42
    def arms(pR, pL):
        def f(u, R, h, w):
            for s, p in (('R', pR), ('L', pL)):
                a, q, *y = p(u); g = 1 if s == 'L' else -1; a, q = ar(a) * [g, 1, 1], ar(q) * [g, 1, 1]; w[f'arm.{s}'] = aimed(o, f'arm.{s}', f'fore.{s}', a); w[f'fore.{s}'] = aimed(o, f'fore.{s}', f'hand.{s}', q)
                if y: w[f'hand.{s}'] = gripped(o, s, ar(y[0]) * [g, 1, 1], q)
        return f
    ups = lambda y0: lambda u: (key(u, [(0, (.62, -.76, .05)), (.55, (.40, .85, -.15)), (.72, (.05, -.15, .95)), (.85, (.0, -.35, .9)), (1, (.62, -.76, .05))]), key(u, [(0, (.2, -.5, .75)), (.55, (-.15, .75, -.6)), (.72, (-.25, -.55, .75)), (.85, (-.25, -.65, .65)), (1, (.2, -.5, .75))]), key(u, [(0, y0), (.55, (.05, .35, -.95)), (.66, (.0, .9, .5)), (.74, (-.05, -.34, .94)), (.86, (-.05, -.34, .94)), (1, y0)]))
    Y = (.62, .72, .30)
    def smash(u, R, h, w): arms(ups(Y), lambda u: ups(Y)(u)[:2])(u, R, h, w); a = float(key(u, [(0, 0), (.55, -.55), (.72, .75), (.86, .65), (1, 0)])); [R.__setitem__(q, R[q] @ axrot((1, 0, 0), a / 3)) for q in ('sp1', 'sp2', 'sp3')]; h[1] -= .10 * max(0, a)
    wide = arms(lambda u: ((.66, -.74, .05 + .03 * sin(2 * PI * u)), (.30, -.62, .62), Y), lambda u: ((.62, -.78, .05 - .03 * sin(2 * PI * u)), (.05, -.8, .5))); walk = arms(lambda u: ((.66, -.74, .20 * sin(2 * PI * u)), (.30, -.60, .62), Y), lambda u: ((.60, -.76, -.20 * sin(2 * PI * u)), (.05, -.75, .55)))
    c = moves(o, ('Idle_Loop', dict(stride=3, ex=wide)), ('Walk_Loop', dict(ex=walk, speed=1.)), ('Sword_Idle', dict(loop=False, ex=smash, cut=(0, .55))), ('Hit_Chest', dict(loop=False)), ('Death01', dict(loop=False, k=.3)), bend=.50); return scaled(o, c, S), c, 8600, dict(step=1.7 * S)
def scaled(m, clips, S):
    for q in m.p: q['P'] = q['P'] * S
    m.J = {n: v * S for n, v in m.J.items()}; m.B = {n: (p, v * S) for n, (p, v) in m.B.items()}
    for c in clips: c['M'][:, :, :, 3] *= S
    return m

# ---------- 5. the Rust King: the first ruler of the red world, still wearing his crown of blades ----------
def boss():
    b = Body({'cau-male': 1, 'u-male-maxmuscle-averageweight': .7, 'u-male-maxmuscle-minweight': .4, 'p-male-maxmuscle-averageweight': .6}, seg={'thigh': 1.22, 'shin': 1.22, 'sp3>clav': (1.12, 1, 1), 'clav>arm': (1.34, 1, 1), 'arm': 1.12, 'fore': 1.16}, fat={'head': .82, 'hand': 1.2, 'arm': 1.1, 'fore': 1.12, 'sp1': (.84, 1, .86), 'sp3': (1.1, 1, 1.1)}); m = Model(b); J = b.J; MAIN, DARK, GOLD, HOT = '#54150d', '#1c181a', '#a8763a', '#ff4a14'; k = Kit(b, m, MAIN, DARK, GOLD, '#b8b2ae', trim=.008, glow=.35)
    m.skin(lambda p, n: not n.startswith('toe') and not (n == 'head'), '#2a2224', 'armor', 'mail', sub=0); T, y, h = k.T, k.y, k.h0; ch = J['sp3'][1]; CH = {'sp3': .8, 'sp2': .2}
    for i in range(4): q = h + .07 + i * .045; k.ring(lambda a, q=q: q - .05 * g_(a, .25), q + .07, lambda u, v, a, i=i: .014 + .012 * (1 - v), DARK if i % 2 else MAIN, {'sp1': .6 - i * .1, 'sp2': .4 + i * .1}, nu=44, nv=4, orn=7)
    m.add(wrap(T, k.A, k.B, (0, 0, 1), (-1.32, 1.32), lambda a: y(ch - .10 - .09 * g_(a, .3)), lambda a: y(ch + .21 - .04 * g_(a, .3) - .08 * sst(.7, 1.3, abs(a))), lambda u, v, a: .036 + .018 * np.exp(-(np.abs(a) / .13)), 48, 20, 10, lip=False), 'enamel', MAIN, CH, trim=.010, orn=1, glow=.5); m.add(wrap(T, k.A, k.B, (0, 0, -1), (-1.3, 1.3), y(ch - .10), lambda a: y(ch + .21 - .08 * sst(.7, 1.3, abs(a))), .034, 32, 14, 10, lip=False), 'enamel', DARK, CH, trim=.010, orn=6, glow=.5)
    c = k.hit(ch + .06, 0, .05); m.add(gem(c, .055, h=.8, k=6), 'glow', HOT, 'sp3', glow=1); [m.add(leaf([c + [s * .03, .01, 0], c + [s * .12, .07, -.03], c + [s * .24, .06, -.10]], knife(.032, .6), (s * .3, .1, 1), 10, 2, thick=.014), 'gold', GOLD, 'sp3') for s in (1, -1)]; [m.add(leaf([c + [s * .02, -.03, 0], c + [s * .08, -.10, -.01], c + [s * .06, -.20, -.04]], knife(.026, .6), (s * .3, 0, 1), 8, 2, thick=.012), 'gold', GOLD, 'sp3') for s in (1, -1)]
    k.ring(h - .03, h + .07, .030, DARK, 'hips', nu=44, nv=4, trim=.012, orn=7); m.add(gem(k.hit(h + .02, 0, .04), .06, h=.7, k=6), 'glow', HOT, 'hips', glow=1)
    for lay, (l, w, c_) in enumerate([(.72, .11, DARK), (.50, .10, MAIN)]):
        for a in (.55, 1.15, 1.80, 2.45): g, mt, c2, bn, o = k.panel(a, h + .01, l, w, c_, skirt(h, legs=.6), out=.04 + .02 * lay, flare=.16, mat='enamel', n=12, m=3, tip=.55, trim=.010, orn=6 if lay else 1, glow=.25); m.both(g, mt, c2, bn, **o)
    for a, l, w in ((0, .86, .13), (PI, .98, .20)): g, mt, c2, bn, o = k.panel(a, h, l, w, '#4a0d0a', skirt(h, legs=.12), mat='cloth', n=12, m=3, trim=.014, orn=5); m.add(g, mt, c2, bn, **o)
    k.arm(MAIN, DARK, rings=2, flare=.05, off=.014); k.leg(MAIN, DARK, '#1a1516', off=.014); k_ = k
    # shoulders like a ruined gate
    for s, g in (('L', 1), ('R', -1)):
        c = J[f'arm.{s}'] + ar([g * .02, .05, 0])
        for i in range(4): m.add(orb(None, c + ar([g * .050 * i, -.055 * i, 0]), 'all', .0, 1.5, lambda u, v, a, e: .012 * np.cos(a * 9) + .02 * (1 - v) ** 3, 30, 8, rad=lambda e, t, i=i: .205 - .014 * i, squash=(1.08, .9, 1.1), lip=False), 'enamel', MAIN if i % 2 == 0 else DARK, f'paul.{s}', trim=.016, orn=3, glow=.5)
        for px, pz, l, w in ((.02, .02, .52, .052), (.09, .08, .40, .044), (.09, -.09, .44, .044), (.16, .0, .34, .040)): q = c + ar([g * px, .14, pz]); m.add(leaf([q - [0, .06, 0], q + ar([g * l * .40, l * .45, -.02]), q + ar([g * l * .50, l, -.10])], knife(w), (0, .1, 1), 12, 2, thick=.018, one=.3), 'enamel', DARK, f'paul.{s}', trim=.008)
    # crown and face
    hc = J['head'] + ar([0, .075, .020]); m.add(orb(None, hc, 'all', lambda a: -.95 + .3 * g_(abs(a) - 2.2, 1.), 1.5, lambda u, v, a, e: .014 * np.exp(-(np.abs(np.sin(a)) / .1)) - .026 * np.exp(-((e - .05) / .10) ** 2) * (np.abs(a) < .8), 40, 18, rad=lambda e, t: .118, squash=(.90, 1.22, 1.05), lip=False), 'enamel', DARK, 'head', trim=.010, orn=7); m.both(gem(hc + [.036, .008, .106], .018, (.2, .1, 1), .5, 6), 'glow', HOT, 'head', glow=1)
    m.add(lathe([(.120, .055), (.132, .075), (.132, .110), (.122, .125)], hc, (0, 1, 0), 18), 'gold', GOLD, 'head')
    m.add(leaf([hc + [-.09, .025, .072], hc + [0, .046, .128], hc + [.09, .025, .072]], lambda v: .030 * (1 - .4 * abs(v - .5) * 2), (0, 1, .35), 12, 2, thick=.012), 'gold', GOLD, 'head', trim=0)
    m.both(leaf([hc + [.080, -.01, .088], hc + [.086, -.06, .060], hc + [.065, -.11, .032]], lambda v: .038 * (1 - .3 * v), (1, 0, .35), 8, 2, thick=.012), 'enamel', DARK, 'head', trim=.008, orn=3)
    m.add(leaf([hc + [-.05, -.11, .062], hc + [0, -.136, .074], hc + [.05, -.11, .062]], .028, (0, -.3, 1), 8, 2, thick=.012), 'gold', GOLD, 'head', trim=0)
    for i in range(5): x = -.036 + .018 * i; m.add(leaf([hc + [x, -.052, .122], hc + [x, -.100, .095]], knife(.008), (0, 0, 1), 3, 1, thick=.006), 'steel', '#8a8488', 'head')
    for i in range(9): a = (i - 4) / 9 * 2 * PI; l = .34 - .035 * abs(i - 4); d = ar([sin(a), 0, cos(a)]); m.add(leaf([hc + d * .118 + [0, .06, 0], hc + d * .150 + [0, .06 + l * .5, 0], hc + d * .20 + [0, .06 + l, 0]], knife(.030), d, 8, 2, thick=.012), 'gold', GOLD, 'head', trim=0)
    for sx in (1, -1): m.add(tube([hc + [sx * .10, .06, -.02], hc + [sx * .24, .12, -.08], hc + [sx * .34, .28, -.12], hc + [sx * .30, .48, -.08]], lambda v: .036 * (1 - v) ** .7 + .003, 14, 7, rings=12, ringh=.1), 'bone', '#3a3032', 'head')
    # torn cape
    for i in range(5): a = PI + (i - 2) * .30; p = k.hit(ch + .20 - .02 * abs(i - 2), a, .05); d = ar([sin(a), 0, cos(a)]); l = 1.55 - .12 * abs(i - 2) + .08 * (i % 2); m.add(leaf([p, p + d * .20 + [0, -l * .35, 0], p + d * .30 + [0, -l * .7, 0], p + d * .48 + [0, -l, 0]], lambda v: .13 * (1 + .55 * v) * (1 - .5 * sst(.8, 1, v)), d, 14, 3, camber=.10, thick=.004), 'cloth', '#3a0a08', lambda p, t=ch + .2: {'sp3': float(1 - .75 * sst(t, t - 1.2, p[1])), 'hips': float(.75 * sst(t, t - 1.2, p[1]))}, trim=.014, orn=0)
    g1 = blade(1.75, .125, 0, .0); hold(m, b, 'R', [(g1, 'steel', '#5e5658', dict(trim=.016, orn=2, glow=.35)), (leaf([(0, .10, .0), (0, .85, .0), (0, 1.50, .0)], lambda v: .026 * (1 - v * .6), (1, 0, 0), 14, 1, thick=.030), 'glow', HOT, dict(glow=.9)), (tube([(0, -.42, 0), (0, .10, 0)], .022, 3, 7), 'leather', '#2a1c16', {}), (leaf([(0, .22, -.30), (0, .08, -.12), (0, .06, 0), (0, .08, .12), (0, .22, .30)], lambda v: .045 * (.3 + sin(v * PI)), (1, 0, 0), 12, 2, thick=.03), 'gold', GOLD, {}), (gem((0, -.44, 0), .05, (0, -1, 0), 1, 6), 'glow', HOT, dict(glow=.8))])
    o = from_model(m); S = 2.05
    def two(pR, pL):
        def f(u, R, h, w):
            for s, p in (('R', pR), ('L', pL)):
                a, q, *y = p(u); g = 1 if s == 'L' else -1; a, q = ar(a) * [g, 1, 1], ar(q) * [g, 1, 1]; w[f'arm.{s}'] = aimed(o, f'arm.{s}', f'fore.{s}', a); w[f'fore.{s}'] = aimed(o, f'fore.{s}', f'hand.{s}', q)
                if y: w[f'hand.{s}'] = gripped(o, s, ar(y[0]) * [g, 1, 1], q)
        return f
    Y = (.42, -.30, .86)
    ups = lambda u: (key(u, [(0, (.50, -.85, .06)), (.56, (.40, .85, -.10)), (.72, (-.02, -.10, .98)), (.86, (-.1, -.3, .9)), (1, (.50, -.85, .06))]), key(u, [(0, (.24, -.80, .50)), (.56, (-.2, .8, -.55)), (.72, (-.25, -.45, .85)), (.86, (-.3, -.6, .7)), (1, (.24, -.80, .50))]), key(u, [(0, Y), (.56, (.10, .40, -.92)), (.66, (.0, .9, .45)), (.74, (.0, -.26, .96)), (.86, (.0, -.26, .96)), (1, Y)]))
    off = lambda u: (key(u, [(0, (.5, -.8, .1)), (.56, (.85, .2, .35)), (.72, (.7, -.3, -.6)), (1, (.5, -.8, .1))]), key(u, [(0, (.1, -.7, .6)), (.56, (.4, .8, .4)), (.72, (.5, -.4, -.7)), (1, (.1, -.7, .6))]))
    def smash(u, R, h, w): two(ups, off)(u, R, h, w); a = float(key(u, [(0, 0), (.56, -.45), (.72, .70), (.86, .60), (1, 0)])); [R.__setitem__(q, R[q] @ axrot((1, 0, 0), a / 3)) for q in ('sp1', 'sp2', 'sp3')]; h[1] -= .08 * max(0, a)
    st = two(lambda u: ((.50, -.85, .06), (.24, -.80, .50), Y), lambda u: ((.60, -.78, .04), (.22, -.85, .42))); wk = two(lambda u: ((.48, -.84, .22 * sin(2 * PI * u)), (.24, -.78, .50), Y), lambda u: ((.55, -.80, -.24 * sin(2 * PI * u)), (.2, -.85, .4)))
    c = moves(o, ('Idle_Loop', dict(stride=3, ex=st)), ('Walk_Loop', dict(ex=wk)), ('Idle_Loop', dict(loop=False, ex=smash, cut=(0, .5), stride=2)), ('Hit_Chest', dict(loop=False)), ('Death01', dict(loop=False, k=.3)), bend=.16); return scaled(o, c, S), c, 26000, dict(step=1.6 * S)

if __name__ == '__main__':
    for name in sys.argv[sys.argv.index('--') + 1:]: t = time.time(); m, clips, tris, info = globals()[name](); save(m, name, clips, tris, info); print(f'  {time.time() - t:.0f}s')
