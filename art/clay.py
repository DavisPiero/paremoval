"""Clay: the sculpting half of the monster pipeline (runs inside Blender, see build.py).

A creature is a list of anatomical parts. Coordinates are the game's: metres, y up, facing -z,
its right hand on +x. Soft parts melt into one skin; hard parts (teeth, claws, horn, cloth
edges, hair) are clean low meshes of their own.
"""
import math
import numpy as np

A = lambda v: np.asarray(v, dtype=np.float32)
def rgb(h): return A([(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255])
def unit(v): v = A(v); return v / max(1e-9, float(np.linalg.norm(v)))
def lerp(a, b, t): return A(a) + (A(b) - A(a)) * t
def smooth(t): t = np.clip(t, 0, 1); return t * t * (3 - 2 * t)

# ---- Noise ----
def _hash(x, y, z):
    h = (x * 374761393 + y * 668265263 + z * 1440662683) & 0xffffffff
    h = ((h ^ (h >> 13)) * 1274126177) & 0xffffffff
    return ((h ^ (h >> 16)) & 0xffff) / 65535.0
def noise(p, f):
    q = p * A(f); i = np.floor(q).astype(np.int64); t = q - i; t = t * t * (3 - 2 * t); x, y, z = i[:, 0], i[:, 1], i[:, 2]; u, v, w = t[:, 0], t[:, 1], t[:, 2]
    g = lambda a, b, c: _hash(x + a, y + b, z + c)
    l0 = (g(0, 0, 0) * (1 - u) + g(1, 0, 0) * u) * (1 - v) + (g(0, 1, 0) * (1 - u) + g(1, 1, 0) * u) * v
    l1 = (g(0, 0, 1) * (1 - u) + g(1, 0, 1) * u) * (1 - v) + (g(0, 1, 1) * (1 - u) + g(1, 1, 1) * u) * v
    return (l0 * (1 - w) + l1 * w - 0.5).astype(np.float32)
def fbm(p, f): f = A(f) * np.ones(3, np.float32); return noise(p, f) + 0.5 * noise(p, f * 2.1) + 0.25 * noise(p, f * 4.3)
sin_ = math.sin
def blot(v, f, seed=0): return float(fbm(A(v)[None] + seed, f)[0])
ridge = lambda p, f: 1 - np.abs(noise(p, f)) * 4

# How each stuff is worked with the small tools, in metres.
STUFF = {
    'skin': lambda p: fbm(p, 11) * 0.004 + ridge(p, (34, 60, 34)) * 0.0011,
    'old': lambda p: fbm(p, 9) * 0.006 + ridge(p, (26, 80, 26)) * 0.0026,          # loose, lined
    'wet': lambda p: fbm(p, 8) * 0.004 + ridge(p, (18, 26, 18)) * 0.0016,
    'gore': lambda p: ridge(p, (46, 18, 46)) * 0.004 + fbm(p, 24) * 0.007,
    'cloth': lambda p: fbm(p, (6, 2.6, 6)) * 0.018 + ridge(p, (9, 3, 9)) * 0.005 + noise(p, 160) * 0.0012,
    'starch': lambda p: fbm(p, (3, 2, 3)) * 0.010 + noise(p, 170) * 0.001,
    'drape': lambda p: ridge(p, (11, 1.3, 11)) * 0.013 + fbm(p, (5, 1.6, 5)) * 0.016,
    'fur': lambda p: ridge(p, (30, 7, 30)) * 0.009 + ridge(p, (75, 16, 75)) * 0.0045 + fbm(p, 6) * 0.014,
    'plush': lambda p: fbm(p, 7) * 0.008 + noise(p, 90) * 0.0045,
    'bone': lambda p: fbm(p, 16) * 0.0028 + np.minimum(0, noise(p, 70) + 0.28) * 0.010,
    'hide': lambda p: fbm(p, 9) * 0.006 + np.abs(noise(p, 46)) * 0.007,            # pebbled
    'shell': lambda p: fbm(p, 5) * 0.003 + ridge(p, (12, 50, 12)) * 0.0012,
    'metal': lambda p: fbm(p, 7) * 0.003 + np.minimum(0, noise(p, 40) + 0.3) * 0.006,
    'hair': lambda p: ridge(p, (60, 3, 60)) * 0.008 + ridge(p, (130, 6, 130)) * 0.003,
    'plain': lambda p: p[:, 0] * 0,
}

class Part:
    def __init__(s, kind, bone, k, col, stuff, wet, rough): s.kind, s.bone, s.k, s.col, s.stuff, s.wet, s.rough = kind, bone, k, col, stuff, wet, rough

class Clay:
    def __init__(s, name, h=0.006):
        s.name, s.h = name, h; s.parts = []; s.paints = []; s.strokes = []; s.hard = []; s.wrap_hard = []; s.zones = []; s.eyes = []; s.bones = []; s.keep = []
        s.base = dict(col=0x9a8a78, stuff='skin', wet=0.12, rough=1.0, k=0.02)
        s.wrap = None; s.shift = A((0, 0, 0))   # moves everything made after it is set
    def style(s, **kw): s.base.update(kw); return s
    # bones: name, parent, joint. springs: how loosely it hangs [stiffness, damping, how much].
    def bone(s, name, up, at, **more): s.bones.append((name, up, [float(v) for v in at], more))
    def at(s, name): return A(next(b[2] for b in s.bones if b[0] == name))

    # ---- Soft parts ----
    def tube(s, pts, r, bone, side=(1, 0, 0), sub=5, cut=False, **kw):
        """A limb: a smooth curve through pts with an oval section (across, deep) at each."""
        o = {**s.base, **kw}; P = np.array([A(p) + s.shift for p in pts]); R = np.array([[v, v] if np.isscalar(v) else v for v in (r if hasattr(r, '__len__') else [r] * len(P))], np.float32); n = len(P)
        T = np.linspace(0, n - 1, (n - 1) * sub + 1) if n > 2 or sub > 5 else np.linspace(0, n - 1, 2 if np.allclose(R[0], R[-1]) else 4)
        def cr(X):
            out = []
            for t in T:
                i = min(int(t), n - 2); u = t - i; a, b, c, d = X[max(0, i - 1)], X[i], X[i + 1], X[min(n - 1, i + 2)]
                out.append(0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3))
            return np.array(out, np.float32)
        p = Part('tube', bone, o['k'], o['col'], o['stuff'], o['wet'], o['rough']); p.P, p.R, p.T = cr(P), np.maximum(cr(R), 0.002), T; p.cut = cut; p.side = A(side)
        big = float(p.R.max()); p.lo, p.hi = p.P.min(0) - big, p.P.max(0) + big; s.parts.append(p); return p
    def egg(s, at, r, bone, rot=(0, 0, 0), cut=False, **kw):
        o = {**s.base, **kw}; p = Part('egg', bone, o['k'], o['col'], o['stuff'], o['wet'], o['rough']); p.c = A(at) + s.shift; p.r = A(r) * np.ones(3, np.float32); p.M = euler(rot); p.cut = cut
        big = float(p.r.max()); p.lo, p.hi = p.c - big, p.c + big; s.parts.append(p); return p
    def slab(s, at, half, bone, rot=(0, 0, 0), round=0.02, cut=False, **kw):
        o = {**s.base, **kw}; p = Part('slab', bone, o['k'], o['col'], o['stuff'], o['wet'], o['rough']); p.c = A(at) + s.shift; p.r = A(half); p.round = round; p.M = euler(rot); p.cut = cut
        big = float(np.linalg.norm(p.r)) + round; p.lo, p.hi = p.c - big, p.c + big; s.parts.append(p); return p
    def cut(s, kind, *a, **kw): return getattr(s, kind)(*a, cut=True, **kw)
    # ---- Small tools ----
    def paint(s, at, r, col, amt=1.0, soft=0.35, rough=0.0, wet=None, rot=(0, 0, 0)): s.paints.append((A(at) + s.shift, A(r) * np.ones(3, np.float32), euler(rot), rgb(col), amt, soft, rough, wet))
    def paintif(s, fn, col, amt=1.0, wet=None): s.paints.append((fn, None, None, rgb(col), amt, 0, 0, wet))
    def stroke(s, pts, w, deep, col=None): s.strokes.append((np.array([A(p) + s.shift for p in pts]), w, deep, None if col is None else rgb(col)))
    def zone(s, at, r, keep=1.0): s.zones.append((A(at) + s.shift, r)); s.keep.append((A(at) + s.shift, r, keep))

    # ---- Distances ----
    def dist(s, p, q, full=False):
        if p.kind == 'egg':
            v = (q - p.c) @ p.M; k0 = np.sqrt(((v / p.r) ** 2).sum(1)); k1 = np.sqrt(((v / p.r ** 2) ** 2).sum(1)); d = np.where(k1 > 1e-6, k0 * (k0 - 1) / np.maximum(k1, 1e-6), -p.r.min()); return (d, None) if full else d
        if p.kind == 'slab':
            v = np.abs((q - p.c) @ p.M) - p.r + p.round; d = np.sqrt((np.maximum(v, 0) ** 2).sum(1)) + np.minimum(v.max(1), 0) - p.round; return (d, None) if full else d
        best = np.full(len(q), 9.0, np.float32); at = np.zeros(len(q), np.float32)
        for i in range(len(p.P) - 1):
            a, b = p.P[i], p.P[i + 1]; ab = b - a; L = float(ab @ ab)
            if L < 1e-10: continue
            t = np.clip(((q - a) @ ab) / L, 0, 1); v = q - a - t[:, None] * ab; T = ab / math.sqrt(L); S = p.side - T * float(p.side @ T)
            if float(S @ S) < 0.04: S = A((0, 0, 1)) - T * float(T[2]); S = S if float(S @ S) > 0.04 else A((0, 1, 0)) - T * float(T[1])
            S = unit(S); B = np.cross(T, S); r = p.R[i] + t[:, None] * (p.R[i + 1] - p.R[i]); ra, rb = r[:, 0], r[:, 1]; rc = np.minimum(ra, rb); u, w, z = v @ S, v @ B, v @ T
            k0 = np.sqrt((u / ra) ** 2 + (w / rb) ** 2 + (z / rc) ** 2); k1 = np.sqrt((u / ra ** 2) ** 2 + (w / rb ** 2) ** 2 + (z / rc ** 2) ** 2)
            d = np.where(k1 > 1e-6, k0 * (k0 - 1) / np.maximum(k1, 1e-6), -rc); m = d < best; best[m] = d[m]
            if full: at[m] = (p.T[i] + t * (p.T[i + 1] - p.T[i]))[m]
        return (best, at) if full else best
    def field(s, q, parts=None):
        d = np.full(len(q), 9.0, np.float32)
        for p in (s.parts if parts is None else parts):
            pad = p.k + 0.16; m = ((q > p.lo - pad) & (q < p.hi + pad)).all(1)
            if not m.any(): continue
            e = s.dist(p, q[m]); D = d[m]; d[m] = melt(D, e, p.k, p.cut)
        return d
    def grid(s, parts):
        solid = [p for p in parts if not p.cut]; lo = np.min([p.lo for p in solid], 0) - 0.05; hi = np.max([p.hi for p in solid], 0) + 0.05; n = np.ceil((hi - lo) / s.h).astype(int) + 1
        d = np.full(n, 9.0, np.float32); ax = [lo[i] + np.arange(n[i], dtype=np.float32) * s.h for i in range(3)]
        for p in parts:
            pad = p.k + 3 * s.h; i0 = np.maximum(0, np.floor((p.lo - pad - lo) / s.h).astype(int)); i1 = np.minimum(n, np.ceil((p.hi + pad - lo) / s.h).astype(int) + 1)
            if (i1 <= i0).any(): continue
            g = np.meshgrid(*[ax[i][i0[i]:i1[i]] for i in range(3)], indexing='ij'); q = np.stack([c.ravel() for c in g], 1); sl = tuple(slice(i0[i], i1[i]) for i in range(3)); D = d[sl].ravel()
            e = np.empty(len(q), np.float32)
            for c in range(0, len(q), 400000): e[c:c + 400000] = s.dist(p, q[c:c + 400000])
            d[sl] = melt(D, e, p.k, p.cut).reshape(d[sl].shape)
        return d, lo
    def surface(s, parts):
        import openvdb as vdb
        d, lo = s.grid(parts); g = vdb.FloatGrid(4 * s.h); g.copyFromArray(np.clip(d, -4 * s.h, 4 * s.h)); v, quads = g.convertToQuads(0.0); return v.astype(np.float32) * s.h + lo, quads.astype(np.int32)
    def grad(s, q, parts, e=0.002):
        g = np.stack([s.field(q + A(o) * e, parts) - s.field(q - A(o) * e, parts) for o in np.eye(3)], 1); return g / np.maximum(1e-6, np.linalg.norm(g, axis=1))[:, None]
    def snap(s, q, parts, times=3):
        for _ in range(times): q = q - s.grad(q, parts) * np.clip(s.field(q, parts), -0.01, 0.01)[:, None]
        return q
    # Everything about a spot on the skin: colour, wetness, relief, and which bones hold it.
    def feel(s, q, parts, names):
        n = len(q); d = np.full(n, 9.0, np.float32); col = np.zeros((n, 3), np.float32); wet = np.zeros(n, np.float32); bump = np.zeros(n, np.float32); W = np.zeros((n, len(names)), np.float32); near = np.full(n, 9.0, np.float32); each = []; memo = {}
        for p in parts:
            pad = p.k + 0.16; m = np.flatnonzero(((q > p.lo - pad) & (q < p.hi + pad)).all(1))
            if not len(m): continue
            e, at = s.dist(p, q[m], True); D = d[m]
            h = np.clip(0.5 - 0.5 * (D + e) / p.k, 0, 1) if p.cut else np.clip(0.5 + 0.5 * (D - e) / p.k, 0, 1); d[m] = melt(D, e, p.k, p.cut); f = h * h * (3 - 2 * h)
            if isinstance(p.col, (list, tuple)): cs = np.array([rgb(c) for c in p.col]); a = at if at is not None else np.zeros(len(m)); i = np.minimum(a.astype(int), len(cs) - 2); t = (a - i)[:, None]; c = cs[i] * (1 - t) + cs[i + 1] * t
            else: c = rgb(p.col)
            col[m] += (c - col[m]) * f[:, None]; wet[m] += (p.wet - wet[m]) * f
            if p.stuff not in memo: memo[p.stuff] = STUFF[p.stuff](q).astype(np.float32)
            bump[m] += (memo[p.stuff][m] * p.rough - bump[m]) * f
            if not p.cut: each.append((p, m, e, at)); near[m] = np.minimum(near[m], e)
        for p, m, e, at in each:
            w = np.exp(-np.clip((e - near[m]) / 0.018, 0, 30))
            if isinstance(p.bone, (list, tuple)):
                i = np.minimum(at.astype(int), len(p.bone) - 2); t = smooth((at - i) * 1.0)
                for j in range(len(p.bone) - 1):
                    k = i == j; W[m[k], names.index(p.bone[j])] += w[k] * (1 - t[k]); W[m[k], names.index(p.bone[j + 1])] += w[k] * t[k]
            else: W[m, names.index(p.bone)] += w
        for c, r, M, C, amt, soft, rough, w in s.paints:
            if callable(c): a = np.clip(c(q), 0, 1) * amt
            else: v = (q - c) @ M; k0 = np.sqrt(((v / r) ** 2).sum(1)) + (fbm(q, 24) * rough if rough else 0); a = smooth((1 - k0) / soft) * amt
            col += (C - col) * a[:, None]
            if w is not None: wet += (w - wet) * a
        for P, w, deep, C in s.strokes:
            lo, hi = P.min(0) - 3 * w, P.max(0) + 3 * w; m = np.flatnonzero(((q > lo) & (q < hi)).all(1))
            if not len(m): continue
            best = np.full(len(m), 9.0, np.float32); v = q[m]
            for a, b in zip(P[:-1], P[1:]):
                ab = b - a; t = np.clip(((v - a) @ ab) / max(1e-9, float(ab @ ab)), 0, 1); best = np.minimum(best, np.linalg.norm(v - a - t[:, None] * ab, axis=1))
            g = np.exp(-(best / w) ** 2); bump[m] += deep * g
            if C is not None: col[m] += (C - col[m]) * (g * 0.85)[:, None]
        return col, np.clip(wet, 0, 1), bump, W
    def open_(s, q, n, parts):  # how much light gets in: less in folds and under overhangs
        o = np.zeros(len(q), np.float32)
        for e, w in ((0.012, 0.25), (0.03, 0.3), (0.07, 0.27), (0.15, 0.18)): o += w * np.clip(s.field(q + n * e, parts) / e + 0.05, 0, 1)
        return o

    # ---- Hard parts: clean low meshes ----
    def add(s, v, f, bone, col, wet=0.2, wrap=False, soft=True): (s.wrap_hard if wrap else s.hard).append(dict(v=np.array(v, np.float32) + s.shift, f=[tuple(x) for x in f], bone=bone, col=col, wet=wet, soft=soft))
    def spike(s, pts, r, bone, col, n=5, wet=0.3, flat=1.0, side=(1, 0, 0), wrap=False, sub=1):
        """Tapered tube: tooth, claw, horn, antler, finger bone, wire."""
        P = [A(p) for p in pts]; R = list(r) if hasattr(r, '__len__') else [r] * len(P)
        if sub > 1 and len(P) > 2:
            T = np.linspace(0, len(P) - 1, (len(P) - 1) * sub + 1); Q = []; X = np.array(P); 
            for t in T: i = min(int(t), len(P) - 2); u = t - i; a, b, c, d = X[max(0, i - 1)], X[i], X[i + 1], X[min(len(P) - 1, i + 2)]; Q.append(0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3))
            R = list(np.interp(T, range(len(P)), R)); P = Q
        v, f = [], []
        for i, p in enumerate(P):
            T = unit(P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]); S = A(side) - T * float(A(side) @ T); S = unit(S) if np.linalg.norm(S) > 0.2 else unit(np.cross(T, (0, 1, 0.01))); B = np.cross(T, S)
            for j in range(n): a = 2 * math.pi * j / n; v.append(p + S * math.cos(a) * R[i] + B * math.sin(a) * R[i] * flat)
        m = len(P)
        for i in range(m - 1):
            for j in range(n): f.append((i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j))
        f += [tuple(range(n - 1, -1, -1)), tuple((m - 1) * n + j for j in range(n))]; s.add(v, f, bone, col, wet, wrap)
    def lathe(s, prof, at, axis, bone, col, n=20, wet=0.3, wave=None, wrap=False, squash=(1, 1)):
        """Turned on a wheel: profile of (radius, along). wave(angle, i) may push a point (radius, along)."""
        X = unit(axis); S = A((1, 0, 0)) - X * X[0]; S = unit(S) if np.linalg.norm(S) > 0.2 else A((0, 0, 1)); B = np.cross(X, S); v, f = [], []
        for i, (r, a) in enumerate(prof):
            for j in range(n): t = 2 * math.pi * j / n; dr, da = wave(t, i) if wave else (0, 0); v.append(A(at) + X * (a + da) + (S * math.cos(t) * squash[0] + B * math.sin(t) * squash[1]) * max(0.0005, r + dr))
        for i in range(len(prof) - 1):
            for j in range(n): f.append((i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j))
        s.add(v, f, bone, col, wet, wrap)
    def ball(s, at, r, bone, col, wet=0.9, n=10, wrap=False):
        r = A(r) * np.ones(3, np.float32); m = n // 2 + 1; v = [A(at) + A((0, r[1], 0))]; f = []
        for i in range(1, m): p = math.pi * i / m; v += [A(at) + r * A((math.sin(p) * math.cos(2 * math.pi * j / n), math.cos(p), math.sin(p) * math.sin(2 * math.pi * j / n))) for j in range(n)]
        v.append(A(at) - A((0, r[1], 0))); e = len(v) - 1
        for j in range(n):
            f.append((0, 1 + (j + 1) % n, 1 + j)); f.append((e, e - n + j, e - n + (j + 1) % n))
            for i in range(m - 2): a = 1 + i * n; f.append((a + j, a + (j + 1) % n, a + n + (j + 1) % n, a + n + j))
        s.add(v, f, bone, col, wet, wrap)
    def sheet(s, rows, bone, col, wet=0.05, thick=0.006, wrap=False, hole=None):
        """Cloth or membrane from rows of points; both faces. bone: one, or one per row, or fn(i, j)."""
        P = np.array([[A(p) for p in r] for r in rows]); a, b = P.shape[:2]; du = np.gradient(P, axis=0) if a > 1 else P * 0; dv = np.gradient(P, axis=1); N = np.cross(du, dv); N /= np.maximum(1e-9, np.linalg.norm(N, axis=2))[..., None]
        v = np.concatenate([(P + N * thick / 2).reshape(-1, 3), (P - N * thick / 2).reshape(-1, 3)]); o = a * b; f = []; I = lambda i, j: i * b + j
        for i in range(a - 1):
            for j in range(b - 1):
                if hole and hole(i, j): continue
                q = (I(i, j), I(i + 1, j), I(i + 1, j + 1), I(i, j + 1)); f += [q, tuple(o + x for x in reversed(q))]
        e = [I(i, 0) for i in range(a)] + [I(a - 1, j) for j in range(1, b)] + [I(i, b - 1) for i in range(a - 2, -1, -1)] + [I(0, j) for j in range(b - 2, 0, -1)]
        for x, y in zip(e, e[1:] + e[:1]): f.append((x, o + x, o + y, y))
        if callable(bone): bs = [bone(i, j) for i in range(a) for j in range(b)] * 2
        elif isinstance(bone, (list, tuple)): bs = [bone[i] for i in range(a) for _ in range(b)] * 2
        else: bs = bone
        s.add(v, f, bs, col, wet, wrap)
    def belt(s, y, half, bone, col, about=(0, 0), n=36, out=0.004, reach=0.6, wave=None, wet=0.1, arc=(0, 2 * math.pi), thick=0.006):
        """A band that lies on the body at height y: tape, belt, stripe. Sharp edges, whatever the skin does."""
        rows = []; turn = abs(arc[1] - arc[0] - 2 * math.pi) < 1e-3
        for e in (-1, 1):
            row = []
            for i in range(n + 1):
                a = arc[0] + (arc[1] - arc[0]) * i / n; d = A((math.cos(a), 0, math.sin(a))); h = y + e * half + (wave(a) if wave else 0); q = A((about[0], h, about[1])) - s.shift * 0 + d * np.linspace(0.02, reach, 90, dtype=np.float32)[:, None]; f = s.field(q); k = np.flatnonzero(f > 0); row.append(q[k[0] if len(k) else -1] + d * out)
            rows.append(row)
        s.sheet(rows, bone, col, wet, thick)
    def last(s, weight=None, tint=None, wrap=False):
        """Second thoughts about the hard part just made: weight(v) gives {bone: share}, tint(v) a colour, for each point."""
        h = (s.wrap_hard if wrap else s.hard)[-1]
        if weight: h['bone'] = [weight(v) for v in h['v']]
        if tint: h['col'] = [int(tint(v)) for v in h['v']]
    def skirt(s, prof, top, long, hip, col, about=(0, 0), n=64, pleats=16, deep=.012, wave=None, squash=(1, 1), wet=.05, stain=None, open_=(0, 0)):
        """A skirt or habit: turned cloth in pleats, carried by hip at the top and by its four bones skF skB skR skL lower down.
        prof: (radius, height) from the top. stain(v) gives (how much, colour)."""
        m = len(prof); s.lathe([(r, y) for r, y in prof], (about[0], 0, about[1]), (0, 1, 0), hip, col, n=n, wet=wet, squash=squash, wave=lambda t, i: (((deep * smooth(float((top - prof[i][1]) / long)) * (sin_(t * pleats) + .35 * sin_(t * pleats * 2 + 1)) if prof[i][0] > .1 else 0) + (wave(t, prof[i][1]) if wave and prof[i][0] > .1 else 0)), 0))
        def weight(v):
            t = float(smooth((top - v[1]) / long)); x, z = v[0] - about[0], v[2] - about[1]; r = max(1e-6, x * x + z * z); w = {hip: 1 - t}
            for b, k in (('skF', max(0, -z) ** 2 / r), ('skB', max(0, z) ** 2 / r), ('skR', max(0, x) ** 2 / r), ('skL', max(0, -x) ** 2 / r)):
                if k * t > .001: w[b] = k * t
            return w
        def tint(v):
            if stain is None: return col
            k, c = stain(v); a, b = rgb(col), rgb(c); q = np.clip(a + (b - a) * min(1, max(0, k)), 0, 1) * 255; return int(q[0]) << 16 | int(q[1]) << 8 | int(q[2])
        s.last(weight, tint); return weight, tint
    def eye(s, at, r, bone, col=0x111008, glint=0.3, wet=1.0): s.ball(at, r, bone, col, wet, 12)
    def glint(s, at, r, bone='head'): s.eyes.append(([float(v) for v in A(at) + s.shift], float(r)))

    # ---- Anatomy used by more than one, always with its own numbers ----
    def hand(s, wrist, down, palmdir, S, long, wide=0.04, r=0.010, n=4, thumb=True, claw=0.03, col=None, nail=0x2a2018, bones=None, curl=0.35, spread=0.12, web=0, stuff=None, knuckle=1.3, spikes=True):
        """Fingers with three real joints. down: which way the hand points; palmdir: where the palm looks. bones: (hand, grip)."""
        kw = {k: v for k, v in dict(col=col, stuff=stuff).items() if v is not None}; W, G = bones or (f'hand{S}', f'grip{S}'); D = unit(down); N = unit(A(palmdir) - D * float(A(palmdir) @ D)); X = np.cross(D, N); X = X if S == 'R' else -X; w = A(wrist); pl = wide * 2.1; mid = w + D * pl
        s.tube([w, w + D * pl * 0.5, mid], [[wide * 0.72, wide * 0.5], [wide * 1.05, wide * 0.48], [wide * 1.12, wide * 0.36]], W, side=X, k=0.012, **kw)
        for i in range(n):
            u = (i / (n - 1) - 0.5) * 2 if n > 1 else 0; L = long * (1 - 0.13 * (u - 0.1) ** 2 - (0.12 if i == n - 1 else 0)); a = mid + X * u * wide * 0.92 - D * abs(u) * wide * 0.25; d = unit(D + X * u * spread); p = [a]; ang = 0
            for q, c in ((0.44, 0.3), (0.32, 1.0), (0.24, 1.3)): ang += curl * c; p.append(p[-1] + (d * math.cos(ang) + N * math.sin(ang)) * L * q)
            s.tube([p[0] - d * wide * 0.5, p[0], p[1], p[2], p[3]], [r * 1.0, r * 1.15, r * 0.95, r * 0.85, r * 0.6], [W, G, G, G, G], side=X, sub=3, k=0.007, **kw)
            for j in (0, 1, 2): s.egg(p[j], r * (knuckle - j * 0.08), W if j == 0 else G, k=0.006, **kw)
            if claw and spikes: t = unit(p[3] - p[2]); s.spike([p[3] - t * r * 1.2, p[3] + t * claw * 0.5 + N * claw * 0.06, p[3] + t * claw + N * claw * 0.32], [r * 0.62, r * 0.45, 0.001], G, nail, n=5, wet=0.5, side=X)
        if thumb:
            a = w + D * pl * 0.3 - X * wide * 0.75; d = unit(D * 0.75 - X * 0.8 + N * 0.35); b = a + d * long * 0.4; c = b + unit(D * 0.9 - X * 0.25 + N * 0.5) * long * 0.33
            s.tube([a - d * wide * 0.3, a, b, c], [r * 1.3, r * 1.4, r * 1.05, r * 0.7], W, side=X, sub=3, k=0.010, **kw); s.egg(b, r * 1.3, W, k=0.006, **kw)
            if claw and spikes: t = unit(c - b); s.spike([c - t * r, c + t * claw * 0.9 + N * claw * 0.2], [r * 0.6, 0.001], W, nail, n=5, wet=0.5)
    def teeth(s, curve, n, long, wide, down, bone, col=0xb8a878, wet=0.8, jag=0.4, seed=1, flat=0.6, lean=0.0, blunt=False, sides=4):
        for i in range(n):
            u = i / max(1, n - 1); p = A(curve(u)); q = A(curve(min(1, u + 0.02))) - A(curve(max(0, u - 0.02))); T = unit(q); L = long(u) if callable(long) else long; z = abs(math.sin(i * 7.31 + seed * 2.17)); L *= 1 - jag * z; D = unit(A(down) + T * (math.sin(i * 5.7 + seed) * jag * 0.35) + A((0, 0, lean)))
            pts = [p - D * L * 0.3, p + D * L * 0.45, p + D * L]; s.spike(pts, [wide, wide * (0.98 if blunt else 0.75), wide * 0.8 if blunt else 0.0008], bone, col, n=sides, wet=wet, flat=flat, side=T)

def euler(r):
    x, y, z = r; cx, sx, cy, sy, cz, sz = math.cos(x), math.sin(x), math.cos(y), math.sin(y), math.cos(z), math.sin(z)
    return A([[cy * cz, -cy * sz, sy], [cx * sz + sx * sy * cz, cx * cz - sx * sy * sz, -sx * cy], [sx * sz - cx * sy * cz, sx * cz + cx * sy * sz, cx * cy]])  # XYZ, as in three.js
def melt(d, e, k, cut):
    if cut: h = np.clip(0.5 - 0.5 * (d + e) / k, 0, 1); return d + (-e - d) * h + k * h * (1 - h)
    h = np.clip(0.5 + 0.5 * (d - e) / k, 0, 1); return d + (e - d) * h - k * h * (1 - h)
def both(f):
    for q, S in ((1, 'R'), (-1, 'L')): f(q, S)
