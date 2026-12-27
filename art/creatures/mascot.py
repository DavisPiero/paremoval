"""Uncle Barnaby. The bear from a children's restaurant, after David's pictures: one tan suit, a long face on a heavy jaw,
small tired human eyes, and a calm grin of somebody's own big teeth. Outline: discs for ears either side of a hat far too small.
There is still somebody in there, and now and then an arm comes out.
"""
from clay import *
from motion import *
import random
FUR, FACE_, DARK, RUFF, PINK, IRON, CLAW, TOOTH, LINEN, TIE, DEAD, LIP = 0x8a6442, 0x9c7a56, 0x1c1411, 0x5a3c26, 0x8a4c40, 0x4a4640, 0x100d0c, 0xb0a47e, 0xa09a88, 0x6a1c1a, 0x747a64, 0x2a1510

def make():
    c = Clay('mascot', 0.0068); c.tris = 17000; b = c.bone
    b('hips', None, (0, .92, .01)); b('torso', 'hips', (0, 1.05, .01)); b('chest', 'torso', (0, 1.34, .01)); b('head', 'chest', (0, 1.66, .0)); b('jaw', 'head', (0, 1.81, -.03)); b('guest', 'head', (0, 1.765, -.36)); b('guestF', 'guest', (0, 1.755, -.56)); b('guestH', 'guestF', (.02, 1.555, -.62))
    b('hat', 'head', (.012, 2.11, .0), spring=[90, 7, .5])
    for s, S in ((1, 'R'), (-1, 'L')):
        b(f'ear{S}', 'head', (s * .115, 2.09, .01), spring=[120, 6, .7]); b(f'arm{S}', 'chest', (s * .25, 1.47, .01)); b(f'fore{S}', f'arm{S}', (s * .40, 1.08, .03)); b(f'hand{S}', f'fore{S}', (s * .47, .68, -.02)); b(f'grip{S}', f'hand{S}', (s * .475, .54, -.05))
        b(f'leg{S}', 'hips', (s * .13, .90, .01)); b(f'shin{S}', f'leg{S}', (s * .18, .49, -.02)); b(f'foot{S}', f'shin{S}', (s * .20, .10, .04))
    c.style(col=FUR, stuff='plush', wet=.05, k=.045, rough=1.1)
    # The suit. The top half hangs over the bottom half like a jumper, soft and round and stained.
    c.tube([(0, .87, .01), (0, .98, .0)], [(.215, .175), (.225, .185)], 'hips', k=.03)
    c.tube([(0, .945, .0), (0, 1.01, -.01), (0, 1.16, -.03), (0, 1.34, .0), (0, 1.49, .01), (0, 1.58, .0)], [(.245, .205), (.268, .235), (.268, .250), (.245, .205), (.205, .155), (.12, .115)], ['hips', 'torso', 'torso', 'chest', 'chest', 'chest'], k=.012)
    c.tube([(-.235, 1.005, -.01), (-.12, .985, -.205), (0, .980, -.235), (.12, .985, -.205), (.235, 1.005, -.01), (.12, 1.0, .19), (0, 1.0, .215), (-.12, 1.0, .19), (-.235, 1.005, -.01)], [(.022, .022)] * 9, 'torso', side=(0, 1, 0), k=.02)
    F = lambda y: -(.158 + .118 * math.exp(-((y - 1.14) / .22) ** 2))
    for i, y in enumerate((1.36, 1.235, 1.11)): c.lathe([(.002, .014), (.024, .012), (.029, .003), (.026, -.014)], (0, y, F(y) - .004), (0, (.25, .05, -.12)[i], -1), 'chest' if y > 1.3 else 'torso', 0x14100e, n=12, wet=.8)
    c.stroke([(0, y, F(y)) for y in np.linspace(1.0, 1.45, 10)], .006, -.007, 0x3a2416)
    rnd = random.Random(6)
    for i in range(120):  # the ruff: matted, dark, all the way round
        a = rnd.uniform(0, TAU); r = rnd.uniform(.125, .175); y = 1.585 - (r - .12) * .9; p = A((sin(a) * r * 1.05, y, -.005 + cos(a) * r * .95)); d = unit((sin(a), rnd.uniform(-.55, .25), cos(a))); L = rnd.uniform(.05, .10); w = rnd.uniform(.013, .022); c.spike([p - d * .03, p + d * L * .5, p + d * L + A((0, -L * .45, 0))], [w, w, .002], 'chest', (RUFF, 0x3a2416), n=3, flat=.5, side=(cos(a), rnd.uniform(-.5, .5), -sin(a)))
    c.tube([(sin(a) * .135, 1.565, cos(a) * .125) for a in np.linspace(0, TAU, 13)], .045, 'chest', col=RUFF, stuff='fur', side=(0, 1, 0), sub=2, k=.03)
    for s in (1, -1): c.sheet([[(s * .015, 1.612, -.176), (s * .075, 1.622, -.178), (s * .130, 1.640, -.135), (s * .165, 1.650, -.05)], [(s * .055, 1.585, -.215), (s * .120, 1.640, -.215), (s * .200, 1.705, -.155), (s * .205, 1.690, -.05)]], 'chest', LINEN, thick=.009, wet=.1)   # a collar with points to his jaw
    bow(c); both(lambda s, S: side(c, s, S)); head(c)
    c.paintif(lambda q: np.clip(fbm(q, 4) * 2.4 - .5, 0, 1) * (q[:, 1] < 1.6), 0x3e2a1a, .6); c.paint((0, .05, .0), (.5, .22, .5), 0x3a2a1c, .6, .9); c.paint((.03, 1.42, -.17), (.09, .16, .10), 0x4a1a12, .55, .8, .8, .4)
    c.how = dict(tall=2.35, wide=1.05, nose=.30, mass=1.1, turn=10, look=.9, quick=7, feet=['footR', 'footL'], legs=[[f'leg{S}', f'shin{S}', f'foot{S}'] for S in 'RL'], gaze=[['head', 1]], door=dict(drop=.10, torso=-.10, chest=-.08, head=.16, tilt=.30, turn=.30, low=.5, more=[['earR', 0, 0, -.6], ['earL', 0, 0, .6]]))
    return c

def bow(c):
    y, z = 1.475, -.205
    for s in (1, -1):
        g = lambda u, v: A((s * (.016 + u * .150), y + v * (.026 + .056 * u ** .8) - .012 * u, z - .030 - .022 * sin(u * PI) + .045 * u * u - .012 * (1 - v * v))); c.sheet([[g(u, v) for v in (-1, -.4, .1, .5, 1)] for u in (0, .3, .6, .85, 1)], 'chest', TIE, thick=.016, wet=.08)
        for v in (-.55, .05, .6): c.spike([g(u, v) + A((0, 0, -.0095)) for u in (.02, .35, .7, .99)], [.0032] * 4, 'chest', 0x16100f if v else 0x8a8064, n=4)   # plaid
        for u in (.35, .7): c.spike([g(u, v) + A((0, 0, -.0095)) for v in (-.95, 0, .95)], [.0032] * 3, 'chest', 0x16100f, n=4)
    c.ball((0, y, z - .040), (.025, .032, .022), 'chest', TIE, wet=.08, n=10)

def side(c, s, S):
    arm, fore, hand, leg, shin, ft = (f'{n}{S}' for n in ('arm', 'fore', 'hand', 'leg', 'shin', 'foot')); at = c.at; a, e, w = at(arm), at(fore), at(hand); c.style(col=FUR, stuff='plush', wet=.05, k=.04, rough=1.1)
    c.tube([a - A((s * .10, -.01, 0)), a, lerp(a, e, .5), e], [(.10, .11), (.105, .115), (.088, .098), (.080, .086)], ['chest', arm, arm, fore]); c.tube([e, lerp(e, w, .3), lerp(e, w, .58), lerp(e, w, .72)], [(.082, .088), (.086, .090), (.092, .094), (.070, .072)], fore, k=.03)   # the sleeve is stuffed; it stops before the wrist
    for t in (.12, .26, .40): c.stroke([lerp(e, w, t) + A((sin(q) * .09, .02 * sin(q * 2), cos(q) * .095)) for q in np.linspace(0, TAU, 12)], .012, -.010)
    c.tube([lerp(e, w, .60), lerp(e, w, .86), w], [(.026, .027), (.025, .026), (.040, .034)], [fore, fore, hand], col=IRON, stuff='metal', wet=.5, k=.004); c.tube([lerp(e, w, .90), w], [(.046, .040), (.056, .046)], hand, k=.01)
    c.hand(w, (s * .04, -1, -.20), (-s * .5, -.1, .9), S, long=.185, wide=.062, r=.0205, n=4, claw=.050, col=FUR, nail=CLAW, stuff='plush', curl=.34, spread=.20, knuckle=1.22); c.zone(at(f'grip{S}'), .19, .6)
    h, k, f = at(leg), at(shin), at(ft); c.tube([h, lerp(h, k, .45), k], [(.125, .150), (.112, .128), (.084, .092)], ['hips', leg, shin]); c.tube([k, lerp(k, f, .35), lerp(k, f, .8), f + A((0, .01, 0))], [(.086, .094), (.090, .100), (.070, .076), (.074, .080)], [shin, shin, shin, ft], k=.03)
    c.tube([f + A((0, -.012, .06)), f + A((s * .005, -.012, -.05)), f + A((s * .02, -.022, -.16)), f + A((s * .03, -.038, -.225))], [(.070, .068), (.090, .076), (.112, .064), (.090, .046)], ft, k=.03)
    for i in range(4): x = f[0] + s * .03 + (i - 1.5) * .052; z = -.190 + abs(i - 1.6) * .016; c.egg((x, .050, z), (.030, .036, .044), ft, k=.010); c.spike([(x, .056, z - .030), (x, .054, z - .072), (x, .018, z - .096)], [.013, .011, .001], ft, CLAW, n=5, wet=.6)

def head(c):
    H, J = 'head', 'jaw'; c.style(col=FACE_, stuff='old', wet=.12, k=.035, rough=.55)
    # Long, narrow at the brow and heavy at the jaw. Fur behind; in front a face, smooth, with a person's creases in it.
    c.tube([(0, 1.62, .02), (0, 1.72, .005), (0, 1.86, .0), (0, 1.99, .005), (0, 2.085, .01)], [(.115, .115), (.145, .135), (.150, .148), (.138, .142), (.092, .10)], H, col=[RUFF, FUR, FUR, FUR, FUR], stuff='plush', rough=1.1)
    c.tube([(0, 1.86, -.10), (0, 1.97, -.095), (0, 2.055, -.065)], [(.128, .058), (.118, .058), (.085, .055)], H, k=.03)
    c.tube([(0, 1.985, -.130), (0, 1.930, -.190), (0, 1.900, -.225)], [(.034, .030), (.046, .036), (.056, .030)], H, k=.03); c.slab((0, 1.918, -.246), (.041, .017, .024), H, round=.014, col=DARK, stuff='shell', wet=.75, k=.010)
    def f(s, S):
        c.egg((s * .050, 1.868, -.198), (.064, .046, .068), H, k=.022); c.egg((s * .108, 1.888, -.118), (.042, .046, .046), H, k=.03)   # muzzle in two halves; cheeks pushed up by the smile
        c.cut('egg', (s * .049, 1.990, -.158), (.036, .033, .030), H, k=.012, col=0x241410, stuff='wet', wet=.4); c.eye((s * .049, 1.988, -.130), .0295, H, 0xb4ae9c); x = s * .049 + .007
        c.eye((x, 1.987, -.1525), (.0135, .0135, .0085), H, 0x5c7078); c.eye((x, 1.987, -.1585), (.0068, .0068, .0040), H, 0x040404); c.glint((x + .004, 1.9925, -.1618), .0022)
        c.tube([(s * .016, 1.998, -.150), (s * .050, 2.014, -.160), (s * .086, 1.996, -.136)], [(.010, .012), (.013, .015), (.010, .012)], H, side=(0, 1, 0), k=.008); c.tube([(s * .018, 1.972, -.150), (s * .050, 1.962, -.157), (s * .084, 1.976, -.135)], [(.007, .009), (.009, .010), (.007, .009)], H, side=(0, 1, 0), k=.008)   # heavy lids, both of them
        c.tube([(s * .020, 2.040, -.142), (s * .055, 2.052, -.140), (s * .096, 2.036, -.112)], [(.010, .008), (.014, .010), (.008, .008)], H, col=DARK, stuff='plush', side=(0, 1, 0), k=.006)
        for i in range(3): c.stroke([(s * .098, 1.985 - i * .010, -.125), (s * (.128 + i * .003), 1.995 - i * .020, -.085)], .0045, -.006)   # laughter lines
        c.stroke([(s * .044, 1.925, -.212), (s * .092, 1.912, -.178), (s * .132, 1.868, -.120), (s * .142, 1.815, -.075)], .008, -.012); c.stroke([(s * .012, 2.075, -.115), (s * .050, 2.085, -.100)], .005, -.005)
        c.tube([(s * .095, 2.070, .01), (s * .130, 2.115, .01), (s * .165, 2.150, .01)], [.030, .021, .026], f'ear{S}', col=FUR, stuff='plush', k=.02); c.egg((s * .220, 2.215, .012), (.088, .090, .034), f'ear{S}', rot=(0, 0, -s * .4), col=FUR, stuff='plush', k=.012); c.cut('egg', (s * .221, 2.215, -.030), (.062, .064, .024), f'ear{S}', rot=(0, 0, -s * .4), k=.010, col=PINK, stuff='old')
        c.tube([(s * .138, 1.815, -.035), (s * .138, 1.735, -.080), (s * .112, 1.682, -.150), (s * .040, 1.662, -.188)], [(.022, .040), (.024, .042), (.034, .036), (.040, .034)], J, k=.022)
    both(f); c.tube([(-.05, 1.662, -.186), (0, 1.660, -.194), (.05, 1.662, -.186)], [(.034, .032)] * 3, J, side=(0, 1, 0), k=.02); c.tube([(0, 1.655, -.02), (0, 1.650, -.13)], [(.11, .030), (.095, .030)], J, k=.03)
    c.stroke([(0, 1.875, -.262), (0, 1.838, -.262)], .005, -.008, 0x3a2016)
    # The grin: it goes on round the corner, and it never closes over the teeth.
    G = lambda r, y0, up, z0, d: (lambda u: (r * sin((u - .5) * PI * .96), y0 + up * (abs(u - .5) * 2) ** 2.4, z0 + d * (abs(u - .5) * 2) ** 2.3))
    c.cut('tube', [G(.138, 1.772, .062, -.200, .130)(u) for u in np.linspace(0, 1, 11)], [(.012, .03)] + [(.036, .042)] * 9 + [(.012, .03)], H, side=(0, 1, 0), sub=2, k=.008, col=0x1a0605, stuff='gore', wet=.7); c.cut('tube', [(0, 1.775, .03), (0, 1.768, -.10), (0, 1.768, -.19)], [(.095, .040), (.105, .036), (.090, .034)], H, k=.010, col=0x1a0605, stuff='gore', wet=.7)
    c.tube([G(.142, 1.812, .054, -.216, .136)(u) for u in np.linspace(0, 1, 11)], [(.0065, .008)] * 11, H, col=LIP, stuff='wet', wet=.7, side=(0, 1, 0), sub=2, k=.005); c.tube([G(.134, 1.724, .072, -.196, .130)(u) for u in np.linspace(0, 1, 11)], [(.0065, .008)] * 11, J, col=LIP, stuff='wet', wet=.7, side=(0, 1, 0), sub=2, k=.005)
    c.tube([G(.124, 1.806, .054, -.192, .122)(u) for u in np.linspace(0, 1, 11)], [(.010, .010)] * 11, H, col=0x5a2822, stuff='wet', wet=.9, side=(0, 1, 0), sub=2, k=.004); c.tube([G(.118, 1.730, .070, -.176, .118)(u) for u in np.linspace(0, 1, 11)], [(.010, .010)] * 11, J, col=0x5a2822, stuff='wet', wet=.9, side=(0, 1, 0), sub=2, k=.004)
    def teeth(n, C, down, long, wide, bone):   # flat, square, close together, the two in front the biggest
        for i in range(n):
            u = (i + .5) / n; p = A(C(u)); T = unit(A(C(min(1, u + .02))) - A(C(max(0, u - .02)))); k = abs(u - .5) * 2; L = long * (1 - .30 * k) * (1 - .10 * jag(i, long * 90)); w = wide * (1.12 - .42 * k); D = A((0, down, 0)) + T * (jag(i, 7) - .5) * .06; N = unit(np.cross(T, D)); N = N if N[2] < 0 else -N
            q = [p - D * .012 + T * a * w + N * b_ for b_ in (.006, -.004) for a in (-.46, .46)] + [p + D * L * .85 + T * a * w + N * b_ for b_ in (.007, -.004) for a in (-.49, .49)] + [p + D * L + T * a * w + N * b_ for b_ in (.003, -.003) for a in (-.40, .40)]
            f_ = [(0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5), (4, 5, 9, 8), (6, 10, 11, 7), (4, 8, 10, 6), (5, 7, 11, 9), (8, 9, 11, 10)]; c.add(q, f_, bone, TOOTH if jag(i, 3) > .18 else 0x8c7a4c, .65)
    teeth(12, G(.127, 1.800, .056, -.204, .128), -1, .050, .034, H); teeth(12, G(.121, 1.738, .070, -.188, .122), 1, .032, .032, J)
    # The one inside, drawn back out of sight until he opens up: an arm, grey, with a prize ticket.
    c.style(col=DEAD, stuff='old', wet=.4, k=.010, rough=.7); c.tube([(0, 1.765, -.36), (0, 1.772, -.48), (.0, 1.752, -.585), (.012, 1.65, -.63), (.02, 1.575, -.620)], [(.026, .028), (.028, .030), (.024, .026), (.023, .024), (.021, .017)], ['guest', 'guest', 'guestF', 'guestF', 'guestH'])
    c.hand((.02, 1.580, -.620), (.05, -1, .02), (0, 0, 1), 'R', long=.082, wide=.026, r=.0072, claw=.008, col=DEAD, nail=0x4a4638, curl=.45, spread=.12, knuckle=1.35, bones=('guestH', 'guestH')); c.sheet([[(.002, 1.465, -.614), (.042, 1.460, -.616)], [(-.002, 1.405, -.620), (.040, 1.398, -.628)]], 'guestH', 0xa06a3a, thick=.004)
    ax = (.10, 1, -.06); c.lathe([(.001, .010), (.092, .008), (.095, .002), (.091, -.004), (.050, .008), (.046, .05), (.055, .150), (.051, .155), (.001, .152)], (.012, 2.118, -.012), ax, 'hat', 0x14110f, n=18, wet=.35); c.lathe([(.0500, .012), (.0495, .034)], (.012, 2.118, -.012), ax, 'hat', TIE, n=18)
    c.zone((0, 1.86, -.16), .22, 1); c.paint((0, 1.70, -.20), (.10, .04, .05), 0x4a1c14, .55, .7, .7, .5); c.paintif(lambda q: np.clip(fbm(q, 9) * 1.8 - .35, 0, 1) * (q[:, 1] > 1.6) * (q[:, 2] > -.34), 0x5a3a26, .45)

def move(R):
    at = {k: np.array(v) for k, v in R.at.items()}; FOOT = {S: at[f'foot{S}'] for S in 'RL'}; sg = {'R': 1, 'L': -1}; HAND = {S: np.array([sg[S] * .47, .72, -.03]) for S in 'RL'}
    def feet(p, off):
        for S in 'RL': x, y, f, r = off[S]; p.reach(f'leg{S}', f'shin{S}', f'foot{S}', FOOT[S] + (sg[S] * x, y, -f), (sg[S] * .35, 0, -1), R=euler((r, -sg[S] * .18, 0)))
    ST = {'R': (0, 0, 0, 0), 'L': (0, 0, 0, 0)}
    def servo(v, n=1): i = math.floor(v * n); f = v * n - i; g = 1 - math.exp(-f * 9) * cos(f * 22); return (i + g) / n   # goes, overshoots, rattles, holds
    def arm(p, S, x=0, y=0, f=0, r=0, z=0, g=0, tw=0): p.reach(f'arm{S}', f'fore{S}', f'hand{S}', HAND[S] + (sg[S] * x, y, -f), (sg[S], -.35, .55), R=euler((r, sg[S] * tw, sg[S] * z))); p.turn(f'grip{S}', g)
    def guest(p, out=0, wag=0): p.move('guest', 0, -.01, .30 + .17 * (1 - out)).turn('guestF', -.12 * (1 - out), wag * .4).turn('guestH', .8 * (1 - out) + .2 * wag, 0, .5 * wag)   # drawn in: folded up behind the teeth
    def idle(t, u):  # between shows. A tick in the neck; the motor in one hand opens and shuts; behind the teeth something shifts
        p = Pose(R); K = [0, .30, .30, -.38, -.1, 0]; q = u * 6; i = int(q) % 6; g = K[i - 1] + (K[i] - K[i - 1]) * servo(q % 1); a = sin(TAU * u); o = bump(u, .55, .68, .88); p.move('hips', .03 * a, -.02).turn('hips', 0, 0, .025 * a).turn('torso', 0, .05 * a, 0).turn('chest', .012 * sin(TAU * u * 4), g * .15).turn('head', .05 * (i % 2), g, .10 * (1 if i in (2, 3) else 0)).turn('jaw', -.02 - .30 * o); feet(p, ST); arm(p, 'R', 0, 0, .03, 0, 0, -.2 - .5 * servo((q % 1)) * (i % 2)); arm(p, 'L', 0, 0, -.02, 0, 0, -.1); guest(p, .62 * o, sin(t * 9) * o); return p
    R.clip('idle', 7.0, idle, True)
    W = .92
    def walk(t, u):  # no knees to speak of: he rocks from foot to foot like a wardrobe being walked across a room
        p = Pose(R); f = {S: foot(u + (0 if S == 'R' else .5), .62, W, .10, .25) for S in 'RL'}; a, k = sin(TAU * (u + .06)), cos(TAU * u); sn = ring((u * 2) % 1 * .5, 0, 5, 9); p.move('hips', -.075 * a, -.02 + .02 * cos(TAU * 2 * u)).turn('hips', 0, .20 * k, .11 * a).turn('torso', .02 * sn, -.10 * k, -.05 * a).turn('chest', .03 * sn, -.20 * k, -.03 * a).turn('head', .05 * sn, .08 * k, -.13 * a + .05 * sn).turn('jaw', -.03 - .10 * abs(sn)); feet(p, {S: (.02, f[S][1], f[S][0], f[S][2]) for S in 'RL'})
        for S in 'RL': arm(p, S, .03, .02, -f[S][0] * .55, -f[S][0] * .5, 0, -.25)
        guest(p); return p
    R.clip('walk', 1.0, walk, True, W)
    G = 2.5
    def run(t, u):  # and then, when no one is looking, he can run. Arms out to hug
        p = Pose(R); f = {S: foot(u + (0 if S == 'R' else .5), .32, G, .24, .9) for S in 'RL'}; a, k = sin(TAU * u), cos(TAU * u); d = sin(TAU * 2 * (u - .02)); p.move('hips', -.04 * a, -.07 - .05 * d).turn('hips', -.20, .22 * k, .07 * a).turn('torso', -.10, -.14 * k).turn('chest', -.08 + .04 * d, -.18 * k, -.06 * a).turn('head', .30 + .04 * d, .08 * k, .12 * a).turn('jaw', -.45 - .12 * d); feet(p, {S: (-.03, f[S][1], f[S][0], f[S][2]) for S in 'RL'}); arm(p, 'R', -.04, .52 + .06 * d, .52 + .06 * k, 1.45, .2, .2, 0); arm(p, 'L', -.04, .56 - .06 * d, .50 - .06 * k, 1.45, .2, .2, 0); guest(p, .85, a); return p
    R.clip('run', .40, run, True, G)
    def notice(t, u):  # the head snaps round first. Then the jaw drops on its hinge
        p = Pose(R); a = servo(min(.999, t / .16)) if t < .16 else 1; b_ = ease((t - .16) / .12); q = ring(t, .16, 7, 9) * .14; p.move('hips', 0, -.03 * b_).turn('chest', .05 * b_, q).turn('head', .05 * a, q, .32 * a + q).turn('jaw', -.70 * b_ + q); feet(p, ST); arm(p, 'R', .10 * b_, .50 * b_, .42 * b_, 1.5 * b_, .3 * b_, .2); arm(p, 'L', .10 * b_, .44 * b_, .42 * b_, 1.5 * b_, .3 * b_, .2); guest(p, b_, q * 3); return p
    R.clip('notice', .5, notice)
    def gloat(t, u):  # the hug. It goes on for too long
        p = Pose(R); w = ease(t / .14) * (1 - ease((t - 1.75) / .4)); sq = w * (.5 + .5 * sin(t * 8.5)); p.move('hips', .05 * sin(t * 4.2) * w, -.05 * w).turn('hips', -.10 * w, 0, .07 * sin(t * 4.2) * w).turn('torso', -.10 * w).turn('chest', -.12 * w - .05 * sq).turn('head', -.12 * w, .2 * sin(t * 4.2) * w, .25 * w).turn('jaw', -.40 * w - .35 * sq); feet(p, ST); arm(p, 'R', (-.36 - .05 * sq) * w, .40 * w, (.62 - .10 * sq) * w, 1.3 * w, .5 * w, -.4 * w, .9 * w); arm(p, 'L', (-.36 - .05 * sq) * w, .30 * w, (.60 - .10 * sq) * w, 1.3 * w, .5 * w, -.4 * w, .9 * w); guest(p, w, sin(t * 15)); return p
    R.clip('gloat', 2.2, gloat)
    def windup(t, u):
        p = Pose(R); a = servo(min(.999, t / .5)); q = sin(t * 50) * .02; p.move('hips', 0, -.10 * a, .05 * a).turn('torso', .08 * a, q).turn('head', -.05 * a, q * 3, -.25 * a).turn('jaw', -.3 * a); feet(p, ST); arm(p, 'R', .20 * a, .35 * a, .1 * a, 1.0 * a, .6 * a); arm(p, 'L', .20 * a, .35 * a, .1 * a, 1.0 * a, .6 * a); guest(p, .3 * a); return p
    R.clip('windup', .65, windup)
    def dazed(t, u):  # power cut: sat on the floor like something won at a fair. Only the one inside is moving
        p = Pose(R); a = sin(TAU * u); j_ = max(0, sin(TAU * u * 3)) ** 8; p.move('hips', 0, -.70, .10).turn('hips', .10).turn('torso', -.12).turn('chest', -.14 + .04 * j_).turn('head', -.32 + .06 * j_, .2 * j_, .30).turn('jaw', -.55 - .08 * a)
        for S in 'RL': p.reach(f'leg{S}', f'shin{S}', f'foot{S}', (sg[S] * .28, .12, -.58), (sg[S] * .4, 1, 0), R=euler((1.15, -sg[S] * .3, 0))); arm(p, S, .02, -.56, .10, .6, .2, -.3)
        guest(p, .75 + .25 * a, sin(TAU * u * 4)); return p
    R.clip('dazed', 3.0, dazed, True)
    def lurk(t, u):  # knocks, waits with his ear to it, waves at the slats
        p = Pose(R); a = sin(TAU * u); kn = max(0, sin(TAU * u * 6)) * (u < .5); w = sin(TAU * u * 5) * (u >= .5); p.turn('hips', .02).turn('chest', -.05, .06 * a).turn('head', -.05, .12 * a, .28 * a).turn('jaw', -.04 - .3 * max(0, -a)); feet(p, {'R': (0, 0, -.05, 0), 'L': (0, 0, -.12, 0)}); arm(p, 'R', -.18, .72, .40 + .05 * kn, 2.2, 0, -.9 * (u < .5), .0); p.turn('foreR', 0, 0, .15 * w); arm(p, 'L', .0, .50, .42, 1.9, 0, .1); guest(p, .4 * max(0, a), w); return p
    R.clip('lurk', 4.0, lurk, True)
    def caged(t, u):
        p = Pose(R); s = [1, -1, -1, 1, 1, -1, 1, -1][int(u * 8) % 8]; g = servo(u * 8 % 1); v = s * (2 * g - 1); p.move('hips', .04 * v, -.03).turn('hips', 0, .12 * v).turn('chest', 0, .22 * v, .06 * v).turn('head', .1, .6 * v, .35 * v).turn('jaw', -.45 - .2 * v); feet(p, ST); arm(p, 'R', .05, .62 + .10 * v, .34, 1.6, .3, -.4); arm(p, 'L', .05, .62 - .10 * v, .34, 1.6, .3, -.4); guest(p, 1, sin(TAU * u * 6)); return p
    R.clip('caged', 1.6, caged, True)
    def scare(t, u):
        p = Pose(R); a = ease(t / .11); q = sin(t * 58) * .03 * a; p.turn('hips', -.08 * a).turn('chest', -.08 * a, q).turn('head', .10 * a, q * 2, .30 * a + q).turn('jaw', -.95 * a); feet(p, ST); arm(p, 'R', .12 * a, .80 * a, .34 * a, 1.8 * a, .4 * a, .3); arm(p, 'L', .12 * a, .80 * a, .34 * a, 1.8 * a, .4 * a, .3); guest(p, a, q * 8); return p
    R.clip('scare', .6, scare)
    def wave(t, u):  # how you find him: greeting the children, one hand up, head on one side. The last frame is the pose he holds
        p = Pose(R); a = ease(u * 3); p.move('hips', .03 * a, -.01).turn('hips', 0, 0, .04 * a).turn('chest', 0, -.08 * a, -.05 * a).turn('head', .02, .05, .20 * a).turn('jaw', -.02 * a); feet(p, {'R': (0, 0, .03, 0), 'L': (.02, 0, -.03, 0)}); arm(p, 'R', .22 * a, .92 * a, .10 * a, 2.9 * a, .15 * a, .1); p.turn('foreR', 0, 0, .12 * sin(t * 9) * a * (1 - u)); arm(p, 'L', -.16 * a, .28 * a, .30 * a, .9 * a, 0, -.5 * a, .6 * a); guest(p); return p
    R.clip('wave', 2.0, wave)
    def loom(t, u):  # how you find him the next time: nearer, both arms out, leaning
        p = Pose(R); a = ease(u * 2.5); p.move('hips', 0, -.05 * a, -.04 * a).turn('hips', -.14 * a, .10 * a).turn('torso', -.08 * a).turn('chest', -.08 * a, .10 * a).turn('head', .14 * a, -.10 * a, -.28 * a).turn('jaw', -.50 * a); feet(p, {'R': (0, 0, .24 * a, 0), 'L': (0, .02 * a, -.20 * a, -.35 * a)}); arm(p, 'R', -.08 * a, .60 * a, .56 * a, 1.55 * a, .1 * a, .15); arm(p, 'L', -.02 * a, .40 * a, .46 * a, 1.35 * a, .2 * a, .1); guest(p, .95 * a, .3); return p
    R.clip('loom', 2.5, loom)
