# Model kit for Blender's Python: human body (MakeHuman, CC0), armor plates measured from that body, export for the game.
# Metres, y up, the figure faces +z and its left side is +x.
import json, math, os, struct
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

HERE = os.path.dirname(os.path.abspath(__file__)); SRC = os.path.join(HERE, 'src'); PI = math.pi
FING = {'t': 'finger1', 'i': 'finger2', 'm': 'finger3', 'r': 'finger4', 'p': 'finger5'}
UALF = {'t': 'thumb', 'i': 'f_index', 'm': 'f_middle', 'r': 'f_ring', 'p': 'f_pinky'}
# name: (parent, joint in MakeHuman's skeleton, bone in the animation library, bone that gives its direction)
BONES = {'hips': (None, 'root____head', 'DEF-hips', None), 'sp1': ('hips', 'spine04____head', 'DEF-spine.001', None), 'sp2': ('sp1', 'spine02____head', 'DEF-spine.002', None),
         'sp3': ('sp2', 'spine01____head', 'DEF-spine.003', None), 'neck': ('sp3', 'neck01____head', 'DEF-neck', None), 'head': ('neck', 'head____head', 'DEF-head', None)}
for s in 'LR':
    BONES.update({f'clav.{s}': ('sp3', f'clavicle.{s}____head', f'DEF-shoulder.{s}', None), f'arm.{s}': (f'clav.{s}', f'upperarm01.{s}____head', f'DEF-upper_arm.{s}', f'fore.{s}'),
        f'fore.{s}': (f'arm.{s}', f'lowerarm01.{s}____head', f'DEF-forearm.{s}', f'hand.{s}'), f'hand.{s}': (f'fore.{s}', f'wrist.{s}____head', f'DEF-hand.{s}', f'm1.{s}')})
    for f in 'timrp':
        for k in '123': BONES[f'{f}{k}.{s}'] = (f'hand.{s}' if k == '1' else f'{f}{int(k)-1}.{s}', f'{FING[f]}-{k}.{s}____head', f'DEF-{UALF[f]}.0{k}.{s}', f'{f}{int(k)+1}.{s}' if k != '3' else None)
    BONES.update({f'thigh.{s}': ('hips', f'upperleg01.{s}____head', f'DEF-thigh.{s}', f'shin.{s}'), f'shin.{s}': (f'thigh.{s}', f'lowerleg01.{s}____head', f'DEF-shin.{s}', f'foot.{s}'),
        f'foot.{s}': (f'shin.{s}', f'foot.{s}____head', f'DEF-foot.{s}', f'toe.{s}'), f'toe.{s}': (f'foot.{s}', f'toe1-1.{s}____head', f'DEF-toe.{s}', None)})
EXTRA = ['paul', 'wing1', 'wing2', 'wing3']  # added per model, moved by code
NAMES = list(BONES) + [f'{e}.{s}' for s in 'LR' for e in EXTRA]
IX = {n: i for i, n in enumerate(NAMES)}
MIR = {n: (n[:-1] + ('R' if n[-1] == 'L' else 'L') if n[-2:] in ('.L', '.R') else n) for n in NAMES}

def owner(mh):
    """Which of our bones moves a MakeHuman bone."""
    s = mh[-1] if mh[-2:] in ('.L', '.R') else ''; b = mh[:-2] if s else mh
    if b in ('root', 'pelvis', 'spine05'): return 'hips'
    if b in ('spine04', 'spine03'): return 'sp1'
    if b == 'spine02': return 'sp2'
    if b in ('spine01', 'breast'): return 'sp3'
    if b.startswith('neck'): return 'neck'
    if b in ('clavicle', 'shoulder01'): return 'clav.' + s
    for a, o in (('upperarm', 'arm'), ('lowerarm', 'fore'), ('wrist', 'hand'), ('metacarpal', 'hand'), ('upperleg', 'thigh'), ('lowerleg', 'shin'), ('foot', 'foot'), ('toe', 'toe')):
        if b.startswith(a): return f'{o}.{s}'
    for k, f in FING.items():
        if b.startswith(f + '-'): return f'{k}{b[-1]}.{s}'
    return 'head'

def nrm(v): v = np.asarray(v, float); return v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)
def sst(a, b, x): x = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1); return x * x * (3 - 2 * x)
def rot(a, b):
    a, b = nrm(a), nrm(b); v = np.cross(a, b); c = float(a @ b)
    if c < -.9999: return -np.eye(3)
    K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + K + K @ K / (1 + c)
def axrot(ax, a):
    x, y, z = nrm(ax); K = np.array([[0, -z, y], [z, 0, -x], [-y, x, 0]]); return np.eye(3) + math.sin(a) * K + (1 - math.cos(a)) * K @ K
def curve(pts, n):
    """Smooth line through points, n+1 samples."""
    P = np.asarray(pts, float); P = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); m = len(P) - 3; out = []
    for i in range(n + 1):
        x = i / n * m; k = min(int(x), m - 1); t = x - k; a, b, c, d = P[k:k + 4]
        out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(out)

def read_obj(p):
    v, vt, f, ft, g, cur = [], [], [], [], [], ''
    for l in open(p):
        a = l.split()
        if not a: continue
        if a[0] == 'v': v.append([float(x) for x in a[1:4]])
        elif a[0] == 'vt': vt.append([float(x) for x in a[1:3]])
        elif a[0] == 'g': cur = a[1]
        elif a[0] == 'f':
            q = [x.split('/') for x in a[1:]]; f.append([int(x[0]) - 1 for x in q]); ft.append([int(x[1]) - 1 if len(x) > 1 and x[1] else 0 for x in q]); g.append(cur)
    return np.array(v), np.array(vt) if vt else np.zeros((1, 2)), f, ft, g

class Body:
    def __init__(s, targets, seg={}, fat={}, move={}):
        """targets: {file: amount}. seg: bone length factors. fat: bone thickness factors."""
        s.V, s.vt, F, FT, G = read_obj(f'{SRC}/mh/base.obj')
        for t, k in targets.items():
            for l in open(f'{SRC}/mh/{t}.target'):
                a = l.split()
                if len(a) == 4 and a[0] != '#': s.V[int(a[0])] += k * np.array([float(x) for x in a[1:]])
        s.V *= .1; s.F = [f for f, g in zip(F, G) if g == 'body']; s.FT = [f for f, g in zip(FT, G) if g == 'body']; s.groups = {g: sorted({i for f, h in zip(F, G) if h == g for i in f}) for g in set(G)}
        sk = json.load(open(f'{SRC}/mh/default.mhskel')); w = json.load(open(f'{SRC}/mh/weights.mhw'))['weights']; s.W = np.zeros((len(s.V), len(NAMES)))
        for b, l in w.items():
            j = IX[owner(b)]
            for i, x in l: s.W[i, j] += x
        t = s.W.sum(1); s.W[t < .01, IX['head']] = 1; s.W /= s.W.sum(1, keepdims=True)
        J = {n: s.V[sk['joints'][b[1]]].mean(0) for n, b in BONES.items()}
        # proportions: longer legs, wider shoulders, smaller head and so on
        N = {}
        for n, b in BONES.items():
            p = b[0]; N[n] = J[n] + (np.array(move.get(n, (0, 0, 0)))) if p is None else N[p] + (J[n] - J[p]) * np.array(seg.get(p + '>' + n.split('.')[0], seg.get(p.split('.')[0] + '>' + n.split('.')[0], seg.get(p.split('.')[0], 1)))) + np.array(move.get(n, (0, 0, 0)))
        out = np.zeros_like(s.V); kid = {n: b[3] for n, b in BONES.items()}
        for n in BONES:
            w1 = s.W[:, IX[n]]; k = np.nonzero(w1 > 0)[0]
            if not len(k): continue
            base = n.split('.')[0]; f = fat.get(base, 1); M = np.eye(3) * f if np.isscalar(f) else np.diag(f); c = kid[n]
            if c: d = nrm(J[c] - J[n]); l = np.linalg.norm(N[c] - N[n]) / np.linalg.norm(J[c] - J[n]); M = M + (l - d @ M @ d) * np.outer(d, d)
            out[k] += w1[k, None] * (N[n] + (s.V[k] - J[n]) @ M.T)
        lo = out[[i for f in s.F for i in f]][:, 1].min(); s.V = out - [0, lo, 0]; s.J = {n: p - [0, lo, 0] for n, p in N.items()}; s.lab = s.W.argmax(1); s.trees = {}
    def lift(s, d): s.V = s.V + [0, d, 0]; s.J = {n: p + [0, d, 0] for n, p in s.J.items()}; s.trees = {}
    def fit(s, clo, obj):
        """Dress the body with a MakeHuman item (hair, eyes, brows)."""
        v, vt, f, ft, _ = read_obj(obj); sc = {}; rows = []; on = False
        for l in open(clo):
            a = l.split()
            if not a or a[0] == '#': continue
            if a[0].endswith('_scale'): sc[a[0][0]] = abs(s.V[int(a[1])]['xyz'.index(a[0][0])] - s.V[int(a[2])]['xyz'.index(a[0][0])]) / float(a[3])
            elif a[0] == 'verts': on = True
            elif a[0] in ('delete_verts', 'weights', 'material'): on = False if a[0] != 'material' else on
            elif on and a[0].lstrip('-').isdigit(): rows.append([float(x) for x in a])
        S = np.array([sc.get(c, .1) for c in 'xyz']); P = np.array([s.V[int(r[0])] if len(r) == 1 else sum(s.V[int(r[k])] * r[3 + k] for k in range(3)) + np.array(r[6:9]) * S for r in rows])
        assert len(P) == len(v), (clo, len(P), len(v)); return P, vt, f, ft
    def tree(s, *bones):
        """Surface of some bones only, so a leg never hits the other leg."""
        if bones not in s.trees:
            ok = {IX[b] for b in bones}; F = [f for f in s.F if all(s.lab[i] in ok for i in f)]; s.trees[bones] = BVHTree.FromPolygons([Vector(p) for p in s.V], F)
        return s.trees[bones]
    def near(s, P, bones=None):
        """Bone weights of the closest skin point."""
        from mathutils.kdtree import KDTree
        ix = s.groups['body'] if bones is None else [i for i in s.groups['body'] if s.lab[i] in {IX[b] for b in bones}]; k = KDTree(len(ix))
        for i in ix: k.insert(Vector(s.V[i]), i)
        k.balance(); return np.array([s.W[k.find(Vector(p))[1]] for p in P])
TORSO = ('hips', 'sp1', 'sp2', 'sp3', 'clav.L', 'clav.R', 'thigh.L', 'thigh.R', 'neck')

# ---------- shapes: every shape gives P (points), F (triangles), uv, edge (metres to the nearest rim) ----------
def gridF(nu, nv, flip=False):
    i, j = np.meshgrid(np.arange(nu), np.arange(nv)); a = (j * (nu + 1) + i).ravel(); b, c, d = a + 1, a + nu + 1, a + nu + 2
    return np.vstack([np.c_[a, c, b], np.c_[b, c, d]] if flip else [np.c_[a, b, c], np.c_[b, d, c]])
def normals(P, F, weld=True):
    n = np.zeros_like(P); f = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])
    for k in range(3): np.add.at(n, F[:, k], f)
    if weld:
        _, inv = np.unique(np.round(P, 5), axis=0, return_inverse=True); m = np.zeros((inv.max() + 1, 3)); np.add.at(m, inv.ravel(), n); n = m[inv.ravel()]
    return nrm(n)
def sheet(P, out, closed=False, thick=.012, lip=True):
    """P[v][u]: a plate. Adds a rolled lip so it looks thick. out: rough outward direction per point or one vector."""
    nv, nu = P.shape[0] - 1, P.shape[1] - 1; q = P.reshape(-1, 3); F = gridF(nu, nv); n = normals(q, F); o = np.broadcast_to(np.asarray(out, float), P.shape).reshape(-1, 3)
    if (n * o).sum() < 0: F = F[:, ::-1]; n = -n
    du = np.linalg.norm(np.diff(P, axis=1), axis=2); dv = np.linalg.norm(np.diff(P, axis=0), axis=2); z = np.zeros((nv + 1, 1)); y = np.zeros((1, nu + 1))
    l = np.hstack([z, du.cumsum(1)]); b = np.vstack([y, dv.cumsum(0)]); e = np.minimum(b, b[-1:] - b)
    if not closed: e = np.minimum(e, np.minimum(l, l[:, -1:] - l))
    u, v = np.meshgrid(np.linspace(0, 1, nu + 1), np.linspace(0, 1, nv + 1)); parts = [dict(P=q, F=F, n=n, uv=np.c_[u.ravel(), v.ravel()], e=e.ravel())]
    if lip:
        ix = np.arange((nu + 1) * (nv + 1)).reshape(nv + 1, nu + 1)
        for r in ([ix[0], ix[-1]] if closed else [np.concatenate([ix[0], ix[1:, -1], ix[-1, -2::-1], ix[-2::-1, 0]])]):
            a = q[r]; c = a - n[r] * thick; m = len(r); PP = np.vstack([a, c]); FF = gridF(m - 1, 1); nn = normals(PP, FF); mid = P.reshape(-1, 3).mean(0) if not closed else P[nv // 2].mean(0); nx = np.vstack([a, a]) - mid
            if (nn * nx).sum() < 0: FF = FF[:, ::-1]; nn = -nn
            parts.append(dict(P=PP, F=FF, n=nn, uv=np.zeros((2 * m, 2)), e=np.zeros(2 * m)))
    return join(parts)
def join(ps):
    o = 0; F = []
    for p in ps: F.append(p['F'] + o); o += len(p['P'])
    return dict(P=np.vstack([p['P'] for p in ps]), F=np.vstack(F), n=np.vstack([p['n'] for p in ps]), uv=np.vstack([p['uv'] for p in ps]), e=np.concatenate([p['e'] for p in ps]))
def blur(R, n, closed):
    for _ in range(n):
        A = np.pad(R, ((1, 1), (0, 0)), 'edge'); R = (A[:-2] + 2 * R + A[2:]) / 4
        A = np.hstack([R[:, -2:-1], R, R[:, 1:2]]) if closed else np.pad(R, ((0, 0), (1, 1)), 'edge'); R = (A[:, :-2] + 2 * R + A[:, 2:]) / 4
    return R
def fill(R):
    for _ in range(200):
        bad = np.isnan(R)
        if not bad.any(): break
        A = np.pad(R, 1, 'edge'); N = np.stack([A[:-2, 1:-1], A[2:, 1:-1], A[1:-1, :-2], A[1:-1, 2:]]); m = np.nanmean(np.where(np.isnan(N), np.nan, N), 0) if not np.isnan(N).all() else None; R = np.where(bad, m, R)
    return R

def wrap(tree, A, B, front, th, t0, t1, off=.02, nu=32, nv=16, soft=2, thick=.012, reach=.6, rad=None, lip=True, bend=None):
    """Plate around a limb. A, B: axis. front: direction of angle 0. th: (from, to) angles, or 'all'. t0, t1: numbers or functions of the angle (parts of the axis).
    off: number or function(u, v, angle) added to the body's radius. rad: function(t, angle) used instead of the body."""
    import warnings; warnings.simplefilter('ignore')
    A, B = np.asarray(A, float), np.asarray(B, float); ax = nrm(B - A); f = np.asarray(front, float); f = nrm(f - ax * (f @ ax)); s = np.cross(ax, f); closed = th == 'all'; a0, a1 = (-PI, PI) if closed else th
    u = np.linspace(0, 1, nu + 1); v = np.linspace(0, 1, nv + 1); U, Vv = np.meshgrid(u, v); T = a0 + (a1 - a0) * U; g = lambda q: np.vectorize(q)(T) if callable(q) else np.full(T.shape, float(q)); lo, hi = g(t0), g(t1); t = lo + (hi - lo) * Vv
    D = np.cos(T)[..., None] * f + np.sin(T)[..., None] * s; C = A + (B - A) * t[..., None]
    if bend is not None: C = C + np.array([bend(x) for x in t.ravel()]).reshape(C.shape)
    if rad: R = np.vectorize(rad)(t, T)
    else:
        R = np.full(T.shape, np.nan)
        for j in range(nv + 1):
            for i in range(nu + 1):
                h = tree.ray_cast(Vector(C[j, i] + D[j, i] * reach), Vector(-D[j, i]), reach)
                if h[0] is not None: R[j, i] = reach - h[3]
        R = blur(fill(R), soft, closed)
    R = R + (off(U, Vv, T) if callable(off) else (off or 0)); P = C + D * R[..., None]
    if closed: P[:, -1] = P[:, 0]
    return sheet(P, D, closed, thick, lip)
def orb(tree, C, th, e0, e1, off=.02, nu=32, nv=16, soft=2, reach=.4, squash=(1, 1, 1), rad=None, thick=.01, lip=True):
    """Plate around a centre (helmets). th: angles from the front, e0/e1: elevation numbers or functions of the angle."""
    closed = th == 'all'; a0, a1 = (-PI, PI) if closed else th; U, Vv = np.meshgrid(np.linspace(0, 1, nu + 1), np.linspace(0, 1, nv + 1)); T = a0 + (a1 - a0) * U; g = lambda q: np.vectorize(q)(T) if callable(q) else np.full(T.shape, float(q)); lo, hi = g(e0), g(e1); E = lo + (hi - lo) * Vv
    D = np.stack([np.sin(T) * np.cos(E), np.sin(E), np.cos(T) * np.cos(E)], -1); R = np.full(T.shape, np.nan); C = np.asarray(C, float)
    if rad: R = np.vectorize(rad)(E, T)
    else:
        for j in range(nv + 1):
            for i in range(nu + 1):
                h = tree.ray_cast(Vector(C + D[j, i] * reach), Vector(-D[j, i]), reach)
                if h[0] is not None: R[j, i] = reach - h[3]
        R = blur(fill(R), soft, closed)
    R = R + (off(U, Vv, T, E) if callable(off) else off); P = C + D * R[..., None] * np.array(squash)
    if closed: P[:, -1] = P[:, 0]
    return sheet(P, D, closed, thick, lip)
def leaf(pts, w, up, n=14, m=3, camber=0., ridge=0., thick=.006, back=True, teeth=0, tooth=.35, one=0., round_=False):
    """A forged blade along a line. w: half width, number or function(v). thick: height of the crest. teeth: saw notches. one: moves the crest sideways (knife shape)."""
    C = curve(pts, n); T = nrm(np.gradient(C, axis=0)); up = np.asarray(up, float); U = np.broadcast_to(up, C.shape) if up.ndim == 1 else curve(up, n); S = nrm(np.cross(T, U)); N = nrm(np.cross(S, T)); v = np.linspace(0, 1, n + 1); wf = w if callable(w) else (lambda x: w * np.sin(np.clip(x * .85 + .15, 0, 1) * PI) ** .7); H = np.array([max(1e-4, wf(x)) for x in v]); th = np.array([thick * min(1, H[j] / (H.max() * .45)) for j in range(n + 1)]); parts = []
    if teeth: H = H * (1 - tooth * ((v * teeth) % 1) * (v > .04) * (v < .97))
    for sg in (1, -1) if back else (1,):
        for a, b in ((-1, one), (one, 1)):
            q = np.linspace(a, b, m + 1); P = np.zeros((n + 1, m + 1, 3)); d = np.abs(q - one) / np.where(q < one, 1 + one, 1 - one).clip(1e-3); pf = (1 - d ** 2.2) if round_ else (1 - d)
            for j in range(n + 1): P[j] = C[j] + S[j] * (q * H[j])[:, None] + N[j] * (sg * (th[j] + ridge) * pf - camber * q ** 2 * H[j])[:, None]
            g = sheet(P, np.repeat(sg * N[:, None], m + 1, 1), False, 0, False); u = np.tile((q + 1) / 2, n + 1); g['uv'] = np.c_[u, np.repeat(v, m + 1)]; g['e'] = np.minimum((1 - np.abs(np.tile(q, n + 1))) * np.repeat(H, m + 1), np.repeat((1 - v) * np.linalg.norm(np.diff(C, axis=0), axis=1).sum(), m + 1)); parts.append(g)
    return join(parts)
def tube(pts, r, n=16, k=8, squash=1., up=(0, 0, 1), twist=0, rings=0, ringh=.12):
    """Round bar or horn. r: number or function(v)."""
    C = curve(pts, n); T = nrm(np.gradient(C, axis=0)); up = np.asarray(up, float); S = nrm(np.cross(T, up)); N = np.cross(S, T); v = np.linspace(0, 1, n + 1); a = np.linspace(0, 2 * PI, k + 1); P = np.zeros((n + 1, k + 1, 3)); O = P.copy()
    for j in range(n + 1): R = r(v[j]) if callable(r) else r; R = max(R, 1e-4) * (1 + (ringh * abs(math.sin(v[j] * rings * PI)) if rings else 0)); q = a + twist * v[j]; O[j] = np.cos(q)[:, None] * S[j] + np.sin(q)[:, None] * N[j] * squash; P[j] = C[j] + O[j] * R
    d = sheet(P, O, True, 0, False); d['e'][:] = 1; return d
def lathe(prof, C, ax=(0, 1, 0), k=16, sx=1, sz=1):
    """prof: [(radius, height)]."""
    M = rot((0, 1, 0), ax); a = np.linspace(0, 2 * PI, k + 1); P = np.array([[[math.sin(q) * max(r, 1e-4) * sx, h, math.cos(q) * max(r, 1e-4) * sz] for q in a] for r, h in prof]); c = P.mean(axis=(0, 1)); O = P - np.array([0, 1, 0]) * P[..., 1:2] + np.array([0, 1, 0]) * (P[..., 1:2] - c[1]) * .6
    d = sheet(P @ M.T + np.asarray(C, float), O @ M.T, True, 0, False); d['e'][:] = 1; return d
def gem(C, r, ax=(0, 0, 1), h=.6, k=8): return lathe([(0, -r * .2), (r, 0), (r * .72, r * h * .75), (0, r * h)], C, ax, k)

# ---------- model ----------
def rgb(col): return np.asarray([int(col[i:i + 2], 16) / 255 for i in (1, 3, 5)]) ** 2.2 if isinstance(col, str) else np.asarray(col, float)
MAT = dict(enamel=0, gold=1, steel=2, mail=3, cloth=4, glow=5, gem=6, bone=7, leather=8)
class Model:
    def __init__(s, body): s.b = body; s.p = []; s.J = {n: body.J[n].copy() for n in BONES}; s.J.update({f'{e}.{k}': body.J['sp3'] for k in 'LR' for e in EXTRA})
    def add(s, g, mat, col, bone, trim=0., orn=0., glow=0., mirror=False, tag='armor', trimcol=None):
        """bone: name, {name: weight}, 'skin' (follow the closest skin) or function(point) -> {name: weight}."""
        n = len(g['P']); W = np.zeros((n, len(NAMES)))
        if bone == 'skin': W = s.b.near(g['P'])
        elif isinstance(bone, tuple): W = s.b.near(g['P'], bone)
        elif callable(bone):
            for i, p in enumerate(g['P']):
                for k, x in bone(p).items(): W[i, IX[k]] += x
        else:
            for k, x in ({bone: 1} if isinstance(bone, str) else bone).items(): W[:, IX[k]] = x
        c = rgb(col); A = np.c_[np.clip(g['e'] / trim, 0, 9) if trim else np.full(n, 9.), np.full(n, float(MAT[mat])), np.full(n, orn / 8), np.full(n, glow)]
        q = dict(P=g['P'], F=g['F'], n=g['n'], uv=g['uv'], A=A, c=np.broadcast_to(c, (n, 3)).copy(), W=W, tag=tag); s.p.append(q)
        if mirror:
            X = np.array([-1, 1, 1]); s.p.append(dict(q, P=q['P'] * X, F=q['F'][:, ::-1], n=q['n'] * X, W=W[:, [IX[MIR[m]] for m in NAMES]]))
        return s
    def lift(s, d):
        for q in s.p: q['P'] = q['P'] + [0, d, 0]
        s.J = {n: p + [0, d, 0] for n, p in s.J.items()}; s.b.lift(d); return s
    def both(s, *a, **k): return s.add(*a, mirror=True, **k)
    def skin(s, keep, col='#ffffff', tag='skin', mat='mail', shrink=0., sub=1):
        """Add the body itself where keep(point, main bone) is true."""
        import bpy
        b = s.b; ids = [k for k, f in enumerate(b.F) if all(keep(b.V[i], NAMES[b.lab[i]]) for i in f)]
        me = bpy.data.meshes.new('b'); used = sorted({i for k in ids for i in b.F[k]}); re = {v: i for i, v in enumerate(used)}; me.from_pydata([tuple(b.V[i]) for i in used], [], [[re[i] for i in b.F[k]] for k in ids]); uv = me.uv_layers.new(name='u'); q = [t for k in ids for t in b.FT[k]]
        for l, t in zip(uv.data, q): l.uv = b.vt[t]
        ob = bpy.data.objects.new('b', me); bpy.context.scene.collection.objects.link(ob)
        for j in range(len(NAMES)):
            w = b.W[used, j]
            if w.max() > 0:
                g = ob.vertex_groups.new(name=str(j))
                for i in np.nonzero(w > 0)[0]: g.add([int(i)], float(w[i]), 'REPLACE')
        if sub: m = ob.modifiers.new('s', 'SUBSURF'); m.levels = sub
        dg = bpy.context.evaluated_depsgraph_get(); ev = ob.evaluated_get(dg); m = ev.to_mesh(); m.calc_loop_triangles(); P = np.array([v.co[:] for v in m.vertices]); n0 = np.array([v.normal[:] for v in m.vertices]); W = np.zeros((len(P), len(NAMES))); gi = {g.index: int(g.name) for g in ob.vertex_groups}
        for i, v in enumerate(m.vertices):
            for g in v.groups: W[i, gi[g.group]] = g.weight
        W /= W.sum(1, keepdims=True) + 1e-9; key = {}; F = []; pv = []; pu = []; ul = m.uv_layers[0].data
        for t in m.loop_triangles:
            f = []
            for vi, li in zip(t.vertices, t.loops):
                u = tuple(np.round(ul[li].uv[:], 5)); k = (vi, u)
                if k not in key: key[k] = len(pv); pv.append(vi); pu.append(u)
                f.append(key[k])
            F.append(f)
        P = (P - n0 * shrink)[pv]; c = rgb(col); N = len(pv); s.p.append(dict(P=P, F=np.array(F), n=n0[pv], uv=np.array(pu), A=np.c_[np.full(N, 9.), np.full(N, float(MAT[mat])), np.zeros(N), np.zeros(N)], c=np.tile(c, (N, 1)), W=W[pv], tag=tag)); bpy.data.objects.remove(ob); return s
    def item(s, name, tag, bone, col='#ffffff', folder='skin'):
        P, vt, f, ft = s.b.fit(f'{SRC}/{folder}/{name}.mhclo', f'{SRC}/{folder}/{name}.obj'); key = {}; F = []; pv = []; pu = []
        for a, b in zip(f, ft):
            q = []
            for i, t in zip(a, b):
                if (i, t) not in key: key[(i, t)] = len(pv); pv.append(i); pu.append(vt[t])
                q.append(key[(i, t)])
            F += [[q[0], q[k], q[k + 1]] for k in range(1, len(q) - 1)]
        P = P[pv]; F = np.array(F); g = dict(P=P, F=F, n=normals(P, F), uv=np.array(pu), e=np.ones(len(P))); return s.add(g, 'cloth', col, bone, tag=tag)
    def ao(s, n=36, dist=.26, floor=.08):
        """Soft shade where parts sit close together, stored in the vertex colour."""
        P = np.vstack([q['P'] for q in s.p if q['tag'] not in ('wing', 'lash')]); o = 0; F = []
        for q in s.p:
            if q['tag'] in ('wing', 'lash'): continue
            F.append(q['F'] + o); o += len(q['P'])
        t = BVHTree.FromPolygons([Vector(p) for p in P], np.vstack(F).tolist()); r = np.random.default_rng(3); D = nrm(r.normal(size=(n * 2, 3)))
        for q in s.p:
            if q['tag'] in ('wing', 'lash'): continue
            k = np.ones(len(q['P'])); d = D @ q['n'].T
            for i in range(len(k)):
                p = q['P'][i] + q['n'][i] * .004; h = c = 0
                for a in np.nonzero(d[:, i] > .15)[0]:
                    x = t.ray_cast(Vector(p), Vector(D[a]), dist); c += 1; h += 0 if x[0] is None else 1 - (x[3] / dist) ** 1.5
                k[i] = 1 - h / max(c, 1)
            q['ao'] = floor + (1 - floor) * k ** 1.3
        return s
    def save(s, path, info={}, clips=(), data=()):
        tags = {}; blob = bytearray(); head = dict(bones=[dict(n=n, p=BONES[n][0] if n in BONES else ('wing%d.%s' % (int(n[4]) - 1, n[-1]) if n[:5] in ('wing2', 'wing3') else 'sp3'), at=[round(float(x), 5) for x in s.J[n]]) for n in NAMES], parts=[], **info)
        for q in s.p: tags.setdefault(q['tag'], []).append(q)
        def put(a):
            while len(blob) % 4: blob.append(0)
            o = len(blob); blob.extend(a.tobytes()); return o
        tot = 0
        for t, ps in tags.items():
            o = 0; F = []
            for p in ps: F.append(p['F'] + o); o += len(p['P'])
            c = lambda k: np.vstack([p[k] for p in ps]); W = c('W'); ix = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, ix, 1); w = w / (w.sum(1, keepdims=True) + 1e-9); wb = np.round(w * 255).astype(int); wb[:, 0] += 255 - wb.sum(1); F = np.vstack(F).astype('<u4'); tot += len(F); A = c('A'); A = np.c_[np.clip(A[:, 0] * 28, 0, 255), A[:, 1] * 16, np.clip(A[:, 2], 0, 1) * 255, np.clip(A[:, 3], 0, 1) * 255]
            head['parts'].append(dict(tag=t, n=o, tri=len(F), pos=put(c('P').astype('<f4')), nor=put(np.c_[np.round(c('n') * 127), np.zeros(o)].astype('i1')), uv=put(c('uv').astype('<f4')), a=put(np.round(A).astype('u1')), col=put(np.c_[np.clip(np.sqrt(np.clip(c('c'), 0, 1)) * 255, 0, 255), np.round(np.concatenate([p.get('ao', np.ones(len(p['P']))) for p in ps]) * 255)].astype('u1')), si=put(ix.astype('u1')), sw=put(wb.astype('u1')), idx=put(F)))
        head['clips'] = [dict(c, q=put(d)) for c, d in zip(clips, data)]
        h = json.dumps(head, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4); os.makedirs(os.path.dirname(path), exist_ok=True); open(path, 'wb').write(struct.pack('<I', len(h)) + h + bytes(blob)); print(f'{os.path.basename(path)}: {tot} triangles, {sum(len(q["P"]) for q in s.p)} points, {(len(h) + len(blob)) / 1e6:.2f} MB')

# ---------- animation: library clips turned into rotations for our bones ----------
def qmat(q): x, y, z, w = q; return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
def mquat(m):
    t = np.trace(m)
    if t > 0: s = math.sqrt(t + 1) * 2; q = [(m[2, 1] - m[1, 2]) / s, (m[0, 2] - m[2, 0]) / s, (m[1, 0] - m[0, 1]) / s, s / 4]
    else:
        i = int(np.argmax(np.diag(m))); j, k = (i + 1) % 3, (i + 2) % 3; s = math.sqrt(max(1e-9, 1 + m[i, i] - m[j, j] - m[k, k])) * 2; q = [0] * 4; q[i] = s / 4; q[j] = (m[j, i] + m[i, j]) / s; q[k] = (m[k, i] + m[i, k]) / s; q[3] = (m[k, j] - m[j, k]) / s
    return nrm(q)
class Lib:
    def __init__(s):
        s.g = json.load(open(f'{SRC}/ual/ual1.gltf')); s.d = open(f'{SRC}/ual/AnimationLibrary_Godot_Standard.bin', 'rb').read(); s.N = s.g['nodes']; s.par = {c: i for i, n in enumerate(s.N) for c in n.get('children', [])}; s.id = {n['name']: i for i, n in enumerate(s.N)}
        s.rest = s.world({})
    def acc(s, i):
        a = s.g['accessors'][i]; b = s.g['bufferViews'][a['bufferView']]; n = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4}[a['type']]; t = {5126: '<f4', 5122: '<i2', 5120: 'i1'}[a['componentType']]; x = np.frombuffer(s.d, t, a['count'] * n, b.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, n).astype(float); return x / {5126: 1, 5122: 32767, 5120: 127}[a['componentType']]
    def world(s, over):
        R, P = {}, {}
        def go(i):
            if i in R: return
            n = s.N[i]; r = qmat(over.get((i, 'rotation'), n.get('rotation', [0, 0, 0, 1]))); p = np.array(over.get((i, 'translation'), n.get('translation', [0, 0, 0])), float)
            if i in s.par: q = s.par[i]; go(q); P[i] = P[q] + R[q] @ p; R[i] = R[q] @ r
            else: P[i] = p; R[i] = r
        for i in range(len(s.N)): go(i)
        return R, P
    def clip(s, name, J, fps=30):
        """Local rotations per frame for bones that rest at joints J, plus hip offsets."""
        an = next(a for a in s.g['animations'] if a['name'] == name); ch = {(c['target']['node'], c['target']['path']): (s.acc(an['samplers'][c['sampler']]['input'])[:, 0], s.acc(an['samplers'][c['sampler']]['output'])) for c in an['channels'] if c['target']['path'] in ('rotation', 'translation')}; T = max(t[-1] for t, _ in ch.values()); n = max(2, int(round(T * fps)) + 1); R0, P0 = s.rest; uid = {b: s.id[v[2]] for b, v in BONES.items()}
        AL = {}
        for b, (p, _, _, k) in BONES.items():
            base = AL[p] if p else np.eye(3)
            if b[0:2] == 'to' and b.startswith('toe'): AL[b] = base; continue
            if b.startswith('hand'):
                sd = b[-1]; fr = lambda X, f: np.stack([nrm(X[f('m1')] - X[f('hand')]), nrm(np.cross(X[f('m1')] - X[f('hand')], X[f('i1')] - X[f('p1')])), nrm(np.cross(nrm(X[f('m1')] - X[f('hand')]), nrm(np.cross(X[f('m1')] - X[f('hand')], X[f('i1')] - X[f('p1')]))))], 1); A = fr(J, lambda q: f'{q}.{sd}'); B = fr(P0, lambda q: uid[f'{q}.{sd}']); AL[b] = B @ A.T; continue
            AL[b] = rot(base @ (J[k] - J[b]), P0[uid[k]] - P0[uid[b]]) @ base if k else base
        q = np.zeros((n, len(BONES), 4)); hp = np.zeros((n, 3)); k = J['hips'][1] / P0[uid['hips']][1]; prev = {}
        for f in range(n):
            t = min(f / fps, T); ov = {}
            for key, (ts, vs) in ch.items():
                i = int(np.clip(np.searchsorted(ts, t) - 1, 0, max(len(ts) - 2, 0))); j = min(i + 1, len(ts) - 1); a = 0 if j == i else np.clip((t - ts[i]) / (ts[j] - ts[i]), 0, 1); x, y = vs[i], vs[j]
                if key[1] == 'rotation': y = -y if x @ y < 0 else y; ov[key] = nrm(x + (y - x) * a)
                else: ov[key] = x + (y - x) * a
            R, P = s.world(ov); W = {b: R[uid[b]] @ R0[uid[b]].T @ AL[b] for b in BONES}
            for bi, (b, v) in enumerate(BONES.items()):
                r = mquat(W[v[0]].T @ W[b] if v[0] else W[b])
                if b in prev and r @ prev[b] < 0: r = -r
                prev[b] = r; q[f, bi] = r
            hp[f] = (P[uid['hips']] - P0[uid['hips']]) * k
        return dict(name=name, fps=fps, q=q, hip=hp)
