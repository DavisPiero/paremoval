"""The Matron. The old uniform, done properly: starched bell of a skirt, leg-of-mutton sleeves, a waist laced to nothing, and
a head wound in bandage to the height of a hat. Under it her mouth is being held open, by steel, for an inspection that never came.
"""
from clay import *
from motion import *
RED, APRON, BLOOD, GAUZE, SKIN, STEEL, BOOT, GUM, NEEDLE = 0x4a1518, 0x8a8370, 0x2e0a08, 0x857858, 0x84796c, 0x6e7072, 0x14100f, 0x5a2022, 0x8a8c8c

def make():
    c = Clay('matron', 0.0060); c.tris = 15000; b = c.bone
    b('hips', None, (0, 1.08, .03)); b('torso', 'hips', (0, 1.19, .03)); b('chest', 'torso', (0, 1.40, .025)); b('neck', 'chest', (0, 1.62, .01)); b('head', 'neck', (0, 1.735, -.02)); b('jaw', 'head', (0, 1.80, -.045))
    for n, x, z in (('skF', 0, -.07), ('skB', 0, .12), ('skR', .09, .03), ('skL', -.09, .03)): b(n, 'hips', (x, 1.12, z), spring=[70, 8, .35])
    for s, S in ((1, 'R'), (-1, 'L')):
        b(f'arm{S}', 'chest', (s * .165, 1.545, .02)); b(f'fore{S}', f'arm{S}', (s * .30, 1.27, .07)); b(f'hand{S}', f'fore{S}', (s * .43, 1.02, -.02)); b(f'grip{S}', f'hand{S}', (s * .44, .92, -.03))
        b(f'leg{S}', 'hips', (s * .09, 1.04, .03)); b(f'shin{S}', f'leg{S}', (s * .095, .58, -.01)); b(f'foot{S}', f'shin{S}', (s * .095, .10, .06))
    c.style(col=RED, stuff='starch', wet=.05, k=.022)
    c.tube([(0, 1.08, .03), (0, 1.17, .03), (0, 1.23, .028), (0, 1.33, .02), (0, 1.45, .015), (0, 1.55, .02), (0, 1.62, .015)], [(.115, .10), (.085, .072), (.082, .068), (.106, .085), (.128, .100), (.125, .078), (.060, .056)], ['hips', 'hips', 'torso', 'torso', 'chest', 'chest', 'neck'], sub=6)
    for i in range(9): y = 1.185 + i * .026; c.spike([(-.024, y, .101 + i * .0012), (0, y + .013, .106 + i * .0012), (.024, y, .101 + i * .0012)], .0028, 'torso' if y > 1.19 else 'hips', 0x1a0c0c, n=4)   # laces, up the back
    c.tube([(0, 1.60, .012), (0, 1.68, .0), (0, 1.77, -.02)], [(.044, .046), (.036, .038), (.044, .046)], ['neck', 'neck', 'head'], col=SKIN, stuff='old', k=.012); c.lathe([(.052, -.028), (.056, -.02), (.052, .030), (.047, .030)], (0, 1.625, .010), (0, 1, -.12), 'neck', APRON, n=18, wet=.05); c.ball((0, 1.625, -.050), (.013, .013, .006), 'neck', STEEL, .7, 8)
    both(lambda s, S: side(c, s, S)); dress(c); head(c); bandage(c)
    c.how = dict(tall=2.1, wide=.8, nose=.22, mass=.8, turn=8, look=1.0, feet=['footR', 'footL'], legs=[[f'leg{S}', f'shin{S}', f'foot{S}'] for S in 'RL'], gaze=[['neck', .3], ['head', .7]], door=dict(drop=.10, torso=-.10, chest=-.14, neck=-.10, head=.30, low=.3))
    return c

def dress(c):
    P = [(.082, 1.205), (.098, 1.165), (.150, 1.11), (.205, 1.02), (.245, .90), (.278, .74), (.305, .56), (.330, .38), (.352, .20), (.366, .065), (.356, .055), (.330, .10), (.26, .40), (.10, .80)]
    mud = lambda v: (max(blot(v, 9) * 3 - .5, (.30 - v[1]) * 3.2 + blot(v, 14)) * .85, BLOOD); weight, _ = c.skirt(P, 1.13, .55, 'hips', RED, about=(0, .03), n=80, pleats=20, deep=.010, squash=(1, 1.04), wave=lambda t, y: .055 * max(0, -sin(t)) ** 3 * max(0, 1 - abs(y - .92) / .5), stain=mud)   # a bustle, behind
    prof = lambda y: float(np.interp(-y, [-p[1] for p in P[:10]], [p[0] for p in P[:10]]))
    rows = []; gore = lambda v: (np.clip(blot(v, 7, 3) * 3.4 - .25 + max(0, .6 - abs(v[1] - .75)) * .5, 0, 1), BLOOD)
    for i in range(16):
        t = i / 15; y = 1.20 - t * .98; w = .55 + .38 * t; rows.append([A((sin(a) * (prof(y) + .022 + .006 * sin(a * 14) * t), y, .03 - cos(a) * 1.04 * (prof(y) + .022 + .006 * sin(a * 14) * t))) for a in np.linspace(-w, w, 21)])
    def tint(v): k, q = gore(v); a, b_ = rgb(APRON), rgb(q); m = (a + (b_ - a) * float(k)) * 255; return int(m[0]) << 16 | int(m[1]) << 8 | int(m[2])
    c.sheet(rows, 'hips', APRON, .05, .007); c.last(weight, tint)
    bib = []
    for i in range(8):
        y = 1.21 + i * .042; row = []
        for a in np.linspace(-.62 - .02 * i, .62 + .02 * i, 11): d = A((sin(a), 0, -cos(a))); o = A((0, y, .02)); r = np.linspace(.03, .2, 70, dtype=np.float32); f = c.field(o + d * r[:, None], c.parts[:1]); k = np.flatnonzero(f > 0); row.append(o + d * (r[k[0]] + .009))
        bib.append(row)
    c.sheet(bib, lambda i, j: 'torso' if i < 4 else 'chest', APRON, .05, .007); h = c.hard[-1]; h['col'] = [tint(v) for v in h['v']]
    for q in (1, -1): c.sheet([[(q * (.060 + .035 * u), 1.50 + u * .098 - .02 * u ** 3, -.082 + u * .06 + e * 0) for u in np.linspace(0, 1, 5)], [(q * (.098 + .035 * u), 1.50 + u * .090 - .02 * u ** 3, -.070 + u * .055) for u in np.linspace(0, 1, 5)]] if (e := 0) == 0 else [], 'chest', APRON, .05, .006)
    z = -.106
    for a, b_ in (((-.022, 1.435), (.022, 1.435)), ((0, 1.413), (0, 1.457))): c.spike([(a[0], a[1], z), (b_[0], b_[1], z)], .0075, 'chest', 0x4a100c, n=4, flat=.5, wet=.3)
    c.belt(1.195, .016, 'torso', 0x1a1210, about=(0, .03), n=26, out=.012, reach=.25, wet=.3); c.ball((0, 1.195, -.062), (.018, .015, .007), 'torso', STEEL, .8, 10)
    c.spike([(.07, 1.19, -.055), (.105, 1.10, -.115), (.115, .99, -.165)], .003, 'hips', STEEL, n=4, wet=.8); c.last(weight); c.spike([(.112, 1.00, -.166), (.118, .90, -.196)], [.005, .004], 'hips', STEEL, n=5, wet=.9); c.last(weight); c.lathe([(.010, -.003), (.014, 0), (.010, .003)], (.120, .885, -.200), (0, .2, 1), 'hips', STEEL, n=8, wet=.9); c.last(weight)   # scissors on a chain

def side(c, s, S):
    arm, fore, hand, leg, shin, ft = (f'{n}{S}' for n in ('arm', 'fore', 'hand', 'leg', 'shin', 'foot')); at = c.at; a, e, w = at(arm), at(fore), at(hand)
    c.tube([a - A((s * .07, .0, 0)), a + A((s * .025, .030, 0)), lerp(a, e, .45), lerp(a, e, .85)], [(.060, .060), (.092, .092), (.082, .088), (.042, .045)], ['chest', arm, arm, arm], stuff='drape', k=.02, rough=.6)
    for i in range(8): q = TAU * i / 8; d = A((cos(q), 0, sin(q))); c.stroke([lerp(a, e, -.10) + d * .05 + A((0, .09, 0)), lerp(a, e, .3) + d * .098, lerp(a, e, .8) + d * .048], .009, -.008)
    c.tube([lerp(a, e, .8), e, lerp(e, w, .4), lerp(e, w, .84)], [(.034, .036), (.036, .038), (.030, .031), (.025, .025)], [arm, fore, fore, fore], k=.018); c.lathe([(.027, -.030), (.037, -.028), (.034, .022), (.026, .022)], lerp(e, w, .84), e - w, fore, APRON, n=14, wet=.05)
    c.tube([lerp(e, w, .8), w], [(.018, .018), (.020, .016)], [fore, hand], col=SKIN, stuff='old', k=.01)
    c.hand(w, (s * .10, -1, -.10), (0, 0, 1), S, long=.165, wide=.030, r=.0078, claw=0, col=SKIN, nail=NEEDLE, stuff='old', curl=.10, spread=.16, knuckle=1.5)
    # Every finger ends in something from the tray.
    D = unit((s * .10, -1, -.10)); X = unit(np.cross(D, (0, 0, 1))) * (1 if s > 0 else -1); mid = w + D * .063
    for i in range(4): u = (i / 3 - .5) * 2; d = unit(D + X * u * .16); L = .165 * (1 - .13 * (u - .1) ** 2 - (.12 if i == 3 else 0)); p = mid + X * u * .0276 + d * L * .93 + A((0, 0, .022)); c.spike([p - d * .02, p + d * .035, p + d * (.125 - .02 * abs(u))], [.0072, .0058, .0006], f'grip{S}', NEEDLE, n=5, wet=.9)
    c.zone(at(f'grip{S}') - A((0, .05, 0)), .18, .7)
    h, k, f = at(leg), at(shin), at(ft); c.tube([lerp(h, k, .55), k, lerp(k, f, .4), lerp(k, f, .85), f], [(.045, .05), (.040, .042), (.040, .048), (.030, .034), (.034, .044)], [leg, shin, shin, shin, ft], col=BOOT, stuff='hide', wet=.5, k=.015)
    c.tube([(s * .095, .060, .085), (s * .096, .058, .02), (s * .098, .040, -.07), (s * .099, .030, -.13)], [(.030, .040), (.034, .036), (.036, .026), (.020, .014)], ft, col=BOOT, stuff='hide', wet=.5, k=.012); c.lathe([(.022, 0), (.017, .035), (.026, .06)], (s * .095, 0, .092), (0, 1, 0), ft, BOOT, n=8, wet=.5)

def head(c):
    H, J = 'head', 'jaw'; c.style(col=SKIN, stuff='old', wet=.30, k=.018, rough=.8)
    c.egg((0, 1.925, -.030), (.078, .098, .096), H, k=.025); c.tube([(0, 1.90, -.095), (0, 1.855, -.108), (0, 1.832, -.102)], [(.055, .030), (.048, .024), (.042, .016)], H, k=.02)
    c.tube([(0, 1.905, -.115), (0, 1.878, -.134), (0, 1.864, -.132)], [(.008, .009), (.010, .012), (.014, .009)], H, k=.010)
    def f(s, S):
        c.tube([(s * .012, 1.932, -.112), (s * .038, 1.938, -.108), (s * .062, 1.920, -.080)], [.009, .010, .009], H, k=.012); c.tube([(s * .072, 1.880, -.045), (s * .060, 1.868, -.085), (s * .034, 1.860, -.110)], [.013, .013, .008], H, k=.012)
        c.cut('egg', (s * .033, 1.905, -.120), (.022, .020, .024), H, k=.008, col=0x1a0a0a, stuff='gore', wet=.9); c.eye((s * .033, 1.905, -.102), .0165, H, 0xa8a088); c.eye((s * .033, 1.905, -.1165), (.0052, .0052, .003), H, 0x080606); c.glint((s * .035, 1.9075, -.1190), .0019)
        c.tube([(s * .068, 1.835, -.030), (s * .064, 1.775, -.050), (s * .048, 1.728, -.092), (s * .016, 1.715, -.122)], [(.010, .020), (.011, .021), (.012, .016), (.013, .014)], J, k=.014)
        for y in (1.928, 1.882): [c.spike([(s * (.022 + i * .011), y, -.119 + i * .003), (s * (.022 + i * .011), y + (.018 if y > 1.9 else -.018), -.124 + i * .004)], .0016, H, STEEL, n=3, wet=.8) for i in range(3)]   # lids pinned
        # The retractor: a hook at each corner, a rod, and a strap round to the back.
        c.spike([(s * .034, 1.800, -.108), (s * .050, 1.800, -.128), (s * .066, 1.800, -.112), (s * .088, 1.805, -.060), (s * .092, 1.815, .01)], [.0042, .0046, .0042, .0036, .0036], H, STEEL, n=5, wet=.95, sub=2)
        for d in (1, -1): c.spike([(s * .058, 1.800, -.122), (s * .056, 1.800 + d * .030, -.126), (s * .030, 1.800 + d * .046, -.118), (s * .022, 1.800 + d * .042, -.104)], .0036, H if d > 0 else J, STEEL, n=5, wet=.95)
    both(f); c.tube([(-.016, 1.713, -.124), (.016, 1.713, -.124)], .013, J, side=(0, 1, 0), k=.010)
    c.cut('egg', (0, 1.795, -.110), (.036, .046, .055), H, k=.007, col=0x1c0606, stuff='gore', wet=1); c.tube([(0, 1.80, -.045), (0, 1.752, -.055)], [(.045, .02), (.04, .02)], H, col=0x1c0606, stuff='gore', wet=1, k=.012); c.tube([(0, 1.765, -.06), (0, 1.752, -.10), (0, 1.758, -.122)], [(.024, .010), (.020, .009), (.010, .006)], J, col=GUM, stuff='wet', wet=1, k=.006)
    arc = lambda r, y, z0, d: (lambda u: (r * sin((u - .5) * PI), y, z0 + d * (abs(u - .5) * 2) ** 2)); g = arc(.036, 1.838, -.112, .040); h = arc(.033, 1.750, -.112, .040)
    c.tube([g(u) for u in np.linspace(0, 1, 7)], .008, H, col=GUM, stuff='wet', wet=1, k=.005); c.tube([h(u) for u in np.linspace(0, 1, 7)], .0075, J, col=GUM, stuff='wet', wet=1, k=.005); c.teeth(g, 12, .020, .0044, (0, -1, 0), H, col=0x9a8c62, blunt=True, jag=.25, seed=5); c.teeth(h, 11, .018, .0042, (0, 1, 0), J, col=0x9a8c62, blunt=True, jag=.25, seed=2)
    # What hair she kept, and the cap. The cap has never once come off.
    import random; rnd = random.Random(6)
    for i in range(30): a_ = rnd.uniform(-2.3, 2.3); p = A((sin(a_) * .072, 1.955 + rnd.uniform(-.03, .03), -.020 + cos(a_) * .088)); L = rnd.uniform(.06, .16); c.spike([p, p + A((sin(a_) * .012, -L * .5, cos(a_) * .012)), p + A((sin(a_) * .006, -L, cos(a_) * .008))], [.006, .005, .0008], H, 0x2a221c, n=3, flat=.5, wet=.3)
    n = 24; c.lathe([(.001, .118), (.108, .112), (.118, .108), (.104, .004), (.100, -.004), (.094, .004), (.001, .020)], (0, 1.990, -.022), (0, 1, -.10), H, APRON, n=n, wet=.06, squash=(1, 1.02), wave=lambda t, i: (0, .012 * cos(t * 2) if i in (0, 1, 2) else 0)); h_ = c.hard[-1]; h_['col'] = [int(BLOOD) if blot(v, 11, 4) > .30 else int(APRON) for v in h_['v']]
    for a_, b_ in (((-.030, 2.055), (.030, 2.055)), ((0, 2.025), (0, 2.085))): c.spike([(a_[0], a_[1], -.152), (b_[0], b_[1], -.152)], .010, H, 0x4a100c, n=4, flat=.5, wet=.3)
    c.zone((0, 1.86, -.09), .14, 1)

def bandage(c):
    n = len(c.parts); c.style(col=GAUZE, stuff='cloth', wet=.06, k=.010, rough=.8); H = 'head'
    c.tube([(0, 1.725, -.035), (0, 1.80, -.050), (0, 1.90, -.045), (0, 2.02, -.025)], [(.082, .098), (.098, .116), (.104, .120), (.100, .108)], H, k=.02)
    for i in range(11):  # round and round, never quite level
        y = 1.735 + i * .0265; q = .030 * sin(i * 2.3); r = .100 + .008 * sin(i * 1.7) - (.012 if i < 2 else 0); P = [(cos(a) * r, y + q * cos(a + i) + .010 * sin(a * 2 + i), -.040 + sin(a) * r * 1.16) for a in np.linspace(0, TAU, 13)]; c.tube(P, [(.016, .0075)] * 13, H, side=(0, 1, 0), k=.004, col=GAUZE if i % 3 else 0x75684a, sub=2)
    c.paint((.030, 1.905, -.16), (.030, .026, .05), 0x3a1410, .8, .7, .6); c.paint((-.034, 1.905, -.16), (.022, .020, .05), 0x3a1410, .7, .7, .6); c.paint((0, 1.800, -.16), (.055, .060, .06), BLOOD, .95, .6, .6)
    c.wrap = c.parts[n:]; del c.parts[n:]
    c.spike([(.098, 1.80, -.02), (.125, 1.72, -.01), (.115, 1.62, .01), (.13, 1.55, .0)], [.012, .012, .010, .008], H, GAUZE, n=4, flat=.25, wrap=True, wet=.05)

def move(R):
    at = {k: np.array(v) for k, v in R.at.items()}; FOOT = {S: at[f'foot{S}'] for S in 'RL'}; sg = {'R': 1, 'L': -1}
    def feet(p, off):
        for S in 'RL': x, y, f, r = off[S]; p.reach(f'leg{S}', f'shin{S}', f'foot{S}', FOOT[S] + (sg[S] * x, y, -f), (sg[S] * .1, 0, -1), R=euler((r, 0, 0)))
    ST = {'R': (0, 0, .03, 0), 'L': (0, 0, -.03, 0)}
    def hang(p, S, x=0, el=.12, out=0, g=0, tw=0): p.turn(f'arm{S}', x, 0, sg[S] * out).turn(f'fore{S}', el, sg[S] * tw, 0).turn(f'grip{S}', g)
    def hand(p, S, x, y, z, r=0, g=0, tilt=0, tw=0, pole=None): p.reach(f'arm{S}', f'fore{S}', f'hand{S}', (sg[S] * x, y, z), pole or (sg[S], -.35, .6), R=euler((r, sg[S] * tw, sg[S] * tilt))); p.turn(f'grip{S}', g)
    def bell(p, f=0, b=0, s=0, flare=0): p.turn('skF', f + flare).turn('skB', b - flare).turn('skR', 0, 0, s + flare).turn('skL', 0, 0, s - flare)
    def fold(p, w=1.0, g=0):  # hands together at the waist, needles crossed: the ward round
        hand(p, 'R', .07, 1.13, -.24, .75, -.10 + g, -.75, .5); hand(p, 'L', .08, 1.10, -.27, .75, -.10 - g, -.75, .5)
    def idle(t, u):  # perfectly upright. The needles click. Now and then the whole head shakes, too fast to be her own idea
        p = Pose(R); br = sin(TAU * u * 3); a = sin(TAU * u); q = sin(t * 80) * bump(u, .60, .62, .70) * .16; tk = max(0, sin(TAU * u * 9)) ** 10; p.move('hips', .012 * a, .004 * br).turn('torso', .01 * br).turn('chest', .02 + .02 * br).turn('neck', .02, .10 * a).turn('head', .03 + q * .4, .18 * a + q, .10 * sin(TAU * u + 1) + q).turn('jaw', -.03 * br); feet(p, ST); fold(p, 1, .12 * tk); bell(p, 0, 0, .02 * a); return p
    R.clip('idle', 6.0, idle, True)
    W = 1.15
    def walk(t, u):  # nothing above the hem admits that there are legs. Little quick steps, and the bell ringing slightly
        p = Pose(R); f = {S: foot(u + (0 if S == 'R' else .5), .60, W, .06, .45) for S in 'RL'}; a, k = sin(TAU * u), cos(TAU * u); p.move('hips', -.008 * a, -.012 + .006 * cos(TAU * 2 * u)).turn('hips', 0, .05 * k).turn('chest', .03, -.05 * k).turn('neck', .02).turn('head', .02, 0, .05 * a); feet(p, f_(f)); fold(p, 1, .03 * k); bell(p, .07 + .06 * cos(TAU * 2 * (u - .1)), .03 * sin(TAU * 2 * u), .07 * a); return p
    f_ = lambda f: {S: (-.02, f[S][1], f[S][0], f[S][2]) for S in 'RL'}
    R.clip('walk', .88, walk, True, W)
    G = 3.0
    def run(t, u):  # short quick steps, so the knees stay inside the skirt; the manners go. Head back, arms straight out, skirts climbing, and it lurches on the left foot like a bad wheel
        p = Pose(R); f = {S: foot(u + (0 if S == 'R' else .46), .32, G, .15, .8) for S in 'RL'}; f = {S: (v[0] * .55, v[1] * .6, v[2]) for S, v in f.items()}
        a, k = sin(TAU * u), cos(TAU * u); d = sin(TAU * 2 * (u - .02)); lm = max(0, sin(TAU * (u - .5))); p.move('hips', -.04 * a, -.03 - .03 * d - .04 * lm).turn('hips', -.18, .16 * k, .10 * a).turn('torso', -.10, -.12 * k, -.05 * a).turn('chest', -.12 + .04 * d, -.12 * k, .06 * a).turn('neck', .10, 0, -.10 * a).turn('head', .30 - .06 * d, .08 * k, .24 + .10 * a).turn('jaw', -.30 - .08 * d); feet(p, f_(f))
        hand(p, 'R', .20, 1.42 + .05 * d, -.56 - .08 * k, 1.75, .12 + .12 * a, 0, 0, (1, -.6, .2)); hand(p, 'L', .22, 1.34 - .05 * d, -.54 + .08 * k, 1.70, .12 - .12 * a, 0, 0, (-1, -.6, .2)); bell(p, .66 + .20 * abs(k), -.42 - .12 * abs(k), .10 * a, .05); return p
    R.clip('run', .56, run, True, G)
    def creep(t, u):  # peers round things, one needle to where her lips would be
        q = (math.floor(u * 2) + ease((u * 2 % 1) * 1.4)) / 2; p = Pose(R); f = {S: foot(q + (0 if S == 'R' else .5), .70, .8, .08, .5) for S in 'RL'}; a = sin(TAU * q); p.move('hips', -.02 * a, -.08).turn('torso', -.10).turn('chest', -.12, .06 * a).turn('neck', -.06).turn('head', .22, 0, .30).turn('jaw', -.06); feet(p, f_(f)); hand(p, 'R', .05, 1.56, -.30, 2.6, -.25, -.2, .3); hand(p, 'L', .24, 1.24, -.30, 1.3, -.1 + .1 * a); bell(p, .10 + .05 * a, -.05, .05 * a); return p
    R.clip('creep', 1.6, creep, True, .8)
    def notice(t, u):  # stops dead. Finds the end of the bandage. Pulls. The picture goes on for longer than you would like
        p = Pose(R); up = ease((t - .02) / .26); tear = ease((t - .32) / .30); let = ease((t - .92) / .30); sc = bump(t, .60, .82, 1.55); q = sin(t * 70) * .02 * sc; p.move('hips', 0, .01 * sc - .02).turn('torso', .05 * sc).turn('chest', .03 + .12 * sc, -.10 * tear * (1 - let), 0).turn('neck', .02 + .10 * sc, .12 * up * (1 - tear)).turn('head', -.10 * up * (1 - tear) + .18 * sc, .25 * up * (1 - tear) - .35 * tear * (1 - sc) + q * 2, .12 * up * (1 - tear) + .20 * sc + q * 2).turn('jaw', -.05 - .55 * sc); feet(p, ST)
        A0, F1, T1, H1 = np.array((.07, 1.13, -.24)), np.array((.03, 1.88, -.24)), np.array((.52, 1.30, -.34)), np.array((.46, 1.34, -.30)); g = A0 * (1 - up) + F1 * up; g = g * (1 - tear) + T1 * tear; g = g * (1 - let) + H1 * let; hand(p, 'R', *g, .75 + 1.9 * up - 1.2 * tear, -.1 - .7 * up + .6 * let + .25 * let, -.75 * (1 - up) + .3 * tear, .5 * (1 - up)); o = ease((t - .55) / .25); g = np.array((.08, 1.10, -.27)) * (1 - o) + np.array((.46, 1.34, -.30)) * o; hand(p, 'L', *g, .75 + .70 * o, -.1 + .35 * o, -.75 * (1 - o) + .3 * o, .5 * (1 - o)); bell(p, .04 * sc, -.04 * sc, 0, .04 * sc); return p
    R.clip('notice', 1.6, notice)
    def scream(t, u):  # when there is nothing left to take off
        p = Pose(R); sc = bump(t, .05, .28, 1.5); q = sin(t * 70) * .02 * sc; p.move('hips', 0, -.03 * sc).turn('torso', .06 * sc).turn('chest', .03 + .14 * sc, q).turn('neck', .10 * sc).turn('head', .20 * sc, q * 2, .28 * sc + q * 2).turn('jaw', -.05 - .60 * sc); feet(p, ST)
        for S in 'RL': g = np.array((.10, 1.12, -.26)) * (1 - sc) + np.array((.50, 1.46, -.26)) * sc; hand(p, S, *g, .75 + 1.0 * sc, -.1 + .4 * sc, .35 * sc)
        bell(p, 0, 0, 0, .06 * sc); return p
    R.clip('scream', 1.6, scream)
    def gloat(t, u):  # one hand under your chin, and with the other, very neatly, one needle at a time
        p = Pose(R); w = ease(t / .14) * (1 - ease((t - 1.8) / .35)); st = sum(bump(t, x, x + .06, x + .26) for x in (.45, .85, 1.2, 1.5)); p.move('hips', 0, -.02).turn('hips', -.06 * w).turn('torso', -.10 * w).turn('chest', -.12 * w + .03, .06 * st).turn('neck', -.12 * w).turn('head', .14 * w, .1 * sin(t * 3) * w, .38 * w).turn('jaw', -.10 * w - .12 * st); feet(p, ST); hand(p, 'L', .10, 1.40, -.55 * w - .26 * (1 - w), 1.3 + .8 * w, -.35 * w, -.3 * w); hand(p, 'R', .16 + .14 * (1 - st) * w, 1.52 * w + 1.12 * (1 - w), -.26 - (.18 + .22 * st) * w, .75 + 1.1 * w, -.15, 0); bell(p, .05 * w); return p
    R.clip('gloat', 2.2, gloat)
    def windup(t, u):
        p = Pose(R); a = ease(t / .4); q = sin(t * 60) * .02 * a; p.move('hips', 0, -.10 * a, .06 * a).turn('torso', .06 * a).turn('chest', .10 * a).turn('head', .05 * a + q, q * 3, .25 * a).turn('jaw', -.35 * a); feet(p, ST); hand(p, 'R', .34, 1.70 * a + 1.1 * (1 - a), .02, 1.2 + 1.2 * a, .2); hand(p, 'L', .30, 1.38, -.38, 1.6, .2); bell(p, 0, 0, 0, .05 * a); return p
    R.clip('windup', .65, windup)
    def dazed(t, u):  # sunk in the middle of her own skirts like a tent with the pole out
        p = Pose(R); a = sin(TAU * u); p.move('hips', .02 * a, -.56, .04).turn('hips', 0, 0, .05 * a).turn('torso', -.22).turn('chest', -.22 + .02 * a, 0, .05 * a).turn('neck', -.30, .1 * a).turn('head', -.20, .2 * a, .25).turn('jaw', -.15 - .05 * a); [p.reach(f'leg{S}', f'shin{S}', f'foot{S}', FOOT[S] + (0, 0, .02), (sg[S] * 1, 0, .1), R=euler((0, 0, 0))) for S in 'RL']; hang(p, 'R', .35, .3, .15, -.2); hang(p, 'L', .30, .25, .18, -.2); bell(p, .72, -.72, 0, .0); p.turn('skR', 0, 0, .72).turn('skL', 0, 0, -.72); return p
    R.clip('dazed', 3.2, dazed, True)
    def lurk(t, u):  # knocks, with one needle. Waits, like someone with a trolley
        p = Pose(R); a = sin(TAU * u); kn = sum(bump(u, x, x + .015, x + .05) for x in (.10, .18, .26)); p.move('hips', 0, -.02, .02).turn('chest', -.04, .04 * a).turn('neck', -.05, .1 * a).turn('head', .04, .15 * a, .30 * ease((u - .3) * 5) * (1 - ease((u - .9) * 10))).turn('jaw', -.04); feet(p, ST); hand(p, 'R', .16, 1.52, -.40 - .06 * kn, 1.75, -.3, 0); hand(p, 'L', .10, 1.14, -.26, .75, -.1, -.6, .4); bell(p, .02, 0, .02 * a); return p
    R.clip('lurk', 4.0, lurk, True)
    def caged(t, u):
        p = Pose(R); a = sin(TAU * u * 2); b_ = cos(TAU * u * 3); n = sin(TAU * u * 6); p.move('hips', .05 * a, -.05).turn('hips', 0, .2 * a).turn('chest', 0, .2 * a, .08 * b_).turn('neck', .1 * b_, .2 * a).turn('head', .1 + .15 * b_, .4 * b_, .3 * a).turn('jaw', -.40 - .1 * a); feet(p, ST); hand(p, 'R', .20, 1.50 + .10 * n, -.36, 2.0, .1 + .1 * n); hand(p, 'L', .20, 1.42 - .10 * n, -.36, 2.0, .1 - .1 * n); bell(p, .10 * b_, .1 * a, .14 * a, .06); return p
    R.clip('caged', 1.4, caged, True)
    def scare(t, u):
        p = Pose(R); a = ease(t / .12); q = sin(t * 62) * .02 * a; p.move('hips', 0, -.02 * a).turn('torso', -.08 * a).turn('chest', -.08 * a).turn('neck', -.06 * a).turn('head', .16 * a, q * 2, .32 * a + q).turn('jaw', -.60 * a); feet(p, ST); hand(p, 'R', .22, 1.1 + .78 * a, -.26 - .14 * a, .75 + 1.5 * a, .1, .3 * a); hand(p, 'L', .22, 1.1 + .78 * a, -.26 - .14 * a, .75 + 1.5 * a, .1, .3 * a); bell(p); return p
    R.clip('scare', .6, scare)
    def loom(t, u):  # turns her palms over, to show you that they are clean
        p = Pose(R); a = ease(u); p.turn('chest', .03).turn('neck', .03 * a).turn('head', .02, 0, .55 * a).turn('jaw', -.03); feet(p, ST); hand(p, 'R', .07 + .27 * a, 1.13 + .10 * a, -.24 - .06 * a, .75 + .75 * a, -.1 + .2 * a, -.75 * (1 - a), .5 * (1 - a)); hand(p, 'L', .08 + .26 * a, 1.10 + .13 * a, -.27 - .03 * a, .75 + .75 * a, -.1 + .2 * a, -.75 * (1 - a), .5 * (1 - a)); bell(p); return p
    R.clip('loom', 4.0, loom)
