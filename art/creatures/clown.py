"""Mister Jolly. A toy that came out of its box and kept coming: a white head on a yard of bedspring. Outline: a ball
on a coil, a plate of ruff, balloon sleeves and breeches, and shoes you hear before you see. Everything about him bounces but the eyes.
"""
from clay import *
from motion import *
import random
FACE_, RED, WINE, CREAM, STEEL, GLOVE, SHOE, TOOTH, INK = 0xa8a294, 0x7c140e, 0x541418, 0x8c8266, 0x6c6a62, 0x98917e, 0x2c1210, 0xa89250, 0x120c0c
NECK = [('nk0', 1.47), ('nk1', 1.545), ('nk2', 1.62), ('head', 1.70)]

def make():
    c = Clay('clown', 0.0062); c.tris = 15000; b = c.bone
    b('hips', None, (0, .96, .02)); b('torso', 'hips', (0, 1.08, .02)); b('chest', 'torso', (0, 1.28, .02)); up = 'chest'
    for n, y in NECK: b(n, up, (0, y, 0)); up = n
    b('jaw', 'head', (0, 1.775, -.045)); b('ruff', 'chest', (0, 1.44, .0), spring=[80, 7, .5])
    for s, S in ((1, 'R'), (-1, 'L')):
        b(f'arm{S}', 'chest', (s * .165, 1.385, .01)); b(f'fore{S}', f'arm{S}', (s * .39, 1.115, .04)); b(f'hand{S}', f'fore{S}', (s * .48, .83, -.05)); b(f'grip{S}', f'hand{S}', (s * .49, .72, -.07)); b(f'tuft{S}', 'head', (s * .12, 1.89, .02), spring=[70, 5, 1.0])
        b(f'leg{S}', 'hips', (s * .10, .93, .02)); b(f'shin{S}', f'leg{S}', (s * .145, .50, -.01)); b(f'foot{S}', f'shin{S}', (s * .15, .09, .06)); b(f'toe{S}', f'foot{S}', (s * .165, .05, -.14))
    half = lambda q: q[:, 0] > 0
    c.style(col=CREAM, stuff='cloth', wet=.04, k=.03, rough=.8)
    c.tube([(0, .90, .02), (0, 1.00, .02), (0, 1.12, .02), (0, 1.28, .02), (0, 1.40, .015), (0, 1.455, .01)], [(.155, .13), (.140, .115), (.115, .092), (.150, .115), (.130, .095), (.075, .065)], ['hips', 'hips', 'torso', 'chest', 'chest', 'chest'])
    c.tube([(-.125, 1.09, .02), (0, 1.085, -.085), (.125, 1.09, .02), (0, 1.09, .12), (-.125, 1.09, .02)], .012, 'torso', col=INK, side=(0, 1, 0), k=.006)
    both(lambda s, S: side(c, s, S))
    c.paintif(lambda q: (q[:, 0] > 0) * (q[:, 1] > .40) * (q[:, 1] < 1.47) * ~((np.abs(q[:, 0]) > .36) & (q[:, 1] < .93)) * 1.0, WINE, 1)
    for i, y in enumerate((1.33, 1.20, .99)): z = -(.105 if i == 0 else .088 if i == 1 else .11); [c.spike([(0, y, z), A((0, y, z)) + unit((cos(a) * sin(e), sin(a) * sin(e), -cos(e))) * .036], [.012, .003], 'chest' if y > 1.25 else 'torso' if y > 1.05 else 'hips', (WINE if i % 2 else 0x20100e), n=3) for e, m in ((.2, 3), (.9, 7), (1.45, 9)) for a in [TAU * q / m + e for q in range(m)]]  # pompoms
    for q, (r, y, col) in enumerate(((.315, 1.455, WINE), (.265, 1.488, CREAM))):  # two plates of ruff, starched into eights
        n = 64; c.lathe([(.045, .012), (r * .55, .010), (r, .0), (r * 1.01, -.008), (r * .55, -.006), (.045, -.004)], (0, y, .0), (0, 1, -.10), 'ruff', col, n=n, wave=lambda t, i, r=r, q=q: (.010 * sin(t * 3) if i in (2, 3) else 0, .030 * [0, .55, 1, 1, .55, 0][i] * sin(t * 16 + q)), squash=(1, .92))
    coil(c); head(c); c.paint((0, .75, .02), (.35, .4, .3), 0x2c1a14, .35, 1); c.paint((.02, 1.30, -.12), (.10, .14, .06), 0x380a08, .7, .8, .7, .5); c.paintif(lambda q: np.clip(fbm(q, 6) * 2 - .5, 0, 1) * (q[:, 1] < 1.5), 0x2a1a14, .5)
    c.how = dict(tall=2.05, wide=.9, nose=.22, mass=.7, turn=12, look=1.5, quick=14, feet=['footR', 'footL'], legs=[[f'leg{S}', f'shin{S}', f'foot{S}'] for S in 'RL'], gaze=[['nk0', .15], ['nk1', .15], ['nk2', .2], ['head', .5]], door=dict(drop=.06, head=.35, tilt=.35, low=.4, more=[['nk0', -.35, 0, 0], ['nk1', -.30, 0, 0]]))
    return c

def coil(c):
    P, B = [], []; turns = 5.5; n = 5; m = 78
    for i in range(m): t = i / (m - 1); a = TAU * turns * t; r = .046 + .008 * cos(t * TAU); y = 1.445 + t * .30; P.append((cos(a) * r, y, sin(a) * r)); bn = 'nk0' if y < 1.51 else 'nk1' if y < 1.585 else 'nk2' if y < 1.67 else 'head'; B += [bn] * n
    c.spike(P, [.0085] * m, B, STEEL, n=n, wet=.75, side=(0, 1, 0)); c.spike([(0, 1.42, 0), (0, 1.50, .0), (0, 1.585, .0), (0, 1.67, 0), (0, 1.76, 0)], [.016, .013, .012, .013, .016], ['nk0'] * 5 + ['nk0'] * 5 + ['nk1'] * 5 + ['nk2'] * 5 + ['head'] * 5, 0x3c1210, n=5, wet=.9)  # something runs up the middle

def side(c, s, S):
    arm, fore, hand, leg, shin, ft, toe = (f'{n}{S}' for n in ('arm', 'fore', 'hand', 'leg', 'shin', 'foot', 'toe')); at = c.at; a, e, w = at(arm), at(fore), at(hand)
    c.tube([a - A((s * .06, 0, 0)), a + A((s * .035, .0, 0)), lerp(a, e, .55), lerp(a, e, .92)], [(.07, .07), (.115, .118), (.128, .130), (.055, .058)], ['chest', arm, arm, arm], stuff='drape', k=.03)   # balloon
    for i in range(9): q = TAU * i / 9; d = A((cos(q), 0, sin(q))); c.stroke([lerp(a, e, .05) + d * .10, lerp(a, e, .5) + d * .135, lerp(a, e, .9) + d * .06], .011, -.010)
    c.tube([lerp(a, e, .9), e, lerp(e, w, .3), lerp(e, w, .92)], [(.042, .044), (.040, .042), (.043, .046), (.030, .030)], [arm, fore, fore, fore], k=.02); c.lathe([(.032, -.01), (.066, -.022), (.068, -.016), (.034, .006)], lerp(e, w, .90), e - w, fore, WINE if s < 0 else CREAM, n=22, wave=lambda t, i: (0, .010 * sin(t * 7) if i in (1, 2) else 0))
    c.hand(w, (s * .02, -1, -.12), (-s * .6, 0, .8), S, long=.165, wide=.036, r=.0115, claw=.020, col=GLOVE, nail=INK, stuff='cloth', curl=.22, spread=.20, knuckle=1.2); c.zone(at(f'grip{S}'), .17, .7)
    for i in (-1, 0, 1): c.stroke([w + A((i * .016, -.02, .045)), w + A((i * .018, -.075, .045))], .004, -.004, INK)
    h, k, f = at(leg), at(shin), at(ft); c.tube([h + A((0, .03, 0)), lerp(h, k, .25), lerp(h, k, .62), lerp(h, k, .98)], [(.115, .13), (.165, .170), (.170, .172), (.060, .062)], ['hips', leg, leg, leg], stuff='drape', k=.04)   # breeches
    for i in range(10): q = TAU * i / 10; d = A((cos(q), 0, sin(q))); c.stroke([lerp(h, k, .1) + d * .13, lerp(h, k, .55) + d * .175, lerp(h, k, .97) + d * .062], .012, -.012)
    c.lathe([(.046, .012), (.088, .004), (.088, -.004), (.046, -.008)], lerp(h, k, 1.0), h - k, shin, WINE if s < 0 else CREAM, n=22, wave=lambda t, i: (0, .012 * sin(t * 7) if i in (1, 2) else 0))
    c.tube([k, lerp(k, f, .3), lerp(k, f, .8), f], [(.044, .046), (.048, .056), (.030, .033), (.036, .040)], [shin, shin, shin, ft], col=[GLOVE, GLOVE, GLOVE, SHOE], k=.02)
    for i in range(5): c.belt(.42 - i * .066, .017, shin, WINE, (s * .148, .02 + i * .007), 14, .0025, .12)   # striped stockings
    c.tube([(s * .15, .075, .115), (s * .15, .075, .03), (s * .155, .060, -.08), (s * .168, .062, -.20), (s * .180, .070, -.29)], [(.040, .042), (.048, .056), (.052, .046), (.076, .052), (.062, .046)], [ft, ft, ft, toe, toe], col=SHOE, stuff='hide', wet=.55, k=.02)
    c.tube([(s * .15, .016, .13), (s * .155, .016, -.06), (s * .17, .016, -.22), (s * .183, .020, -.325)], [(.046, .014), (.056, .014), (.082, .014), (.060, .014)], [ft, ft, toe, toe], col=INK, k=.004); c.egg((s * .186, .100, -.315), .026, toe, col=RED, k=.004, wet=.3)

def head(c):
    H, J = 'head', 'jaw'; c.style(col=FACE_, stuff='old', wet=.30, k=.026, rough=.7)
    # Greasepaint over something that isn't smiling. The forehead goes up and up.
    c.egg((0, 1.915, .0), (.118, .128, .125), H, rot=(-.15, 0, 0)); c.tube([(0, 1.88, -.06), (0, 1.815, -.085), (0, 1.775, -.08)], [(.092, .055), (.086, .050), (.068, .042)], H, k=.03)
    def f(s, S):
        c.tube([(s * .092, 1.835, -.03), (s * .078, 1.828, -.092), (s * .045, 1.832, -.122)], [.023, .027, .015], H, k=.02); c.tube([(s * .018, 1.905, -.122), (s * .050, 1.925, -.116), (s * .086, 1.898, -.084)], [.012, .015, .010], H, k=.016)
        c.cut('egg', (s * .044, 1.878, -.128), (.026, .021, .030), H, rot=(0, 0, s * .3), k=.010, col=0x0a0606, stuff='plain', wet=.6); c.eye((s * .043, 1.877, -.108), .0165, H, 0xb4a660); c.eye((s * .042, 1.876, -.1228), (.0055, .0055, .003), H, 0x060404); c.glint((s * .044, 1.8795, -.1257), .0020)
        c.paint((s * .046, 1.925, -.12), (.010, .052, .03), INK, .9, .5); c.paint((s * .046, 1.840, -.125), (.008, .036, .03), RED, .9, .5); c.paint((s * .043, 1.878, -.13), (.034, .028, .03), 0x241414, .8, .6)
        c.tube([(s * .092, 1.815, -.02), (s * .088, 1.765, -.060), (s * .062, 1.728, -.105), (s * .022, 1.716, -.128)], [(.012, .024), (.014, .026), (.016, .020), (.016, .017)], J, k=.02)
        c.stroke([(s * .060, 1.80, -.118), (s * .088, 1.812, -.075), (s * .098, 1.845, -.035)], .0055, -.006, RED); c.egg((s * .118, 1.865, .01), (.012, .030, .020), H, k=.012)
        rnd = random.Random(5 + s)
        for i in range(46):  # what is left of the hair, standing straight out
            a = rnd.uniform(-1.5, 1.7); z = rnd.uniform(-.05, .09); p = A((s * .100, 1.90 + rnd.uniform(-.045, .06), z)); d = unit((s * 1.0, .30 + a * .42, z * 5 + rnd.uniform(-.3, .3))); L = rnd.uniform(.07, .165); bend = A((0, rnd.uniform(-.02, .045), 0)); w = rnd.uniform(.010, .018); c.spike([p, p + d * L * .55 + bend * .4, p + d * L + bend], [w, w * .8, .001], f'tuft{S}', (RED, 0x3c0a08), n=3, flat=.5, wet=.05, side=(rnd.uniform(-1, 1), 1, 0))
    both(f); c.tube([(-.025, 1.716, -.126), (0, 1.713, -.133), (.025, 1.716, -.126)], [(.017, .016)] * 3, J, side=(0, 1, 0), k=.014); c.ball((0, 1.862, -.158), (.028, .027, .026), H, RED, wet=.75, n=12)
    c.cut('tube', [(0, 1.785, -.068), (0, 1.778, -.10), (0, 1.776, -.17)], [(.050, .026), (.056, .024), (.058, .022)], H, k=.010, col=0x240606, stuff='gore', wet=1); c.tube([(0, 1.752, -.05), (0, 1.748, -.095), (0, 1.752, -.125)], [(.030, .011), (.026, .010), (.014, .007)], J, col=0x5a1c1e, stuff='wet', wet=1, k=.008)
    c.tube([(0, 1.83, -.02), (0, 1.77, -.015), (0, 1.73, -.03)], [(.070, .034), (.066, .030), (.050, .026)], H, col=0x240606, stuff='gore', wet=1, k=.012)   # the back of the throat
    c.stroke([(-.078, 1.822, -.10), (-.045, 1.800, -.130), (0, 1.797, -.142), (.045, 1.800, -.130), (.078, 1.822, -.10)], .008, .003, RED); c.paint((0, 1.725, -.125), (.052, .020, .04), RED, .85, .6)
    arc = lambda r, y, z0, d: (lambda u: (r * sin((u - .5) * PI), y + .012 * (abs(u - .5) * 2) ** 2, z0 + d * (abs(u - .5) * 2) ** 2)); c.teeth(arc(.050, 1.792, -.133, .055), 15, lambda u: .024 + .010 * jag(int(u * 14), 3), .0044, (0, -1, -.05), H, col=TOOTH, jag=.35, seed=3); c.teeth(arc(.045, 1.736, -.124, .052), 13, lambda u: .021 + .010 * jag(int(u * 12), 8), .0043, (0, 1, -.05), J, col=TOOTH, jag=.35, seed=9)
    for x in (-.045, .0, .05): c.stroke([(x, 1.97, -.105), (x * 1.2 + .01, 2.0, -.08), (x * .8, 2.035, -.03)], .0025, -.003, 0x5a5046)   # the paint cracks
    c.zone((0, 1.82, -.09), .15, 1)

def move(R):
    at = {k: np.array(v) for k, v in R.at.items()}; FOOT = {S: at[f'foot{S}'] for S in 'RL'}; HAND = {S: at[f'hand{S}'] for S in 'RL'}; sg = {'R': 1, 'L': -1}
    def feet(p, off):
        for S in 'RL': x, y, f, r = off[S]; p.reach(f'leg{S}', f'shin{S}', f'foot{S}', FOOT[S] + (sg[S] * x, y, -f), (sg[S] * .6, 0, -1), R=euler((r, -sg[S] * .25, 0))); p.turn(f'toe{S}', max(0, -r) * .8)
    ST = {'R': (0, 0, 0, 0), 'L': (0, 0, 0, 0)}
    def arm(p, S, x=0, y=0, f=0, r=0, z=0, g=0, tw=0): p.reach(f'arm{S}', f'fore{S}', f'hand{S}', HAND[S] + (sg[S] * x, y, -f), (sg[S], -.2, .6), R=euler((r, sg[S] * tw, sg[S] * z))); p.turn(f'grip{S}', g)
    def neck(p, long=0, x=0, y=0, z=0):  # long: metres pulled out; leans are shared by the coils
        for n in ('nk1', 'nk2', 'head'): p.move(n, 0, long / 3, 0)
        for n in ('nk0', 'nk1', 'nk2'): p.turn(n, x / 3, y / 3, z / 3)
    def idle(t, u):  # stands with one toe tapping to a tune; the head sways a beat behind the rest of him
        p = Pose(R); a, b_ = sin(TAU * u * 2), sin(TAU * u * 2 - 1.1); tap = max(0, sin(TAU * u * 8)) ; p.move('hips', .035 * a, -.015 + .010 * cos(TAU * u * 4)).turn('hips', 0, .05 * a, .07 * a).turn('torso', 0, 0, -.05 * a).turn('chest', .02, .06 * b_, -.06 * a); neck(p, -.05 + .025 * cos(TAU * u * 4 - .8), -.10, .1 * b_, -.38 * b_); p.turn('head', .08, .5 * sin(TAU * u), .30 * sin(TAU * u * 2 - 1.8)).turn('jaw', -.10 - .06 * max(0, b_)); feet(p, {'R': (.03, 0, .04, 0), 'L': (.02, 0, -.03, 0)}); p.turn('toeR', .5 * tap); arm(p, 'R', -.10, .27, .24, .8, .0, -.45 - .2 * tap, .6); arm(p, 'L', -.12, .26, .24, .8, .0, -.45, .6); return p
    R.clip('idle', 4.8, idle, True)
    W = 1.10
    def walk(t, u):  # a parade step: knees too high, shoes slapping, neck winding up and letting go
        p = Pose(R); f = {S: foot(u + (0 if S == 'R' else .5), .56, W, .24, .7) for S in 'RL'}; a, k = sin(TAU * u), cos(TAU * u); d = cos(TAU * 2 * (u - .08)); p.move('hips', -.045 * a, -.03 + .045 * d).turn('hips', 0, .16 * k, .10 * a).turn('torso', .04, -.12 * k, -.06 * a).turn('chest', .05, -.18 * k, -.04 * a); neck(p, -.02 + .05 * cos(TAU * 2 * (u - .28)), -.12 + .22 * cos(TAU * 2 * (u - .25)), .1 * k, -.28 * sin(TAU * (u - .14))); p.turn('head', .06 - .18 * cos(TAU * 2 * (u - .32)), 0, -.18 * sin(TAU * (u - .22))).turn('jaw', -.15); feet(p, {S: (.0, f[S][1], f[S][0], f[S][2]) for S in 'RL'})
        for S in 'RL': q = -f[S][0]; arm(p, S, .06, .10 + abs(q) * .22, q * .9, q * 1.4, .25, -.1)
        return p
    R.clip('walk', .92, walk, True, W)
    G = 2.3
    def run(t, u):  # skips. The body goes on ahead and the head is thrown after it on its spring
        p = Pose(R); f = {S: foot(u + (0 if S == 'R' else .5), .34, G, .32, 1.0) for S in 'RL'}; a, k = sin(TAU * u), cos(TAU * u); d = sin(TAU * 2 * (u - .02)); p.move('hips', -.03 * a, -.06 - .06 * d).turn('hips', -.12, .22 * k, .08 * a).turn('torso', -.08, -.14 * k).turn('chest', -.06 + .05 * d, -.2 * k, -.08 * a); neck(p, .10 + .08 * sin(TAU * 2 * (u - .16)), -.55 + .40 * sin(TAU * 2 * (u - .16)), 0, -.30 * sin(TAU * (u - .1))); p.turn('head', .55 - .35 * sin(TAU * 2 * (u - .16)), 0, .20 * a).turn('jaw', -.55 - .15 * d); feet(p, {S: (0, f[S][1], f[S][0], f[S][2]) for S in 'RL'}); arm(p, 'R', .02, .62 + .10 * d, .50 + .08 * k, 1.8, .35, .2); arm(p, 'L', .02, .62 - .10 * d, .50 - .08 * k, 1.8, .35, .2); return p
    R.clip('run', .39, run, True, G)
    def notice(t, u):  # the head goes round on the spring without him, comes up, up, and laughs
        p = Pose(R); a = ease(t / .16); b_ = ease((t - .22) / .14); q = ring(t, .34, 5, 5); la = sin(t * 52) * .06 * b_; p.move('hips', 0, -.04 * a).turn('chest', -.05 * a + .10 * b_, la); neck(p, -.08 * a + .36 * b_ + .16 * q, .2 * b_, 0, .3 * a * (1 - b_) + .3 * q); p.turn('head', -.10 * a + .25 * b_ + la, 0, .55 * a * (1 - b_) + .4 * q).turn('jaw', -.85 * b_ + la * 2); feet(p, ST); arm(p, 'R', .22 * b_, .55 * b_, .05 * b_, 2.4 * b_, .7 * b_, .3 * b_); arm(p, 'L', .22 * b_, .55 * b_, .05 * b_, 2.4 * b_, .7 * b_, .3 * b_); return p
    R.clip('notice', .75, notice)
    def gloat(t, u):  # hands on your shoulders; the head darts in, bites, springs back. And in again
        p = Pose(R); w = ease(t / .12) * (1 - ease((t - 1.75) / .4)); s = (t * 1.9) % 1; dart = bump(s, .10, .22, .62) * w; q = ring(s, .5, 5, 7) * w; p.move('hips', 0, -.05 * w).turn('hips', -.10 * w).turn('chest', -.08 * w); neck(p, (.05 + .24 * dart) + .10 * q, -.4 * w - 1.35 * dart, 0, .5 * q); p.turn('head', .30 * w + .75 * dart, 0, .5 * sin(t * 7) * w).turn('jaw', (-.75 + .65 * bump(s, .16, .24, .40)) * w); feet(p, {'R': (0, 0, .10 * w, 0), 'L': (0, 0, -.10 * w, 0)}); arm(p, 'R', -.12 * w, .56 * w, .56 * w, 1.3 * w, 0, -.3 * w); arm(p, 'L', -.12 * w, .56 * w, .56 * w, 1.3 * w, 0, -.3 * w); return p
    R.clip('gloat', 2.2, gloat)
    def windup(t, u):  # pushes his own head down into the ruff, and holds it there
        p = Pose(R); a = ease(t / .4); q = sin(t * 60) * .02 * a; p.move('hips', 0, -.14 * a).turn('chest', -.08 * a); neck(p, -.17 * a + q); p.turn('head', .10 * a, q * 4, q * 4).turn('jaw', -.15 * a); feet(p, {'R': (.08 * a, 0, 0, 0), 'L': (.08 * a, 0, 0, 0)}); arm(p, 'R', -.22 * a, 1.05 * a, .10 * a, 1.4 * a, 0, -.3); arm(p, 'L', -.22 * a, 1.05 * a, .10 * a, 1.4 * a, 0, -.3); return p
    R.clip('windup', .65, windup)
    def dazed(t, u):  # sat down with his legs out; the head hangs off its spring by his hip, bobbing, still grinning
        p = Pose(R); a = sin(TAU * u * 2); p.move('hips', 0, -.80, .08).turn('hips', .06).turn('torso', -.12).turn('chest', -.10, 0, .10); neck(p, .22 + .03 * a, -.5, 0, -2.1 + .10 * a); p.turn('head', .1, .3 * sin(TAU * u), -.35 + .16 * a).turn('jaw', -.4)
        for S in 'RL': p.reach(f'leg{S}', f'shin{S}', f'foot{S}', (sg[S] * .26, .10, -.72), (sg[S] * .3, 1, 0), R=euler((1.2, -sg[S] * .35, 0))); arm(p, S, .10, -.66, .02, .8, .3, -.2)
        return p
    R.clip('dazed', 2.6, dazed, True)
    def lurk(t, u):  # the face goes up one side of the door and comes down the other
        p = Pose(R); a, k = sin(TAU * u), cos(TAU * u); p.turn('hips', 0, 0, .04 * a).turn('chest', -.04, 0, -.05 * a); neck(p, .10 + .12 * k, -.30, 0, .75 * a); p.turn('head', .30, -.25 * a, -.30 * a + .3 * k).turn('jaw', -.20 - .12 * max(0, k)); feet(p, {'R': (0, 0, -.06, 0), 'L': (0, 0, -.10, 0)}); tp = max(0, sin(TAU * u * 5)); arm(p, 'R', -.04, .62, .38, 2.4, .1, -.4 * tp); arm(p, 'L', -.04, .50, .38, 2.4, .1, -.1); return p
    R.clip('lurk', 3.6, lurk, True)
    def caged(t, u):
        p = Pose(R); a = sin(TAU * u * 2); b_ = cos(TAU * u * 3); p.move('hips', .04 * a, -.05 + .04 * b_).turn('chest', 0, .3 * a); neck(p, .05 + .20 * b_, .7 * b_, 0, 1.0 * a); p.turn('head', -.2 * b_, .5 * a, .6 * b_).turn('jaw', -.7); feet(p, ST); arm(p, 'R', .06, .60 + .16 * a, .26, 2.3, .3, -.4); arm(p, 'L', .06, .60 - .16 * a, .26, 2.3, .3, -.4); return p
    R.clip('caged', 1.3, caged, True)
    def scare(t, u):
        p = Pose(R); a = ease(t / .10); q = sin(t * 46) * .10 * math.exp(-t * 3) * a; p.turn('chest', -.05 * a); neck(p, .12 * a + q, -.75 * a, 0, q); p.turn('head', .75 * a, 0, -.30 * a + q * 2).turn('jaw', -.95 * a); feet(p, ST); arm(p, 'R', .28 * a, .95 * a, .20 * a, 2.7 * a, .4 * a, .3); arm(p, 'L', .28 * a, .95 * a, .20 * a, 2.7 * a, .4 * a, .3); return p
    R.clip('scare', .6, scare)
    def loom(t, u):  # nothing moves but the neck, which gets longer
        p = Pose(R); a = ease(u); p.turn('chest', .02); neck(p, .42 * a, -.25 * a, 0, .25 * a); p.turn('head', .22 * a, 0, -.62 * a).turn('jaw', -.25 * a); feet(p, ST); arm(p, 'R', -.10, .27, .24, .8, 0, -.4, .6); arm(p, 'L', -.12, .26, .24, .8, 0, -.4, .6); return p
    R.clip('loom', 4.0, loom)
    def emerge(t, u):  # crushed small behind the locker door, then all of it at once
        p = Pose(R); a = ease(t / .16); q = ring(t, .13, 4.2, 5); c_ = 1 - a; p.move('hips', 0, -.52 * c_ + .08 * q, .10 * c_).turn('torso', -.45 * c_).turn('chest', -.45 * c_ + .25 * a + .12 * q); neck(p, -.18 * c_ + .42 * a + .30 * q, -.5 * c_ + .35 * q, 0, .4 * q); p.turn('head', .3 * a - .3 * q, 0, .5 * q).turn('jaw', -.90 * a); feet(p, {'R': (-.04 * c_, .10 * max(0, q), 0, 0), 'L': (-.04 * c_, .10 * max(0, q), 0, 0)})
        for S in 'RL': arm(p, S, -.14 * c_ + .30 * a, .15 * c_ + .85 * a + .10 * q, .10, .8 * c_ + 2.8 * a, .6 * a, .3 * a)
        return p
    R.clip('emerge', .55, emerge)
