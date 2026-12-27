"""The Stowaway. David's pictures lead: a starved man-shape crouched over its own knees, a long smooth head with no eyes, pipes
in its back, a whip of vertebrae behind, and a mouth inside its mouth. Still wearing the last crewman's tag, as the old one did.
"""
from clay import *
from motion import *
SHELL, DOME, RIB, DARK, GUM, MEAT, TOOTH, CLAW = 0x20242e, 0x262f3c, 0x363e4c, 0x11131a, 0x5e3438, 0x6e4a48, 0xa8a28c, 0x101218
TAIL = [(0, .85, .33), (0, .74, .54), (0, .64, .78), (0, .62, 1.02), (0, .74, 1.24), (0, .95, 1.36)]; TIP = (0, 1.20, 1.30)

def make():
    c = Clay('stowaway', 0.0056); c.tris = 17000; b = c.bone
    b('hips', None, (0, .86, .22)); b('torso', 'hips', (0, .98, .12)); b('chest', 'torso', (0, 1.20, -.03)); b('neck', 'chest', (0, 1.40, -.20)); b('head', 'neck', (0, 1.50, -.34)); b('jaw', 'head', (0, 1.468, -.40)); b('inner', 'head', (0, 1.43, -.80)); b('drool', 'jaw', (0, 1.40, -.56), spring=[30, 3, 1.2])
    for i, p in enumerate(TAIL): b(f'tail{i}', f'tail{i - 1}' if i else 'hips', p, spring=[55 - i * 5, 6, .35])
    for s, S in ((1, 'R'), (-1, 'L')):
        b(f'arm{S}', 'chest', (s * .205, 1.30, -.08)); b(f'fore{S}', f'arm{S}', (s * .36, .94, .06)); b(f'hand{S}', f'fore{S}', (s * .40, .54, -.18)); b(f'grip{S}', f'hand{S}', (s * .40, .42, -.19))
        b(f'leg{S}', 'hips', (s * .10, .84, .22)); b(f'shin{S}', f'leg{S}', (s * .19, .53, -.12)); b(f'hock{S}', f'shin{S}', (s * .195, .28, .22)); b(f'foot{S}', f'hock{S}', (s * .20, .07, .08))
    b('tag', 'chest', (0, 1.28, -.215), spring=[35, 3, 1])
    c.style(col=SHELL, stuff='shell', wet=.75, k=.024, rough=1.1)
    # A trunk like machinery that was once a man: pelvis, a waist you could close a hand round, a cage.
    c.tube([(0, .80, .24), (0, .88, .215), (0, .98, .12), (0, 1.08, .03)], [(.082, .062), (.096, .072), (.052, .046), (.066, .058)], ['hips', 'hips', 'torso', 'torso'], col=[SHELL, SHELL, DARK, DARK])
    c.tube([(0, 1.05, .05), (0, 1.17, -.02), (0, 1.30, -.09), (0, 1.38, -.16)], [(.085, .075), (.120, .092), (.118, .086), (.062, .056)], ['torso', 'chest', 'chest', 'neck'], col=[DARK, SHELL, SHELL, SHELL], k=.03)
    c.tube([(0, 1.36, -.14), (0, 1.44, -.21), (0, 1.52, -.30), (0, 1.555, -.37)], [(.050, .054), (.038, .044), (.040, .046), (.052, .05)], ['neck', 'neck', 'head', 'head'], col=[SHELL, DARK, DARK, SHELL], stuff='wet')
    for i in range(5): x = (i - 2) * .020; c.tube([(x * 1.5, 1.35, -.21), (x, 1.44, -.255 + abs(x) * .6), (x * 1.2, 1.51, -.35 + abs(x) * .5)], .0075, ['neck', 'neck', 'head'], col=RIB, k=.008)
    for i in range(12):  # each vertebra a hook
        t = i / 11; P = [(.86, .29), (.97, .185), (1.10, .10), (1.24, .055), (1.36, -.03), (1.44, -.13)]; q = t * 4.99; j = int(q); y, z = lerp(P[j], P[j + 1], q - j); bn = 'hips' if t < .15 else 'torso' if t < .45 else 'chest' if t < .85 else 'neck'
        c.egg((0, y, z), (.018, .017, .026), bn, col=RIB, k=.012); c.spike([(0, y, z), (0, y + .018, z + .030), (0, y + .012, z + .062 - abs(t - .5) * .04)], [.013, .010, .001], bn, CLAW, n=4, flat=1.6, wet=.8)
    both(lambda s, S: side(c, s, S)); tail(c); head(c)
    # What is left of the crewman: a cord and a tag.
    c.spike([(-.055, 1.40, -.14), (-.045, 1.34, -.215), (0, 1.285, -.235), (.045, 1.34, -.215), (.055, 1.40, -.14)], .0035, 'chest', 0x6a6458, n=4, wet=.2, sub=2)
    c.sheet([[(-.019, 1.284, -.240), (.019, 1.284, -.240)], [(-.019, 1.232, -.246), (.019, 1.232, -.246)]], 'tag', 0xa8842c, .5, .004); c.sheet([[(-.013, 1.268, -.2445), (.013, 1.268, -.2445)], [(-.013, 1.258, -.2455), (.013, 1.258, -.2455)]], 'tag', 0x8a2018, .4, .003)
    c.how = dict(tall=1.6, wide=.95, nose=.42, mass=.8, turn=11, look=1.1, quick=15, face=[0, 1.45, -.62], feet=['footR', 'footL'], legs=[[f'leg{S}', f'shin{S}', f'hock{S}'] for S in 'RL'], gaze=[['neck', .4], ['head', .6]], door=dict(drop=.18, torso=-.12, chest=-.10, neck=-.08, head=.24, low=.4))
    return c

def tail(c):
    P = TAIL + [TIP]; R = [.046, .038, .031, .026, .021, .017, .008]; B = [f'tail{i}' for i in range(6)]
    c.tube([(0, .87, .26)] + P, [(.05, .05)] + [(r, r * 1.1) for r in R], ['hips'] + B + ['tail5'], col=[SHELL, SHELL] + [DARK] * 6, k=.02)
    for i in range(30):  # one bone after another, all the way to the blade
        t = .02 + i / 30 * .96; q = t * 6; j = min(5, int(q)); p = lerp(P[j], P[j + 1], q - j); T = unit(A(P[j + 1]) - A(P[j])); up = unit(A((0, 1, 0)) - T * T[1]) if abs(T[1]) < .9 else A((0, 0, 1)); up = up if j < 4 else A((0, -T[2], T[1])); r = float(np.interp(q, range(7), R))
        c.egg(p, (r * 1.22, r * 1.25, r * 1.22), B[j], col=SHELL, k=.007); c.spike([p + up * r * .8, p + up * (r + .030 * (1 - t * .45)) + T * .016, p + up * (r + .046 * (1 - t * .45)) + T * .036], [r * .42, r * .28, .001], B[j], CLAW, n=4, flat=1.5, wet=.8)
        for s in (1, -1):
            if i % 2 == 0: c.spike([p + A((s * r, 0, 0)), p + A((s * (r + .022 * (1 - t * .4)), 0, 0)) + T * .02], [r * .3, .001], B[j], CLAW, n=3, wet=.8)
    c.spike([(0, 1.17, 1.32), (0, 1.25, 1.27), (0, 1.35, 1.17), (0, 1.41, 1.05)], [.012, .026, .018, .001], 'tail5', CLAW, n=6, flat=.35, side=(1, 0, 0), sub=3, wet=.9)

def side(c, s, S):
    arm, fore, hand, leg, shin, hock, ft = (f'{n}{S}' for n in ('arm', 'fore', 'hand', 'leg', 'shin', 'hock', 'foot')); at = c.at; a, e, w = at(arm), at(fore), at(hand)
    for i in range(8):  # ribs outside, like pipework
        t = i / 7; y = 1.345 - t * .27; z = -.115 + t * .17; r = .112 + .016 * sin(t * PI) - t * .024; bn = 'chest' if t < .75 else 'torso'
        c.tube([(s * .012, y + .045, z + .100), (s * r * .85, y + .035, z + .060), (s * r * 1.06, y, z - .005), (s * r * .75, y - .035, z - .070), (s * .018, y - .035 + t * .01, z - .098)], [.008, .0095, .0105, .0095, .007], bn, col=RIB, k=.009, sub=4); c.stroke([(s * r * .85, y + .017, z + .055), (s * r * 1.06, y - .018, z - .010), (s * r * .75, y - .052, z - .075)], .008, -.008, DARK)
    # Pipes. Nobody aboard ever worked out what they breathe.
    for x, y0, z0, L, r in ((.070, 1.36, -.06, 1.0, .024), (.080, 1.23, .035, .82, .021)):
        P = [(s * x, y0 - .02, z0), (s * (x + .030), y0 + .075 * L, z0 + .065 * L), (s * (x + .052), y0 + .165 * L, z0 + .155 * L), (s * (x + .058), y0 + .205 * L, z0 + .275 * L)]
        c.tube(P, [r * 1.35, r, r * .92, r * 1.12], 'chest', k=.016, col=[SHELL, DARK, DARK, SHELL])
        for i in range(5): q = .5 + i * .5; j = min(2, int(q)); p = lerp(P[j], P[j + 1], q - j); c.egg(p, r * 1.22, 'chest', col=SHELL, k=.006)
        d = unit(A(P[3]) - A(P[2])); c.cut('egg', A(P[3]) + d * r * .8, (r * .72, r * .72, r * 1.1), 'chest', k=.005, col=0x050608, stuff='plain')
    # Arms: rods and cable
    c.tube([(s * .10, 1.345, -.09), a, lerp(a, e, .25), lerp(a, e, .75), e], [(.045, .045), (.046, .048), (.033, .036), (.022, .025), (.026, .028)], ['chest', arm, arm, arm, fore]); c.egg(a + A((s * .015, .022, .0)), (.040, .034, .046), arm, col=DOME, k=.012)
    c.spike([e + A((0, .0, .02)), e + A((s * .012, .03, .07))], [.016, .001], fore, CLAW, n=5, wet=.8); c.egg(e, .029, fore, col=RIB, k=.012)
    c.tube([e, lerp(e, w, .25), lerp(e, w, .75), w], [(.025, .027), (.031, .034), (.018, .019), (.020, .017)], [fore, fore, fore, hand], k=.018)
    for dx, dz in ((.020, .012), (-.018, .012), (0, -.024)): c.tube([lerp(e, w, .10) + A((dx, 0, dz)), lerp(e, w, .45) + A((dx * .8, 0, dz * 1.1)), lerp(e, w, .92) + A((dx * .5, 0, dz * .5))], .0065, fore, col=RIB, k=.006)
    c.hand(w, (0, -1, -.08), (0, 0, 1), S, long=.215, wide=.034, r=.0086, claw=.050, col=SHELL, nail=CLAW, stuff='wet', curl=.22, spread=.18, knuckle=1.65); c.zone(at(f'grip{S}') - A((0, .06, 0)), .19, .8)
    h, k, q, f = at(leg), at(shin), at(hock), at(ft)
    c.tube([h + A((0, .02, .01)), lerp(h, k, .35), lerp(h, k, .82), k], [(.064, .072), (.058, .070), (.034, .040), (.034, .036)], ['hips', leg, leg, shin], k=.03); c.egg(k + A((0, .012, -.016)), (.028, .036, .028), shin, col=DOME, k=.012)
    for d in (-.030, 0, .030): c.stroke([lerp(h, k, .1) + A((s * .04 + d * .4, .05, d)), lerp(h, k, .5) + A((s * .045 + d * .3, .03, d)), lerp(h, k, .9) + A((s * .025, .01, d * .6))], .007, -.007, DARK)
    c.tube([k, lerp(k, q, .3) + A((0, .012, .012)), lerp(k, q, .8), q], [(.032, .036), (.036, .042), (.021, .024), (.025, .027)], [shin, shin, shin, hock], k=.02); c.spike([q + A((0, .0, .01)), q + A((0, .035, .065))], [.017, .001], hock, CLAW, n=5, wet=.8)
    c.tube([q, lerp(q, f, .5), f + A((0, .012, .0))], [(.025, .027), (.021, .024), (.026, .026)], [hock, hock, ft], k=.018)
    for i in (-1, 0, 1): d = unit((s * .12 + i * .36, 0, -1)); p = f + d * .05 + A((0, -.030, 0)); r = f + d * .125 + A((0, -.046, 0)); c.tube([f, p, r], [.021, .016, .012], ft, k=.010, sub=3); c.spike([r - d * .01, r + d * .032 + A((0, .004, 0)), r + d * .062 + A((0, -.018, 0))], [.011, .008, .001], ft, CLAW, n=5, wet=.8)

def head(c):
    H, J = 'head', 'jaw'; c.style(col=DOME, stuff='shell', wet=.95, k=.020, rough=.8)
    # The dome: from the lip, up over where a face would be, and a long way back.
    D = [(0, 1.478, -.590), (0, 1.555, -.592), (0, 1.650, -.510), (0, 1.735, -.340), (0, 1.785, -.120), (0, 1.775, .055), (0, 1.735, .125)]
    c.tube(D, [(.044, .034), (.064, .056), (.079, .076), (.083, .078), (.077, .070), (.060, .054), (.030, .028)], H, col=[SHELL, DOME, DOME, DOME, DOME, DOME, SHELL], sub=7)
    c.tube([(0, 1.53, -.36), (0, 1.60, -.36), (0, 1.67, -.33)], [(.050, .055), (.058, .07), (.06, .08)], H, col=DARK, k=.03)
    c.tube([(0, 1.545, -.40), (0, 1.545, -.48), (0, 1.530, -.565)], [(.050, .050), (.052, .046), (.046, .034)], H, col=DARK, k=.02)
    for s in (1, -1):
        for i in range(6): d = i * .0165; c.stroke([(s * .066, 1.545 + d * .5, -.615 + d * .5), (s * (.090), 1.612 + d * .25, -.500 + d * .8), (s * .096, 1.678 - d * .4, -.310 + d * .5), (s * .092, 1.725 - d * .9, -.110), (s * .070, 1.715 - d * .5, .05)], .0052, -.0055, DARK)   # folds that run the whole length
        c.tube([(s * .040, 1.490, -.590), (s * .058, 1.500, -.520), (s * .062, 1.520, -.430), (s * .050, 1.545, -.36)], [(.013, .022), (.014, .024), (.016, .026), (.018, .024)], H, col=SHELL, k=.012)
        c.tube([(s * .056, 1.478, -.395), (s * .052, 1.420, -.455), (s * .040, 1.388, -.530), (s * .014, 1.378, -.590)], [(.013, .024), (.013, .023), (.013, .018), (.014, .014)], J, col=SHELL, k=.012)
        for i in range(4): x = s * (.063 - i * .004); z = -.405 - i * .027; c.spike([(x, 1.515 + i * .003, z), (x * 1.06, 1.468, z - .004), (x * .92, 1.418 - i * .006, z - .012)], [.0075, .0036, .0072], [H] * 4 + [H] * 4 + [J] * 4, GUM, n=4, wet=1, flat=.6)   # tendons
        c.stroke([(s * .030, 1.505, -.625), (s * .055, 1.515, -.570), (s * .066, 1.53, -.49)], .005, .006, SHELL)
    c.tube([(-.014, 1.378, -.590), (.014, 1.378, -.590)], .015, J, side=(0, 1, 0), col=SHELL, k=.012); c.tube([(0, 1.415, -.42), (0, 1.388, -.50), (0, 1.380, -.56)], [(.042, .014), (.034, .012), (.024, .010)], J, col=GUM, stuff='wet', k=.012)
    c.cut('tube', [(0, 1.485, -.43), (0, 1.462, -.52), (0, 1.450, -.62)], [(.038, .030), (.038, .026), (.034, .018)], H, k=.008, col=0x12070a, stuff='gore', wet=1)
    # Teeth like needles of dirty glass; the front ones longest. Gums drawn right back.
    up = lambda u: (.047 * sin((u - .5) * PI), 1.477 + .012 * (abs(u - .5) * 2) ** 2, -.612 + .115 * (abs(u - .5) * 2) ** 2.2); lo = lambda u: (.040 * sin((u - .5) * PI), 1.396 + .012 * (abs(u - .5) * 2) ** 2, -.594 + .110 * (abs(u - .5) * 2) ** 2.2)
    c.tube([up(u) for u in np.linspace(0, 1, 7)], .0095, H, col=GUM, stuff='wet', wet=1, k=.006); c.tube([lo(u) for u in np.linspace(0, 1, 7)], .0085, J, col=GUM, stuff='wet', wet=1, k=.006)
    c.teeth(up, 16, lambda u: .040 - .018 * (abs(u - .5) * 2) ** 2, .0056, (0, -1, 0), H, col=TOOTH, jag=.35, seed=3); c.teeth(lo, 14, lambda u: .034 - .016 * (abs(u - .5) * 2) ** 2, .0052, (0, 1, 0), J, col=TOOTH, jag=.35, seed=8)
    for i, (x, L) in enumerate(((-.030, .10), (-.010, .16), (.016, .12), (.034, .07))): c.spike([(x, 1.372, -.585 + abs(x) * .5), (x, 1.372 - L * .5, -.586 + abs(x) * .5), (x, 1.372 - L, -.585 + abs(x) * .5)], [.0034, .0014, .0026], 'drool', 0x8a968e, n=3, wet=1)
    # The second mouth, made in front of the first and folded away.
    I = 'inner'; c.tube([(0, 1.43, -.72), (0, 1.43, -.80), (0, 1.43, -.88), (0, 1.43, -.925)], [(.017, .017), (.018, .018), (.023, .022), (.019, .017)], I, col=[MEAT, MEAT, 0x7a5450, 0x8a625a], stuff='gore', wet=1, k=.008, rough=.5)
    for i in range(5): c.stroke([(-.022, 1.43, -.735 - i * .024), (0, 1.452, -.735 - i * .024), (.022, 1.43, -.735 - i * .024)], .005, -.004, 0x3a2224)
    c.cut('egg', (0, 1.428, -.940), (.013, .010, .030), I, k=.004, col=0x12070a, stuff='gore', wet=1)
    for d in (1, -1): c.teeth(lambda u: (.013 * sin((u - .5) * PI), 1.429 + d * .010, -.936 + .012 * (abs(u - .5) * 2)), 6, .013, .0032, (0, -d, -.3), I, col=TOOTH, jag=.3, seed=2 + d)
    c.zone((0, 1.44, -.54), .15, 1)

def move(R):
    at = {k: np.array(v) for k, v in R.at.items()}; FOOT = {S: at[f'foot{S}'] for S in 'RL'}; HAND = {S: at[f'hand{S}'] for S in 'RL'}; sg = {'R': 1, 'L': -1}
    def feet(p, off, wide=.55):
        for S in 'RL': x, y, f, r = off[S]; p.leg3(f'leg{S}', f'shin{S}', f'hock{S}', f'foot{S}', FOOT[S] + (sg[S] * x, y, -f), (sg[S] * wide, .25, -1), r * .7, euler((r, -sg[S] * .15, 0)))
    def hand(p, S, x, y, z, r=0, g=0, tw=0, tilt=0, pole=None): p.reach(f'arm{S}', f'fore{S}', f'hand{S}', (sg[S] * x, y, z), pole or (sg[S] * .9, .15, .8), R=euler((r, sg[S] * tw, sg[S] * tilt))); p.turn(f'grip{S}', g)
    def mouth(p, j, out=0.0, sn=0): p.turn('jaw', -j); p.move('inner', 0, .025 - .010 * out, .345 - .345 * out)   # out 0: folded away down its throat
    def whip(p, x=0, y=0, u=0, up=0, n=1):
        for i in range(6): p.turn(f'tail{i}', x + up * i * .1, y * sin(TAU * (u * n - i * .14)), 0)
    def crouch(p, by=1.0, z=0.0): p.move('hips', 0, -.34 * by, .02 + z).turn('hips', -.10 * by).turn('torso', -.12 * by).turn('chest', -.10 * by)
    FL = .150  # wrist height with the palm down
    def idle(t, u):  # crouched over its knees, one hand spread on the floor; the head swings round by itself, stops dead, and drips
        p = Pose(R); br = sin(TAU * u * 3); K = [0, .55, .15, -.6]; q = u * 4; i = int(q) % 4; w = ease((q % 1) * 6); g = K[i] * w + K[i - 1] * (1 - w); crouch(p); p.move('hips', 0, .008 * br).turn('torso', .02 * br, .05 * g).turn('chest', .03 * br, .10 * g).turn('neck', .10, .35 * g).turn('head', .16 + .03 * br, .45 * g, .22 * g); mouth(p, .10 + .05 * br); feet(p, {'R': (.05, 0, .14, 0), 'L': (.03, .0, -.08, 0)})
        hand(p, 'L', .44, FL, -.42, 1.25, .1, -.1); tp = max(0, sin(TAU * u * 4)) ** 8; hand(p, 'R', .42, .40 + .01 * br, -.36, .55, -.25 - .35 * tp, 0, .1); whip(p, .03, .10, u, .1); return p
    R.clip('idle', 6.0, idle, True)
    W = 1.25
    def walk(t, u):  # upright enough to be a person until you see how it puts its feet; the head stays level, the tail writes behind it
        p = Pose(R); f = {S: foot(u + (0 if S == 'R' else .5), .62, W, .18, .7) for S in 'RL'}; a, k = sin(TAU * u), cos(TAU * u); d = cos(TAU * 2 * (u - .1)); p.move('hips', -.035 * a, -.17 + .022 * d).turn('hips', -.06, .16 * k, .07 * a).turn('torso', -.06, -.10 * k, -.06 * a).turn('chest', -.05 + .02 * d, -.14 * k, 0).turn('neck', .02 - .04 * d, .05 * k).turn('head', .14 + .04 * d, .10 * sin(TAU * u + 2), .05 * k); mouth(p, .10); feet(p, {S: (-.03, f[S][1], f[S][0], f[S][2]) for S in 'RL'}, .3)
        L = TAU * (u - .10); hand(p, 'R', .36, .50 + .03 * cos(L), -.40 + .16 * cos(L), .55, -.35 - .15 * sin(L), 0, .1); hand(p, 'L', .36, .50 - .03 * cos(L), -.40 - .16 * cos(L), .55, -.35 + .15 * sin(L), 0, .1); whip(p, .0, .16, u); return p
    R.clip('walk', 1.0, walk, True, W)
    G = 2.9
    def run(t, u):  # down on all fours: hands, then feet, and the back shuts and opens like a trap
        p = Pose(R); s, k = sin(TAU * u), cos(TAU * u); F = {S: foot(u + (.0 if S == 'R' else .10), .30, G, .20, .9) for S in 'RL'}; Hh = {S: foot(u + (.48 if S == 'R' else .60), .28, G, .20) for S in 'RL'}; p.move('hips', 0, -.24 + .05 * sin(TAU * (u - .1)), .06 * k).turn('hips', -.34 - .16 * s, .04 * k).turn('torso', -.16 + .20 * sin(TAU * (u - .06))).turn('chest', -.08 + .12 * sin(TAU * (u - .12)), 0, .05 * k).turn('neck', .16 - .08 * sin(TAU * (u - .1))).turn('head', .46 - .12 * sin(TAU * (u - .1)), 0, .06 * k); mouth(p, .55 + .1 * s, .10); feet(p, {S: (.02, F[S][1], F[S][0] + .06, F[S][2]) for S in 'RL'}, .4)
        for S in 'RL': fw, up, _ = Hh[S]; hand(p, S, .30, FL + up, -.52 - fw, 1.25 - up * 4, -up * 3)
        whip(p, .10 - .10 * s, .03, u, .02); return p
    R.clip('run', .46, run, True, G)
    def creep(t, u):  # hands and feet, one, stop, one, stop
        q = (math.floor(u * 4) + ease((u * 4 % 1) * 2)) / 4; p = Pose(R); a, k = sin(TAU * q), cos(TAU * q); g = lambda o: foot(q + o, .75, .8, .12, .3); crouch(p, .95); p.turn('hips', -.12, .10 * k, .05 * a).turn('chest', -.05, -.12 * k).turn('neck', .10).turn('head', .30, 0, .25); mouth(p, .14)
        fr, fl = g(0), g(.5); feet(p, {'R': (.04, fr[1], fr[0], 0), 'L': (.04, fl[1], fl[0], 0)}); hr, hl = g(.75), g(.25); hand(p, 'R', .36, FL + hr[1], -.48 - hr[0], 1.25, -hr[1] * 3); hand(p, 'L', .36, FL + hl[1], -.48 - hl[0], 1.25, -hl[1] * 3); whip(p, .02, .12, u, .1); return p
    R.clip('creep', 1.8, creep, True, .8)
    def tall(p, w): p.move('hips', 0, .02 * w, .02 * w).turn('hips', .16 * w).turn('torso', .34 * w).turn('chest', .22 * w)
    def notice(t, u):  # uncurls to its real height, arms away from its sides, jaw down, and the other one comes out
        a = ease((t - .05) / .22); b_ = ease((t - .50) / .10); w = a * (1 - .55 * b_); o = ease((t - .27) / .06) * (1 - ease((t - .42) / .12)); q = sin(t * 78) * .02 * bump(t, .2, .32, .55); p = Pose(R); crouch(p, 1 - a * (1 - b_ * .6)); tall(p, w); p.turn('chest', 0, q).turn('neck', .10 * w).turn('head', .14 - .20 * w, q * 2, q * 2); mouth(p, .15 + .75 * a, o); feet(p, {'R': (.05, 0, .10, 0), 'L': (.05, 0, -.08, 0)})
        for S in 'RL': c0 = np.array((.42, .34, -.40)) * (1 - w) + np.array((.58, .98 + q, -.22)) * w; hand(p, S, *c0, .7 + .6 * w, -.3 + .5 * w, 0, .4 * w)
        whip(p, .02, .06, t * 3, .5 * w); return p
    R.clip('notice', .6, notice)
    def gloat(t, u):  # takes you by both shoulders, lowers its lip to your visor, waits; then twice, quickly
        w = ease(t / .13) * (1 - ease((t - 1.80) / .35)); hit = bump(t, .72, .78, .95) + bump(t, 1.20, 1.26, 1.45); p = Pose(R); q = sin(t * 23) * .02 * w; p.move('hips', 0, -.12, .06 * w).turn('hips', -.10).turn('torso', .10 * w - .1).turn('chest', -.04 * w, q).turn('neck', -.06 * w + .1 * hit).turn('head', .02 * w - .12 * hit, q * 2, .35 * sin(t * 2.2) * w * (1 - hit)); mouth(p, (.35 + .45 * hit) * w + .08, hit); feet(p, {'R': (.05, 0, .14, 0), 'L': (.05, 0, -.10, 0)})
        for S in 'RL': g = np.array((.40, .45, -.38)) * (1 - w) + np.array((.23, 1.24, -.70)) * w; hand(p, S, *g, .5 + 1.1 * w, -.3 - .25 * w, 0, -.2 * w)
        whip(p, .02, .14, t * .8, .35 * w); return p
    R.clip('gloat', 2.2, gloat)
    def windup(t, u):
        a = ease(t / .32); q = sin(t * 46) * .015 * a; p = Pose(R); crouch(p, .6 + .5 * a, .10 * a); p.turn('neck', .1).turn('head', .25 * a + .1, q * 3); mouth(p, .3 * a); feet(p, {'R': (.06, 0, .10, 0), 'L': (.06, 0, -.10, 0)}); hand(p, 'R', .46, FL, -.44, 1.25, .1); hand(p, 'L', .46, FL, -.34, 1.25, .1); whip(p, .04, .10, t * 3, .5 * a); return p
    R.clip('windup', .65, windup)
    def dazed(t, u):  # on elbows, dome on the floor, the tail still going
        p = Pose(R); a = sin(TAU * u); tw = max(0, sin(TAU * u * 3)) ** 6; p.move('hips', .02 * a, -.50, .08).turn('hips', -.35, 0, .08 + .03 * a).turn('torso', -.30).turn('chest', -.18 + .03 * a).turn('neck', -.15, .1).turn('head', .25, .15 * a, .5); mouth(p, .4 + .2 * tw, .15 * tw); feet(p, {'R': (.12, 0, .08, 0), 'L': (.14, 0, -.02, 0)}); hand(p, 'R', .40, FL - .02, -.62, 1.3, -.2 - .4 * tw); hand(p, 'L', .46, FL - .02, -.40, 1.3, -.2); whip(p, -.02, .22, u, 0); return p
    R.clip('dazed', 3.0, dazed, True)
    def lurk(t, u):  # lays the long side of its head against the metal and listens to your heart
        p = Pose(R); a = sin(TAU * u); tk = max(0, sin(TAU * u * 5)) ** 8; p.move('hips', 0, -.10, .34).turn('hips', .02).turn('torso', .14).turn('chest', .08, .06 * a).turn('neck', .02, .25 * a).turn('head', .02, .35 * a, .55 * a); mouth(p, .12 + .10 * max(0, a), .0); feet(p, {'R': (0, 0, -.20, 0), 'L': (.0, 0, -.38, 0)}); hand(p, 'R', .24, 1.42 + .05 * a, -.34, 2.75, -.1 - .4 * tk); hand(p, 'L', .28, 1.22 - .05 * a, -.34, 2.75, -.1); whip(p, .02, .16, u, .3); return p
    R.clip('lurk', 4.0, lurk, True)
    def caged(t, u):
        p = Pose(R); a = sin(TAU * u * 2); b_ = cos(TAU * u * 3); n = sin(TAU * u * 6); p.move('hips', .05 * a, -.22, .02).turn('hips', .06 + .08 * b_, .2 * a, .06 * a).turn('torso', .12).turn('chest', .1, .2 * b_).turn('neck', 0, .3 * a).turn('head', .05 + .15 * b_, .4 * b_, .3 * a); mouth(p, .75 + .1 * b_, max(0, n) ** 6 * .8); feet(p, {'R': (.04, 0, .02, 0), 'L': (.04, 0, -.10, 0)}); hand(p, 'R', .24, 1.18 + .12 * n, -.36, 2.4, -.3); hand(p, 'L', .24, 1.10 - .12 * n, -.36, 2.4, -.3); whip(p, .05, .28, u * 2, .5); return p
    R.clip('caged', 1.4, caged, True)
    def scare(t, u):
        p = Pose(R); a = ease(t / .11); o = ease((t - .16) / .05); q = sin(t * 66) * .02 * a; p.move('hips', 0, -.08 * a); tall(p, .7 * a); p.turn('neck', -.04 * a).turn('head', -.02 * a, q * 2, .22 * a + q); mouth(p, 1.0 * a, o); feet(p, {'R': (.05, 0, .06, 0), 'L': (.05, 0, -.08, 0)})
        for S in 'RL': hand(p, S, .40 + .10 * a, .45 + .95 * a, -.35 - .10 * a, .5 + 1.4 * a, .2 * a, 0, .3 * a)
        whip(p, .02, .06, t * 3, .6 * a); return p
    R.clip('scare', .6, scare)
    def loom(t, u):  # stands up in the dark, much too slowly, and lifts its lip
        p = Pose(R); a = ease(u); crouch(p, .7 * (1 - a)); tall(p, .8 * a); p.turn('head', .08, 0, .35 * a); mouth(p, .05 + .30 * a, .12 * a); feet(p, {'R': (.02, 0, .05, 0), 'L': (.02, 0, -.06, 0)}); hand(p, 'R', .40, .42 + .16 * a, -.24, .35, -.2 - .2 * a); hand(p, 'L', .40, .42 + .16 * a, -.24, .35, -.2 - .2 * a); whip(p, .02, .06, u, .4 * a); return p
    R.clip('loom', 4.0, loom)
