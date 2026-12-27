"""Motion: posing and timing. Poses are made of joint turns (game axes, x = nod, y = look round,
z = tilt; plus y on a hanging arm twists it) and of places for hands and feet, which are solved.
"""
import math
import numpy as np
from clay import A, euler, unit
PI = math.pi; TAU = 2 * PI
sin, cos = math.sin, math.cos
def ease(t): t = max(0.0, min(1.0, t)); return t * t * (3 - 2 * t)
def bump(t, a, b, c): return ease((t - a) / (b - a)) * (1 - ease((t - b) / (c - b)))   # up from a to b, gone at c
def ring(t, at, f=3.0, fade=5.0): return 0.0 if t < at else math.exp(-(t - at) * fade) * sin((t - at) * f * TAU)   # what shakes after a stop
def jag(i, s=0): v = sin(i * 12.9898 + s * 78.233) * 43758.5453; return v - math.floor(v)
def wob(t, n, s=0): return sin(TAU * n * t + s * 2.4) * 0.6 + sin(TAU * (n * 2 + 1) * t + s * 5.1) * 0.4     # loops when t goes 0..1 and n is whole

def between(a, b):
    a, b = unit(a), unit(b); v = np.cross(a, b); c = float(a @ b)
    if c < -0.9999: x = unit(np.cross(a, (1, 0, 0) if abs(a[0]) < 0.9 else (0, 1, 0))); return 2 * np.outer(x, x) - np.eye(3)
    K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + K + K @ K / (1 + c)

def foot(p, duty, stride, lift, roll=0.5):
    """One foot through one step, p 0..1. Planted first, moving back with the floor. Returns forward(m), up(m), pitch."""
    p %= 1.0; half = stride * duty / 2
    if p < duty: u = p / duty; return half * (1 - 2 * u), 0.0, (roll * 0.55 * (1 - u / 0.18) if u < 0.18 else -roll * max(0, (u - 0.72) / 0.28) ** 1.6)
    u = (p - duty) / (1 - duty); e = u * u * (3 - 2 * u); return -half + 2 * half * e, lift * sin(PI * u ** 0.8), -roll * (1 - u) ** 2 + roll * 0.55 * u ** 3

class Pose:
    def __init__(s, rig): s.rig = rig; s.r = {}; s.p = {}
    def turn(s, bone, x=0, y=0, z=0):
        M = euler((x, y, z)); s.r[bone] = s.r[bone] @ M if bone in s.r else M; s._w = None; return s
    def move(s, bone, x=0, y=0, z=0): s.p[bone] = s.p.get(bone, np.zeros(3)) + np.array([x, y, z], float); s._w = None; return s
    _w = None
    def world(s):
        if s._w is None:
            W = {}
            for n, up, at, _ in s.rig.bones:
                off = np.array(at, float) - (np.array(s.rig.at[up], float) if up else 0) + s.p.get(n, 0); R, P = W[up] if up else (np.eye(3), np.zeros(3)); W[n] = (R @ s.r.get(n, np.eye(3)), P + R @ off)
            s._w = W
        return s._w
    def where(s, bone, off=(0, 0, 0)): R, P = s.world()[bone]; return P + R @ np.array(off, float)
    def aim(s, bone, R): s.r[bone] = s.world()[s.rig.up[bone]][0].T @ R; s._w = None    # turned so, whatever holds it
    def reach(s, a, b, c, to, pole, by=1.0, R=None):
        """Two bones a, b put joint c on a place; the middle joint goes toward pole (a direction)."""
        to = np.array(to, float); at = s.rig.at; u = np.array(at[b], float) - at[a]; v = np.array(at[c], float) - at[b]; la, lb = np.linalg.norm(u), np.linalg.norm(v); keep = {k: s.r.get(k, np.eye(3)) for k in (a, b)}
        root = s.where(a); d = to - root; D = min(max(np.linalg.norm(d), abs(la - lb) + 0.02), (la + lb) * 0.998); d = unit(d); al = (la * la - lb * lb + D * D) / (2 * D); out = math.sqrt(max(0, la * la - al * al)); q = np.array(pole, float); q = q - d * (q @ d); q = unit(q)
        mid = d * al + q * out; end = d * D; up = s.world()[s.rig.up[a]][0]
        # bend plane kept, so nothing twists: rest frame (bone, hinge) to wanted frame
        def frame(x, h): x = unit(x); h = unit(h - x * float(np.dot(h, x))); return np.stack([x, h, np.cross(x, h)], 1)
        hinge = np.cross(d, q); hr = s.rig.hinge.get(a, np.array([1.0, 0, 0])); hinge = hinge if hinge @ (up @ hr) >= 0 else -hinge
        Ra = frame(mid, hinge) @ frame(u, hr).T; Rb = frame(end - mid, hinge) @ frame(v, hr).T
        s.r[a] = up.T @ Ra; s.r[b] = Ra.T @ Rb
        if by < 1: 
            for k in (a, b): s.r[k] = mix(keep[k], s.r[k], by)
        s._w = None
        if R is not None: s.aim(c, R)
        return s
    def leg3(s, a, b, c, d, to, pole, hock, R=None):
        """A leg on its toes: thigh, shin, hock, foot. hock: how far the long foot bone leans (radians)."""
        at = s.rig.at; Rh = euler((hock, 0, 0)); s.reach(a, b, c, np.array(to, float) - Rh @ (np.array(at[d], float) - at[c]), pole); s.aim(c, Rh); s.aim(d, np.eye(3) if R is None else R); return s

def quat(M):
    M = np.asarray(M, float); t = np.trace(M)
    if t > 0: k = math.sqrt(t + 1) * 2; q = [(M[2, 1] - M[1, 2]) / k, (M[0, 2] - M[2, 0]) / k, (M[1, 0] - M[0, 1]) / k, k / 4]
    else:
        i = int(np.argmax(np.diag(M))); j, l = (i + 1) % 3, (i + 2) % 3; k = math.sqrt(max(1e-12, 1 + M[i, i] - M[j, j] - M[l, l])) * 2; q = [0] * 4; q[i] = k / 4; q[j] = (M[j, i] + M[i, j]) / k; q[l] = (M[l, i] + M[i, l]) / k; q[3] = (M[l, j] - M[j, l]) / k
    q = np.array(q); return q / np.linalg.norm(q)
def unquat(q): x, y, z, w = q; return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y)], [2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x)], [2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)]])
def mix(a, b, t): p, q = quat(a), quat(b); q = q if p @ q >= 0 else -q; r = p + (q - p) * t; return unquat(r / np.linalg.norm(r))

class Rig:
    def __init__(s, bones): s.bones = bones; s.at = {b[0]: b[2] for b in bones}; s.up = {b[0]: b[1] for b in bones}; s.names = [b[0] for b in bones]; s.hinge = {}; s.clips = {}
    def clip(s, name, seconds, f, loop=False, step=0.0, fps=24):
        """f(t, u) gives a Pose; t in seconds, u 0..1. step: metres walked in one round, so feet never slide."""
        n = max(2, int(round(seconds * fps))); s.clips[name] = dict(seconds=seconds, loop=loop, step=step, n=n, f=f)
    def frames(s, name):
        c = s.clips[name]; n = c['n']; out = []
        for i in range(n): u = i / n if c['loop'] else i / (n - 1); p = c['f'](u * c['seconds'], u); out.append(({k: quat(v) for k, v in p.r.items()}, dict(p.p)))
        return out
def keyed(rows):
    """rows: (seconds, {channel: number or tuple}). Smooth through them; a channel keeps its last value when left out."""
    names = {k for _, d in rows for k in d}; tr = {}
    for k in names: pts = [(t, np.atleast_1d(np.array(d[k], float))) for t, d in rows if k in d]; tr[k] = pts
    def at(t):
        o = {}
        for k, pts in tr.items():
            if t <= pts[0][0]: v = pts[0][1]
            elif t >= pts[-1][0]: v = pts[-1][1]
            else: i = next(j for j in range(len(pts) - 1) if pts[j + 1][0] > t); (a, x), (b, y) = pts[i], pts[i + 1]; v = x + (y - x) * ease((t - a) / (b - a))
            o[k] = v if len(v) > 1 else float(v[0])
        return o
    return at
