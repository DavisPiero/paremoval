"""The Exhibit. Half of it is the museum's raptor. The other half worked there. It stands up like a man, badly, on a bird's legs; the
chest was left open for teaching, and the heart in it still goes. Outline: a stooped person with a crocodile's head and a tail.
"""
from clay import *
from motion import *
HIDE, PALE, RUST, MEAT, BONE, CLAW, DARK = 0x5e4a38, 0x7c6c58, 0x66241a, 0x6e201a, 0xb0a282, 0x1a1612, 0x2a2019

def make():
    c = Clay('exhibit', 0.0062); c.tris = 16000; b = c.bone
    b('hips', None, (0, 1.06, .16)); b('torso', 'hips', (0, 1.22, .13)); b('chest', 'torso', (0, 1.42, .06)); b('neck', 'chest', (0, 1.64, -.02)); b('neck2', 'neck', (0, 1.77, -.11)); b('head', 'neck2', (0, 1.88, -.17)); b('jaw', 'head', (0, 1.815, -.20)); b('heart', 'chest', (0, 1.52, .02), spring=[70, 4, .9])
    for s, S in ((1, 'R'), (-1, 'L')):
        b(f'arm{S}', 'chest', (s * .205, 1.575, .03)); b(f'fore{S}', f'arm{S}', (s * .37, 1.21, .06)); b(f'hand{S}', f'fore{S}', (s * .44, .89, -.16)); b(f'grip{S}', f'hand{S}', (s * .445, .78, -.20))
        b(f'leg{S}', 'hips', (s * .115, 1.03, .16)); b(f'shin{S}', f'leg{S}', (s * .195, .70, -.10)); b(f'hock{S}', f'shin{S}', (s * .195, .37, .22)); b(f'foot{S}', f'hock{S}', (s * .20, .07, .06))
    for i, (y, z) in enumerate(((1.06, .31), (.97, .52), (.86, .74), (.78, .95))): b(f'tail{i}', f'tail{i - 1}' if i else 'hips', (0, y, z), spring=[40 - i * 5, 6, .35])
    c.style(col=HIDE, stuff='hide', wet=.25, k=.035)
    # A person's trunk: hips, a drawn-in waist, a cage, shoulders. The spine of something else comes through behind.
    c.tube([(0, 1.03, .18), (0, 1.12, .15), (0, 1.23, .125), (0, 1.38, .075), (0, 1.52, .045), (0, 1.63, .0)], [(.130, .13), (.135, .125), (.092, .080), (.135, .115), (.168, .125), (.095, .085)], ['hips', 'hips', 'torso', 'torso', 'chest', 'chest'], col=[HIDE, HIDE, PALE, HIDE, HIDE, HIDE])
    c.tube([(0, 1.60, .0), (0, 1.70, -.065), (0, 1.80, -.125), (0, 1.89, -.17)], [(.090, .095), (.068, .078), (.066, .075), (.072, .075)], ['chest', 'neck', 'neck2', 'head'], col=[HIDE, HIDE, RUST, RUST])
    for q in (-1, 1): c.tube([(q * .040, 1.62, -.085), (q * .046, 1.72, -.130), (q * .056, 1.81, -.165)], [.013, .012, .014], ['chest', 'neck', 'neck2'], col=RUST, k=.018)
    c.tube([(0, 1.06, .24), (0, 1.03, .38), (0, .95, .57), (0, .85, .76), (0, .78, .95), (0, .765, 1.16)], [(.110, .115), (.078, .090), (.056, .065), (.038, .043), (.023, .026), (.005, .006)], ['hips', 'tail0', 'tail1', 'tail2', 'tail3', 'tail3'], col=[HIDE, HIDE, HIDE, RUST, RUST, DARK], k=.04)
    for i in range(9): z = .34 + i * .085; y = 1.045 - (z - .30) * .46 + max(0, z - .8) * .25; r = .088 * (1 - i / 11); c.stroke([(cos(a) * r, y + sin(a) * r, z) for a in np.linspace(-.4, PI + .4, 9)], .008, -.007)
    # Opened from the collar to the belt. The ribs were sawn and folded back like shutters.
    c.cut('egg', (0, 1.43, -.075), (.088, .175, .105), 'chest', k=.014, col=MEAT, stuff='gore', wet=1); c.cut('egg', (0, 1.27, -.01), (.050, .10, .08), 'torso', k=.02, col=0x4a1210, stuff='gore', wet=1)
    c.egg((0, 1.43, .03), (.075, .15, .03), 'chest', col=0x3a0c0c, stuff='gore', wet=1, k=.01)
    c.egg((.008, 1.462, -.025), (.042, .052, .038), 'heart', col=0x7a1c18, stuff='wet', wet=1, k=.004); c.tube([(.0, 1.50, -.02), (.018, 1.545, -.015), (.040, 1.575, .0)], [.015, .013, .010], ['heart', 'heart', 'chest'], col=0x5a1614, stuff='wet', wet=1, k=.006); c.tube([(.0, 1.50, -.02), (-.020, 1.55, -.012)], .010, ['heart', 'chest'], col=0x3a2030, stuff='wet', wet=1, k=.006)
    for i in range(5): y = 1.335 - i * .020; c.tube([(-.040 + .012 * (i % 2), y, -.005), (.0, y - .012, -.030), (.040 - .012 * (i % 2), y, -.005)], .016, 'torso', side=(0, 1, 0), col=0x6a3030, stuff='wet', wet=1, k=.005)
    for s in (1, -1):
        for i in range(6): y = 1.585 - i * .050; w = .075 + .018 * sin(i / 5 * PI); L = 1 - .14 * abs(i - 2) ; c.spike([(s * w, y, -.055), (s * (w + .035), y - .004, -.105), (s * (w + .080 * L), y - .010, -.145 - .01 * L), (s * (w + .105 * L), y - .022, -.205 * L)], [.0105, .0095, .0075, .002], 'chest' if i < 4 else 'torso', (BONE, 0x8a7a58), n=6, wet=.35, sub=2, flat=1.5)
        for i in range(5): y = 1.565 - i * .052; c.stroke([(s * .10, y, .135), (s * .160, y - .012, .06), (s * .135, y - .035, -.03)], .011, -.009)
    P = [(1.86, -.075, 'neck2'), (1.77, -.025, 'neck'), (1.69, .045, 'neck'), (1.62, .115, 'chest'), (1.54, .155, 'chest'), (1.46, .175, 'chest'), (1.37, .185, 'torso'), (1.28, .195, 'torso'), (1.18, .255, 'hips'), (1.09, .33, 'tail0'), (1.03, .46, 'tail0'), (.96, .59, 'tail1'), (.88, .73, 'tail2')]
    for i, (y, z, bn) in enumerate(P): L = .045 + .10 * math.exp(-((i - 4) / 2.4) ** 2); d = unit((0, .75, .65)); p = A((.006 * (-1) ** i, y, z)); c.egg(p, (.016, .020, .018), bn, col=PALE, k=.014); c.spike([p - d * .02, p + d * L * .5, p + d * L + A((0, .01, .012))], [.013, .010, .001], bn, (0x7a6a4c, BONE), n=5, flat=1.6, wet=.3)
    both(lambda s, S: side(c, s, S)); head(c)
    # What the museum left on it: the rod it was mounted on, a label, and somebody's wristband.
    c.spike([(.045, 1.50, .12), (.055, 1.80, .23)], [.011, .011], 'chest', 0x34363a, n=6, wet=.6); w = lerp(c.at('foreR'), c.at('handR'), .84); c.lathe([(.030, -.020), (.0335, -.018), (.0335, .018), (.030, .020)], w, c.at('foreR') - c.at('handR'), 'foreR', 0x24304c, n=12, wet=.5)
    c.sheet([[(-.112, 1.505, -.215), (-.178, 1.500, -.200)], [(-.110, 1.425, -.222), (-.176, 1.418, -.206)]], 'chest', 0x9c9270, thick=.004)
    c.paint((0, 1.20, .05), (.12, .12, .10), PALE, .5, .8); c.paint((0, 1.60, .10), (.16, .20, .10), RUST, .5, .8, .5); c.paint((0, 1.36, -.09), (.13, .24, .06), 0x5a1612, .8, .7, .6, .8); c.paintif(lambda q: np.clip(fbm(q, 8) * 2 - .3, 0, 1), DARK, .5)
    c.how = dict(tall=2.0, wide=.85, nose=.42, mass=1.0, turn=8, look=1.0, quick=9, feet=['footR', 'footL'], legs=[[f'leg{S}', f'shin{S}', f'hock{S}'] for S in 'RL'], gaze=[['neck', .3], ['neck2', .3], ['head', .4]], door=dict(drop=.10, torso=-.12, neck=-.12, head=.20, low=.3))
    return c

def side(c, s, S):
    arm, fore, hand, leg, shin, hock, ft = (f'{n}{S}' for n in ('arm', 'fore', 'hand', 'leg', 'shin', 'hock', 'foot')); at = c.at; a, e, w = at(arm), at(fore), at(hand)
    c.tube([(s * .035, 1.625, -.015), (s * .12, 1.625, -.02), (s * .20, 1.60, .02)], [.014, .013, .016], ['chest', 'chest', arm], col=PALE, k=.016); c.tube([(s * .06, 1.55, .13), (s * .13, 1.58, .12), (s * .19, 1.585, .06)], [(.045, .022), (.045, .025), (.04, .035)], ['chest', 'chest', arm], k=.03)
    c.tube([(s * .14, 1.585, .035), a, lerp(a, e, .5), e], [(.05, .06), (.056, .060), (.036, .042), (.030, .032)], ['chest', arm, arm, fore], k=.03); c.tube([e, lerp(e, w, .3), lerp(e, w, .85), w], [(.031, .034), (.035, .040), (.021, .023), (.025, .020)], [fore, fore, fore, hand], col=[HIDE, RUST, RUST, RUST], k=.022); c.egg(e + A((0, .0, .026)), (.018, .024, .016), fore, col=PALE, k=.012)
    c.hand(w, (0, -.92, -.38), (-s * .8, -.2, .5), S, long=.165, wide=.036, r=.0108, n=4, claw=.055, col=RUST, nail=CLAW, stuff='hide', curl=.30, spread=.16, knuckle=1.35); c.zone(at(f'grip{S}'), .17, .7)
    c.tube([(s * .085, 1.09, .18), (s * .135, .96, .12), (s * .18, .80, -.01), (s * .195, .70, -.10)], [(.090, .125), (.092, .120), (.068, .085), (.050, .058)], ['hips', leg, leg, shin], k=.05); c.tube([(s * .11, 1.00, .25), (s * .16, .86, .16), (s * .19, .75, .01)], [(.055, .06), (.055, .065), (.03, .035)], leg, k=.05)
    c.tube([(s * .195, .71, -.10), (s * .20, .61, .0), (s * .20, .47, .13), (s * .195, .37, .22)], [(.054, .062), (.058, .070), (.031, .038), (.030, .038)], [shin, shin, shin, hock], col=[HIDE, HIDE, RUST, RUST], k=.03)
    c.tube([(s * .195, .41, .245), (s * .195, .35, .205), (s * .20, .20, .12), (s * .20, .075, .055)], [(.021, .026), (.029, .036), (.026, .029), (.034, .032)], [hock, hock, hock, ft], col=RUST, k=.02)
    for i, (x, L) in enumerate(((-.055, .15), (0, .19), (.052, .16))):
        p0 = A((s * (.20 + x * .4), .062, .04)); p1 = A((s * (.20 + x * 1.1), .058, .04 - L * .55)); p2 = A((s * (.20 + x * 1.5), .030, .04 - L)); c.tube([p0, p1, p2], [.027, .024, .017], ft, col=RUST, k=.012)
        if i == 0: c.spike([p1 + A((0, .02, 0)), p1 + A((0, .075, -.03)), p1 + A((0, .095, -.085)), p1 + A((0, .060, -.13))], [.019, .017, .011, .001], ft, CLAW, n=6, sub=2, wet=.5)  # the killing claw, held off the floor
        else: c.spike([p2, p2 + A((0, .004, -.035)), p2 + A((0, -.026, -.075))], [.014, .011, .001], ft, CLAW, n=5, wet=.5)
    c.tube([(s * .20, .07, .07), (s * .20, .035, .14)], [.018, .009], ft, col=RUST, k=.012)

def head(c):
    c.shift = A((0, .02, .40))
    H, J = 'head', 'jaw'; c.style(col=RUST, stuff='hide', wet=.25, k=.022)
    c.tube([(0, 1.875, -.52), (0, 1.905, -.63), (0, 1.875, -.76), (0, 1.845, -.88), (0, 1.825, -.985)], [(.072, .078), (.086, .080), (.060, .058), (.044, .046), (.030, .032)], H, col=[RUST, HIDE, HIDE, PALE, PALE])
    def f(s, S):
        c.tube([(s * .075, 1.855, -.60), (s * .080, 1.85, -.69), (s * .052, 1.838, -.80)], [.020, .022, .011], H, k=.02)
        # Eyes that were glass, once. They stand right out of the skull, and both of them can see you.
        c.egg((s * .055, 1.935, -.650), (.040, .036, .044), H, k=.016, col=0x6a201a, stuff='wet', wet=.7); E = A((s * .070, 1.946, -.676)); c.eye(E, .034, H, 0xb4a890); d = unit((s * .42, .06, -.9)); c.eye(E + d * .0265, (.0125, .0125, .0085), H, 0x6a5014); c.eye(E + d * .0315, (.0062, .0068, .0050), H, 0x040303); c.glint(E + d * .0345 + A((.003 * s, .005, 0)), .0028)
        c.cut('egg', (s * .046, 1.885, -.80), (.011, .019, .034), H, k=.010, col=0x240c0a, stuff='gore', wet=.5); c.cut('egg', (s * .018, 1.852, -.985), (.007, .008, .016), H, k=.006, col=0x080404, stuff='plain')
        c.tube([(s * .070, 1.83, -.585), (s * .066, 1.785, -.67), (s * .046, 1.765, -.80), (s * .016, 1.76, -.935)], [(.013, .030), (.013, .032), (.012, .022), (.012, .016)], J, col=[RUST, HIDE, PALE, PALE], k=.018)
        c.stroke([(s * .055, 1.85, -.95), (s * .062, 1.832, -.80), (s * .080, 1.83, -.66)], .005, -.006, 0x3a1410)
    both(f); c.tube([(0, 1.775, -.76), (0, 1.758, -.86), (0, 1.757, -.94)], [(.034, .015), (.028, .015), (.018, .013)], J, col=PALE, k=.015); c.cut('tube', [(0, 1.812, -.60), (0, 1.806, -.75), (0, 1.80, -1.02)], [(.062, .018), (.050, .017), (.044, .017)], H, k=.010, col=0x2c0a0a, stuff='gore', wet=1)
    c.tube([(0, 1.79, -.66), (0, 1.785, -.78), (0, 1.79, -.88)], [(.024, .010), (.020, .009), (.010, .005)], J, col=MEAT, stuff='wet', wet=1, k=.008)
    V = lambda w, y0, y1, z0, L: (lambda u: (w * sin((u - .5) * PI), y0 + (y1 - y0) * (abs(u - .5) * 2), z0 + L * (abs(u - .5) * 2) ** 1.6)); big = lambda m: (lambda u: m * (.75 + .5 * math.exp(-((abs(u - .5) - .24) / .12) ** 2)))
    c.teeth(V(.056, 1.812, 1.826, -.985, .33), 25, big(.036), .0062, (0, -1, .25), H, col=BONE, jag=.35, seed=1, flat=.5); c.teeth(V(.046, 1.774, 1.80, -.945, .30), 21, big(.030), .0058, (0, 1, .22), J, col=BONE, jag=.35, seed=4, flat=.5)
    c.paint((0, 1.79, -.93), (.06, .05, .10), 0x4a100c, .75, .6, .6, .7); c.zone((0, 1.85, -.78), .25, 1)
    c.shift = A((0, 0, 0))

def move(R):
    at = {k: np.array(v) for k, v in R.at.items()}; FOOT = {S: at[f'foot{S}'] for S in 'RL'}; HAND = {S: at[f'hand{S}'] for S in 'RL'}; sg = {'R': 1, 'L': -1}
    def feet(p, off):
        for S in 'RL': x, y, f, r = off[S]; p.leg3(f'leg{S}', f'shin{S}', f'hock{S}', f'foot{S}', FOOT[S] + (sg[S] * x, y, -f), (sg[S] * .2, .1, -1), r * .75, euler((r, 0, 0)))
    def hang(p, x=0, el=.25, out=.06, g=-.15, d=0):   # arms carried in front, wrists limp, like something that was only ever drawn standing
        for S in 'RL': q = d * sg[S]; p.turn(f'arm{S}', x + q, 0, sg[S] * out).turn(f'fore{S}', el - q * .4).turn(f'hand{S}', -.35).turn(f'grip{S}', g)
    def arm(p, S, x, y, z, r, g=0, tilt=0): p.reach(f'arm{S}', f'fore{S}', f'hand{S}', (sg[S] * x, y, z), (sg[S], -.6, .6), R=euler((r, 0, sg[S] * tilt))); p.turn(f'grip{S}', g)
    def tail(p, x=0, y=0, k=1.0):
        for i in range(4): p.turn(f'tail{i}', x * (1 - i * .1), y * k ** i, 0)
    def beat(p, t, k=1.0): b_ = max(0, sin(t * 9)) ** 4; p.move('heart', 0, .004 * b_ * k, -.012 * b_ * k)
    def idle(t, u):  # a bird's head on a sick man's shoulders: the head goes from pose to pose with nothing in between; the body sags after it
        p = Pose(R); a = sin(TAU * u); br = sin(TAU * u * 3); K = [(0, 0, 0), (.45, .10, .25), (.48, -.10, -.45), (-.35, .05, .0), (-.65, -.15, .35), (0, .1, 0)]; q = u * 6; i = int(q) % 6; w = ease((q % 1) * 7); g = [K[i][j] * w + K[i - 1][j] * (1 - w) for j in range(3)]; lag = [K[i][0] * ease((q % 1) * 2) + K[i - 1][0] * (1 - ease((q % 1) * 2))][0]
        p.move('hips', .03 * a, -.02 + .006 * br).turn('hips', -.06, 0, .03 * a).turn('torso', -.06 + .02 * br, .10 * lag).turn('chest', -.10 + .03 * br, .16 * lag, -.03 * a).turn('neck', .02 + g[1] * .4, g[0] * .3).turn('neck2', .06 + g[1] * .3, g[0] * .3).turn('head', .12 + g[1] * .4, g[0] * .4, g[2]).turn('jaw', -.12 - .05 * max(0, br)); feet(p, {'R': (0, 0, .04, 0), 'L': (0, 0, -.06, 0)}); hang(p, .15 + .03 * br, .45); beat(p, t); p.turn('gripR', -.5 * bump(u, .5, .53, .6)).turn('gripL', -.5 * bump(u, .56, .6, .66)); tail(p, .02 * br, .10 * sin(TAU * u - .6), 1.15); return p
    R.clip('idle', 6.0, idle, True)
    W = 1.30
    def walk(t, u):  # picks its feet up like a bird, but the shoulders walk like yours
        p = Pose(R); f = {S: foot(u + (0 if S == 'R' else .5), .60, W, .17, .75) for S in 'RL'}; a, k = sin(TAU * u), cos(TAU * u); d = cos(TAU * 2 * (u - .1)); p.move('hips', -.045 * a, -.05 + .025 * d).turn('hips', -.12 + .03 * d, .14 * k, .07 * a).turn('torso', -.08, -.10 * k, -.05 * a).turn('chest', -.10 - .02 * d, -.20 * k, -.03 * a).turn('neck', .08 - .09 * sin(TAU * 2 * u), .06 * k).turn('neck2', .08 + .10 * sin(TAU * 2 * u), .04 * k).turn('head', .14 - .03 * d, .06 * k).turn('jaw', -.12 - .04 * d); feet(p, {S: (-.05, f[S][1], f[S][0] + .02, f[S][2]) for S in 'RL'}); hang(p, .22, .40 + .05 * d, .06, -.2, .24 * k); beat(p, t)
        for i in range(4): p.turn(f'tail{i}', .02 * d, -.12 * cos(TAU * (u - .08 * (i + 1))), 0)
        return p
    R.clip('walk', .95, walk, True, W)
    def stride(G, duty, lift, deep):
        def f(t, u):
            p = Pose(R); f = {S: foot(u + (0 if S == 'R' else .5), duty, G, lift, 1.0) for S in 'RL'}; a, k = sin(TAU * u), cos(TAU * u); d = sin(TAU * 2 * (u - .02)); p.move('hips', -.02 * a, -.12 - .05 * d - deep * .10).turn('hips', -.42 - .04 * d - deep * .34, .12 * k, .05 * a).turn('torso', -.10 - .06 * deep, -.10 * k, 0).turn('chest', -.10 - .02 * d, -.14 * k, 0).turn('neck', .16 + .04 * d + .1 * deep).turn('neck2', .16 + .1 * deep, .03 * k).turn('head', .30 + .20 * deep, .02 * k, .05 * a).turn('jaw', -.40 - .08 * d - .30 * deep); feet(p, {S: (-.05, f[S][1], f[S][0] + .06, f[S][2]) for S in 'RL'}); beat(p, t, 2)
            if deep: hang(p, -.75, .30, .25, .1, .10 * k)
            else: hang(p, .95 + .05 * d, .75, .10, .1, .22 * k)
            for i in range(4): p.turn(f'tail{i}', (.16 if i < 2 else .05) + .03 * d + .06 * deep, -.08 * cos(TAU * (u - .09 * (i + 1))), 0)
            return p
        return f
    R.clip('run', .54, stride(2.8, .31, .26, 0), True, 2.8); R.clip('charge', .37, stride(3.9, .23, .30, 1), True, 3.9)
    k_ = keyed([(0, dict(h=0, hp=0, c=0, n=0, hd=0, j=-.12, a=0, tl=0)), (.16, dict(h=-.12, hp=-.25, c=-.2, n=-.1, hd=.1, j=-.02, a=-.2, tl=-.05)), (.42, dict(h=.02, hp=.16, c=.18, n=.14, hd=.28, j=-.90, a=1, tl=-.16)), (.70, dict(h=.02, hp=.14, c=.16, n=.12, hd=.22, j=-.95, a=1, tl=-.15)), (.9, dict(h=-.12, hp=-.35, c=-.1, n=.1, hd=.35, j=-.5, a=.3, tl=.05))])
    def notice(t, u):  # throws the arms out, the chest open, and screams at the ceiling
        o = k_(t); p = Pose(R); q = sin(t * 68) * .025 * bump(t, .3, .42, .8); a = max(0, o['a']); p.move('hips', 0, o['h']).turn('hips', o['hp']).turn('torso', o['c'] * .4).turn('chest', o['c'], q).turn('neck', o['n']).turn('neck2', o['n'], q).turn('head', o['hd'], q * 2, q * 3).turn('jaw', o['j']); feet(p, {'R': (.05, 0, .08, 0), 'L': (.05, 0, -.10, 0)}); hang(p, o['a'] * .35, .45 + .5 * a, .06 + .95 * a, .3 * a); beat(p, t, 3); tail(p, o['tl'], q * 2); return p
    R.clip('notice', .9, notice)
    def windup(t, u):  # head to the floor, one foot raking: it tells you exactly what it is about to do
        p = Pose(R); a = ease(t / .22); sc = sin(t * 19); p.move('hips', 0, -.18 * a, .10 * a).turn('hips', -.62 * a).turn('chest', -.18 * a).turn('neck', -.10 * a).turn('head', .60 * a, .06 * sc * a).turn('jaw', -.12 - .15 * a); feet(p, {'R': (0, .06 * max(0, sc) * a, (.10 - .14 * sc) * a, -.5 * max(0, sc) * a), 'L': (0, 0, .06, 0)}); hang(p, -.5 * a, .3, .3 * a); beat(p, t, 3); tail(p, .28 * a, .10 * sin(t * 13) * a); return p
    R.clip('windup', .65, windup)
    def reel(t, u):  # met the wall with its forehead: folds up, staggers sideways holding its head, shakes it off
        p = Pose(R); o = ease(t / .10); b_ = ease((t - 1.3) / .7); w = o * (1 - b_); s = sin(t * 5.5) * w; shk = sin(t * 34) * bump(t, 1.2, 1.4, 1.9) * .3; p.move('hips', .10 * s, -.20 * w, .16 * w).turn('hips', .10 * w, .10 * s, .10 * s).turn('torso', -.25 * w).turn('chest', -.25 * w, .1 * s).turn('neck', -.25 * w, .15 * s + shk).turn('neck2', -.25 * w, shk).turn('head', -.10 * w, .2 * s + shk, .4 * s + shk).turn('jaw', -.12 - .3 * w); feet(p, {'R': (.10 * w + .08 * max(0, s), .05 * max(0, s), 0, 0), 'L': (.12 * w - .08 * min(0, s), .05 * max(0, -s), -.05, 0)}); hang(p, .15 + 1.5 * w, .45 + .9 * w, -.10 * w, -.3 * w); tail(p, -.12 * w, .22 * s); return p
    R.clip('reel', 2.1, reel)
    def gloat(t, u):  # holds you down with a person's hands, and tears upward. Again
        p = Pose(R); w = ease(t / .12) * (1 - ease((t - 1.75) / .4)); pull = max(0, sin((t - .2) * 7.5)) ** 2 * w if t > .2 else 0; p.move('hips', 0, -.22 * w, .10 * w).turn('hips', -.55 * w + .22 * pull).turn('torso', -.15 * w).turn('chest', -.20 * w + .12 * pull).turn('neck', -.20 * w + .30 * pull).turn('neck2', -.15 * w, .25 * sin(t * 15) * pull).turn('head', .30 * w + .1 * pull, .3 * sin(t * 15 - .8) * pull, .35 * pull).turn('jaw', -.12 - .55 * w * (1 - pull)); feet(p, {'R': (.04 * w, 0, .10 * w, 0), 'L': (.04 * w, 0, -.12, 0)})
        for S in 'RL': g = HAND[S] * (1 - w) + np.array([sg[S] * .20, .80, -.62]) * w; p.reach(f'arm{S}', f'fore{S}', f'hand{S}', g, (sg[S], .1, .6), R=euler((1.0 * w - .3 * (1 - w), 0, 0))); p.turn(f'grip{S}', -.4 * w)
        beat(p, t, 3); tail(p, .12 * w - .10 * pull, .08 * sin(t * 6)); return p
    R.clip('gloat', 2.2, gloat)
    def dazed(t, u):  # down on its shins, folded over its own open chest, hands trying to close it
        p = Pose(R); a = sin(TAU * u); p.move('hips', .02 * a, -.56, .04).turn('hips', -.12, 0, .06 + .03 * a).turn('torso', -.22).turn('chest', -.28 + .03 * a).turn('neck', -.20, .10).turn('neck2', -.15, .1 * a).turn('head', -.05 + .05 * a, .1 * a, .30 + .05 * a).turn('jaw', -.30 - .05 * a); feet(p, {'R': (.08, 0, .10, 0), 'L': (.10, 0, -.02, 0)}); w = p.where('chest', (0, 0, -.22))
        for S in 'RL': arm(p, S, .10, w[1] - .02 + .015 * a, w[2] + .02, 1.2, -.3, -.6)
        beat(p, t, .6); tail(p, .05, .22 * sin(TAU * u * 2)); return p
    R.clip('dazed', 3.2, dazed, True)
    def lurk(t, u):  # one eye to the slats, then the other; it raps with its knuckles, politely
        p = Pose(R); a = sin(TAU * u); sn = max(0, sin(TAU * u * 3)) ** 4; tp = max(0, sin(TAU * u * 6)) ** 6 * (u > .5); p.move('hips', 0, -.05, .22).turn('hips', -.10).turn('chest', -.08, .08 * a).turn('neck', .0, .25 * a).turn('neck2', .02, .25 * a).turn('head', .15 - .10 * sn, .45 * a, .30 * a).turn('jaw', -.10 - .10 * sn); feet(p, {'R': (0, 0, -.20, 0), 'L': (0, 0, -.28, 0)}); arm(p, 'R', .18, 1.42, -.40 - .05 * tp, 2.0, -.9); arm(p, 'L', .30, 1.30, -.42, 2.6, .1); beat(p, t); tail(p, 0, .14 * sin(TAU * u - .6)); return p
    R.clip('lurk', 4.0, lurk, True)
    def caged(t, u):
        p = Pose(R); a = sin(TAU * u * 2); b_ = sin(TAU * u * 3 + 1); p.move('hips', .05 * a, -.12, .06).turn('hips', .0 + .08 * b_, .12 * a).turn('chest', .06, .20 * a).turn('neck', .05, .3 * a).turn('neck2', 0, .2 * b_).turn('head', .15 + .2 * b_, .3 * a, .4 * b_).turn('jaw', -.65 + .2 * a); feet(p, {'R': (0, .06 * max(0, a), -.02, 0), 'L': (0, .06 * max(0, -a), -.06, 0)}); arm(p, 'R', .28, 1.40 + .14 * a, -.38, 2.3, -.4); arm(p, 'L', .28, 1.40 - .14 * a, -.38, 2.3, -.4); beat(p, t, 3); tail(p, -.10, .45 * a, 1.1); return p
    R.clip('caged', 1.4, caged, True)
    def scare(t, u):
        p = Pose(R); a = ease(t / .12); q = sin(t * 60) * .02 * a; p.turn('hips', -.06 * a).turn('chest', -.02 * a).turn('neck', .05 * a).turn('neck2', .05 * a).turn('head', -.12 * a, q * 2, .35 * a + q).turn('jaw', -.12 - .90 * a); feet(p, {'R': (.03, 0, .04, 0), 'L': (.03, 0, -.08, 0)}); arm(p, 'R', .38, 1.62 * a + .86 * (1 - a), -.40 * a, 2.4 * a, .2, .3); arm(p, 'L', .38, 1.62 * a + .86 * (1 - a), -.40 * a, 2.4 * a, .2, .3); beat(p, t, 3); tail(p, 0, q * 3); return p
    R.clip('scare', .6, scare)
    def loom(t, u):  # stands as it stood on the plinth, one hand out. Only the jaw comes slowly open
        p = Pose(R); a = ease(u); p.turn('hips', -.04).turn('chest', -.04).turn('neck', .04).turn('neck2', .04).turn('head', .10, 0, .30 * a).turn('jaw', -.12 - .60 * a); feet(p, {'R': (0, 0, .10, 0), 'L': (0, 0, -.10, 0)}); hang(p, .20, .45); beat(p, t); return p
    R.clip('loom', 4.0, loom)
