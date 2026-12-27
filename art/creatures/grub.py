"""The Grub. What lives under floorboards if nobody lifts them: a larva as long as a sofa, that has found hands.
Outline: a row of loaves, low, with too many arms. It has no eyes to put out: its whole face is the hole.
"""
from clay import *
from motion import *
import random
FAT, PINK, GUT, HEAD, HAND, NAIL, TOOTH = 0x9a8c70, 0x8a5e50, 0x3c3026, 0x5a3018, 0x8e7058, 0x2a1c14, 0xb4a47c
Z = [.86, .60, .32, .04, -.23, -.46, -.65]; Y = [.27, .34, .385, .40, .405, .43, .47]; W = [.135, .215, .255, .265, .250, .215, .175]
ARMS = (5, 4, 2, 1)

def make():
    c = Clay('grub', 0.0062); c.tris = 15000; b = c.bone
    b('seg3', None, (0, Y[3], Z[3]))
    for i in (2, 1, 0): b(f'seg{i}', f'seg{i + 1}', (0, Y[i], Z[i] - .13))
    for i in (4, 5, 6): b(f'seg{i}', f'seg{i - 1}', (0, Y[i], Z[i] + .12))
    b('head', 'seg6', (0, .49, -.72))
    for k in ARMS:
        for s, S in ((1, 'R'), (-1, 'L')): w = W[k]; z = Z[k]; b(f'a{k}{S}', f'seg{k}', (s * w * .70, .30, z)); b(f'b{k}{S}', f'a{k}{S}', (s * (w + .14), .37, z + .03)); b(f'h{k}{S}', f'b{k}{S}', (s * (w + .13), .075, z - .05)); b(f'g{k}{S}', f'h{k}{S}', (s * (w + .15), .03, z - .13))
    c.style(col=FAT, stuff='skin', wet=.55, k=.035, rough=1.2)
    # Seven rolls of fat, each a double fold, hung on one long gut.
    for i in range(7):
        w, y, z = W[i], Y[i], Z[i]; n = f'seg{i}'; c.egg((0, y, z), (w, w * .92, .155 - .01 * abs(i - 3)), n, rot=(.10 * (i - 3) * .4, 0, 0), k=.030); c.egg((0, y + w * .22, z + .045), (w * .86, w * .80, .070), n, k=.018); c.egg((0, y - w * .30, z), (w * .96, w * .62, .12), n, k=.03, col=PINK)
        both(lambda s, S: c.egg((s * w * .86, y - .02, z + .01), (.055, .075, .075), n, k=.03))  # the roll along each side
        both(lambda s, S: c.paint((s * w * .97, y + .02, z + .005), (.030, .022, .020), 0x1e120c, 1, .4)); both(lambda s, S: c.paint((s * w * .97, y + .02, z + .005), (.05, .040, .040), HEAD, .6, .8))   # it breathes through these
    c.tube([(0, .24, 1.02), (0, .27, .92), (0, .30, .78)], [(.05, .045), (.105, .10), (.15, .14)], 'seg0', k=.04, col=[GUT, FAT, FAT])
    c.paintif(lambda q: np.clip(1.25 - np.abs(q[:, 0] + .018 * np.sin(q[:, 2] * 13)) / .045, 0, 1) * (q[:, 1] > .42) * (q[:, 2] > -.6), GUT, .55); c.paint((0, .36, .92), (.16, .17, .22), GUT, .7, .9, .3)
    c.paintif(lambda q: np.clip(fbm(q, 9) * 1.8 - .2, 0, 1), PINK, .5)
    for i in range(7):  # folds, wet and dirty
        for d in (.095,): z = Z[i] - d; r = W[i]; c.stroke([(cos(a) * r * 1.02, Y[i] + sin(a) * r * .95, z) for a in np.linspace(-.6, PI + .6, 15)], .012, -.006, PINK)
    rnd = random.Random(2)
    for i in range(70): k = rnd.randrange(7); a = rnd.uniform(.1, PI - .1); r = W[k]; z = Z[k] + rnd.uniform(-.05, .06); p = A((cos(a) * r * .93, Y[k] + sin(a) * r * .88, z)); d = unit((cos(a), sin(a), rnd.uniform(-.2, .5))); L = rnd.uniform(.04, .10); c.spike([p, p + d * L * .6, p + d * L + A((0, -.012, 0))], [.0028, .002, .0005], f'seg{k}', HEAD, n=3)   # sparse bristles
    for k in ARMS: both(lambda s, S: limb(c, s, S, k))
    head(c)
    c.how = dict(tall=.78, wide=.9, nose=.30, mass=.9, turn=7, look=.8, quick=6, face=[0, .53, -.90], feet=[f'h{k}{S}' for k in ARMS for S in 'RL'], legs=[[f'a{k}{S}', f'b{k}{S}', f'h{k}{S}'] for k in ARMS[:3] for S in 'RL'], gaze=[['seg5', .3], ['seg6', .3], ['head', .4]], door=dict(drop=.03, head=.05, low=.2, more=[['seg5', -.10, 0, 0]]))
    return c

def limb(c, s, S, k):
    """A person's arm, bent out like a lizard's. The front pair is the longest and does the grabbing."""
    a, b, h = (c.at(f'{n}{k}{S}') for n in 'abh'); big = {5: 1.12, 4: 1.0, 2: 1.0, 1: .92}[k]; X, Y_, Hn = f'a{k}{S}', f'b{k}{S}', f'h{k}{S}'
    c.style(col=HAND, stuff='skin', wet=.35, k=.025, rough=1)
    c.tube([a - A((s * .05, 0, 0)), lerp(a, b, .4), lerp(a, b, .85), b], [(.058 * big, .062 * big), (.046 * big, .050 * big), (.036 * big, .038 * big), (.036 * big, .038 * big)], [f'seg{k}', X, X, Y_], side=(0, 0, 1), col=[FAT, HAND, HAND, HAND], k=.04); c.egg(b + A((s * .008, .012, .004)), (.026, .026, .026), Y_, k=.014, col=PINK)
    c.tube([b, lerp(b, h, .3) + A((s * .006, 0, 0)), lerp(b, h, .8), h], [(.034 * big, .036 * big), (.041 * big, .043 * big), (.026 * big, .025 * big), (.027 * big, .022 * big)], [Y_, Y_, Y_, Hn], side=(0, 0, 1), k=.022)
    c.hand(h, (s * .28, -.42, -.86), (0, -1, .45), S, long=.115 * big, wide=.036 * big, r=.0098 * big, claw=.018, col=HAND, nail=NAIL, curl=.16, spread=.28, knuckle=1.25, bones=(Hn, f'g{k}{S}')); c.zone(h + A((s * .02, -.02, -.07)), .11, .6); c.paint(h + A((0, -.03, -.1)), (.10, .05, .14), GUT, .55, .8)

def head(c):
    # A small brown cap, like any grub's. In front of it, lips; inside the lips, rings of teeth, all the way in.
    c.style(col=HEAD, stuff='shell', wet=.7, k=.022, rough=1); c.egg((0, .555, -.745), (.135, .105, .085), 'head', rot=(.35, 0, 0)); c.tube([(0, .485, -.70), (0, .49, -.78), (0, .495, -.83)], [(.150, .140), (.148, .138), (.120, .112)], 'head', col=[FAT, PINK, PINK], stuff='wet')
    for i in range(11):  # the lip: eleven fat folds, not two alike
        a = TAU * i / 11 + .1 * jag(i); r = .108 + .010 * jag(i, 2); p = A((cos(a) * r, .497 + sin(a) * r * .95, -.835)); c.tube([p + A((-cos(a) * .0, 0, .05)), p, p + A((-cos(a) * .035, -sin(a) * .035, -.012))], [(.030, .026), (.030, .028 + .008 * jag(i, 5)), (.017, .015)], 'head', side=(-sin(a), cos(a), 0), stuff='wet', col=[PINK, PINK, 0x5a2420], wet=.9, k=.010)
    c.cut('tube', [(0, .495, -.95), (0, .495, -.82), (0, .49, -.62)], [(.078, .076), (.082, .080), (.030, .030)], 'head', k=.012, col=[0x4a1814, 0x3a0e0c, 0x0a0202], stuff='gore', wet=1)
    for q, (z, r, n, L, w) in enumerate(((-.832, .082, 19, .036, .0075), (-.795, .076, 16, .032, .007), (-.755, .062, 13, .028, .0065), (-.715, .050, 10, .022, .006))):
        for i in range(n): a = TAU * (i + .5 * (q % 2)) / n; d = A((-cos(a), -sin(a), 0)); p = A((cos(a) * r * 1.05, .495 + sin(a) * r, z)); l = L * (1 - .35 * jag(i, q)); c.spike([p - d * .010, p + d * l * .5 + A((0, 0, -.004)), p + d * l + A((0, 0, .010))], [w, w * .7, .0006], 'head', TOOTH, n=4, wet=.9, flat=.6, side=(-sin(a), cos(a), 0))
    both(lambda s, S: c.stroke([(s * .035, .605, -.825), (s * .055, .610, -.810), (s * .078, .600, -.790)], .006, -.007, 0x180a06))  # where eyes would be: two seams, shut
    both(lambda s, S: c.spike([(s * .085, .575, -.815), (s * .115, .585, -.875), (s * .125, .570, -.925)], [.010, .007, .001], 'head', NAIL, n=5, wet=.6)); c.zone((0, .50, -.82), .16, 1)

def move(R):
    at = {k: np.array(v) for k, v in R.at.items()}; K = [(k, S) for k in ARMS for S in 'RL']; H0 = {k: at[f'h{k[0]}{k[1]}'] for k in K}; sg = {'R': 1, 'L': -1}
    def hands(p, off=None):
        for k, S in K: x, y, f, r = (off or {}).get((k, S), (0, 0, 0, 0)); p.reach(f'a{k}{S}', f'b{k}{S}', f'h{k}{S}', H0[k, S] + (sg[S] * x, y, -f), (sg[S] * .8, 1, .2), R=euler((r - 1.2 * min(y, .3), 0, 0)))
    def wave(p, f):  # each roll goes up, forward and down after the one behind it. f(i) -> sideways, up, back
        w = [np.array(f(i), float) for i in range(7)]; p.move('seg3', *w[3])
        for i in (2, 1, 0): p.move(f'seg{i}', *(w[i] - w[i + 1]))
        for i in (4, 5, 6): p.move(f'seg{i}', *(w[i] - w[i - 1]))
    def rear(p, a, y=0, z=0):  # front end up (a>0), swung sideways
        for n, q in (('seg4', .22), ('seg5', .30), ('seg6', .28)): p.turn(n, a * q, y * q, z * q)
    def idle(t, u):  # never still: something is always being swallowed, and travels down its whole length
        p = Pose(R); g = u * 9 - 1.5; wave(p, lambda i: (.012 * sin(TAU * u - i * .5), .035 * math.exp(-((6 - i) - g) ** 2) + .010 * sin(TAU * u * 2 - i * .7), 0)); a = sin(TAU * u); rear(p, .28 + .12 * sin(TAU * u + 1), .55 * a, .1 * a); p.turn('head', .10 * sin(TAU * u * 3), .25 * sin(TAU * u * 2 + 1)); tp = [bump(u, .4 + i * .02, .43 + i * .02, .47 + i * .02) for i in range(4)]
        hands(p, {(5, 'R'): (.02, .16 + .03 * a, .06, .4), (5, 'L'): (.02, .13 - .03 * a, .09, .4), (4, 'R'): (0, .05 * tp[0], .04 * tp[0], 0), (2, 'L'): (0, .05 * tp[3], 0, 0)}); p.turn('g5R', -.5 + .4 * a).turn('g5L', -.5 - .4 * a); return p
    R.clip('idle', 5.0, idle, True)
    PH = {(k, S): (.0 if S == 'R' else .5) + {1: 0, 2: .80, 4: .55, 5: .35}[k] for k, S in K}
    def crawl(St, duty, lift, up, along, side_, rr):
        def f(t, u):
            p = Pose(R); wave(p, lambda i: (side_ * sin(TAU * (u - i * .13)), up * max(0, sin(TAU * (2 * u - i * .19))) - .02, along * cos(TAU * (2 * u - i * .19)))); q = sin(TAU * 2 * u)
            for i in (2, 1, 0): p.turn(f'seg{i}', 0, side_ * 2.2 * cos(TAU * (u - i * .13)), 0)
            for i in (4, 5, 6): p.turn(f'seg{i}', 0, -side_ * 2.2 * cos(TAU * (u - i * .13)), 0)
            rear(p, rr + .08 * q); p.turn('head', -rr * .5 + .10 * sin(TAU * 2 * u + 1), .05 * cos(TAU * u)); hands(p, {k: (.01, o[1], o[0] + .02, o[2] * .5) for k in K for o in [foot(u + PH[k], duty, St, lift, .5)]}); return p
        return f
    R.clip('walk', .62, crawl(.50, .64, .07, .055, .040, .025, .15), True, .50)
    R.clip('run', .20, crawl(.98, .42, .09, .085, .060, .045, .30), True, .98)
    k_ = keyed([(0, dict(r=.2, h=0, y=0)), (.14, dict(r=-.35, h=.2, y=0)), (.36, dict(r=2.0, h=.25, y=1)), (.55, dict(r=1.85, h=.15, y=1)), (.75, dict(r=.4, h=0, y=.1))])
    def notice(t, u):  # stands its front half on end: the hole, and two pairs of hands opening round it
        o = k_(t); p = Pose(R); q = sin(t * 70) * .05 * o['y']; wave(p, lambda i: (0, .05 * o['y'] * max(0, i - 3) * .3, .02 * max(0, i - 3) * o['y'])); rear(p, o['r'], q); p.turn('head', o['h'] - .75 * o['y'], q * 2, q)
        y = o['y']; hands(p, {(5, 'R'): (.10 * y, .72 * y, .02 * y, 2.0 * y), (5, 'L'): (.10 * y, .66 * y, .05 * y, 2.0 * y), (4, 'R'): (.08 * y, .34 * y, .10 * y, 1.4 * y), (4, 'L'): (.08 * y, .30 * y, .13 * y, 1.4 * y)}); 
        for S in 'RL': p.turn(f'g5{S}', .4 * y + q * 4).turn(f'g4{S}', q * 5)
        return p
    R.clip('notice', .75, notice)
    def gloat(t, u):  # climbs you: the hands have you by the coat, and the rings go round
        p = Pose(R); w = ease(t / .13) * (1 - ease((t - 1.75) / .4)); q = sin(t * 17) * w; wave(p, lambda i: (0, .05 * w * max(0, sin(t * 17 - i * .8)), 0)); rear(p, 1.75 * w + .15 * q, 0, .2 * sin(t * 6) * w); p.turn('head', -1.1 * w + .12 * q, 0, .8 * sin(t * 6) * w); hands(p, {(5, 'R'): (-.14 * w, (.66 + .05 * q) * w, .40 * w, 1.4 * w), (5, 'L'): (-.14 * w, (.60 - .05 * q) * w, .40 * w, 1.4 * w), (4, 'R'): (-.08 * w, .36 * w, .36 * w, 1.2 * w), (4, 'L'): (-.08 * w, .32 * w, .36 * w, 1.2 * w)}); 
        for S in 'RL': p.turn(f'g5{S}', -.8 * w)
        return p
    R.clip('gloat', 2.2, gloat)
    def windup(t, u):
        p = Pose(R); a = ease(t / .4); q = sin(t * 30) * a; wave(p, lambda i: (.01 * q, .06 * a * math.exp(-(i - 2) ** 2 * .5), (i - 3) * .045 * a + .03 * a)); rear(p, .5 * a); p.turn('head', -.3 * a, .1 * q); hands(p, {(5, 'R'): (0, .10 * a, -.08 * a, .3 * a), (5, 'L'): (0, .10 * a, -.08 * a, .3 * a)}); return p
    R.clip('windup', .65, windup)
    def dazed(t, u):  # on its back, curled like any grub dug up, all hands feeling for the ground
        p = Pose(R); a = sin(TAU * u); p.move('seg3', 0, -.13, 0).turn('seg3', 0, 0, 2.7 + .10 * a)
        for i in (2, 1, 0): p.turn(f'seg{i}', -.36 - .04 * a)
        for i in (4, 5, 6): p.turn(f'seg{i}', .34 + .04 * a)
        for i, (k, S) in enumerate(K): q = sin(TAU * u * 2 + i * 1.3); p.turn(f'a{k}{S}', .3 * q, 0, sg[S] * (-.3 + .2 * q)).turn(f'b{k}{S}', .3 * q, 0, sg[S] * -.5).turn(f'g{k}{S}', -.5 + .5 * q)
        return p
    R.clip('dazed', 2.6, dazed, True)
    def lurk(t, u):  # hole to the gap under the door, tasting; two hands walk up the metal
        p = Pose(R); a = sin(TAU * u); wave(p, lambda i: (0, .02 * sin(TAU * u * 2 - i), 0)); rear(p, .9 + .1 * a, .3 * a); p.turn('head', -.7, .3 * a, .5 * a); hands(p, {(5, 'R'): (-.08, .48 + .12 * max(0, a), .22, 2.2), (5, 'L'): (-.08, .48 + .12 * max(0, -a), .22, 2.2)}); return p
    R.clip('lurk', 3.0, lurk, True)
    def caged(t, u):
        p = Pose(R); a = sin(TAU * u * 2); b_ = cos(TAU * u * 3); wave(p, lambda i: (.05 * sin(TAU * u * 2 - i * .9), .05 * max(0, sin(TAU * u * 3 - i)), 0))
        for i in (2, 1, 0): p.turn(f'seg{i}', .1 * b_, .45 * a)
        rear(p, 1.1 + .5 * b_, 1.0 * a); p.turn('head', -.4, .3 * b_); hands(p, {(5, 'R'): (.05, .45 + .15 * a, .1, 1.8), (5, 'L'): (.05, .45 - .15 * a, .1, 1.8)}); return p
    R.clip('caged', 1.2, caged, True)
    def scare(t, u):
        p = Pose(R); a = ease(t / .12); q = sin(t * 62) * .05 * a; wave(p, lambda i: (0, .085 * a * max(0, i - 3), .03 * a * max(0, i - 3))); rear(p, 1.7 * a, q); p.turn('head', -1.2 * a, q, q * 2); hands(p, {(5, 'R'): (.02, .95 * a, .20 * a, 2 * a), (5, 'L'): (.02, .95 * a, .20 * a, 2 * a), (4, 'R'): (.04, .5 * a, .15 * a, 1.5 * a), (4, 'L'): (.04, .5 * a, .15 * a, 1.5 * a)}); return p
    R.clip('scare', .6, scare)
    def loom(t, u):
        p = Pose(R); a = ease(u); wave(p, lambda i: (0, 0, 0)); rear(p, 1.5 * a, 0, .3 * a); p.turn('head', -.8 * a, 0, .3 * a); hands(p, {(5, 'R'): (0, .42 * a, .02, 1.0 * a), (5, 'L'): (0, .42 * a, .02, 1.0 * a)}); return p
    R.clip('loom', 4.0, loom)
