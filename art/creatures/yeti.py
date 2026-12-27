"""The Yeti. A wall of hair on its knuckles. Outline: a hill. The head hangs in front of the shoulders,
lower than the hump; forearms like gateposts; short bowed legs behind. It never hurries its first step.
"""
from clay import *
from motion import *
import random
WHITE, GREY, SHADE, SKIN, BLOOD, NAIL = 0xa6a497, 0x7d7d77, 0x54565a, 0x4c5058, 0x5e1712, 0x1c1a1c

def make():
    c = Clay('yeti', 0.0075); c.tris = 17000; b = c.bone
    b('hips', None, (0, .88, .42)); b('torso', 'hips', (0, 1.12, .33)); b('chest', 'torso', (0, 1.45, .10)); b('neck', 'chest', (0, 1.72, -.20)); b('head', 'neck', (0, 1.70, -.42)); b('jaw', 'head', (0, 1.60, -.46))
    for s, S in ((1, 'R'), (-1, 'L')):
        b(f'arm{S}', 'chest', (s * .40, 1.62, -.06)); b(f'fore{S}', f'arm{S}', (s * .62, 1.02, .02)); b(f'hand{S}', f'fore{S}', (s * .60, .36, -.20)); b(f'grip{S}', f'hand{S}', (s * .60, .19, -.24))
        b(f'leg{S}', 'hips', (s * .19, .86, .40)); b(f'shin{S}', f'leg{S}', (s * .30, .48, .20)); b(f'foot{S}', f'shin{S}', (s * .30, .12, .36))
    b('shag', 'chest', (0, 1.30, -.20), spring=[45, 6, .7]); b('rump', 'hips', (0, .95, .60), spring=[50, 7, .5])
    c.style(col=WHITE, stuff='fur', wet=.05, k=.07, rough=1.0)
    # Trunk: rises from small hips to a hump of neck muscle taller than its own head.
    c.tube([(0, .80, .46), (0, 1.00, .40), (0, 1.24, .27), (0, 1.50, .10), (0, 1.72, -.02)], [(.24, .21), (.29, .25), (.345, .29), (.40, .33), (.33, .28)], ['hips', 'hips', 'torso', 'chest', 'chest'], col=[GREY, WHITE, WHITE, WHITE, WHITE])
    c.tube([(0, 1.62, .22), (0, 1.90, .06), (0, 1.94, -.10), (0, 1.80, -.26)], [(.20, .14), (.27, .19), (.23, .17), (.16, .14)], ['chest', 'chest', 'chest', 'neck'], k=.09)
    c.tube([(0, 1.72, -.14), (0, 1.72, -.30), (0, 1.71, -.42)], [(.21, .20), (.17, .17), (.135, .14)], ['chest', 'neck', 'head'], k=.07)
    c.tube([(-.20, 1.50, -.18), (0, 1.44, -.22), (.20, 1.50, -.18)], [(.10, .12), (.11, .13), (.10, .12)], 'chest', side=(0, 1, 0), col=GREY, k=.08)  # breast
    c.tube([(0, 1.20, .02), (0, .98, .16), (0, .80, .30)], [(.24, .16), (.24, .15), (.17, .12)], ['torso', 'torso', 'hips'], col=GREY, k=.08)    # belly
    both(lambda s, S: side(c, s, S)); head(c); rnd = random.Random(3)
    def lock(p, d, L, w, bone, col=(WHITE, GREY)): p = A(p); d = A(d); c.spike([p - d * .03, p + d * L * .45 + A((0, -L * .12, 0)), p + d * L + A((0, -L * .45, 0))], [w, w * .8, .001], bone, col, n=3, flat=.42, wet=.04, side=(rnd.uniform(-1, 1), .2, rnd.uniform(-1, 1)))
    # Hair in long locks, where it breaks the outline: along the hump, off the forearms, a skirt under the chest.
    for i in range(80):
        t = rnd.random(); a = rnd.uniform(-1.35, 1.35); z = .42 - t * .60; y = 1.24 + .72 * sin(t * 1.65); w = .30 * (.75 + .3 * t); p = (sin(a) * w, y - (1 - cos(a)) * .20, z + .02); lock(p, unit((sin(a) * .9, .10, .75 - t * .5)), rnd.uniform(.13, .24), rnd.uniform(.020, .032), 'chest' if t > .35 else 'torso')
    c.tube([(-.26, 1.40, -.10), (0, 1.33, -.17), (.26, 1.40, -.10)], [(.13, .10), (.17, .11), (.13, .10)], 'shag', side=(0, 1, 0), col=GREY, k=.09)
    for i in range(54):  # the skirt under the chest: uneven, longest in the middle
        a = rnd.uniform(-1.5, 1.5); x = sin(a) * .27; z = -.24 + (1 - cos(a)) * .22 + rnd.uniform(0, .08); L = rnd.uniform(.08, .27) * (1.1 - abs(x) * 1.6); p = A((x, 1.29 + rnd.uniform(-.05, .09), z)); w = rnd.uniform(.014, .024); d = rnd.uniform(-.03, .03)
        c.spike([p, p + A((x * .08 + d, -L * .5, -.022)), p + A((x * .02 - d, -L, .012))], [w, w * .8, .001], 'shag', (GREY, SHADE), n=3, flat=.42, wet=.04, side=(cos(a), 0, sin(a)))
    for i in range(34):
        a = rnd.uniform(-1.5, 1.5); lock((sin(a) * .26, rnd.uniform(.82, 1.05), .44 + cos(a) * .20), unit((sin(a), -.6, cos(a))), rnd.uniform(.14, .26), .026, 'rump')
    c.paint((0, 1.40, -.32), (.24, .28, .20), BLOOD, .75, .7, .7, .5); c.paint((0, .05, .3), (.8, .3, .8), SHADE, .7, .8)
    c.paintif(lambda q: np.clip(fbm(q, 2.2) * 1.4, 0, 1), SHADE, .25)
    c.how = dict(tall=2.45, wide=1.45, nose=.42, mass=1.6, turn=5, look=.75, quick=5, feet=['footR', 'footL'], legs=[[f'leg{S}', f'shin{S}', f'foot{S}'] for S in 'RL'], arms=[[f'arm{S}', f'fore{S}', f'hand{S}'] for S in 'RL'], gaze=[['neck', .3], ['head', .7]], door=dict(drop=.16, torso=-.14, chest=-.10, head=.24, turn=.62, low=.6))
    return c

def side(c, s, S):
    arm, fore, hand, leg, shin, ft = (f'{n}{S}' for n in ('arm', 'fore', 'hand', 'leg', 'shin', 'foot'))
    c.tube([(s * .22, 1.74, .02), (s * .37, 1.68, -.03), (s * .46, 1.52, -.05)], [(.15, .17), (.17, .19), (.15, .17)], ['chest', arm, arm], k=.08)  # shoulder like a boulder
    c.tube([(s * .41, 1.62, -.06), (s * .52, 1.38, -.03), (s * .60, 1.12, .01), (s * .62, 1.02, .02)], [(.155, .165), (.145, .155), (.115, .125), (.115, .125)], [arm, arm, arm, fore])
    c.tube([(s * .62, 1.04, .03), (s * .635, .84, -.03), (s * .63, .60, -.11), (s * .605, .42, -.17), (s * .60, .36, -.20)], [(.125, .135), (.155, .165), (.135, .14), (.095, .09), (.085, .075)], [fore, fore, fore, fore, hand], col=[WHITE, WHITE, WHITE, GREY, SKIN])
    c.hand((s * .60, .37, -.20), (0, -1, -.10), (0, -.1, 1), S, long=.20, wide=.088, r=.026, claw=.075, col=SKIN, nail=NAIL, stuff='hide', curl=.22, spread=.16, knuckle=1.25); c.zone((s * .60, .22, -.22), .22, .6)
    c.tube([(s * .16, .92, .42), (s * .24, .72, .31), (s * .30, .54, .22), (s * .30, .48, .20)], [(.17, .19), (.165, .175), (.12, .13), (.115, .12)], ['hips', leg, leg, shin])
    c.tube([(s * .30, .50, .20), (s * .305, .34, .29), (s * .30, .18, .35), (s * .30, .12, .35)], [(.12, .125), (.125, .13), (.085, .09), (.08, .09)], [shin, shin, shin, ft], col=[WHITE, WHITE, GREY, SKIN])
    c.tube([(s * .30, .10, .40), (s * .30, .085, .28), (s * .315, .06, .13)], [(.075, .07), (.095, .065), (.10, .04)], ft, col=SKIN, stuff='hide', k=.03)
    for i in range(4):
        x = s * (.245 + i * .046); z = .10 + abs(i - 1.2) * .012; c.tube([(x, .055, z + .05), (x, .055, z - .02), (x, .035, z - .06)], [.026, .027, .020], ft, col=SKIN, stuff='hide', k=.012); c.spike([(x, .04, z - .055), (x, .032, z - .105), (x, .004, z - .14)], [.017, .014, .001], ft, NAIL, n=5, wet=.5)
    rnd = random.Random(20 + s)
    for i in range(46):  # the gauntlets of hair
        a = rnd.uniform(-2.4, 2.4); y = rnd.uniform(.44, 1.0); p = A((s * .63 + sin(a) * .12, y, -.18 + (y - .42) * .33 + cos(a) * .12)); L = rnd.uniform(.13, .25); c.spike([p, p + A((sin(a) * .06, -L * .5, cos(a) * .06)), p + A((sin(a) * .05, -L, cos(a) * .07))], [.028, .022, .001], fore, (WHITE, GREY), n=3, flat=.42, wet=.04, side=(cos(a), 0, -sin(a)))
    for i in range(20):
        a = rnd.uniform(-2.6, 2.6); y = rnd.uniform(.24, .46); p = A((s * .30 + sin(a) * .10, y, .30 + cos(a) * .10)); L = rnd.uniform(.10, .18); c.spike([p, p + A((sin(a) * .04, -L * .5, cos(a) * .04)), p + A((sin(a) * .03, -L, cos(a) * .04))], [.026, .02, .001], shin, (WHITE, GREY), n=3, flat=.42, wet=.04, side=(cos(a), 0, -sin(a)))

def head(c):
    H, J = 'head', 'jaw'; c.style(col=SKIN, stuff='old', wet=.18, k=.028, rough=1.0)
    # An ape's skull with a brow like a shelf, all mouth below it.
    c.egg((0, 1.79, -.42), (.135, .125, .155), H, col=GREY, stuff='fur', k=.05); c.tube([(-.095, 1.765, -.545), (0, 1.785, -.575), (.095, 1.765, -.545)], [(.030, .034), (.036, .04), (.030, .034)], H, side=(0, 1, 0), k=.03)
    c.tube([(0, 1.75, -.50), (0, 1.70, -.58), (0, 1.665, -.635)], [(.085, .06), (.078, .055), (.072, .038)], H, k=.035)
    c.egg((0, 1.715, -.632), (.034, .022, .024), H, k=.02)
    def f(s, S):
        c.tube([(s * .115, 1.71, -.47), (s * .098, 1.70, -.545), (s * .062, 1.69, -.60)], [.034, .032, .022], H, k=.03)
        c.cut('egg', (s * .056, 1.738, -.585), (.028, .017, .030), H, rot=(0, 0, s * .25), k=.014, col=0x0a0a0c, stuff='plain', wet=.6); c.cut('egg', (s * .015, 1.708, -.655), (.0085, .0095, .02), H, k=.008, col=0x0a0708, stuff='plain')
        c.eye((s * .055, 1.737, -.572), .0165, H, 0xa8842c); c.eye((s * .056, 1.736, -.585), .0062, H, 0x050404); c.glint((s * .058, 1.741, -.5905), .0026)
        c.tube([(s * .115, 1.70, -.42), (s * .108, 1.60, -.47), (s * .085, 1.545, -.54), (s * .045, 1.53, -.60)], [(.024, .05), (.026, .05), (.026, .036), (.026, .030)], J, col=[GREY, SKIN, SKIN, SKIN], k=.03)
        for i in range(4): c.stroke([(s * (.03 + i * .012), 1.70 - i * .012, -.655 + i * .012), (s * (.075 + i * .010), 1.675 - i * .016, -.61 + i * .02)], .005, -.005)
    both(f); c.tube([(-.045, 1.53, -.60), (0, 1.525, -.625), (.045, 1.53, -.60)], [(.03, .026)] * 3, J, side=(0, 1, 0), k=.02)
    c.cut('tube', [(0, 1.635, -.44), (0, 1.615, -.54), (0, 1.61, -.68)], [(.082, .034), (.076, .034), (.072, .032)], H, k=.014, col=0x2c0808, stuff='gore', wet=1); c.tube([(0, 1.585, -.47), (0, 1.578, -.55), (0, 1.572, -.60)], [(.05, .018), (.045, .016), (.028, .011)], J, col=0x5a2226, stuff='wet', wet=1, k=.012)
    up = lambda u: (.066 * sin((u - .5) * PI), 1.646, -.645 + .115 * (abs(u - .5) * 2) ** 2); lo = lambda u: (.062 * sin((u - .5) * PI), 1.558, -.625 + .11 * (abs(u - .5) * 2) ** 2)
    c.teeth(up, 13, lambda u: .034 + .034 * math.exp(-((abs(u - .5) - .22) / .07) ** 2), .0088, (0, -1, -.1), H, col=0xb0964e, jag=.35, seed=3); c.teeth(lo, 11, lambda u: .032 + .036 * math.exp(-((abs(u - .5) - .27) / .07) ** 2), .009, (0, 1, -.15), J, col=0xb0964e, jag=.35, seed=8)
    rnd = random.Random(7)
    for i in range(44):  # hair swept back off the face
        a = rnd.uniform(-2.0, 2.0); p = A((sin(a) * .122, 1.785 + cos(a) * .10, -.47 + rnd.uniform(0, .06))); L = rnd.uniform(.06, .15); w = rnd.uniform(.009, .016); c.spike([p, p + A((sin(a) * .035, cos(a) * .03 + .01, L * .5)), p + A((sin(a) * .05, -L * .35, L))], [w, w * .8, .001], H, (WHITE, GREY), n=3, flat=.42, wet=.04, side=(cos(a), -sin(a), 0))
    for i in range(38): x = rnd.uniform(-.09, .09); L = rnd.uniform(.03, .17) * (1.15 - abs(x) * 6); z = -.60 + abs(x) * 1.1 + rnd.uniform(0, .05); w = rnd.uniform(.007, .013); d = rnd.uniform(-.02, .02); c.spike([(x, 1.54, z), (x * 1.1 + d, 1.52 - L * .5, z - .01), (x * .9 - d, 1.52 - L, z + .02)], [w, w * .8, .001], J, (0x9a8478, BLOOD), n=3, flat=.42, wet=.35)
    c.paint((0, 1.58, -.62), (.11, .085, .09), BLOOD, .8, .7, .6, .7); c.zone((0, 1.66, -.54), .20, 1)

def move(R):
    at = {k: np.array(v) for k, v in R.at.items()}; FOOT = {S: at[f'foot{S}'] for S in 'RL'}; sg = {'R': 1, 'L': -1}
    def feet(p, off):
        for S in 'RL': x, y, f, r = off[S]; p.reach(f'leg{S}', f'shin{S}', f'foot{S}', FOOT[S] + (sg[S] * x, y, -f), (sg[S] * .45, 0, -1), R=euler((r, -sg[S] * .15, 0)))
    def arm(p, S, x, y, f, r, tilt=0, grip=0): p.reach(f'arm{S}', f'fore{S}', f'hand{S}', (sg[S] * (.60 + x), y, -.20 - f), (sg[S] * .9, .0 - .9 * ease((y - .8) / .5), .7), R=euler((r, 0, sg[S] * tilt))); p.turn(f'grip{S}', grip)
    def fists(p, off):  # on its knuckles: fingers folded under
        for S in 'RL': x, y, f = off[S]; arm(p, S, x, .285 + y, f, -.12 - 1.2 * y, 0, -1.75 + 3 * y)
    STAND = {'R': (0, 0, .02, 0), 'L': (0, 0, -.06, 0)}
    def idle(t, u):  # breath you can see from across a hall; now and then a hand lifts and is set down again
        p = Pose(R); a = sin(TAU * u); br = sin(TAU * u * 2); l = bump(u, .55, .63, .72); p.move('hips', .03 * a, -.03 + .008 * br, 0).turn('hips', 0, 0, .025 * a).turn('torso', .02 + .02 * br, .03 * a, 0).turn('chest', .03 * br - .03 * l, .04 * a, -.05 * l).turn('neck', -.05 - .03 * br, .16 * sin(TAU * u + .8), 0).turn('head', .02 + .03 * br, .28 * sin(TAU * u + .5), .06 * a).turn('jaw', -.05 - .05 * max(0, br))
        feet(p, STAND); fists(p, {'R': (0, .07 * l, .04 + .05 * l), 'L': (.02, 0, -.06)}); return p
    R.clip('idle', 6.5, idle, True)
    W = 1.55
    def walk(t, u):  # diagonal knuckle walk: each arm takes the whole weight, shoulders roll like a sea
        p = Pose(R); f = {S: foot(u + (0 if S == 'R' else .5), .64, W * .92, .10, .45) for S in 'RL'}; h = {S: foot(u + (.60 if S == 'R' else .10), .60, W, .14, .0) for S in 'RL'}; a, k = sin(TAU * u), cos(TAU * u); d = cos(TAU * 2 * (u - .12))
        p.move('hips', -.05 * a, -.05 + .025 * d, 0).turn('hips', -.02, .12 * k, .07 * a).turn('torso', -.05, -.08 * k, -.04 * a).turn('chest', -.03 + .045 * cos(TAU * 2 * (u - .22)), .16 * cos(TAU * (u - .60)), .10 * sin(TAU * (u - .72))).turn('neck', .04 - .06 * cos(TAU * 2 * (u - .28)), -.07 * cos(TAU * (u - .6)), 0).turn('head', .05 - .05 * cos(TAU * 2 * (u - .33)), -.06 * cos(TAU * (u - .6)), -.07 * sin(TAU * (u - .72))).turn('jaw', -.06)
        feet(p, {S: (.0, f[S][1], f[S][0], f[S][2]) for S in 'RL'}); fists(p, {S: (-.06, h[S][1], h[S][0] + .06) for S in 'RL'}); return p
    R.clip('walk', 1.5, walk, True, W)
    G = 3.4
    def run(t, u):  # both fists together, then the hind legs swing through between them: a tonne that has got going
        p = Pose(R); s, k = sin(TAU * u), cos(TAU * u); h = {S: foot(u + (.52 if S == 'R' else .46), .26, G, .26, 0) for S in 'RL'}; f = {S: foot(u + (0 if S == 'R' else .07), .25, G, .16, .7) for S in 'RL'}
        p.move('hips', 0, -.04 + .09 * sin(TAU * (u - .05)), .06 * k).turn('hips', -.10 - .28 * sin(TAU * (u + .02)), 0, .03 * s).turn('torso', -.10 + .22 * sin(TAU * (u - .05)), 0, 0).turn('chest', -.05 + .16 * sin(TAU * (u - .1)), .06 * k, .04 * s).turn('neck', .16 - .14 * sin(TAU * (u - .14)), 0, 0).turn('head', .16 - .10 * sin(TAU * (u - .2)), 0, .05 * k).turn('jaw', -.30 - .10 * s)
        feet(p, {S: (.06, f[S][1], f[S][0] + .10, f[S][2]) for S in 'RL'}); fists(p, {S: (-.08, h[S][1], h[S][0] + .22) for S in 'RL'}); return p
    R.clip('run', .60, run, True, G)
    k = keyed([(0, dict(h=-.03, z=0, hp=0, to=0, ch=0, n=0, hd=0, j=-.05, r=0, l=0)), (.22, dict(h=-.12, z=.05, hp=.05, to=-.12, ch=-.10, n=-.10, hd=.1, j=-.02, r=0, l=0)), (.50, dict(h=.08, z=.10, hp=.45, to=.22, ch=.16, n=-.12, hd=-.18, j=-.62, r=1, l=1)), (.88, dict(h=.07, z=.10, hp=.42, to=.18, ch=.14, n=-.10, hd=-.12, j=-.68, r=1, l=1)), (1.1, dict(h=-.10, z=-.05, hp=-.05, to=-.10, ch=-.05, n=.1, hd=.1, j=-.4, r=0, l=0))])
    def notice(t, u):  # stands, and beats its chest: right, left, right, then the fists come down
        o = k(t); p = Pose(R); w = o['r']; bt = t * 9.5; q = sin(t * 55) * .015 * w; hit = lambda f: max(0, sin(TAU * f)) ** 2
        p.move('hips', 0, o['h'], o['z']).turn('hips', o['hp']).turn('torso', o['to']).turn('chest', o['ch'], .10 * sin(bt * 3.14) * w, q).turn('neck', o['n']).turn('head', o['hd'], q * 3, q * 3).turn('jaw', o['j']); feet(p, {'R': (.06, 0, .02, 0), 'L': (.06, 0, -.04, 0)})
        for S, ph in (('R', 0), ('L', .5)):
            b_ = hit(t * 3.4 + ph) * w; c0 = p.where('chest', (sg[S] * (.17 + .30 * (1 - b_)), .02, -.42 - .12 * (1 - b_))); arm(p, S, 0, 0, 0, 0); y = .285 * (1 - w) + float(c0[1]) * w; x = (sg[S] * .60) * (1 - w) + float(c0[0]) * w; z = -.20 * (1 - w) + float(c0[2]) * w
            p.reach(f'arm{S}', f'fore{S}', f'hand{S}', (x, y, z), (sg[S], -.5 * w, .6), R=euler((1.5 * w, 0, -sg[S] * 1.3 * w))); p.turn(f'grip{S}', -1.7)
        return p
    R.clip('notice', 1.1, notice)
    k2 = keyed([(0, dict(hp=.32, to=.12, y=1.9, f=.35, h=.05, n=-.1, hd=0, j=-.6)), (.14, dict(hp=-.10, to=-.24, y=.24, f=.62, h=-.12, n=.05, hd=.05, j=-.5)), (.45, dict(hp=.12, to=.02, y=1.35, f=.42, h=0, n=-.1, hd=0, j=-.45)), (.62, dict(hp=-.14, to=-.28, y=.22, f=.62, h=-.15, n=0, hd=.05, j=-.4)), (1.5, dict(hp=-.12, to=-.26, y=.24, f=.55, h=-.14, n=-.05, hd=.0, j=-.15)), (2.2, dict(hp=0, to=-.03, y=.285, f=.05, h=-.04, n=0, hd=0, j=-.1))])
    def gloat(t, u):  # both fists, twice, then it leans on you and smells you
        o = k2(t); p = Pose(R); sn = sin(t * 14) * .05 * bump(t, .8, 1.1, 1.8); p.move('hips', 0, o['h'], 0).turn('hips', o['hp']).turn('torso', o['to']).turn('chest', o['to'] * .5).turn('neck', o['n'] - .2 * bump(t, .8, 1.1, 1.8)).turn('head', o['hd'] + sn, .3 * sin(t * 4) * bump(t, .8, 1.1, 1.8)).turn('jaw', o['j']); feet(p, {'R': (.05, 0, 0, 0), 'L': (.05, 0, -.02, 0)})
        for S in 'RL': arm(p, S, -.28, o['y'], o['f'], .3, .2, -1.7)
        return p
    R.clip('gloat', 2.2, gloat)
    def windup(t, u):
        p = Pose(R); a = ease(t / .35); sc = sin(t * 22) * a; p.move('hips', 0, -.10 * a, .10 * a).turn('hips', -.04 * a).turn('torso', -.12 * a).turn('chest', -.10 * a, .06 * sc).turn('neck', .10 * a).turn('head', .1 * a, 0, .06 * sc).turn('jaw', -.25 * a); feet(p, STAND); fists(p, {'R': (0, .06 * max(0, sc), .10 + .08 * sc), 'L': (0, 0, .06)}); return p
    R.clip('windup', .65, windup)
    def dazed(t, u):  # sat down hard, propped on one arm, swaying
        p = Pose(R); a = sin(TAU * u); p.move('hips', .05 * a, -.30, .10).turn('hips', .14, 0, .06 * a).turn('torso', -.14 + .03 * a, 0, .08 * a).turn('chest', -.18, 0, .06 * a).turn('neck', -.25, .12 * a, 0).turn('head', -.18, .15 * a, .20 + .15 * a).turn('jaw', -.22 - .05 * a); feet(p, {'R': (.14, 0, .10, .25), 'L': (.16, 0, .02, .2)}); arm(p, 'R', .06, .285, .10, -.12, 0, -1.7); arm(p, 'L', -.10, .24, .16, .9, .2, .2); return p
    R.clip('dazed', 3.4, dazed, True)
    def lurk(t, u):  # leans its whole weight on the door until it groans, and breathes under it
        p = Pose(R); a = sin(TAU * u); br = sin(TAU * u * 3); ps = max(0, a) ** 2; p.move('hips', .03 * a, -.05, .42 - .05 * ps).turn('hips', .08).turn('torso', .02).turn('chest', .03 * br).turn('neck', -.05).turn('head', .06, .25 * sin(TAU * u + 1), .30 * a).turn('jaw', -.12 - .06 * br); feet(p, {'R': (.02, 0, -.45, 0), 'L': (.02, 0, -.30, 0)}); arm(p, 'R', -.22, 1.42, .06 + .03 * ps, 2.9, 0, .1); arm(p, 'L', -.18, 1.30, .06 + .03 * ps, 2.8, 0, .1); return p
    R.clip('lurk', 4.5, lurk, True)
    def caged(t, u):
        p = Pose(R); a = sin(TAU * u * 2); b_ = sin(TAU * u * 3 + 1); p.move('hips', .06 * a, -.14, .10).turn('hips', .06, 0, .05 * b_).turn('torso', -.12, .10 * a).turn('chest', -.10, .14 * b_).turn('neck', 0, .2 * b_).turn('head', .05, .25 * a, .2 * b_).turn('jaw', -.55 - .1 * a); feet(p, STAND); arm(p, 'R', -.20, 1.25 + .12 * sin(TAU * u * 5), .20 + .08 * sin(TAU * u * 5), 1.6, .3, -1.7); arm(p, 'L', -.20, 1.18 + .12 * sin(TAU * u * 5 + 3), .20 + .08 * sin(TAU * u * 5 + 3), 1.6, .3, -1.7); return p
    R.clip('caged', 1.5, caged, True)
    def scare(t, u):
        p = Pose(R); a = ease(t / .14); q = sin(t * 50) * .025 * a; p.move('hips', 0, -.04 * a, 0).turn('hips', .10 * a).turn('torso', -.08 * a).turn('neck', .06 * a + q).turn('head', -.02, q * 2, .16 * a + q).turn('jaw', -.85 * a); feet(p, STAND); arm(p, 'R', .10 * a, .285 + 1.2 * a, .1 + .4 * a, 2.0 * a, .4 * a, -.5); arm(p, 'L', .10 * a, .285 + 1.2 * a, .1 + .4 * a, 2.0 * a, .4 * a, -.5); return p
    R.clip('scare', .6, scare)
    def loom(t, u):  # up on its hind legs, arms hanging, twice the size it was
        p = Pose(R); a = ease(u * 2); p.move('hips', 0, .05 * a, .05).turn('hips', .42 * a).turn('torso', .20 * a).turn('chest', .10 * a).turn('neck', -.18 * a).turn('head', -.28 * a, 0, .22 * ease(u)).turn('jaw', -.10 - .15 * u); feet(p, {'R': (.03, 0, .0, 0), 'L': (.03, 0, -.02, 0)}); arm(p, 'R', .04, .285 + .42 * a, -.10 * a, 0, .1, -1.0); arm(p, 'L', .04, .285 + .42 * a, -.10 * a, 0, .1, -1.0); return p
    R.clip('loom', 4.0, loom)
