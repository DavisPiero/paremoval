"""The Withered Wendigo. A starved elk that learned to stand. All its weight hangs off a high
withers hump; arms so long they are front legs; hind legs on hooves. Outline: antlers, hump, floor-length arms.
"""
from clay import *
from motion import *
FUR, DARK, SKIN, BONE, MEAT, HOOF = 0x3a2c20, 0x1c1512, 0x6e5c48, 0xb3a37e, 0x6a1c16, 0x18130f

def make():
    c = Clay('wendigo', 0.0062); c.tris = 16000; b = c.bone
    b('hips', None, (0, 1.17, .30)); b('torso', 'hips', (0, 1.36, .27)); b('chest', 'torso', (0, 1.66, .13)); b('neck', 'chest', (0, 1.96, -.18)); b('head', 'neck', (0, 1.98, -.50)); b('jaw', 'head', (0, 1.90, -.58))
    for s, S in ((1, 'R'), (-1, 'L')):
        b(f'arm{S}', 'chest', (s * .25, 1.86, -.04)); b(f'fore{S}', f'arm{S}', (s * .40, 1.15, .07)); b(f'hand{S}', f'fore{S}', (s * .42, .40, -.12)); b(f'grip{S}', f'hand{S}', (s * .42, .24, -.15))
        b(f'leg{S}', 'hips', (s * .13, 1.12, .30)); b(f'shin{S}', f'leg{S}', (s * .19, .74, .06)); b(f'hock{S}', f'shin{S}', (s * .18, .42, .40)); b(f'foot{S}', f'hock{S}', (s * .18, .09, .27))
        b(f'ear{S}', 'head', (s * .10, 2.05, -.55), spring=[90, 9, .5])
    b('tail', 'hips', (0, 1.16, .43), spring=[40, 5, 1.0])
    c.style(col=SKIN, stuff='old', wet=.12, k=.03)
    # Pelvis: two sharp crests, a hollow belly that falls away under the ribs.
    c.tube([(0, 1.02, .30), (0, 1.17, .30), (0, 1.30, .28), (0, 1.44, .23)], [(.115, .10), (.135, .11), (.085, .075), (.095, .085)], ['hips', 'hips', 'torso', 'torso'])
    # The barrel: deep like a deer's, not wide like a man's.
    c.tube([(0, 1.42, .22), (0, 1.56, .14), (0, 1.72, .05), (0, 1.86, -.04), (0, 1.95, -.12)], [(.10, .10), (.165, .185), (.19, .225), (.175, .20), (.11, .13)], ['torso', 'torso', 'chest', 'chest', 'chest'], col=[SKIN, SKIN, 0x5a4636, FUR, FUR], k=.04)
    # The hump of the withers, shaggy.
    c.tube([(0, 1.60, .28), (0, 1.86, .19), (0, 2.04, .06), (0, 2.06, -.10), (0, 1.99, -.26)], [(.05, .06), (.12, .10), (.155, .115), (.13, .10), (.09, .09)], ['torso', 'chest', 'chest', 'chest', 'neck'], col=FUR, stuff='fur', k=.06)
    c.tube([(0, 1.17, .42), (0, 1.32, .355), (0, 1.48, .31), (0, 1.62, .29)], .032, ['hips', 'torso', 'torso', 'torso'], col=FUR, stuff='old', k=.03)
    for i in range(7): y = 1.20 + i * .066; c.egg((0, y, .435 - i * .021 + (.012 if i % 2 else 0)), (.017, .017, .026), 'torso' if y > 1.27 else 'hips', col=SKIN, k=.018)
    # Neck: a rope of muscle with a mane underneath.
    c.tube([(0, 1.90, -.12), (0, 1.95, -.28), (0, 1.99, -.42), (0, 1.99, -.54)], [(.10, .13), (.076, .105), (.066, .085), (.062, .07)], ['chest', 'neck', 'neck', 'head'], col=FUR, stuff='fur', k=.05)
    # Belly torn open under the ribs.
    c.cut('egg', (0, 1.50, -.03), (.115, .125, .09), 'torso', rot=(.45, 0, 0), k=.03, col=0x2a0a08, stuff='gore', wet=.8)
    c.cut('egg', (.03, 1.62, -.16), (.085, .10, .05), 'chest', rot=(.3, .3, 0), k=.02, col=MEAT, stuff='gore', wet=.8)
    c.tube([(-.02, 1.30, .20), (.04, 1.36, .12), (-.03, 1.45, .10), (.03, 1.52, .08)], .024, 'torso', col=MEAT, stuff='gore', wet=.95, k=.012)
    both(lambda s, S: side(c, s, S))
    head(c)
    # Ragged beard and mane, hanging as locks.
    import random; rnd = random.Random(4)
    for i in range(46):
        t = i / 45; z = -.10 - t * .46; y = 1.80 + t * .085; x = rnd.uniform(-.075, .075) * (1.2 - t * .5); L = rnd.uniform(.09, .20) * (1 - t * .35); c.spike([(x, y + .035, z), (x * 1.15, y - L * .5, z - .012), (x * 1.0 + rnd.uniform(-.02, .02), y - L, z + rnd.uniform(-.02, .03))], [.015, .011, .001], 'neck' if z < -.2 else 'chest', (FUR, DARK), n=3, flat=.5, wet=.05)
    for i in range(58):
        t = rnd.random(); a = rnd.uniform(-1.25, 1.25); y = 1.72 + t * .36; z = .27 - t * .20 if t < .8 else .11 - (t - .8) * 1.3; L = rnd.uniform(.08, .17); x = math.sin(a) * (.09 + .07 * t); Z = z + math.cos(a) * .035
        c.spike([(x * .9, y, Z - .02), (x * 1.25, y - L * .35, Z + .045), (x * 1.3, y - L, Z + .05)], [.016, .012, .001], 'chest', (FUR, DARK), n=3, flat=.5, wet=.05)
    c.spike([(0, 1.17, .40), (0, 1.09, .47), (0, .97, .49), (0, .86, .47)], [.026, .035, .024, .001], 'tail', (FUR, DARK), n=5)
    c.paint((0, 1.55, -.10), (.17, .2, .16), 0x3c0f0c, .75, .5, .5, .55); c.paint((0, .1, 0), (.7, .34, .7), DARK, .75, .9)
    c.how = dict(tall=2.5, wide=.8, door=dict(drop=.26, torso=-.30, chest=-.20, neck=.12, head=.38, tilt=.30), nose=.62, legs=[[f'leg{S}', f'shin{S}', f'hock{S}'] for S in 'RL'], arms=[[f'arm{S}', f'fore{S}', f'hand{S}'] for S in 'RL'], gaze=[['neck', .35], ['head', .65]], feet=['footR', 'footL'])
    return c

def side(c, s, S):
    arm, fore, hand, leg, shin, hock, ft = (f'{n}{S}' for n in ('arm', 'fore', 'hand', 'leg', 'shin', 'hock', 'foot'))
    # Ribs, each its own bow from spine to breastbone, sinking lower as they come forward.
    for i in range(6):
        y = 1.86 - i * .062; w = .188 - abs(i - 2) * .012 - i * .004; z0 = .19 - .012 * i + i * .018; zf = -.20 + i * .035
        c.tube([(s * .03, y + .02, z0), (s * w * .8, y - .01, z0 - .05), (s * w, y - .07, (z0 + zf) / 2), (s * w * .72, y - .13, zf + .04), (s * .045, y - .15 + i * .008, zf - .005)], [.009, .011, .0125, .0115, .008], 'chest' if i < 4 else 'torso', col=0x8d7a5c if i > 0 else SKIN, stuff='bone', k=.012, sub=4)
        c.stroke([(s * w * .85, y - .045, z0 - .06), (s * w * 1.04, y - .10, (z0 + zf) / 2), (s * w * .74, y - .16, zf + .03)], .013, -.010, 0x2c1a14)
    c.tube([(s * .10, 1.20, .40), (s * .15, 1.23, .31), (s * .12, 1.17, .20)], [.02, .027, .018], 'hips', k=.03)  # hip crest
    # Shoulder blade standing up beside the hump, and the arm hung from it.
    c.tube([(s * .10, 2.02, .10), (s * .19, 1.96, .06), (s * .26, 1.86, -.02)], [(.03, .06), (.05, .075), (.062, .066)], ['chest', 'chest', arm], col=FUR, stuff='fur', k=.05)
    c.tube([(s * .25, 1.87, -.03), (s * .31, 1.68, -.015), (s * .355, 1.45, .03), (s * .39, 1.23, .065), (s * .40, 1.15, .07)], [(.058, .066), (.052, .064), (.037, .043), (.034, .036), (.042, .045)], [arm, arm, arm, arm, fore], col=[FUR, FUR, SKIN, SKIN, SKIN], stuff='old', k=.035)
    c.tube([(s * .275, 1.76, -.075), (s * .335, 1.52, -.03), (s * .385, 1.26, .03)], [(.022, .02), (.024, .024), (.010, .010)], arm, k=.025)  # biceps gone to string
    c.egg((s * .405, 1.155, .105), (.026, .036, .026), fore, k=.02)  # elbow
    c.tube([(s * .40, 1.16, .07), (s * .418, 1.00, .045), (s * .425, .78, -.02), (s * .422, .56, -.08), (s * .42, .40, -.12)], [(.042, .045), (.050, .058), (.040, .046), (.027, .030), (.030, .026)], [fore, fore, fore, fore, hand], col=[SKIN, FUR, FUR, SKIN, SKIN], stuff='fur', k=.03)
    for dx in (-.012, .014): c.stroke([(s * (.42 + dx), .85, -.045), (s * (.42 + dx), .55, -.115), (s * (.42 + dx * 1.6), .40, -.15)], .008, .006)
    c.hand((s * .42, .42, -.115), (0, -1, -.16), (0, -.1, 1), S, long=.225, wide=.046, r=.0135, claw=.06, col=SKIN, nail=HOOF, stuff='old', curl=.16, spread=.30)
    c.zone((s * .42, .24, -.15), .2, .75)
    # Hind leg: shaggy ham, then nothing but bone.
    c.tube([(s * .12, 1.17, .32), (s * .155, 1.00, .235), (s * .185, .84, .125), (s * .19, .74, .06)], [(.095, .13), (.10, .135), (.066, .085), (.046, .052)], ['hips', leg, leg, shin], col=[FUR, FUR, FUR, SKIN], stuff='fur', k=.05)
    c.tube([(s * .15, 1.12, .40), (s * .175, .93, .33), (s * .185, .80, .19)], [(.055, .05), (.055, .06), (.03, .035)], [leg, leg, leg], col=FUR, stuff='fur', k=.05)
    c.tube([(s * .19, .75, .06), (s * .19, .63, .19), (s * .183, .50, .33), (s * .18, .42, .40)], [(.043, .05), (.042, .055), (.024, .032), (.027, .036)], [shin, shin, shin, hock], col=[FUR, FUR, SKIN, SKIN], stuff='old', k=.03)
    c.tube([(s * .18, .46, .425), (s * .18, .40, .385), (s * .18, .25, .33), (s * .18, .13, .285), (s * .18, .085, .26)], [(.018, .024), (.027, .034), (.020, .024), (.026, .03), (.03, .034)], [hock, hock, hock, ft, ft], col=[SKIN, SKIN, DARK, DARK, DARK], stuff='skin', k=.02)
    for q in (-1, 1): c.spike([(s * .18 + q * .020, .115, .26), (s * .18 + q * .024, .055, .225), (s * .18 + q * .022, .0, .185)], [.026, .034, .036], ft, HOOF, n=7, wet=.55)
    import random; rnd = random.Random(9 if s > 0 else 12)
    for i in range(22):  # the shag at the backs of the arms and hams
        if i < 11: y = 1.02 - i * .035; p = (s * .42 + rnd.uniform(-.025, .025), y, .06 - i * .012); q = (0, -rnd.uniform(.08, .13), .035); B = fore
        else: k = (i - 11) / 11; y = 1.10 - k * .30; p = (s * .16 + rnd.uniform(-.05, .05), y, .40 - k * .15); q = (0, -rnd.uniform(.09, .15), .045); B = leg
        c.spike([p, A(p) + A(q) * (.4, .4, 1.1), A(p) + A(q)], [.017, .012, .001], B, (FUR, DARK), n=3, flat=.5, wet=.05)

def head(c):
    H = 'head'; c.style(col=0x7d6a4e, stuff='bone', wet=.15, k=.022)
    # An elk's skull with half its face left on. The line of it runs down and forward.
    c.tube([(0, 2.045, -.47), (0, 2.04, -.56), (0, 1.99, -.67), (0, 1.945, -.78), (0, 1.905, -.865), (0, 1.885, -.905)], [(.060, .060), (.082, .078), (.068, .078), (.055, .066), (.054, .058), (.043, .042)], H, col=[FUR, 0x54422e, 0x7d6a4e, BONE, BONE, 0x4a3426])
    both(lambda s, S: (c.tube([(s * .055, 2.015, -.52), (s * .085, 1.985, -.62), (s * .062, 1.93, -.74)], [.022, .021, .014], H, k=.02), c.egg((s * .066, 2.035, -.60), (.030, .022, .034), H, rot=(.3, 0, 0), k=.015)))  # cheekbone, brow
    both(lambda s, S: (c.cut('egg', (s * .078, 1.998, -.625), (.021, .024, .030), H, k=.012, col=0x0c0504, stuff='plain', wet=.5), c.cut('egg', (s * .030, 1.895, -.928), (.013, .015, .026), H, rot=(.4, 0, 0), k=.010, col=0x120606, stuff='plain'), c.cut('egg', (s * .052, 1.925, -.80), (.011, .017, .05), H, rot=(.45, 0, 0), k=.012, col=0x24100c, stuff='gore')))
    c.cut('tube', [(0, 1.975, -.50), (0, 1.905, -.64), (0, 1.852, -.78), (0, 1.815, -.96)], [(.055, .028), (.05, .024), (.042, .018), (.06, .016)], H, k=.012, col=0x2a0a0a, stuff='gore', wet=.9)
    J = 'jaw'  # lower jaw, hanging by its hinges
    c.tube([(0, 1.815, -.70), (0, 1.80, -.80), (0, 1.795, -.875)], [(.034, .020), (.036, .020), (.028, .017)], J, col=BONE, k=.015)
    both(lambda s, S: c.tube([(s * .062, 1.945, -.555), (s * .060, 1.865, -.60), (s * .050, 1.835, -.68), (s * .036, 1.812, -.78), (s * .014, 1.80, -.87)], [(.013, .034), (.013, .038), (.013, .028), (.013, .020), (.010, .014)], J, col=[0x54422e, BONE, BONE, BONE, BONE], k=.014))
    c.tube([(0, 1.86, -.60), (0, 1.825, -.72), (0, 1.80, -.83)], [(.022, .010), (.020, .009), (.013, .006)], J, col=MEAT, stuff='wet', wet=1, k=.008)
    # Not a plant eater's teeth.
    up = lambda u: (.044 * math.sin((u - .5) * PI), 1.862 + .012 * abs(u - .5) * 2, -.910 + .19 * (abs(u - .5) * 2) ** 1.5); lo = lambda u: (.033 * math.sin((u - .5) * PI), 1.808 + .016 * abs(u - .5) * 2, -.882 + .18 * (abs(u - .5) * 2) ** 1.5)
    c.teeth(up, 15, .044, .0068, (0, -1, -.15), H, seed=2); c.teeth(lo, 13, .036, .0062, (0, 1, -.1), J, seed=5)
    for s in (1, -1):
        S = 'R' if s > 0 else 'L'
        c.eye((s * .072, 1.998, -.622), .0145, H, 0x080604); c.glint((s * .082, 1.999, -.632), .0075)
        # Torn ears, held out and back.
        c.sheet([[(s * (.06 + .10 * v), 2.045 + .03 * math.sin(v * 3) + (u - .5) * .05 * (1 - v) ** .6, -.535 + .06 * v + abs(u - .5) * .03) for u in (0, .35, .65, 1)] for v in (0, .3, .6, .85, 1)], f'ear{S}', FUR, thick=.012)
        # Antlers: one broken short, one grown wrong.
        beam = [(s * .045, 2.075, -.53), (s * .13, 2.17, -.49), (s * .27, 2.27, -.44), (s * .36, 2.39, -.47), (s * .37, 2.52, -.56)] if s > 0 else [(s * .045, 2.075, -.53), (s * .12, 2.18, -.48), (s * .26, 2.25, -.40), (s * .33, 2.31, -.38)]
        c.spike(beam, [.026, .021, .019, .015, .002] if s > 0 else [.026, .021, .019, .013], H, (0x3b2c1e, 0x9b8660), n=7, sub=3, wet=.25)
        T = [((.08, 2.115, -.52), (.11, 2.12, -.63), (.095, 2.17, -.75)), ((.16, 2.19, -.48), (.20, 2.25, -.58), (.185, 2.34, -.66)), ((.27, 2.27, -.44), (.33, 2.30, -.36), (.43, 2.40, -.33)), ((.34, 2.35, -.455), (.40, 2.44, -.42), (.47, 2.50, -.45)), ((.35, 2.41, -.48), (.30, 2.50, -.46), (.29, 2.58, -.43))]
        for i, t in enumerate(T[:5 if s > 0 else 3]): c.spike([(s * x, y, z) for x, y, z in t], [.016, .012, .001], H, (0x4b3a28, 0xb09a70), n=5, sub=2, wet=.25)
        c.spike([(s * .045, 2.055, -.53), (s * .048, 2.09, -.53)], [.036, .030], H, 0x3b2c1e, n=8)
    c.paint((0, 1.84, -.86), (.075, .06, .13), 0x3d0c0a, .8, .6, .6, .7); c.paint((0, 1.94, -.60), (.10, .05, .12), 0x2c100c, .5, .7, .4)
    for s in (1, -1):
        for i in range(3): c.stroke([(s * .05, 2.05 - i * .03, -.68 - i * .05), (s * .062, 2.0 - i * .03, -.70 - i * .05)], .004, -.004, 0x3a2618)
    c.zone((0, 1.93, -.73), .27, 1.0)

def move(R):
    at = {k: np.array(v) for k, v in R.at.items()}; HAND = {S: at[f'hand{S}'] for S in 'RL'}; FOOT = {S: at[f'foot{S}'] for S in 'RL'}; sg = {'R': 1, 'L': -1}; KN = (0, .1, -1)
    def feet(p, off):  # off[S]: sideways, up, forward, toe up
        for S in 'RL': x, y, f, r = off[S]; p.leg3(f'leg{S}', f'shin{S}', f'hock{S}', f'foot{S}', FOOT[S] + (sg[S] * x, y, -f), KN, r * .55, euler((r, 0, 0)))
    def arm(p, S, x, y, f, r, tilt=0): up = ease((y - .7) / .6); p.reach(f'arm{S}', f'fore{S}', f'hand{S}', (sg[S] * (.42 + x), y, -.12 - f), (sg[S] * (.55 + .3 * up), .1 - 1.0 * up, 1 - .8 * up), R=euler((r, 0, sg[S] * tilt)))   # wrist: absolute height
    def paws(p, off):  # weight on the hands: sideways, lift, forward, how flat the palm lies (0 hangs, 1.2 flat)
        for S in 'RL': x, y, f, r = off[S]; arm(p, S, x, y + .05 + .30 * cos(r), f, r); p.turn(f'grip{S}', .28 * r - 3.2 * y, 0, 0)
    # Standing: never level. The weight goes from arm to arm, the ribs work; the head hangs, then listens.
    def idle(t, u):
        p = Pose(R); a = sin(TAU * u); br = sin(TAU * u * 3); p.move('hips', .035 * a, -.05 + .006 * br, .03).turn('hips', -.02, 0, .05 * a).turn('torso', -.10 + .02 * br, 0, -.03 * a).turn('chest', -.05 + .025 * br, .05 * a, -.03 * a)
        look = bump(u, .55, .62, .80); p.turn('neck', -.20 + .30 * look, .10 * sin(TAU * u + 1), 0).turn('head', .06 - .10 * look, .45 * look, .22 * look + .05 * a)  .turn('jaw', -.03 - .03 * br)
        feet(p, {'R': (.02, 0, -.08, 0), 'L': (.0, 0, .10, 0)}); tap = .03 * bump(u, .30, .33, .36) + .03 * bump(u, .36, .39, .42); paws(p, {'R': (.02, 0, .16, .75), 'L': (.05, tap, .02, .6)}); return p
    R.clip('idle', 6.0, idle, True)
    # Walk: four beats, hind foot then the hand on that side, like a moose in deep snow. The withers drop onto each hand.
    W = 1.5
    def walk(t, u):
        p = Pose(R); f = {S: foot(u + (0 if S == 'R' else .5), .66, W, .13, .5) for S in 'RL'}; h = {S: foot(u + (.77 if S == 'R' else .27), .64, W, .17, .4) for S in 'RL'}
        a = cos(TAU * u); d = cos(TAU * 2 * (u - .10)); p.move('hips', -.04 * sin(TAU * u), -.075 + .018 * d, .02).turn('hips', -.05, .10 * a, .055 * sin(TAU * u)).turn('torso', -.18, -.07 * a, -.03 * sin(TAU * u)).turn('chest', -.10 + .035 * sin(TAU * 2 * u), -.12 * cos(TAU * (u - .2)), .07 * sin(TAU * (u - .23)))
        p.turn('neck', .10 + .08 * sin(TAU * 2 * u - .6), .06 * a, 0).turn('head', .16 - .07 * sin(TAU * 2 * u - 1.1), -.03 * a, .06 * sin(TAU * u - .5)).turn('jaw', -.04 - .05 * max(0, sin(TAU * 2 * u)))
        feet(p, {S: (-.03, f[S][1], f[S][0], f[S][2]) for S in 'RL'}); paws(p, {S: (-.05, h[S][1], h[S][0] + .16, .85 - .5 * h[S][2]) for S in 'RL'}); return p
    R.clip('walk', 1.35, walk, True, W)
    # Run: a gallop. It throws its arms out, folds in the middle, and the hind hooves land past its own hands.
    G = 3.5
    def run(t, u):
        p = Pose(R); s, k = sin(TAU * u), cos(TAU * u); f = {S: foot(u + (0 if S == 'R' else .09), .25, G, .24, .9) for S in 'RL'}; h = {S: foot(u + (.55 if S == 'R' else .44), .27, G, .30, .9) for S in 'RL'}
        p.move('hips', 0, -.20 + .07 * sin(TAU * (u - .08)), .08 * k).turn('hips', -.34 - .24 * sin(TAU * (u + .06)), .05 * k, 0).turn('torso', -.26 + .28 * sin(TAU * (u - .02)), 0, .05 * s).turn('chest', -.12 + .18 * sin(TAU * (u - .08)), 0, -.05 * s)
        p.turn('neck', .36 - .20 * sin(TAU * (u - .12)), 0, .05 * s).turn('head', .34 - .10 * sin(TAU * (u - .2)), 0, .10 * sin(TAU * u + .6)).turn('jaw', -.34 - .12 * s)
        feet(p, {S: (-.02, f[S][1], f[S][0] + .06, f[S][2] * .8) for S in 'RL'}); paws(p, {S: (-.12, h[S][1], h[S][0] + .46, .9 - .5 * h[S][2]) for S in 'RL'}); return p
    R.clip('run', .62, run, True, G)
    # Creep: belly down, one limb at a time, and stock-still between. The head does not move at all.
    Q = 1.1
    def creep(t, u):
        p = Pose(R); still = lambda q: (math.floor(q * 4) + ease((q * 4 % 1) * 1.7)) / 4; step = lambda o: foot((u + o) % 1, .75, Q, .11, .3); f = {'R': step(0), 'L': step(.5)}; h = {'R': step(.75), 'L': step(.25)}; a = sin(TAU * still(u))
        p.move('hips', .03 * a, -.30, .06).turn('hips', -.14, 0, .05 * a).turn('torso', -.28, .04 * a, 0).turn('chest', -.20, -.05 * a, -.03 * a).turn('neck', .16, 0, 0).turn('head', .42, 0, .20).turn('jaw', -.06)
        feet(p, {S: (.04, f[S][1], f[S][0], f[S][2] * .6) for S in 'RL'}); paws(p, {S: (.04, h[S][1], h[S][0] + .34, .9) for S in 'RL'}); return p
    R.clip('creep', 2.4, creep, True, Q)
    # Seen: a crouch, then it rears up to its whole height, arms wide, and bellows. 1.2 s, and it drops onto its hands running.
    k = keyed([(0, dict(h=-.07, z=.03, to=-.10, ch=-.05, n=-.1, hd=.05, j=-.05, up=0, sh=0)), (.20, dict(h=-.24, z=.08, to=-.42, ch=-.30, n=-.2, hd=.35, j=-.02, up=0)), (.52, dict(h=.03, z=-.02, to=.30, ch=.24, n=.22, hd=.05, j=-.55, up=1, sh=1)), (.95, dict(h=.02, z=0, to=.26, ch=.20, n=.16, hd=.0, j=-.62, up=1, sh=1)), (1.2, dict(h=-.18, z=-.06, to=-.30, ch=-.16, n=.2, hd=.25, j=-.35, up=.05, sh=0))])
    def notice(t, u):
        o = k(t); p = Pose(R); q = o['sh'] * sin(t * 62) * .022; p.move('hips', 0, o['h'], o['z']).turn('hips', o['to'] * .4).turn('torso', o['to'], 0, q).turn('chest', o['ch'], q * 2, 0).turn('neck', o['n'], 0, q).turn('head', o['hd'], q * 2.5, .1 * sin(t * 9) * o['sh']).turn('jaw', o['j'])
        feet(p, {'R': (.05, 0, -.08, 0), 'L': (.06, 0, .12, 0)}); w = o['up']; arm(p, 'R', .05 + .34 * w, .28 + .85 * w, .14 + .26 * w, .75 + .35 * w, .5 * w); arm(p, 'L', .05 + .40 * w, .28 + 1.0 * w, .06 + .16 * w, .75 + .5 * w, .5 * w); p.turn('gripR', .2 - .5 * w + q * 6).turn('gripL', .2 - .5 * w - q * 6); return p
    R.clip('notice', 1.2, notice)
    # It has you: both hands slam down, then it worries at what is under them like a dog.
    k2 = keyed([(0, dict(h=-.05, to=.10, y=1.15, z=.55, r=1.6, n=.1, hd=.1, j=-.55)), (.15, dict(h=-.26, to=-.58, y=.20, z=.62, r=1.1, n=-.15, hd=.30, j=-.5)), (.34, dict(h=-.34, to=-.72, n=-.35, hd=.12, j=-.15)), (1.6, dict(h=-.34, to=-.70, y=.20, z=.60, r=1.1, n=-.34, hd=.10, j=-.2)), (2.2, dict(h=-.10, to=-.26, y=.28, z=.25, r=.8, n=-.05, hd=.12, j=-.15))])
    def gloat(t, u):
        o = k2(t); p = Pose(R); w = ease((t - .34) / .2) * (1 - ease((t - 1.6) / .3)); sh = sin(t * 21) * w; p.move('hips', 0, o['h'], .10).turn('hips', o['to'] * .4).turn('torso', o['to'] * .5, .05 * sh).turn('chest', o['to'] * .35, .08 * sh, 0).turn('neck', o['n'], .22 * sh, .10 * sh).turn('head', o['hd'], .28 * sin(t * 21 - .7) * w, .25 * sh).turn('jaw', o['j'] - .16 * abs(sin(t * 13)) * w)
        feet(p, {'R': (.06, 0, -.08, 0), 'L': (.06, 0, .10, 0)}); arm(p, 'R', -.12, o['y'], o['z'], o['r']); arm(p, 'L', -.14, o['y'], o['z'] - .08, o['r']); p.turn('gripR', .1).turn('gripL', .1); return p
    R.clip('gloat', 2.2, gloat)
    # Gathering itself, for a lunge.
    def windup(t, u):
        p = Pose(R); a = ease(t / .4); q = sin(t * 40) * .01 * a; p.move('hips', q, -.06 - .28 * a, .03 + .16 * a).turn('hips', -.10 * a).turn('torso', -.1 - .34 * a).turn('chest', -.05 - .18 * a).turn('neck', -.2 + .40 * a).turn('head', .05 + .36 * a, 0, .1 * a).turn('jaw', -.1 - .2 * a); feet(p, {'R': (.04, 0, 0, 0), 'L': (.04, 0, 0, 0)}); paws(p, {S: (.08 * a, 0, .16 + .26 * a, .8) for S in 'RL'}); return p
    R.clip('windup', .65, windup)
    # Hurt: it folds onto its hands, antlers nearly on the floor, and shivers.
    def dazed(t, u):
        p = Pose(R); a = sin(TAU * u); q = sin(TAU * u * 9) * .008; p.move('hips', .04 * a, -.40, .08).turn('hips', -.18, 0, .08 * a).turn('torso', -.32 + .03 * a + q, 0, .05 * a).turn('chest', -.28 + q, 0, .06 * a).turn('neck', -.36, .10 * a, 0).turn('head', -.05, .16 * a, .30 + .10 * a).turn('jaw', -.30 + .05 * a); feet(p, {'R': (.10, 0, -.10, 0), 'L': (.12, 0, .10, 0)}); paws(p, {'R': (.16, 0, .36, 1.15), 'L': (.08, 0, .16, 1.0)}); return p
    R.clip('dazed', 3.2, dazed, True)
    # Can't get in: it lays its skull along the door, one hand feeling down the slats.
    def lurk(t, u):
        p = Pose(R); a = sin(TAU * u); br = sin(TAU * u * 4); s = max(0, sin(TAU * u * 2)); p.move('hips', .05 * a, -.36, .34).turn('hips', -.1).turn('torso', -.24 + .02 * br, 0, .04 * a).turn('chest', -.18 + .03 * br, .08 * a, 0).turn('neck', .06, .22 * a, 0).turn('head', .30, .28 * sin(TAU * u + .6), .35 * a).turn('jaw', -.12 - .05 * br); feet(p, {'R': (.05, 0, -.36, 0), 'L': (.05, 0, -.22, 0)}); arm(p, 'R', -.14, 1.50 - .25 * s, .22, 2.8); arm(p, 'L', -.08, 1.62, .20, 2.9); p.turn('gripR', -.4 * s).turn('gripL', -.1); return p
    R.clip('lurk', 5.0, lurk, True)
    # In the trap: no room to rear. Antlers rake the cage, hands hammer.
    def caged(t, u):
        p = Pose(R); a = sin(TAU * u * 2); b_ = sin(TAU * u * 3 + 1); p.move('hips', .05 * a, -.34, .16).turn('hips', -.15, 0, .06 * b_).turn('torso', -.22 + .06 * b_, .12 * a).turn('chest', -.14, .16 * b_, .05 * a).turn('neck', .15 + .12 * a, .25 * b_).turn('head', .25, .30 * a, .35 * b_).turn('jaw', -.45 - .12 * a); feet(p, {'R': (.03, .03 * max(0, a), -.14, 0), 'L': (.03, .03 * max(0, -a), -.04, 0)}); arm(p, 'R', -.08, 1.30 + .14 * sin(TAU * u * 6), .26 + .06 * sin(TAU * u * 6), 2.3); arm(p, 'L', -.08, 1.24 + .14 * sin(TAU * u * 5 + 2), .26 - .06 * sin(TAU * u * 5), 2.3); p.turn('gripR', -.5).turn('gripL', -.5); return p
    R.clip('caged', 1.6, caged, True)
    # Suddenly there: the whole head comes at you, tilted, jaw past where a jaw should stop.
    def scare(t, u):
        p = Pose(R); a = ease(t / .14); q = sin(t * 55) * .02 * a; p.move('hips', 0, -.18 * a, -.05 * a).turn('hips', -.12 * a).turn('torso', -.20 * a).turn('chest', -.12 * a).turn('neck', .05 * a + q).turn('head', .16 + .18 * a, q * 2, .32 * a + q).turn('jaw', -.70 * a); feet(p, {'R': (.05, 0, -.05, 0), 'L': (.05, 0, .10, 0)}); arm(p, 'R', .24 * a, .40 + .85 * a, .10 + .50 * a, 1.5 * a, .3 * a); arm(p, 'L', .24 * a, .40 + .80 * a, .10 + .55 * a, 1.5 * a, .3 * a); p.turn('gripR', -.35 * a).turn('gripL', -.35 * a); return p
    R.clip('scare', .6, scare)
    # Watching from far off: on its hind legs like a person, dead still, the head slowly going over.
    def loom(t, u):
        p = Pose(R); a = ease(u); p.move('hips', 0, -.03, .02).turn('hips', .10).turn('torso', .16).turn('chest', .10).turn('neck', .06).turn('head', -.05, 0, .50 * a).turn('jaw', -.12 - .10 * a); feet(p, {'R': (.0, 0, -.02, 0), 'L': (.0, 0, .02, 0)}); arm(p, 'R', -.02, .72, .06, .1); arm(p, 'L', -.02, .72, .02, .1); p.turn('gripR', -.15).turn('gripL', -.15); return p
    R.clip('loom', 4.0, loom)
