"""El Sibone, the whistler (David's pictures; the game still calls him 'lodger' inside). A man walked down to string, hooked over
under a ragged straw hat, with a sack on his back that is not full of clothes. Outline: a question mark with a brim and a hump.
"""
from clay import *
from motion import *
SKIN, PALE, OLD, CLOTH, STRIPE, NAIL = 0x6a6050, 0x968b74, 0x6d5c4c, 0x2a2624, 0x1a1716, 0x3a2c1c
STRAW, BAND, SHIRT, SACK, SACK2, ROPE, HAIR = 0x54462e, 0x1c1614, 0x8c846e, 0x3e3426, 0x6c5e48, 0x6a5a3c, 0x16110f

def make():
    c = Clay('lodger', 0.0058); c.tris = 14000; b = c.bone
    b('hips', None, (0, 1.24, .10)); b('torso', 'hips', (0, 1.42, .12)); b('chest', 'torso', (0, 1.72, .15)); b('neck', 'chest', (0, 2.02, .02)); b('neck2', 'neck', (0, 2.13, -.13)); b('head', 'neck2', (0, 2.10, -.30)); b('jaw', 'head', (0, 2.035, -.335))
    for s, S in ((1, 'R'), (-1, 'L')):
        b(f'arm{S}', 'chest', (s * .185, 1.95, .09)); b(f'fore{S}', f'arm{S}', (s * .27, 1.38, .13)); b(f'hand{S}', f'fore{S}', (s * .29, .80, .0)); b(f'grip{S}', f'hand{S}', (s * .29, .70, -.02))
        b(f'leg{S}', 'hips', (s * .085, 1.20, .10)); b(f'shin{S}', f'leg{S}', (s * .11, .64, .05)); b(f'foot{S}', f'shin{S}', (s * .115, .085, .13))
    b('hat', 'head', (0, 2.235, -.30), spring=[120, 9, .3]); b('hair', 'head', (0, 2.18, -.27), spring=[45, 4, .9]); b('sack', 'chest', (-.05, 1.86, .24), spring=[45, 5, .55])
    b('cuff', 'shinL', (-.115, .30, .10), spring=[60, 6, .8])
    c.style(col=SKIN, stuff='old', wet=.14, k=.022)
    c.tube([(0, 1.17, .10), (0, 1.27, .10), (0, 1.40, .115), (0, 1.52, .125)], [(.105, .075), (.108, .078), (.070, .055), (.080, .062)], ['hips', 'hips', 'torso', 'torso'])
    c.tube([(0, 1.50, .125), (0, 1.62, .13), (0, 1.76, .13), (0, 1.90, .10), (0, 1.99, .055)], [(.085, .07), (.115, .098), (.125, .108), (.108, .088), (.062, .058)], ['torso', 'torso', 'chest', 'chest', 'chest'], k=.03)
    # The neck does what the ceiling makes it do: out, over, and down.
    c.tube([(0, 1.96, .075), (0, 2.06, .00), (0, 2.135, -.09), (0, 2.145, -.19), (0, 2.12, -.28)], [(.046, .05), (.036, .040), (.033, .036), (.034, .036), (.042, .044)], ['chest', 'neck', 'neck2', 'neck2', 'head'], k=.03)
    for i in range(13):  # every knob of the spine
        t = i / 12; y = 1.30 + t * .70; z = .175 + .062 * sin(t * 2.4) - max(0, t - .72) * .34; c.egg((0, y, z), (.013, .015, .02), 'torso' if y < 1.60 else 'chest', col=PALE, k=.014)
    for i in range(6): t = i / 5; c.egg((0, 2.04 + .13 * sin(t * 2.0), .055 - t * .26), (.012, .017, .014), 'neck' if t < .4 else 'neck2', col=PALE, k=.012)
    c.cut('egg', (0, 1.44, .03), (.075, .10, .05), 'torso', k=.05)  # no belly at all
    both(lambda s, S: side(c, s, S)); head(c); hat(c); shirt(c); sack(c)
    # Trousers, held by a cord, one leg gone at the knee.
    c.style(col=CLOTH, stuff='cloth', wet=.03, k=.018, rough=.7)
    c.tube([(0, 1.13, .10), (0, 1.22, .10), (0, 1.285, .10)], [(.128, .098), (.128, .096), (.116, .088)], 'hips', k=.02)
    c.tube([(-.118, 1.262, .10), (0, 1.262, .005), (.118, 1.262, .10), (0, 1.262, .195), (-.118, 1.262, .10)], .0075, 'hips', col=0x7a7466, side=(0, 1, 0), k=.004); c.spike([(.03, 1.265, .0), (.035, 1.20, -.01), (.028, 1.11, .0)], [.006, .006, .005], 'hips', 0x7a7466, n=4); c.spike([(.012, 1.265, .0), (.004, 1.21, -.012), (.0, 1.15, -.004)], [.006, .006, .005], 'hips', 0x7a7466, n=4)
    for s, S, end in ((1, 'R', .55), (-1, 'L', .22)):
        P = [(s * .078, 1.15, .10), (s * .095, .95, .085), (s * .108, .72, .06), (s * .112, .58, .06)] + ([(s * .115, .40, .09), (s * .116, .24, .115)] if end < .3 else []); c.tube(P, [(.076, .09), (.078, .088), (.070, .074), (.082, .086)] + ([(.076, .082), (.088, .096)] if end < .3 else []), ['hips', f'leg{S}', f'leg{S}', f'shin{S}'] + ([f'shin{S}', 'cuff'] if end < .3 else []), k=.03)
        for i in range(9): a = TAU * i / 9; y0 = P[-1][1]; L = .05 + .07 * jag(i, s); q = A((P[-1][0] + cos(a) * .078, y0 + .02, P[-1][2] + sin(a) * .084)); c.spike([q, q + A((cos(a) * .008, -L, sin(a) * .008))], [.026, .002], 'cuff' if end < .3 else f'shin{S}', (CLOTH, STRIPE), n=3, flat=.3, side=(-sin(a), 0, cos(a)), wet=.02)
    c.paint((0, 1.05, -.02), (.11, .16, .08), 0x3a3020, .6, .8, .5); c.paint((0, .35, .1), (.3, .32, .25), 0x2c2820, .55, .9)
    c.how = dict(tall=2.3, wide=.7, nose=.18, mass=.8, turn=9, look=1.3, feet=['footR', 'footL'], legs=[[f'leg{S}', f'shin{S}', f'foot{S}'] for S in 'RL'], gaze=[['neck2', .35], ['head', .75]], door=dict(drop=.24, torso=-.20, chest=-.28, neck=-.10, head=.40, tilt=.40, more=[['armR', .45, 0, .1], ['armL', .45, 0, -.1]]))
    return c

def side(c, s, S):
    arm, fore, hand, leg, shin, ft = (f'{n}{S}' for n in ('arm', 'fore', 'hand', 'leg', 'shin', 'foot'))
    for i in range(8):  # ribs you could count from across the room
        y = 1.90 - i * .052; w = .098 + .026 * sin(min(1, i / 4) * 1.57) - max(0, i - 5) * .010; q = [(s * .02, y + .02, .225), (s * w * .82, y, .182), (s * w * .95, y - .035, .11), (s * w * .72, y - .07, .042), (s * .022, y - .075 + i * .006, .022)]; c.tube(q, [.007, .0085, .009, .008, .006], 'chest' if y > 1.66 else 'torso', col=PALE, k=.012, sub=4); c.stroke([(x * 1.02, yy - .026, z) for x, yy, z in q[1:4]], .010, -.007, 0x5a4438)
    c.tube([(s * .015, 1.945, .005), (s * .08, 1.965, .01), (s * .175, 1.975, .06)], [.010, .009, .012], ['chest', 'chest', arm], col=PALE, k=.015)  # collarbone
    c.tube([(s * .05, 1.85, .225), (s * .10, 1.92, .20), (s * .17, 1.965, .12)], [(.03, .016), (.03, .018), (.028, .024)], ['chest', 'chest', arm], k=.03); c.tube([(s * .075, 1.76, .225), (s * .09, 1.88, .215)], [(.022, .010), (.010, .010)], 'chest', col=PALE, k=.02)  # shoulder blade
    c.tube([(s * .185, 1.955, .09), (s * .212, 1.78, .10), (s * .245, 1.55, .12), (s * .265, 1.42, .13), (s * .27, 1.38, .13)], [(.034, .038), (.028, .033), (.022, .025), (.023, .026), (.027, .029)], [arm, arm, arm, arm, fore]); c.egg((s * .272, 1.385, .158), (.017, .022, .015), fore, k=.012)
    c.tube([(s * .150, 1.955, .085), (s * .195, 1.93, .092), (s * .222, 1.72, .105), (s * .248, 1.53, .122)], [(.050, .058), (.052, .056), (.045, .048), (.050, .052)], ['chest', arm, arm, arm], col=SHIRT, stuff='cloth', wet=.04, k=.012, rough=.7); c.lathe([(.036, -.020), (.058, -.022), (.062, .0), (.058, .022), (.036, .020)], (s * .252, 1.505, .124), (s * .10, -1, .08), arm, SHIRT, n=14, wet=.04)
    c.tube([(s * .27, 1.38, .13), (s * .278, 1.27, .115), (s * .288, 1.05, .065), (s * .29, .87, .02), (s * .29, .80, .0)], [(.027, .029), (.030, .034), (.022, .025), (.017, .019), (.021, .017)], [fore, fore, fore, fore, hand])
    for dx in (-.008, .008): c.stroke([(s * (.283 + dx), 1.20, .075), (s * (.29 + dx), .90, .005), (s * (.29 + dx), .80, -.02)], .006, .004)
    c.hand((s * .29, .81, .0), (0, -1, -.12), (-s, 0, 0), S, long=.20, wide=.036, r=.0092, claw=.022, col=SKIN, nail=NAIL, curl=.10, spread=.10, knuckle=1.55); c.zone((s * .29, .66, -.02), .19, .8)
    c.tube([(s * .085, 1.20, .10), (s * .10, .95, .085), (s * .11, .70, .055), (s * .11, .64, .05)], [(.050, .058), (.040, .046), (.032, .034), (.038, .042)], ['hips', leg, leg, shin], k=.02)
    c.egg((s * .11, .645, .018), (.022, .028, .016), shin, col=PALE, k=.012); c.tube([(s * .11, .64, .05), (s * .114, .50, .085), (s * .116, .26, .115), (s * .115, .11, .13)], [(.036, .040), (.032, .042), (.019, .022), (.025, .028)], [shin, shin, shin, ft])
    c.tube([(s * .115, .11, .13), (s * .116, .06, .10)], [(.024, .027), (.028, .036)], ft, k=.02)
    c.tube([(s * .115, .050, .190), (s * .116, .046, .10), (s * .120, .044, .0), (s * .123, .036, -.10), (s * .124, .030, -.165)], [(.031, .034), (.034, .036), (.042, .034), (.044, .026), (.022, .015)], ft, col=0x5e5444, stuff='cloth', rough=.5, wet=.05, k=.008)   # house slippers. Nobody hears him cross the floor
    c.stroke([(s * .080, .075, .02), (s * .12, .078, -.015), (s * .160, .070, .02)], .006, -.006, 0x2a241c)

def hat(c):
    n = 40; rag = [.018 * (jag(i, 7) - .5) - (.075 * jag(i, 2) if i in (6, 7, 19, 30, 31) else 0) for i in range(n)]; ax = unit((.05, 1, .20)); at = A((0, 2.228, -.318)); X = unit(A((1, 0, 0)) - ax * ax[0]); Z = np.cross(ax, X)
    sag = lambda t: -.055 * cos(t) ** 2 + .018 * sin(t * 3 + 1) + .010 * sin(t * 7)   # it hangs at the ears, never over the eyes: he wants you to see them
    droop = lambda t, i: ((rag[int(round(t / TAU * n)) % n] if i in (4, 5) else 0), sag(t) * [0, .1, .45, .8, 1, 1, .8, .45, .1, 0][i])
    c.lathe([(.060, .024), (.096, .014), (.160, .008), (.240, -.002), (.315, -.012), (.313, -.019), (.238, -.010), (.160, -.001), (.086, .000), (.060, .004)], at, ax, 'hat', STRAW, n=n, wet=.03, wave=droop)
    c.lathe([(.099, -.012), (.097, .045), (.088, .105), (.080, .160), (.072, .170), (.044, .158), (.001, .154)], at, ax, 'hat', STRAW, n=18, wet=.03, squash=(1, 1.14)); c.lathe([(.1005, .008), (.0985, .040)], at, ax, 'hat', BAND, n=18, squash=(1, 1.14))
    import random; rnd = random.Random(5)
    for i in range(30):  # straw ends
        t = rnd.uniform(0, TAU); d = X * cos(t) + Z * sin(t); p = at + d * .285 + ax * (-.010 + sag(t)); c.spike([p, p + d * rnd.uniform(.03, .06) + A((rnd.uniform(-.02, .02), rnd.uniform(-.03, .008), 0))], [.0045, .0008], 'hat', STRAW, n=3, wet=.02)
    for i in range(40):  # hair to his chest, wet through
        a = rnd.uniform(.75, TAU - .75) + PI; p = A((sin(a) * .078, 2.185, -.305 + cos(a) * .090)); L = rnd.uniform(.20, .42); o = A((sin(a) * .030, 0, cos(a) * .012)); c.spike([p, p + o + A((0, -L * .4, 0)), p + o * 1.2 + A((rnd.uniform(-.015, .015), -L * .75, 0)), p + o * .8 + A((0, -L, 0))], [.010, .009, .006, .0008], 'hair', HAIR, n=3, flat=.5, wet=.45, side=(cos(a), 0, -sin(a)))

def shirt(c):
    # A white shirt, once. Open to the waist, and something has been at the ribs on the left.
    skin = [p for p in c.parts if not any(str(x).startswith(('arm', 'fore', 'hand', 'grip', 'sack', 'neck')) for x in (p.bone if isinstance(p.bone, (list, tuple)) else [p.bone]))]; ys = [1.30, 1.40, 1.52, 1.62, 1.76, 1.90, 1.98]; zs = [.10, .115, .125, .13, .13, .10, .062]; rows = []; N = 30
    for i in range(12):
        t = i / 11; y0 = 1.965 - t * .60; row = []
        for j in range(N + 1):
            u = j / N * 2 - 1; op = .30 + .55 * t; a = PI + u * (PI - op); d = A((-sin(a), 0, -cos(a))); y = y0 - (.09 * jag(j, 5) if i == 11 else 0) - .02 * (1 - abs(u)) * (i == 0); o = A((0, y, float(np.interp(y, ys, zs)))); r = np.linspace(.03, .30, 110, dtype=np.float32); f = c.field(o + d * r[:, None], skin); k = np.flatnonzero(f > 0); row.append(o + d * ((r[k[0]] if len(k) else .12) + .010 + .010 * t + .007 * sin(j * 1.9 + t * 3)))
        rows.append(row)
    torn = {(i, j) for i, a, b in ((4, 20, 23), (5, 19, 25), (6, 19, 26), (7, 21, 25), (8, 22, 24), (8, 7, 8), (9, 6, 8), (10, 6, 9), (9, 15, 16), (10, 14, 17)) for j in range(a, b)}
    c.sheet(rows, lambda i, j: 'chest' if i < 6 else 'torso', SHIRT, .04, .006, hole=lambda i, j: (i, j) in torn)
    for s in (1, -1): c.sheet([[(s * .030, 1.975, -.020), (s * .080, 2.005, .050), (s * .055, 2.030, .105)], [(s * .075, 1.915, -.050), (s * .125, 1.965, .045), (s * .070, 1.985, .140)]], 'chest', SHIRT, .04, .006)

def sack(c):
    c.style(col=SACK, stuff='drape', wet=.10, k=.012, rough=.9); B = 'sack'
    c.tube([(-.07, 1.90, .235), (-.05, 1.80, .335), (-.02, 1.62, .455), (.0, 1.42, .500), (.0, 1.26, .485)], [(.026, .026), (.052, .046), (.150, .115), (.195, .160), (.130, .110)], B, col=[SACK, SACK2, SACK, SACK, 0x2a2018], k=.02)
    # Pushing at the cloth from inside
    for x, y, z, r, ry in ((.075, 1.53, .615, .070, .4), (-.095, 1.40, .630, .076, -.5), (.060, 1.31, .625, .062, .3), (-.165, 1.555, .490, .046, -1.4), (.180, 1.40, .500, .050, 1.4)):
        M = euler((.1, ry, .2 * sin(x * 60))); P = lambda v: A((x, y, z)) + M @ A(v) * r / .058
        c.egg((x, y, z), (r * .82, r, r * .8), B, k=.022, col=SACK2, rough=.4); c.tube([P((-.022, -.030, .030)), P((0, -.052, .034)), P((.022, -.030, .030))], r * .30, B, k=.016, col=SACK2, rough=.4)
        for q in (1, -1): c.cut('egg', P((q * .021, .010, .050)), (r * .27, r * .25, r * .32), B, k=.012, col=0x17110c)
        c.cut('egg', P((0, -.032, .056)), (r * .24, r * .34, r * .28), B, k=.010, col=0x17110c)
    for a, b_ in (((.03, 1.74, .37), (.10, 1.96, .47)), ((-.10, 1.72, .38), (-.19, 1.88, .50))):  # long bones, out of the top
        c.spike([a, lerp(a, b_, .9)], [.011, .010], B, PALE, n=6, wet=.15); [c.ball(A(b_) + A((q * .010, 0, q * .004)), .014, B, PALE, .15, 8) for q in (1, -1)]
    c.spike([(-.155, 1.93, .02), (-.10, 1.955, .10), (-.075, 1.91, .22)], .009, ['chest'] * 5 + ['chest'] * 5 + [B] * 5, ROPE, n=5, wet=.05); c.lathe([(.036, -.012), (.040, 0), (.036, .012)], (-.063, 1.865, .270), (-.25, .7, -.62), B, ROPE, n=12)
    P = [(-.155, 1.93, .02), (-.120, 1.86, -.035), (-.03, 1.70, -.015), (.075, 1.52, .025), (.125, 1.38, .10), (.105, 1.31, .20)]; c.spike(P, .009, ['chest'] * 15 + ['torso'] * 15, ROPE, n=5, wet=.05)

def head(c):
    H, J = 'head', 'jaw'; c.style(col=PALE, stuff='old', wet=.18, k=.022, rough=.8)
    # Bald, long, tipped forward so that he looks at you from under his own forehead.
    c.egg((0, 2.165, -.315), (.074, .096, .102), H, rot=(-.25, 0, 0), k=.03); c.tube([(0, 2.13, -.375), (0, 2.07, -.395), (0, 2.02, -.395)], [(.056, .036), (.050, .034), (.040, .028)], H, k=.03)
    for q in (1, -1): c.cut('egg', (q * .0075, 2.086, -.425), (.0065, .015, .020), H, rot=(0, 0, q * .25), k=.005, col=0x080505, stuff='plain')   # no nose left
    def f(s, S):
        c.tube([(s * .012, 2.156, -.405), (s * .038, 2.163, -.402), (s * .062, 2.148, -.372)], [.012, .013, .011], H, k=.014); c.tube([(s * .068, 2.105, -.33), (s * .054, 2.098, -.378), (s * .028, 2.094, -.402)], [.015, .015, .009], H, k=.014)
        c.cut('egg', (s * .035, 2.128, -.408), (.0275, .0275, .040), H, k=.008, col=0x080505, stuff='plain', wet=.3); c.glint((s * .034, 2.126, -.392), .0036)
        c.cut('egg', (s * .058, 2.058, -.368), (.014, .042, .026), H, k=.025)  # no cheeks
        c.tube([(s * .078, 2.135, -.275), (s * .092, 2.13, -.262), (s * .088, 2.10, -.27)], [(.006, .02), (.006, .022), (.005, .012)], H, k=.008)
        c.tube([(s * .062, 2.085, -.315), (s * .058, 2.03, -.335), (s * .042, 1.975, -.375), (s * .014, 1.955, -.40)], [(.010, .019), (.011, .021), (.012, .016), (.013, .014)], J, k=.018)
        for i in range(3): c.stroke([(s * .010, 2.195 + i * .017, -.402 + i * .013), (s * .045, 2.192 + i * .019, -.388 + i * .015)], .0035, -.003)
        c.stroke([(s * .017, 2.088, -.424), (s * .036, 2.05, -.402), (s * .034, 2.00, -.40)], .005, -.006)
    both(f); c.tube([(0, 1.957, -.40), (0, 1.95, -.40)], [(.018, .014)] * 2, J, k=.015)
    # The mouth is a slot that goes on too long: down past where the chin was.
    c.cut('egg', (0, 2.018, -.408), (.032, .046, .042), H, k=.010, col=0x140505, stuff='gore', wet=1); c.tube([(0, 1.995, -.355), (0, 1.978, -.392)], [(.016, .009), (.010, .006)], J, col=0x5c2626, stuff='wet', wet=1, k=.006)
    c.teeth(lambda u: (.024 * sin((u - .5) * PI), 2.050 + .004 * abs(u - .5), -.417 + .022 * (abs(u - .5) * 2) ** 2), 9, .017, .0046, (0, -1, 0), H, col=0x9a8a5c, blunt=True, jag=.45, seed=4); c.teeth(lambda u: (.021 * sin((u - .5) * PI), 1.978, -.408 + .020 * (abs(u - .5) * 2) ** 2), 8, .016, .0045, (0, 1, 0), J, col=0x9a8a5c, blunt=True, jag=.5, seed=9)
    c.paint((0, 2.125, -.41), (.062, .026, .04), 0x46302a, .55, .8); c.zone((0, 2.08, -.36), .16, 1)

def move(R):
    at = {k: np.array(v) for k, v in R.at.items()}; FOOT = {S: at[f'foot{S}'] for S in 'RL'}; sg = {'R': 1, 'L': -1}
    def feet(p, off):
        for S in 'RL': x, y, f, r = off[S]; p.reach(f'leg{S}', f'shin{S}', f'foot{S}', FOOT[S] + (sg[S] * x, y, -f), (sg[S] * .12, 0, -1), R=euler((r, -sg[S] * .12, 0)))
    def hang(p, S, x, z=0, el=.18, out=0, tw=0): p.turn(f'arm{S}', x, 0, sg[S] * (.03 + out)).turn(f'fore{S}', el, tw * sg[S], 0)
    def hand(p, S, to, R_, pole=None): p.reach(f'arm{S}', f'fore{S}', f'hand{S}', to, pole or (sg[S] * .7, -.5, .6), R=R_)
    # Idle: almost nothing, for a long time. His weight sinks into one hip. Then the head goes over with a snap, and stays.
    def idle(t, u):
        p = Pose(R); a = sin(TAU * u); br = sin(TAU * u * 3); sn = ease((u - .42) / .012) * (1 - ease((u - .80) / .15)); p.move('hips', .035 * a, -.015, 0).turn('hips', 0, 0, .06 * a).turn('torso', -.05, 0, -.05 * a).turn('chest', -.06 + .018 * br, .03 * a, -.02 * a).turn('neck', -.05 + .02 * br, .05 * a).turn('neck2', 0, .05 * a, .20 * sn).turn('head', .10, .12 * sin(TAU * u + 1), .55 * sn + .05 * a).turn('jaw', -.02 - .03 * max(0, br) - .10 * sn)
        feet(p, {'R': (.01, 0, .03, 0), 'L': (.02, 0, -.05, 0)}); hang(p, 'R', .10 + .02 * a, out=.02); hang(p, 'L', .04 - .02 * a, out=.03); dr = lambda k: .25 * max(0, sin(TAU * u * 6 + k)) ** 3; p.turn('gripR', 0, 0, -.10 - dr(0)).turn('gripL', 0, 0, .10 + dr(2)); return p
    R.clip('idle', 7.0, idle, True)
    W = 1.75
    def walk(t, u):  # places each foot like someone who does not want to wake the house; knees come up too high; the arms lag a beat behind
        p = Pose(R); f = {S: foot(u + (0 if S == 'R' else .5), .62, W, .15, .55) for S in 'RL'}; a, k = sin(TAU * u), cos(TAU * u); d = cos(TAU * 2 * (u - .08))
        p.move('hips', -.03 * a, -.075 + .03 * d, 0).turn('hips', 0, .14 * k, .05 * a).turn('torso', -.10 - .02 * d, -.10 * k, -.05 * a).turn('chest', -.08, -.10 * k, 0).turn('neck', -.04 + .05 * cos(TAU * 2 * (u - .2))).turn('neck2', .02 + .05 * cos(TAU * 2 * (u - .27)), .04 * k).turn('head', .16 - .07 * cos(TAU * 2 * (u - .33)), .04 * k, .05 * a).turn('jaw', -.04 - .03 * d)
        feet(p, {S: (-.03, f[S][1], f[S][0], f[S][2]) for S in 'RL'}); L = TAU * (u - .13); hang(p, 'R', .10 - .26 * cos(L), el=.22 - .12 * cos(L - .7)); hang(p, 'L', .10 + .26 * cos(L), el=.22 + .12 * cos(L - .7)); p.turn('handR', -.15 * cos(L - 1.2)).turn('handL', .15 * cos(L - 1.2)); return p
    R.clip('walk', 1.25, walk, True, W)
    G = 3.6
    def run(t, u):  # folded in half, arms already out in front of him, legs like a wading bird in a panic
        p = Pose(R); f = {S: foot(u + (0 if S == 'R' else .5), .30, G, .34, .9) for S in 'RL'}; a, k = sin(TAU * u), cos(TAU * u); d = sin(TAU * 2 * (u - .02))
        p.move('hips', -.02 * a, -.15 - .035 * d, .04).turn('hips', -.20, .16 * k, .04 * a).turn('torso', -.30 + .03 * d, -.14 * k, 0).turn('chest', -.26, -.14 * k, .05 * a).turn('neck', .10).turn('neck2', .20 - .05 * d).turn('head', .42 - .06 * d, .05 * k, .22 + .06 * a).turn('jaw', -.42 - .10 * d)
        feet(p, {S: (-.02, f[S][1], f[S][0] + .04, f[S][2]) for S in 'RL'}); hang(p, 'R', 1.75 - .30 * k, el=.35 + .20 * a, out=.12); hang(p, 'L', 1.55 + .30 * k, el=.45 - .20 * a, out=.14); p.turn('handR', .35 + .2 * a, 1.2).turn('handL', .35 - .2 * a, -1.2).turn('gripR', 0, 0, -.25 - .2 * a).turn('gripL', 0, 0, .25 - .2 * a); return p
    R.clip('run', .66, run, True, G)
    Q = 1.05
    def creep(t, u):  # on the balls of his feet, one long hand feeling along the wall that isn't there
        q = (math.floor(u * 2) + ease((u * 2 % 1) * 1.35)) / 2; p = Pose(R); f = {S: foot(q + (0 if S == 'R' else .5), .70, Q, .20, .8) for S in 'RL'}; a = sin(TAU * q); p.move('hips', -.03 * a, -.26, .06).turn('hips', -.10, 0, .04 * a).turn('torso', -.26).turn('chest', -.26, -.10 * cos(TAU * q)).turn('neck', .04).turn('neck2', .14).turn('head', .40, 0, .30).turn('jaw', -.06)
        feet(p, {S: (-.02, f[S][1] + .015, f[S][0], f[S][2] - .12) for S in 'RL'}); hang(p, 'R', 1.20 + .10 * a, el=.95, out=.25); hang(p, 'L', 1.00 - .10 * a, el=1.10, out=.20); w = sin(TAU * u * 3); p.turn('handR', .3, 1.2).turn('handL', .3, -1.2).turn('gripR', 0, 0, -.2 - .3 * max(0, w)).turn('gripL', 0, 0, .2 + .3 * max(0, -w)); return p
    R.clip('creep', 2.0, creep, True, Q)
    k_ = keyed([(0, dict(h=-.02, to=-.05, ch=-.05, n=0, hd=.1, tl=0, j=-.03, ar=.1)), (.12, dict(h=-.10, to=-.18, ch=-.12, n=-.12, hd=.0, tl=.0, j=-.02, ar=0)), (.34, dict(h=.02, to=.16, ch=.20, n=.42, hd=.10, tl=.35, j=-.75, ar=.6)), (.62, dict(h=.01, to=.14, ch=.18, n=.38, hd=.05, tl=.40, j=-.80, ar=.7)), (.75, dict(h=-.10, to=-.12, ch=-.05, n=.2, hd=.2, tl=.3, j=-.5, ar=1.3))])
    def notice(t, u):  # unfolds to his full height, which is more than you thought
        o = k_(t); p = Pose(R); q = sin(t * 70) * .02 * bump(t, .25, .35, .7); p.move('hips', 0, o['h'], 0).turn('torso', o['to']).turn('chest', o['ch'], 0, q).turn('neck', o['n']).turn('neck2', o['n']).turn('head', o['hd'], q * 3, o['tl'] + q * 2).turn('jaw', o['j']); feet(p, {'R': (.02, 0, .06, 0), 'L': (.03, 0, -.08, 0)}); hang(p, 'R', o['ar'], el=.3, out=.35 * bump(t, .2, .4, .75)); hang(p, 'L', o['ar'] * .8, el=.3, out=.35 * bump(t, .2, .4, .75)); p.turn('gripR', 0, 0, .35 * o['ar']).turn('gripL', 0, 0, -.35 * o['ar']); return p
    R.clip('notice', .75, notice)
    def gloat(t, u):  # takes hold of your head with both hands and looks into it
        p = Pose(R); a = ease(t / .16); b_ = ease((t - 1.65) / .5); w = a * (1 - b_); q = sin(t * 17) * .05 * bump(t, .4, .6, 1.6); p.move('hips', 0, -.18 * w, .08 * w).turn('hips', -.12 * w).turn('torso', -.28 * w - .05).turn('chest', -.22 * w - .05, q).turn('neck', -.10 * w).turn('neck2', -.12 * w, q).turn('head', .28 * w + .1, q * 2, .5 * sin(t * 2.6) * w).turn('jaw', -.55 * w - .2 * abs(sin(t * 8)) * w); feet(p, {'R': (.03, 0, .16, 0), 'L': (.03, 0, -.12, 0)})
        for S in 'RL': hang(p, S, .1 + 1.40 * w, el=.2 + .35 * w + q, out=.10 * w); p.turn(f'hand{S}', .35 * w, sg[S] * .2 * w).turn(f'grip{S}', 0, 0, -sg[S] * .55 * w)
        return p
    R.clip('gloat', 2.2, gloat)
    def windup(t, u):
        p = Pose(R); a = ease(t / .4); p.move('hips', 0, -.26 * a, .10 * a).turn('torso', -.30 * a).turn('chest', -.20 * a).turn('neck', .2 * a).turn('head', .1 + .3 * a, 0, .2 * a).turn('jaw', -.2 * a); feet(p, {'R': (.03, 0, .08, 0), 'L': (.03, 0, -.10, 0)}); hang(p, 'R', -.5 * a, el=.6 * a, out=.2 * a); hang(p, 'L', -.5 * a, el=.6 * a, out=.2 * a); return p
    R.clip('windup', .65, windup)
    def dazed(t, u):  # down on one knee, knuckles on the floor, neck gone slack
        p = Pose(R); a = sin(TAU * u); p.move('hips', .03 * a, -.52, .10).turn('hips', -.12, 0, .04 * a).turn('torso', -.34 + .03 * a, 0, .06 * a).turn('chest', -.26, 0, .05 * a).turn('neck', -.45, .1 * a).turn('neck2', -.35, .2 * a, .15 * a).turn('head', -.15, .2 * a, .3 * a).turn('jaw', -.28); feet(p, {'R': (.05, 0, .22, 0), 'L': (.05, .03, -.42, -.9)}); hang(p, 'R', .75 + .03 * a, el=.12, out=.12); hang(p, 'L', .62 - .03 * a, el=.15, out=.14); return p
    R.clip('dazed', 3.4, dazed, True)
    # The locker. He bends to the slats, and one arm goes in: shoulder, elbow, and it keeps coming.
    def reach(t, u):
        p = Pose(R); a = ease(t / .35); go = ease((t - .35) / .6); s = sin(t * 7) * go; p.move('hips', -.04 * a, -.20 * a, .30 * a).turn('hips', -.10 * a).turn('torso', -.22 * a, .10 * go).turn('chest', -.20 * a, .35 * go, -.12 * go).turn('neck', -.05 * a, -.2 * go).turn('neck2', .10 * a, -.25 * go, .15 * a).turn('head', .28 * a, -.1 * go, .55 * a).turn('jaw', -.12 * a - .08 * abs(s)); feet(p, {'R': (.0, 0, -.18, 0), 'L': (.02, 0, -.40, 0)})
        hand(p, 'R', (.05 + .05 * s, 1.20 - .10 * go + .05 * sin(t * 9) * go, .05 - .95 * go), euler((1.55, .3 * s, 0)), (.8, .3, .4)); hand(p, 'L', (-.26, 1.55, -.42), euler((2.9, 0, 0)), (-1, -.4, .2)); p.turn('gripR', 0, 0, -.35 - .45 * s); return p
    R.clip('reach', 1.6, reach)
    def lurk(t, u):  # fingertips walking down the slats
        p = Pose(R); a = sin(TAU * u); w = sin(TAU * u * 4); p.move('hips', .03 * a, -.22, .36).turn('torso', -.22, .05 * a).turn('chest', -.20, .08 * a).turn('neck', 0, .1 * a).turn('neck2', .08, .15 * a, .1 * a).turn('head', .30, .2 * a, .55 * a).turn('jaw', -.08 - .05 * w); feet(p, {'R': (.0, 0, -.34, 0), 'L': (.02, 0, -.44, 0)}); hand(p, 'R', (.17, 1.62 - .12 * (1 + a), -.36), euler((2.9, 0, 0)), (1, -.5, .2)); hand(p, 'L', (-.22, 1.42, -.36), euler((2.9, 0, 0)), (-1, -.5, .2)); p.turn('gripR', .2 * w).turn('gripL', -.2 * w); return p
    R.clip('lurk', 4.0, lurk, True)
    def caged(t, u):
        p = Pose(R); a = sin(TAU * u * 2); b_ = sin(TAU * u * 3 + 1); p.move('hips', .03 * a, -.36, .10).turn('torso', -.22, .1 * a).turn('chest', -.18, .12 * b_).turn('neck', -.05, .1 * a).turn('neck2', .1, .2 * b_).turn('head', .3, .3 * a, .5 * b_).turn('jaw', -.6 - .1 * a); feet(p, {'R': (.02, 0, .02, 0), 'L': (.02, 0, -.10, 0)}); n = sin(TAU * u * 6); hand(p, 'R', (.20, 1.45 + .08 * n, -.30 - .04 * n), euler((2.6, 0, 0)), (1, -.4, .2)); hand(p, 'L', (-.20, 1.40 - .08 * n, -.30 + .04 * n), euler((2.6, 0, 0)), (-1, -.4, .2)); return p
    R.clip('caged', 1.5, caged, True)
    def scare(t, u):
        p = Pose(R); a = ease(t / .13); q = sin(t * 60) * .02 * a; p.move('hips', 0, -.26 * a, 0).turn('torso', -.20 * a).turn('chest', -.16 * a).turn('neck', -.12 * a).turn('neck2', .1 * a + q).turn('head', .74 * a, q * 2, .45 * a + q).turn('jaw', -1.05 * a); feet(p, {'R': (.02, 0, .05, 0), 'L': (.02, 0, -.08, 0)}); hang(p, 'R', 1.35 * a, el=.7 * a, out=.40 * a); hang(p, 'L', 1.35 * a, el=.7 * a, out=.40 * a); p.turn('handR', .7 * a).turn('handL', .7 * a); return p
    R.clip('scare', .6, scare)
    def loom(t, u):  # arms straight down, only the head goes over, slowly, further than it should
        p = Pose(R); a = ease(u); p.turn('torso', .04).turn('chest', .05).turn('neck', .08).turn('neck2', .06, 0, .35 * a).turn('head', .02, 0, .85 * a).turn('jaw', -.06 - .18 * a); feet(p, {'R': (0, 0, 0, 0), 'L': (0, 0, 0, 0)}); hang(p, 'R', .03, el=.05); hang(p, 'L', .03, el=.05); return p
    R.clip('loom', 4.0, loom)
