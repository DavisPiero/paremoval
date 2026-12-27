"""The Landlord. The old devil, done properly: burnt red muscle in a black waistcoat, a goat from the belt down, a black goat's
head with a gentleman's even teeth in it, lyre horns, two lamps for eyes, and wings that have seen better centuries.
"""
from clay import *
from motion import *
import random
HIDE, CHAR, FUR, FUR2, WING, RIB, HORN, HOOF, GOLD, CLAW, VEST, CUFF = 0x6a2018, 0x2a1512, 0x1c1614, 0x322622, 0x3e1410, 0x521a14, 0x4a3c2a, 0x100d0c, 0x9a7428, 0x0e0a09, 0x18151a, 0x8a8272
WRIST = (.46, 2.03, .34); TIPS = [(.95, 1.62, .42), (.87, 1.16, .46), (.66, .84, .46), (.42, .78, .42)]

def make():
    c = Clay('landlord', 0.0070); c.tris = 19000; b = c.bone
    b('hips', None, (0, 1.16, .08)); b('torso', 'hips', (0, 1.28, .06)); b('chest', 'torso', (0, 1.54, .03)); b('neck', 'chest', (0, 1.83, .0)); b('head', 'neck', (0, 2.02, -.07)); b('jaw', 'head', (0, 2.035, -.10)); b('beard', 'jaw', (0, 1.925, -.29), spring=[50, 5, .8])
    for s, S in ((1, 'R'), (-1, 'L')):
        b(f'arm{S}', 'chest', (s * .245, 1.745, .02)); b(f'fore{S}', f'arm{S}', (s * .36, 1.22, .07)); b(f'hand{S}', f'fore{S}', (s * .43, .74, -.05)); b(f'grip{S}', f'hand{S}', (s * .44, .63, -.06)); b(f'ear{S}', 'head', (s * .092, 2.165, -.05), spring=[70, 5, .9])
        b(f'leg{S}', 'hips', (s * .125, 1.10, .10)); b(f'shin{S}', f'leg{S}', (s * .195, .74, -.10)); b(f'hock{S}', f'shin{S}', (s * .195, .40, .22)); b(f'foot{S}', f'hock{S}', (s * .20, .085, .07))
        b(f'wing{S}', 'chest', (s * .11, 1.72, .17)); b(f'peak{S}', f'wing{S}', (s * WRIST[0], WRIST[1], WRIST[2]))
        for i in range(4): t = A((s * TIPS[i][0], *TIPS[i][1:])); w = A((s * WRIST[0], *WRIST[1:])); b(f'rib{i}{S}', f'peak{S}', w + (t - w) * .05, spring=[60, 7, .22])
    b('keys', 'hips', (.20, 1.15, -.115), spring=[40, 3, 1.2])
    c.style(col=HIDE, stuff='skin', wet=.34, k=.035)
    c.tube([(0, 1.10, .08), (0, 1.22, .07), (0, 1.34, .05), (0, 1.48, .045)], [(.150, .118), (.142, .105), (.128, .092), (.150, .105)], ['hips', 'hips', 'torso', 'torso'])
    c.tube([(0, 1.44, .045), (0, 1.58, .04), (0, 1.70, .035), (0, 1.79, .03)], [(.150, .100), (.188, .128), (.192, .125), (.120, .085)], ['torso', 'chest', 'chest', 'chest'], k=.04)
    c.tube([(0, 1.77, .02), (0, 1.90, -.015), (0, 2.04, -.055)], [(.075, .078), (.062, .068), (.066, .07)], ['chest', 'neck', 'head'], k=.04)
    def meat(s, S):
        c.egg((s * .088, 1.640, -.068), (.092, .068, .036), 'chest', rot=(.25, 0, s * .18), k=.012)   # breast
        for i in range(4): c.egg((s * .036, 1.515 - i * .064, -.054 + i * .003), (.033, .029, .022), 'torso' if i else 'chest', k=.009)   # the ladder
        c.tube([(s * .128, 1.50, -.01), (s * .130, 1.38, .01), (s * .112, 1.26, .005)], [(.030, .045), (.026, .05), (.024, .04)], 'torso', k=.02)
        for i in range(4): c.tube([(s * .180, 1.60 - i * .040, .03), (s * .150, 1.575 - i * .040, -.045)], [.012, .008], 'chest', k=.012)
        c.tube([(s * .035, 1.80, .045), (s * .13, 1.82, .04), (s * .23, 1.785, .025)], [(.045, .04), (.045, .045), (.045, .05)], ['chest', 'chest', f'arm{S}'], k=.035)
        c.tube([(s * .045, 1.775, -.055), (s * .040, 1.92, -.075), (s * .066, 2.04, -.055)], [.013, .015, .013], ['chest', 'neck', 'head'], k=.016); c.tube([(s * .012, 1.765, -.082), (s * .10, 1.785, -.075), (s * .20, 1.80, -.01)], [.011, .012, .012], 'chest', k=.014)
        c.stroke([(s * .02, 1.612, -.100), (s * .088, 1.572, -.098), (s * .165, 1.60, -.068)], .008, -.007, CHAR)
    both(meat); c.stroke([(0, 1.70, -.09), (0, 1.50, -.075), (0, 1.27, -.04)], .008, -.007, CHAR)
    both(lambda s, S: side(c, s, S)); both(lambda s, S: wing(c, s, S)); head(c); dress(c); rnd = random.Random(4)
    for i in range(46):  # mane down the back of the neck
        a = rnd.uniform(-1.5, 1.5); y = rnd.uniform(1.80, 2.22); p = A((sin(a) * .078, y, .045 - (y - 1.8) * .20 + cos(a) * .045)); d = unit((sin(a) * .8, -.6, cos(a) + .3)); L = rnd.uniform(.09, .19); c.spike([p, p + d * L * .5, p + d * L + A((0, -L * .4, 0))], [.018, .013, .001], 'chest' if y < 1.84 else 'neck' if y < 1.98 else 'head', (FUR, FUR2), n=3, flat=.45, side=(cos(a), 0, -sin(a)))
    for i in range(54):  # where the man stops
        a = TAU * i / 54 + rnd.uniform(-.05, .05); y = 1.115 + rnd.uniform(-.03, .03); p = A((sin(a) * .160, y, .08 + cos(a) * .135)); L = rnd.uniform(.09, .18); c.spike([p, p + A((sin(a) * .02, -L * .5, cos(a) * .02)), p + A((0, -L, 0))], [.022, .016, .001], 'hips', (FUR, FUR2), n=3, flat=.4, side=(cos(a), 0, -sin(a)))
    K = A((.200, 1.14, -.120)); c.lathe([(.040, -.004), (.045, 0), (.040, .004), (.035, 0), (.040, -.004)], K - A((0, .04, 0)), (.5, 0, 1), 'keys', GOLD, n=14, wet=.7)
    for i in range(6): a = (i - 2.5) * .22; p = K + A((a * .06, -.078, a * .05)); d = unit((a * .6, -1, a * .2)); L = .085 + .03 * jag(i); c.spike([p, p + d * L], [.0045, .0045], 'keys', GOLD if i % 2 else 0x4a4640, n=4, wet=.6); c.spike([p + d * L * .82, p + d * L * .82 + A((.022, 0, .006))], [.007, .007], 'keys', GOLD if i % 2 else 0x4a4640, n=4, flat=.4, wet=.6)
    c.paintif(lambda q: np.clip(fbm(q, 6) * 2.4 - .25, 0, 1) * (q[:, 1] > 1.1) * (q[:, 1] < 2.0), CHAR, .75)
    fold = [[f'rib{i}{S}', 0, 0, sg * z] for i, z in enumerate((-.75, -.42, -.2, 0)) for S, sg in (('R', 1), ('L', -1))]
    c.how = dict(tall=2.5, wide=1.05, nose=.36, mass=1.3, turn=6, look=1.0, quick=6, feet=['footR', 'footL'], legs=[[f'leg{S}', f'shin{S}', f'hock{S}'] for S in 'RL'], gaze=[['neck', .4], ['head', .6]], door=dict(drop=.20, torso=-.14, chest=-.20, neck=-.14, head=.40, low=.4, more=[['wingR', 0, .5, -.25], ['wingL', 0, -.5, .25]] + fold))
    return c

def dress(c):
    # He dresses for the rent. Two hard-edged fronts, a back, a belt with a buckle.
    def front(q):
        rows = []
        for i in range(9):
            t = i / 8; y = 1.745 - t * .52; row = []
            for j in range(7):
                u = j / 6; a = (.36 + .22 * t * t + .16 * (1 - t)) * (1 - u) + 1.62 * u; d = A((q * sin(a), 0, -cos(a))); o = A((0, y - (.07 * u * u * t if j else 0) - (.05 if j == 1 and i == 8 else 0), .035)); r = np.linspace(.05, .34, 100, dtype=np.float32); fld = c.field(o + d * r[:, None], [p for p in c.parts if p.bone != f'arm{"R" if q > 0 else "L"}' and not (isinstance(p.bone, list) and any(str(x).startswith(('arm', 'fore', 'wing')) for x in p.bone))]); k = np.flatnonzero(fld > 0); row.append(o + d * ((r[k[0]] if len(k) else .2) + .012))
            rows.append(row)
        c.sheet(rows, lambda i, j: 'chest' if i < 5 else 'torso', VEST, .12, .007)
        for i in range(3): p = rows[3 + i * 2][0]; c.ball(A(p) + A((q * .012, 0, -.006)), (.009, .009, .005), 'chest' if i < 1 else 'torso', GOLD, .8, 8)
    both(lambda q, S: front(q)); c.belt(1.215, .020, 'hips', 0x120e0e, about=(0, .07), n=30, out=.006, reach=.4, wet=.3)
    c.sheet([[(-.030, 1.245, -.062), (.030, 1.245, -.062)], [(-.030, 1.185, -.066), (.030, 1.185, -.066)]], 'hips', GOLD, .8, .012); c.sheet([[(-.017, 1.232, -.070), (.017, 1.232, -.070)], [(-.017, 1.198, -.073), (.017, 1.198, -.073)]], 'hips', 0x120e0e, .3, .008)

def side(c, s, S):
    arm, fore, hand, leg, shin, hock, ft = (f'{n}{S}' for n in ('arm', 'fore', 'hand', 'leg', 'shin', 'hock', 'foot')); at = c.at; a, e, w = at(arm), at(fore), at(hand); c.style(col=HIDE, stuff='skin', wet=.34, k=.028, rough=1)
    c.egg(a + A((s * .004, .004, -.004)), (.075, .080, .078), arm, k=.03); c.tube([a, lerp(a, e, .4), lerp(a, e, .8), e], [(.058, .062), (.054, .060), (.038, .042), (.038, .040)], [arm, arm, arm, fore]); c.egg(lerp(a, e, .45) + A((0, 0, -.026)), (.036, .085, .032), arm, k=.02); c.egg(lerp(a, e, .38) + A((s * .006, 0, .030)), (.036, .10, .030), arm, k=.02)
    c.tube([e, lerp(e, w, .25), lerp(e, w, .75), w], [(.040, .042), (.047, .050), (.027, .028), (.030, .023)], [fore, fore, fore, hand], col=[HIDE, HIDE, CHAR, CHAR], k=.02)
    d = unit(w - e); p = lerp(e, w, .80); c.lathe([(.036, -.034), (.044, -.030), (.047, .026), (.041, .032), (.034, .028)], p, d, fore, CUFF, n=14, wet=.08); c.ball(p + A((s * .047, -.004, 0)), .0075, fore, GOLD, .9, 8)
    c.hand(w, (s * .06, -1, -.10), (-s * .25, 0, 1), S, long=.225, wide=.043, r=.0118, claw=.062, col=CHAR, nail=CLAW, curl=.20, spread=.15, knuckle=1.4); c.zone(at(f'grip{S}') - A((0, .06, 0)), .19, .7)
    for i in (0, 2): p = at(f'grip{S}') + A((s * (.012 - i * .014), -.052, -.004)); c.lathe([(.0135, -.004), (.0158, 0), (.0135, .004)], p, (0, -1, 0), f'grip{S}', GOLD, n=9, wet=.8)
    h, k, q, f = at(leg), at(shin), at(hock), at(ft); c.style(col=FUR, stuff='fur', wet=.05, k=.045, rough=1.1)
    c.tube([h + A((0, .02, .02)), lerp(h, k, .4), k], [(.135, .165), (.120, .145), (.070, .080)], ['hips', leg, shin]); c.tube([k, lerp(k, q, .35) + A((0, 0, .02)), lerp(k, q, .8), q], [(.068, .078), (.066, .078), (.035, .042), (.034, .042)], [shin, shin, shin, hock], k=.03); c.tube([q + A((0, .025, .02)), q, lerp(q, f, .5), f + A((0, .05, .01))], [(.022, .028), (.034, .040), (.029, .032), (.038, .036)], [hock, hock, hock, ft], k=.02)
    rnd = random.Random(8 + s)
    for i in range(44): t = rnd.random(); p0 = lerp(h, k, t) if t < 1 else k; a_ = rnd.uniform(0, TAU); r = .125 - t * .055; p = p0 + A((sin(a_) * r, .02, cos(a_) * r)); L = rnd.uniform(.08, .16); c.spike([p, p + A((sin(a_) * .02, -L * .5, cos(a_) * .02 + .01)), p + A((sin(a_) * .012, -L, cos(a_) * .012 + .02))], [.022, .016, .001], leg, (FUR, 0x3a2a24), n=3, flat=.4, side=(cos(a_), 0, -sin(a_)))
    for i in range(16): a_ = TAU * i / 16; p = f + A((sin(a_) * .034, .060, cos(a_) * .034)); c.spike([p, p + A((sin(a_) * .025, -.030, cos(a_) * .025)), p + A((sin(a_) * .032, -.070, cos(a_) * .032))], [.012, .010, .001], ft, (FUR, 0x3a2a24), n=3, flat=.4, side=(cos(a_), 0, -sin(a_)))
    for d in (-1, 1): c.tube([f + A((d * .020, .035, .03)), f + A((d * .024, -.010, -.01)), f + A((d * .024, -.055, -.065))], [(.022, .036), (.027, .042), (.024, .030)], ft, col=HOOF, stuff='shell', wet=.6, k=.004)


def wing(c, s, S):
    W_, P_ = f'wing{S}', f'peak{S}'; sh = A((s * .11, 1.72, .17)); pk = A((s * WRIST[0], *WRIST[1:])); c.style(col=RIB, stuff='wet', wet=.3, k=.02)
    c.tube([(s * .06, 1.66, .12), sh, lerp(sh, pk, .5) + A((s * .03, -.035, .02)), pk], [(.045, .045), (.040, .044), (.028, .032), (.028, .030)], ['chest', W_, W_, P_]); c.spike([pk, pk + A((s * .02, .08, -.02)), pk + A((s * .01, .13, -.09))], [.022, .015, .001], P_, CLAW, n=6, wet=.6, sub=2)
    T = [A((s * x, y, z)) for x, y, z in TIPS]; bow = [A((s * .13, .13, .03)), A((s * .14, .10, .04)), A((s * .09, .04, .05)), A((s * .03, 0, .05))]; at_ = lambda j, t: pk + (T[j] - pk) * t + bow[j] * sin(PI * min(1, t)) * .8
    for j in range(4): c.spike([at_(j, t) for t in (0, .15, .35, .45, .55, .75, .92, 1.03)], [.021, .015, .013, .0155, .012, .009, .006, .001], [P_] * 5 + [f'rib{j}{S}'] * 35, RIB, n=5, wet=.3)
    m, gap = 9, 4; tear = random.Random(3 + s); C = 4 * gap + 1; rows = []; body = lambda t: A((s * .10, 1.64 - .40 * t, .145 + .01 * t))
    for i in range(m):
        t = i / (m - 1); row = []
        for j in range(C):
            k = min(3, j // gap); u = j / gap - k; a, b_ = at_(k, t), (at_(k + 1, t) if k < 3 else lerp(sh, pk, .6 * (1 - t)) * (1 - t) + body(t) * t); sag = sin(PI * u); p = a + (b_ - a) * u + A((0, 0, .035)) * sag * t; p[1] += sag * .11 * t ** 4 + (.09 * tear.random() * sag if i == m - 1 else 0); row.append(p)
        rows.append(row)
    gone = {(5, 1), (5, 2), (6, 1), (4, 9), (5, 9), (6, 6), (3, 13)} if s > 0 else {(6, 2), (5, 6), (5, 5), (6, 5), (4, 10), (6, 13)}
    c.sheet(rows, lambda i, j: P_ if i == 0 and j < C - 2 else ('chest' if i < 5 else 'torso') if j == C - 1 else f'rib{min(3, int(j / gap + .5))}{S}', WING, wet=.35, thick=.006, hole=lambda i, j: (i, j) in gone)

def head(c):
    H, J = 'head', 'jaw'; c.style(col=FUR, stuff='fur', wet=.15, k=.028, rough=.5)
    y0, zh = 2.0, -.12
    c.egg((0, 2.16, -.08), (.098, .100, .118), H); c.tube([(0, 2.145, -.15), (0, 2.110, -.225), (0, 2.072, -.300), (0, 2.062, -.330)], [(.080, .066), (.064, .052), (.050, .036), (.040, .024)], H, k=.03)
    c.egg((0, 2.074, -.342), (.036, .024, .018), H, col=0x0c0808, stuff='wet', wet=1, k=.012)
    def f(s, S):
        c.cut('egg', (s * .018, 2.074, -.358), (.007, .010, .012), H, k=.006, col=0x050303, stuff='plain')
        c.tube([(s * .018, 2.205, -.185), (s * .055, 2.203, -.175), (s * .092, 2.180, -.130)], [.017, .021, .015], H, k=.014); c.tube([(s * .090, 2.115, -.12), (s * .078, 2.085, -.190), (s * .054, 2.075, -.265)], [.020, .019, .012], H, k=.014)
        c.cut('egg', (s * .062, 2.155, -.200), (.025, .021, .030), H, k=.009, col=0x0a0405, stuff='plain'); c.eye((s * .060, 2.155, -.180), .0195, H, 0x7a2408); c.glint((s * .0615, 2.155, -.1965), .0125); c.stroke([(s * .035, 2.17, -.215), (s * .044, 2.12, -.255), (s * .036, 2.095, -.295)], .005, -.005, 0x0c0808)
        c.tube([(s * .088, 2.070, -.10), (s * .080, 1.985, -.160), (s * .052, 1.945, -.255), (s * .016, 1.935, -.315)], [(.016, .032), (.017, .030), (.018, .022), (.019, .018)], J, k=.018)
        # Lyre horns, ringed all the way out
        P = [A((s * x, y, z)) for x, y, z in ((.055, 2.22, -.08), (.115, 2.36, -.04), (.215, 2.46, .03), (.335, 2.50, .08), (.430, 2.45, .07), (.462, 2.36, .0), (.420, 2.28, -.075))]; R_ = [.050, .045, .039, .031, .023, .014, .002]; n = 30; Q, r = [], []
        for i in range(n + 1): t = i / n * 6; j = min(5, int(t)); u = t - j; p0, p1, p2, p3 = P[max(0, j - 1)], P[j], P[j + 1], P[min(6, j + 2)]; Q.append(.5 * (2 * p1 + (p2 - p0) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (3 * p1 - p0 - 3 * p2 + p3) * u ** 3)); r.append(float(np.interp(t, range(7), R_)) * (1 + (.11 if i % 2 else -.02) * (t < 5.2)))
        c.spike(Q, r, H, HORN, n=8, wet=.25)
        c.tube([(s * .088, 2.165, -.05), (s * .150, 2.160, -.035), (s * .225, 2.120, -.030)], [(.014, .020), (.012, .034), (.004, .008)], f'ear{S}', col=[FUR, FUR, 0x3a2420], side=(0, 0, 1), k=.014)
    both(f); c.tube([(-.016, 1.935, -.318), (.016, 1.935, -.318)], .019, J, side=(0, 1, 0), k=.012)
    # The smile. Square, even, and too many of them; it goes most of the way round.
    c.cut('tube', [(-.092, 2.062, -.165), (-.066, 2.022, -.262), (0, 2.010, -.325), (.066, 2.022, -.262), (.092, 2.062, -.165)], [(.030, .010), (.030, .022), (.030, .026), (.030, .022), (.030, .010)], H, side=(0, 0, 1), k=.007, col=0x1c0405, stuff='gore', wet=1); c.cut('tube', [(0, 2.01, -.16), (0, 2.008, -.26)], [(.055, .026), (.045, .024)], H, k=.008, col=0x1c0405, stuff='gore', wet=1)
    c.tube([(0, 1.992, -.14), (0, 1.978, -.24), (0, 1.975, -.285)], [(.040, .012), (.030, .010), (.016, .006)], J, col=0x4a1616, stuff='wet', wet=1, k=.008)
    def tooth(x, y, z, a, h, bn): c.sheet([[A((x, y + h / 2, z)) + A((cos(a) * q * .0062, 0, sin(a) * q * .0062)) for q in (-1, 1)], [A((x, y - h / 2, z)) + A((cos(a) * q * .0062, 0, sin(a) * q * .0062)) for q in (-1, 1)]], bn, 0xb8a67c, .8, .009)
    for i in range(18):
        u = i / 17 * 2 - 1; a = u * 1.25; X = sin(a) * .084; Z = -.158 - cos(a) * .150; tooth(X, 2.026 + u * u * .036, Z, a, .031, H)
        if abs(u) < .92: tooth(X * .94, 1.988 + u * u * .034, Z + .008, a, .028, J)
    rnd = random.Random(9)
    for i in range(30): x = rnd.uniform(-.034, .034); L = rnd.uniform(.12, .25); z = -.295 + rnd.uniform(-.03, .04); c.spike([(x, 1.935, z), (x * 1.1, 1.91 - L * .5, z + .004), (x * .4, 1.91 - L, z + .02)], [.013, .009, .001], 'beard', (FUR, FUR2), n=3, flat=.5)
    for i in range(14): x = (rnd.random() - .5) * .10; c.spike([(x, 2.25, -.12 + rnd.random() * .08), (x * 1.2, 2.235, -.20), (x * 1.1, 2.19 - rnd.random() * .03, -.222)], [.013, .010, .001], H, (FUR, FUR2), n=3, flat=.5)
    c.zone((0, 2.08, -.24), .19, 1)

def move(R):
    at = {k: np.array(v) for k, v in R.at.items()}; FOOT = {S: at[f'foot{S}'] for S in 'RL'}; HAND = {S: at[f'hand{S}'] for S in 'RL'}; sg = {'R': 1, 'L': -1}
    def feet(p, off):
        for S in 'RL': x, y, f, r = off[S]; p.leg3(f'leg{S}', f'shin{S}', f'hock{S}', f'foot{S}', FOOT[S] + (sg[S] * x, y, -f), (sg[S] * .25, .1, -1), r * .7, euler((r, 0, 0)))
    ST = {'R': (0, 0, .05, 0), 'L': (0, 0, -.05, 0)}
    HOLD = (.30, 1.24, -.22)   # where a hand waits when it is about to do something
    def arm(p, S, x=0, y=0, f=0, r=0, z=0, g=0, tw=0): p.reach(f'arm{S}', f'fore{S}', f'hand{S}', np.array(HOLD) * (sg[S], 1, 1) + (sg[S] * x, y, -f), (sg[S], -.5, .5), R=euler((r + 1.25, sg[S] * tw, sg[S] * z))); p.turn(f'grip{S}', g)
    def hang(p, S, x=0, el=.16, out=.02, g=-.05): p.turn(f'arm{S}', x, 0, sg[S] * out).turn(f'fore{S}', el).turn(f'grip{S}', g)
    def wings(p, a=0, fl=0, back=0):  # a: 0 an overcoat, .4 at ease, 1 the whole width of the hall
        g = (a - .4) / .6
        for S in 'RL':
            q = sg[S]; p.turn(f'wing{S}', back, q * (-.35 * min(0, g)), q * (.32 * g + fl * .3)).turn(f'peak{S}', 0, 0, q * fl * .3)
            for i, (o, k) in enumerate(((.95, .72), (.80, .40), (.58, .18), (.32, .0))): p.turn(f'rib{i}{S}', 0, 0, q * ((o if g > 0 else k) * g + fl * (.45 - .1 * i)))
    def idle(t, u):  # counts his fingers. The coat breathes
        p = Pose(R); a = sin(TAU * u); br = sin(TAU * u * 2); K = u * 4; tp = [max(0, sin(TAU * (K - i * .2))) ** 6 for i in range(3)]; p.move('hips', .03 * a, -.02 + .008 * br).turn('hips', .02, 0, .03 * a).turn('torso', .025 * br).turn('chest', -.02 + .025 * br, .04 * a).turn('neck', -.04, .10 * sin(TAU * u + 1)).turn('head', .04 - .03 * br, .25 * sin(TAU * u + .7), .05 * a).turn('jaw', -.02 - .05 * max(0, sin(TAU * u * 3)) ** 3); feet(p, ST); hang(p, 'R', .06 + .02 * a, .22, .05, -.10 - .30 * tp[0]); hang(p, 'L', .02 - .02 * a, .18, .05, -.10 - .30 * tp[1]); wings(p, .34 + .05 * br); return p
    R.clip('idle', 6.0, idle, True)
    W = 1.35
    def walk(t, u):  # hooves placed like a man crossing his own drawing room: heel-less, upright, belly swinging a moment late
        p = Pose(R); f = {S: foot(u + (0 if S == 'R' else .5), .62, W, .16, .6) for S in 'RL'}; a, k = sin(TAU * u), cos(TAU * u); d = cos(TAU * 2 * (u - .10)); p.move('hips', -.045 * a, -.04 + .028 * d).turn('hips', -.02, .14 * k, .06 * a).turn('torso', .05 + .04 * cos(TAU * 2 * (u - .25)), -.08 * cos(TAU * (u - .1)), -.07 * sin(TAU * (u - .12))).turn('chest', -.02, -.12 * k, .0).turn('neck', -.05 * d, .04 * k).turn('head', .05 * cos(TAU * 2 * (u - .2)), .03 * k, -.02 * a).turn('jaw', -.03); feet(p, {S: (-.04, f[S][1], f[S][0], f[S][2]) for S in 'RL'}); hang(p, 'R', .06 - .34 * k, .26 - .14 * cos(TAU * u - .7), .05, -.15); hang(p, 'L', .06 + .34 * k, .26 + .14 * cos(TAU * u - .7), .05, -.15); wings(p, .30 + .07 * cos(TAU * 2 * (u - .3)), .04 * a); return p
    R.clip('walk', 1.18, walk, True, W)
    G = 2.9
    def run(t, u):  # great bounds, coat thrown open, and each beat of it lifts him
        p = Pose(R); f = {S: foot(u + (0 if S == 'R' else .5), .32, G, .30, .9) for S in 'RL'}; a, k = sin(TAU * u), cos(TAU * u); d = sin(TAU * 2 * (u - .02)); p.move('hips', -.03 * a, -.08 - .07 * d).turn('hips', -.16, .16 * k, .06 * a).turn('torso', -.08 + .05 * sin(TAU * 2 * (u - .15)), -.10 * k).turn('chest', -.12, -.14 * k, -.05 * a).turn('neck', -.12 - .05 * d).turn('head', .32 + .04 * d, .05 * k).turn('jaw', -.35 - .1 * d); feet(p, {S: (-.04, f[S][1], f[S][0], f[S][2]) for S in 'RL'}); arm(p, 'R', .05, .28 + .06 * d, .34 + .08 * k, 1.0, .1, .2); arm(p, 'L', .05, .28 - .06 * d, .34 - .08 * k, 1.0, .1, .2); wings(p, .55 + .22 * d, -.16 * d, -.25); return p
    R.clip('run', .54, run, True, G)
    k_ = keyed([(0, dict(w=.34, h=0, hp=0, n=0, hd=0, j=-.03, a=0)), (.25, dict(w=.10, h=-.08, hp=-.08, n=-.15, hd=-.05, j=-.02, a=-.1)), (.55, dict(w=1.0, h=.03, hp=.10, n=.15, hd=.12, j=-.55, a=1)), (.92, dict(w=.95, h=.02, hp=.08, n=.10, hd=.08, j=-.60, a=1)), (1.2, dict(w=.5, h=-.06, hp=-.10, n=-.1, hd=.15, j=-.3, a=.5))])
    def notice(t, u):  # opens the coat: there is a great deal more of him than you were led to believe
        o = k_(t); p = Pose(R); q = sin(t * 48) * .015 * bump(t, .4, .6, 1.1); a = o['a']; p.move('hips', 0, o['h']).turn('hips', o['hp']).turn('torso', o['hp'] * .5).turn('chest', o['hp'] * .6, q).turn('neck', o['n']).turn('head', o['hd'], q * 2, q * 2).turn('jaw', o['j']); feet(p, ST); arm(p, 'R', .10 + .26 * a, -.42 + .50 * a, -.16, -1.0 + 1.6 * a, .5 * a, .2 * a); arm(p, 'L', .10 + .26 * a, -.42 + .50 * a, -.16, -1.0 + 1.6 * a, .5 * a, .2 * a); wings(p, o['w'], q * 2); return p
    R.clip('notice', 1.2, notice)
    def gloat(t, u):  # takes you by the collar, folds the coat round you both, and helps himself
        p = Pose(R); w = ease(t / .14) * (1 - ease((t - 1.75) / .4)); q = sin(t * 11) * w; p.move('hips', 0, -.06 * w).turn('hips', -.10 * w).turn('chest', -.12 * w).turn('neck', -.22 * w + .05 * q).turn('head', .20 * w + .08 * q, .08 * q, .3 * sin(t * 3) * w).turn('jaw', (-.35 - .2 * abs(q)) * w); feet(p, ST); arm(p, 'R', -.12 * w, .32 * w, .42 * w, .9 * w, 0, -.35 * w); arm(p, 'L', -.12 * w, (.10 + .10 * q) * w, .40 * w, .6 * w, 0, -.35 * w)
        for S in 'RL':
            q = sg[S]; p.turn(f'wing{S}', -.35 * w, q * .9 * w, q * .15 * w)   # round you both, like a coat
            for i in range(4): p.turn(f'rib{i}{S}', .30 * w, 0, q * (.35 - .08 * i) * w)
        return p
    R.clip('gloat', 2.2, gloat)
    def windup(t, u):
        p = Pose(R); a = ease(t / .4); q = sin(t * 34) * .02 * a; p.move('hips', 0, -.12 * a, .08 * a).turn('hips', -.05 * a).turn('chest', -.10 * a).turn('neck', -.20 * a).turn('head', -.20 * a, q * 2); feet(p, {'R': (0, .05 * max(0, sin(t * 19)) * a, .05, 0), 'L': (0, 0, -.05, 0)}); arm(p, 'R', .15 * a, .1 * a, -.10 * a, .3 * a); arm(p, 'L', .15 * a, .1 * a, -.10 * a, .3 * a); wings(p, .34 + .30 * a, .1 * a + q, -.2 * a); return p
    R.clip('windup', .65, windup)
    def dazed(t, u):  # down on his knees in his own coat
        p = Pose(R); a = sin(TAU * u); p.move('hips', .02 * a, -.55, .10).turn('hips', -.05, 0, .06 * a).turn('torso', -.12).turn('chest', -.20 + .03 * a).turn('neck', -.35).turn('head', -.15 + .05 * a, .15 * a, .22).turn('jaw', -.35 - .06 * a); feet(p, {'R': (.10, 0, -.02, 0), 'L': (.10, 0, -.10, 0)}); arm(p, 'R', .08, -.55 , .16, .3, .1, -.2); arm(p, 'L', .10, -.60, .08, .3, .1, -.2); wings(p, .16 + .04 * a, -.1, .1); return p
    R.clip('dazed', 3.0, dazed, True)
    def lurk(t, u):  # tries his keys, one after another; there is one for this
        p = Pose(R); a = sin(TAU * u); q = sin(TAU * u * 6); p.move('hips', 0, -.10).turn('hips', -.06).turn('chest', -.12, .05 * a).turn('neck', -.10, .10 * a).turn('head', .05, .18 * a, .20 * a).turn('jaw', -.05); feet(p, {'R': (0, 0, -.10, 0), 'L': (0, 0, -.16, 0)}); arm(p, 'R', -.12, -.10, .22, .3 , .35 * q, -.5); arm(p, 'L', .02, .38, .20, 1.5, 0, .1); wings(p, .18); return p
    R.clip('lurk', 4.0, lurk, True)
    def caged(t, u):
        p = Pose(R); a = sin(TAU * u * 2); b_ = cos(TAU * u * 3); p.move('hips', .03 * a, -.06).turn('hips', 0, .15 * a).turn('chest', -.05, .20 * a, .08 * b_).turn('neck', .1 * b_, .2 * a).turn('head', .15, .3 * b_, .25 * a).turn('jaw', -.5); feet(p, ST); arm(p, 'R', .05, .25 + .1 * a, .14, 1.4, .1, -.4); arm(p, 'L', .05, .25 - .1 * a, .14, 1.4, .1, -.4); wings(p, .30 + .20 * b_, .15 * a); return p
    R.clip('caged', 1.4, caged, True)
    def scare(t, u):
        p = Pose(R); a = ease(t / .12); q = sin(t * 56) * .02 * a; p.turn('hips', -.05 * a).turn('chest', -.10 * a).turn('neck', -.18 * a).turn('head', .30 * a, q * 2, .15 * a + q).turn('jaw', -.70 * a); feet(p, ST); arm(p, 'R', .22 * a, .40 * a, .18 * a, 1.5 * a, .4 * a, .3); arm(p, 'L', .22 * a, .40 * a, .18 * a, 1.5 * a, .4 * a, .3); wings(p, .34 + .6 * a, q * 2, -.25 * a); return p
    R.clip('scare', .6, scare)
    def loom(t, u):  # the coat comes open by itself, very slowly, and he looks down his nose
        p = Pose(R); a = ease(u); p.turn('chest', .04 * a).turn('neck', .06 * a).turn('head', -.10 * a, 0, .10 * a).turn('jaw', -.10 * a); feet(p, ST); hang(p, 'R', .02, .12, .05 + .06 * a, .1 * a); hang(p, 'L', .02, .12, .05 + .06 * a, .1 * a); wings(p, .30 + .70 * a); return p
    R.clip('loom', 4.0, loom)
