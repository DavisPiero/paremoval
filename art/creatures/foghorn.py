"""Foghorn. A site worker whose head was replaced by the thing that kept shouting over him. Everything about
him carries that horn: no neck, one shoulder built up like a crane, legs like piles. Outline: a trumpet on a wall.
"""
from clay import *
from motion import *
VEST, SHIRT, TROUS, SKIN, IRON, RUST, BOOT, TAPE = 0xb4501a, 0x3c3a34, 0x34322e, 0x7a5c48, 0x6c5a2c, 0x5a2c18, 0x1c1916, 0xa8a88c
AXIS = unit((.10, .16, -1)); MOUTH = A((.02, 1.98, -.10))

def make():
    c = Clay('foghorn', 0.0072); c.tris = 14000; b = c.bone
    b('hips', None, (0, .98, .12)); b('torso', 'hips', (0, 1.16, .12)); b('chest', 'torso', (0, 1.46, .10)); b('neck', 'chest', (.0, 1.74, .10)); b('head', 'neck', (.01, 1.90, .06)); b('jaw', 'head', (.02, 1.95, -.05))
    for s, S in ((1, 'R'), (-1, 'L')):
        k = 1 if s > 0 else .9; b(f'arm{S}', 'chest', (s * (.40 if s > 0 else .35), 1.66 if s > 0 else 1.58, .10)); b(f'fore{S}', f'arm{S}', (s * (.54 if s > 0 else .45), 1.12, .14)); b(f'hand{S}', f'fore{S}', (s * (.56 if s > 0 else .47), .66 if s > 0 else .74, .02)); b(f'grip{S}', f'hand{S}', (s * (.56 if s > 0 else .47), .52 if s > 0 else .63, .0))
        b(f'leg{S}', 'hips', (s * .16, .94, .12)); b(f'shin{S}', f'leg{S}', (s * .21, .52, .07)); b(f'foot{S}', f'shin{S}', (s * .22, .12, .13))
    b('wire', 'head', (-.12, 1.98, .20), spring=[30, 3, 1.0])
    c.style(col=SHIRT, stuff='cloth', wet=.05, k=.05)
    # Trunk: a barrel with the belly slung over the belt, back rounded up into the horn.
    c.tube([(0, .90, .12), (0, 1.02, .10), (0, 1.18, .06), (0, 1.36, .07), (0, 1.56, .10), (0, 1.70, .12)], [(.21, .17), (.235, .20), (.255, .245), (.27, .235), (.30, .22), (.24, .18)], ['hips', 'hips', 'torso', 'torso', 'chest', 'chest'], col=[TROUS, TROUS, SHIRT, SHIRT, SHIRT, SHIRT])
    c.tube([(-.10, 1.58, .22), (.06, 1.80, .20), (.10, 1.92, .12)], [(.19, .13), (.20, .16), (.14, .14)], ['chest', 'chest', 'neck'], col=[SHIRT, SHIRT, SKIN], k=.08)
    # The flesh has grown up round the iron.
    c.tube([(.0, 1.72, .10), (.01, 1.84, .09), (.015, 1.94, .07)], [(.165, .155), (.150, .150), (.125, .125)], ['chest', 'neck', 'head'], col=SKIN, stuff='gore', wet=.45, k=.05)
    for i in range(9): a = TAU * i / 9 + .2; q = MOUTH - AXIS * -.02; X = unit(np.cross(AXIS, (0, 1, 0))); Y = np.cross(X, AXIS); r0 = .13; e = X * cos(a) + Y * sin(a); c.tube([A((.01, 1.86, .10)) + e * .10, MOUTH - AXIS * .06 + e * .115, MOUTH + AXIS * (.07 + .05 * jag(i)) + e * .118], [.032, .026, .009], ['neck', 'head', 'head'], col=[SKIN, 0x6a2c22, 0x4a1612], stuff='gore', wet=.7, k=.03)
    both(lambda s, S: side(c, s, S)); horn(c)
    # The vest: pulled over the belly, reflective tape, worn through at the hem.
    c.tube([(0, 1.02, .10), (0, 1.18, .06), (0, 1.36, .07), (0, 1.54, .10), (0, 1.64, .115)], [(.262, .228), (.276, .268), (.290, .258), (.316, .242), (.285, .215)], ['hips', 'torso', 'torso', 'chest', 'chest'], col=[0x6e3214, VEST, VEST, VEST, VEST], stuff='starch', wet=.12, k=.012)
    both(lambda s, S: c.tube([(s * .20, 1.60, -.10), (s * .22, 1.73, .06), (s * .19, 1.62, .28)], [(.075, .03), (.085, .03), (.075, .03)], 'chest', col=VEST, stuff='starch', wet=.12, k=.03))
    fit = lambda q: (np.abs(q[:, 0]) < .335) & (q[:, 1] < 1.70) & (q[:, 1] > 1.0) & (np.abs(q[:, 2] - .08) < .32); wavy = lambda q: q[:, 1] + .012 * np.sin(q[:, 0] * 9) + noise(q, 9) * .02
    c.paintif(lambda q: fit(q) * (q[:, 2] < .1) * (np.abs(q[:, 0] - .012 * np.sin(q[:, 1] * 14)) < .020 + .05 * np.clip(1.25 - q[:, 1], 0, 1)) * 1.0, 0x1a1814, .95)
    for i in range(16): a = TAU * i / 16; p = A((cos(a) * .262, 1.02 + .015 * jag(i), .10 + sin(a) * .228)); c.spike([p, p + A((0, -.03 - .06 * jag(i, 3), 0))], [.032, .003], 'hips', (0x6e3214, 0x4a2410), n=3, flat=.3, side=(-sin(a), 0, cos(a)), wet=.05)
    c.tube([(-.245, .965, .11), (0, .955, -.09), (.245, .965, .11), (0, .965, .30), (-.245, .965, .11)], [(.028, .012)] * 5, 'hips', side=(0, 1, 0), col=0x241a12, stuff='plain', k=.008); c.add(*box((0, .955, -.103), (.035, .026, .010)), 'hips', 0x8a7a44, .5)
    c.paint((0, 1.10, -.16), (.20, .16, .12), 0x1c1814, .6, .8, .5, .3); c.paint((0, .1, .1), (.6, .35, .5), 0x2a241c, .7, .9)
    c.belt(1.40, .030, 'chest', TAPE, (0, .09), 40, .005, wave=lambda a: .010 * sin(a * 3)); c.belt(1.17, .030, 'torso', TAPE, (0, .09), 40, .005, wave=lambda a: .012 * sin(a * 2 + 1))
    c.how = dict(tall=2.45, wide=1.25, nose=.45, mass=1.7, turn=4.5, look=.8, quick=4, face=[.05, 2.02, -.42], feet=['footR', 'footL'], legs=[[f'leg{S}', f'shin{S}', f'foot{S}'] for S in 'RL'], gaze=[['chest', .3], ['neck', .3], ['head', .4]], door=dict(drop=.20, torso=-.22, chest=-.16, neck=-.05, head=.22, tilt=.20, turn=.45, low=.8))
    return c

def box(at, h):
    v = [A(at) + A(h) * (x, y, z) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]; return v, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]

def side(c, s, S):
    arm, fore, hand, leg, shin, ft = (f'{n}{S}' for n in ('arm', 'fore', 'hand', 'leg', 'shin', 'foot')); at = c.at; big = s > 0; q = 1.0 if big else .80
    a, e, w = at(arm), at(fore), at(hand)
    c.tube([(s * .16, 1.62, .13), a + A((-s * .02, .02, 0)), lerp(a, e, .25)], [(.13 * q, .15 * q), (.145 * q, .155 * q), (.115 * q, .125 * q)], ['chest', arm, arm], k=.07)
    c.tube([a, lerp(a, e, .5), lerp(a, e, .9), e], [(.125 * q, .135 * q), (.108 * q, .118 * q), (.088 * q, .098 * q), (.09 * q, .10 * q)], [arm, arm, arm, fore])
    c.tube([lerp(a, e, .86), lerp(a, e, .98)], [(.112 * q, .12 * q), (.108 * q, .115 * q)], arm, stuff='cloth', k=.02)  # rolled sleeve
    c.tube([e, lerp(e, w, .25), lerp(e, w, .65), w], [(.085 * q, .095 * q), (.108 * q, .118 * q), (.078 * q, .085 * q), (.062 * q, .052 * q)], [fore, fore, fore, hand], col=SKIN, stuff='old', k=.03)
    c.hand(w + A((0, .01, 0)), (0, -1, -.1), (-s, 0, .2), S, long=.155 if big else .125, wide=.066 if big else .052, r=.0205 if big else .016, claw=0, spikes=False, col=0x4a4034 if big else SKIN, stuff='hide' if big else 'old', curl=.32, spread=.08, knuckle=1.2); c.zone(at(f'grip{S}'), .17, .5)
    c.tube([(s * .13, .98, .12), (s * .18, .78, .10), (s * .21, .58, .075), (s * .21, .52, .07)], [(.155, .165), (.145, .155), (.118, .122), (.118, .122)], ['hips', leg, leg, shin], col=TROUS, k=.04)
    c.tube([(s * .21, .54, .07), (s * .215, .38, .10), (s * .22, .22, .125), (s * .22, .17, .13)], [(.118, .122), (.122, .13), (.118, .125), (.105, .11)], [shin, shin, shin, ft], col=TROUS, k=.03)
    for i in range(3): c.stroke([(s * .10, .30 - i * .05, .12), (s * .22, .28 - i * .055, -.01), (s * .34, .31 - i * .05, .12)], .016, .010)
    c.style(col=BOOT, stuff='hide', wet=.25, k=.03); c.tube([(s * .22, .20, .13), (s * .22, .10, .14)], [(.10, .105), (.098, .115)], ft); c.tube([(s * .22, .075, .20), (s * .22, .085, .08), (s * .225, .08, -.06), (s * .228, .068, -.13)], [(.082, .075), (.092, .08), (.10, .072), (.085, .055)], ft)
    c.slab((s * .223, .018, .03), (.10, .018, .20), ft, round=.015, col=0x0f0d0c, k=.012); c.style(col=SHIRT, stuff='cloth', wet=.05, k=.05)

def horn(c):
    H = 'head'; X = AXIS; n = 26
    # One casting from throat to rim; the inside is another skin, with a throat that is not iron.
    out = [(.092, -.20), (.098, -.10), (.105, .0), (.118, .10), (.150, .20), (.205, .29), (.280, .355), (.335, .385), (.352, .392), (.352, .405), (.335, .408)]; dent = lambda t, i: ((-.045 * math.exp(-((t - 4.1) / .35) ** 2) if i > 4 else 0) + .004 * sin(t * 3 + i), .02 * math.exp(-((t - 4.1) / .4) ** 2) if i > 6 else 0)
    ins = [(.318, .390), (.262, .345), (.188, .275), (.135, .185), (.105, .09), (.088, .02), (.070, -.05)]; cols = [0x3c3426, 0x463c28, IRON, IRON, IRON, 0x74602c, 0x7c6630, 0x846c34, 0x90783a, 0x90783a, 0x6a5628, 0x4c3a20, 0x3a2818, 0x2a1810, 0x30100c, 0x3c0e0c, 0x2c0808, 0x080202]
    dent2 = lambda t, i: dent(t, i if i < 11 else 9 - (i - 11) * 1.4); c.lathe(out + ins, MOUTH, X, H, [k for k in cols for _ in range(n)], n=n, wet=.4, wave=dent2)
    U = unit(np.cross(X, (0, 1, 0))); Y = np.cross(U, X); ringp = lambda r, a, d: MOUTH + X * d + (U * cos(a) + Y * sin(a)) * r
    for r, d, m, L, bone in ((.118, .125, 13, .050, H), (.095, .055, 11, .044, 'jaw')):  # rings of teeth down the throat, the inner one moves
        for i in range(m): a = TAU * i / m + d * 9; p = ringp(r + .006, a, d); q = ringp(r - L * (.8 + .4 * jag(i, r)), a, d + .035); c.spike([p, lerp(p, q, .55), q], [.0095, .0075, .0008], bone, 0x9c8a5a, n=4, wet=.8)
    c.lathe([(.0, .012), (.030, .008), (.05, -.012), (.062, -.045)], MOUTH + X * .0, X, 'jaw', 0x64201c, n=12, wet=1); c.glint(MOUTH + X * .018 + U * .008, .010)
    # Bolts, bracket, conduit, a warning lamp that still works.
    for i in range(8): a = TAU * i / 8; p = ringp(.128, a, .085); c.spike([p, p + (U * cos(a) + Y * sin(a)) * .016], [.011, .010], H, 0x5a5040, n=6, wet=.4)
    c.lathe([(.112, .0), (.128, .003), (.128, .030), (.112, .033)], MOUTH + X * .068, X, H, 0x4a4234, n=18, wet=.35)
    c.lathe([(.0, -.27), (.07, -.262), (.098, -.235), (.102, -.18)], MOUTH, X, H, 0x3c3426, n=14, wet=.3)
    c.spike([(-.10, 2.02, .07), (-.20, 2.02, .16), (-.21, 1.86, .30), (-.14, 1.68, .33), (-.10, 1.56, .30)], [.017] * 5, ['wire'] and 'wire', 0x1a1816, n=6, sub=3, wet=.3); c.spike([(.13, 2.0, .10), (.22, 1.93, .20), (.20, 1.76, .31)], [.012] * 3, 'neck', 0x6a2018, n=5, sub=3, wet=.3)
    p = MOUTH - X * .10 + A((0, .10, 0)); c.lathe([(.032, 0), (.032, .02), (.026, .022), (.026, .055), (.016, .068), (.0, .072)], p, (0, 1, 0), H, [0x2a2620, 0x2a2620, 0x8a3012, 0xa03a14, 0xa03a14, 0xa03a14] and 0x8a3012, n=10, wet=.8)

def move(R):
    at = {k: np.array(v) for k, v in R.at.items()}; FOOT = {S: at[f'foot{S}'] for S in 'RL'}; sg = {'R': 1, 'L': -1}
    def feet(p, off):
        for S in 'RL': x, y, f, r = off[S]; p.reach(f'leg{S}', f'shin{S}', f'foot{S}', FOOT[S] + (sg[S] * x, y, -f), (sg[S] * .3, 0, -1), R=euler((r, -sg[S] * .22, 0)))
    def hang(p, S, x, el=.25, out=0): p.turn(f'arm{S}', x, 0, sg[S] * (.02 + out)).turn(f'fore{S}', el)
    def idle(t, u):  # the horn is heavy: it sags to one side, he hitches it back up with the big shoulder, and it hums
        p = Pose(R); a = sin(TAU * u); br = sin(TAU * u * 2); sag = ease(u / .55) * (1 - ease((u - .60) / .10)); hit = ring(u * 6, 3.95, 1.2, 1.6); p.move('hips', -.04 * a - .02 * sag, -.02 - .01 * br - .02 * sag, 0).turn('hips', 0, 0, -.04 * a).turn('torso', .03 + .02 * br, 0, .03 * a - .05 * sag).turn('chest', -.03 * sag + .02 * br, .04 * a, -.07 * sag + .05 * hit).turn('neck', -.08 * sag, 0, -.10 * sag + .06 * hit).turn('head', -.12 * sag + .10 * hit, .14 * sin(TAU * u + 1), -.10 * sag).move('jaw', 0, 0, -.012 * br)
        feet(p, {'R': (.02, 0, .03, 0), 'L': (.0, 0, -.05, 0)}); hang(p, 'R', .06 + .05 * sag, out=.03); hang(p, 'L', .03 - .03 * a, out=.05); p.turn('gripR', 0, 0, -.15 * br).turn('armR', 0, 0, -.12 * hit); return p
    R.clip('idle', 6.0, idle, True)
    W = 1.35
    def walk(t, u):  # stamps. Drops onto each leg, and the horn arrives a moment after he does
        p = Pose(R); f = {S: foot(u + (0 if S == 'R' else .5), .66, W, .11, .30) for S in 'RL'}; a, k = sin(TAU * u), cos(TAU * u); d = lambda o: math.exp(-((u * 2 + o) % 1) * 4) * sin(((u * 2 + o) % 1) * TAU * 1.0)
        p.move('hips', -.075 * a, -.05 - .035 * cos(TAU * 2 * (u - .10)), 0).turn('hips', 0, .09 * k, .10 * a).turn('torso', -.07, -.06 * k, -.07 * a).turn('chest', -.05 - .06 * d(0), -.10 * k, -.05 * a).turn('neck', -.02 - .08 * d(-.08), 0, .05 * sin(TAU * (u - .1))).turn('head', .04 - .10 * d(-.16), .04 * k, .07 * sin(TAU * (u - .16)))
        feet(p, {S: (.01, f[S][1], f[S][0], f[S][2]) for S in 'RL'}); hang(p, 'R', .03 - .22 * k, el=.18 - .06 * k, out=.06 + .03 * a); hang(p, 'L', .03 + .30 * k, el=.28 + .14 * k, out=.08); return p
    R.clip('walk', 1.35, walk, True, W)
    G = 3.4
    def run(t, u):  # a lorry with its brakes gone: head low, bell first, the big arm swinging like a hook
        p = Pose(R); f = {S: foot(u + (0 if S == 'R' else .5), .36, G * .92, .20, .6) for S in 'RL'}; a, k = sin(TAU * u), cos(TAU * u); d = sin(TAU * 2 * (u - .04))
        p.move('hips', -.05 * a, -.13 - .05 * d, .04).turn('hips', -.14, .16 * k, .07 * a).turn('torso', -.26 + .04 * d, -.12 * k, -.05 * a).turn('chest', -.18 + .05 * sin(TAU * 2 * (u - .1)), -.16 * k, -.06 * a).turn('neck', .06 + .06 * sin(TAU * 2 * (u - .14)), .05 * k).turn('head', .26 + .07 * sin(TAU * 2 * (u - .19)), .05 * k, .08 * a)
        feet(p, {S: (.02, f[S][1], f[S][0] + .06, f[S][2]) for S in 'RL'}); hang(p, 'R', .35 - .80 * k, el=.55 - .30 * k, out=.18); hang(p, 'L', .45 + .70 * k, el=.95 + .30 * k, out=.16); return p
    R.clip('run', .72, run, True, G * .92)
    k_ = keyed([(0, dict(h=-.03, to=0, ch=0, n=0, hd=0, w=0)), (.32, dict(h=-.10, to=.16, ch=.18, n=.18, hd=.22, w=.2)), (.52, dict(h=-.10, to=-.14, ch=-.12, n=-.06, hd=.02, w=1)), (1.45, dict(h=-.12, to=-.16, ch=-.12, n=-.06, hd=.0, w=1)), (1.7, dict(h=-.12, to=-.20, ch=-.14, n=.02, hd=.2, w=.2))])
    def notice(t, u):  # breathes in with everything he has, plants his feet, and sounds
        o = k_(t); p = Pose(R); w = o['w']; q = sin(t * 95) * .016 * (w if t > .45 else 0); sl = .14 * sin((t - .5) * 3.2) * w; p.move('hips', 0, o['h'], .02 + q).turn('torso', o['to'], sl * .5).turn('chest', o['ch'], sl * .6, q).turn('neck', o['n'], sl * .6).turn('head', o['hd'] + q * 2, sl, q * 2).move('jaw', 0, 0, -.045 * w + q); feet(p, {'R': (.09, 0, .12, 0), 'L': (.10, 0, -.12, 0)}); hang(p, 'R', -.35 * w + .1, el=.3 + .2 * w, out=.55 * w); hang(p, 'L', -.35 * w + .1, el=.3 + .2 * w, out=.50 * w); p.turn('gripR', 0, 0, .3 * w).turn('gripL', 0, 0, -.3 * w); return p
    R.clip('notice', 1.7, notice)
    k2 = keyed([(0, dict(ar=2.6, to=.1, tw=-.35, h=0)), (.13, dict(ar=.95, to=-.34, tw=.40, h=-.14)), (.40, dict(ar=.80, to=-.36, tw=.35, h=-.16)), (.75, dict(ar=.9, to=-.22, tw=.1, h=-.10)), (1.7, dict(ar=.6, to=-.24, tw=.05, h=-.10)), (2.2, dict(ar=.1, to=-.05, tw=0, h=-.03))])
    def gloat(t, u):  # one swing of the big arm, then he bends and puts the bell over you
        o = k2(t); p = Pose(R); w = bump(t, .5, .85, 2.0); q = sin(t * 80) * .012 * w; p.move('hips', 0, o['h'], 0).turn('hips', -.06, o['tw'] * .4).turn('torso', o['to'], o['tw'] * .5).turn('chest', o['to'] * .5, o['tw'] * .5).turn('neck', -.18 * w + q).turn('head', -.20 * w, .2 * sin(t * 5) * w, q * 3).move('jaw', 0, 0, -.03 * w * abs(sin(t * 7))); feet(p, {'R': (.05, 0, -.10, 0), 'L': (.06, 0, .16, 0)}); hang(p, 'R', o['ar'], el=.35, out=.1); hang(p, 'L', .15, el=.5, out=.25); p.turn('gripR', 0, 0, -.5); return p
    R.clip('gloat', 2.2, gloat)
    def windup(t, u):
        p = Pose(R); a = ease(t / .4); p.move('hips', 0, -.12 * a, .06 * a).turn('torso', -.16 * a, -.2 * a).turn('chest', -.1 * a, -.2 * a).turn('head', .15 * a, .3 * a); feet(p, {'R': (.06, 0, -.14, 0), 'L': (.05, 0, .12, 0)}); hang(p, 'R', -.9 * a, el=.7 * a, out=.2 * a); hang(p, 'L', .5 * a, el=.8 * a); return p
    R.clip('windup', .65, windup)
    def dazed(t, u):  # to his knees; the horn pulls him over and he props it with a hand
        p = Pose(R); a = sin(TAU * u); p.move('hips', .04 * a, -.42, .10).turn('hips', -.05, 0, .04 * a).turn('torso', -.16 + .03 * a, 0, .05 * a).turn('chest', -.16, 0, .07 * a - .05).turn('neck', -.18, 0, .06 * a - .1).turn('head', -.30 + .04 * a, .1 * a, .10 * a - .16); feet(p, {'R': (.06, .04, -.36, -1.0), 'L': (.08, 0, .20, 0)}); hang(p, 'R', .52, el=.10, out=.06); p.reach('armL', 'foreL', 'handL', p.where('head', (-.26, .02, -.20)), (-1, -.3, 0), R=euler((2.4, 0, .5))); return p
    R.clip('dazed', 3.6, dazed, True)
    def lurk(t, u):  # sets the rim against the door like an ear trumpet. He can't hear. He is feeling for you
        p = Pose(R); a = sin(TAU * u); th = max(0, sin(TAU * u * 3)) ** 6; p.move('hips', .02 * a, -.10, .46).turn('torso', -.10).turn('chest', -.06).turn('neck', -.03, .06 * a).turn('head', -.08, .10 * a, .15 * a).move('jaw', 0, 0, -.02 * max(0, a)); feet(p, {'R': (.05, 0, -.42, 0), 'L': (.05, 0, -.52, 0)}); p.reach('armR', 'foreR', 'handR', (.42, 1.45, -.30 + .10 * th), (1, -.4, .3), R=euler((2.8, 0, 0))); hang(p, 'L', .3, el=.4, out=.1); p.turn('gripR', -1.0); return p
    R.clip('lurk', 4.5, lurk, True)
    def caged(t, u):
        p = Pose(R); a = sin(TAU * u * 2); b_ = sin(TAU * u * 3 + 1); p.move('hips', .05 * a, -.18, .08).turn('torso', -.12, .10 * a).turn('chest', -.08, .14 * b_).turn('neck', -.05, .1 * a).turn('head', .05 + .1 * b_, .22 * a, .12 * b_).move('jaw', 0, 0, -.04); feet(p, {'R': (.02, 0, .04, 0), 'L': (.02, 0, -.08, 0)}); n = sin(TAU * u * 5); p.reach('armR', 'foreR', 'handR', (.36, 1.40 + .08 * n, -.28 - .06 * n), (1, -.4, .4), R=euler((2.0, 0, 0))); p.reach('armL', 'foreL', 'handL', (-.34, 1.34 - .08 * n, -.28 + .06 * n), (-1, -.4, .4), R=euler((2.0, 0, 0))); p.turn('gripR', -1.0).turn('gripL', 1.0 * 0, 0, 1.0); return p
    R.clip('caged', 1.5, caged, True)
    def scare(t, u):
        p = Pose(R); a = ease(t / .14); q = sin(t * 80) * .02 * a; p.move('hips', 0, -.10 * a, 0).turn('torso', -.14 * a).turn('chest', -.10 * a).turn('neck', -.04 * a).turn('head', -.02 + q, q * 2, .2 * a).move('jaw', 0, 0, -.07 * a); feet(p, {'R': (.05, 0, .06, 0), 'L': (.05, 0, -.08, 0)}); hang(p, 'R', 1.2 * a, el=.8 * a, out=.5 * a); hang(p, 'L', 1.2 * a, el=.8 * a, out=.5 * a); return p
    R.clip('scare', .6, scare)
    def loom(t, u):
        p = Pose(R); a = ease(u); p.turn('torso', .02).turn('chest', .02, 0, -.03 * a).turn('neck', 0, 0, -.12 * a).turn('head', -.05 * a, 0, -.28 * a).move('jaw', 0, 0, -.02 * a); feet(p, {'R': (.04, 0, 0, 0), 'L': (.04, 0, 0, 0)}); hang(p, 'R', .04, out=.04); hang(p, 'L', .04, out=.04); return p
    R.clip('loom', 4.0, loom)
