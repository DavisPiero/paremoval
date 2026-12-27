"""The Rerun. From David's two pictures: a drowned girl in a stained white shift, all her hair in front of her, and arms the colour
of the bottom of a well. She plays badly: every movement has frames missing. Outline: a wet curtain with elbows.
"""
from clay import *
from motion import *
import random
DRESS, WET, GRIME, SKIN, SKIN2, HAIR, NAIL = 0x85877a, 0x55605a, 0x23282a, 0x6c7270, 0x474e50, 0x0e0d0f, 0x14100e

def make():
    c = Clay('rerun', 0.0056); c.tris = 14000; b = c.bone
    b('hips', None, (0, .93, .03)); b('torso', 'hips', (0, 1.04, .03)); b('chest', 'torso', (0, 1.22, .03)); b('neck', 'chest', (0, 1.42, .01)); b('head', 'neck', (0, 1.51, -.02)); b('jaw', 'head', (0, 1.555, -.04))
    [(b(f'hair{S}', 'head', (s * .03, 1.72, -.09), spring=[38, 4, .8]), b(f'hair{S}2', f'hair{S}', (s * .045, 1.36, -.135), spring=[26, 3, 1.0])) for s, S in ((1, 'R'), (-1, 'L'))]; b('hairB', 'head', (0, 1.70, .08), spring=[38, 4, .6]); b('hairB2', 'hairB', (0, 1.38, .115), spring=[26, 3, .8])
    for n, x, z in (('skF', 0, -.06), ('skB', 0, .11), ('skR', .09, .03), ('skL', -.09, .03)): b(n, 'hips', (x, .98, z), spring=[40, 5, .5])
    for s, S in ((1, 'R'), (-1, 'L')):
        b(f'arm{S}', 'chest', (s * .150, 1.345, .02)); b(f'fore{S}', f'arm{S}', (s * .27, 1.09, .06)); b(f'hand{S}', f'fore{S}', (s * .345, .84, -.02)); b(f'grip{S}', f'hand{S}', (s * .35, .755, -.03))
        b(f'leg{S}', 'hips', (s * .075, .90, .03)); b(f'shin{S}', f'leg{S}', (s * .085, .49, -.01)); b(f'foot{S}', f'shin{S}', (s * .085, .075, .05))
    c.style(col=DRESS, stuff='drape', wet=.35, k=.024, rough=.7)
    c.tube([(0, .90, .03), (0, 1.00, .03), (0, 1.08, .03), (0, 1.22, .025), (0, 1.33, .02), (0, 1.40, .015)], [(.120, .100), (.105, .085), (.095, .076), (.120, .090), (.118, .074), (.064, .056)], ['hips', 'hips', 'torso', 'chest', 'chest', 'neck'])
    c.belt(1.055, .009, 'torso', WET, about=(0, .03), n=26, out=.004, reach=.2, wave=lambda a: .004 * sin(a * 5))
    P = [(.098, 1.065), (.112, 1.02), (.140, .94), (.168, .82), (.192, .66), (.215, .48), (.236, .33), (.245, .245), (.238, .240), (.20, .33), (.10, .7)]
    mud = lambda v: (np.clip((.62 - v[1]) * 1.5 + blot(v, 6) * 1.5, 0, 1) * .9, GRIME); weight, tint = c.skirt(P, .99, .5, 'hips', DRESS, about=(0, .03), n=64, pleats=14, deep=.013, wet=.35, stain=mud, wave=lambda t, y: .014 * sin(t * 3 + 1) * (1 - y))
    for i in range(26): a = TAU * i / 26; r = .240; q = A((cos(a) * r, .262, .03 + sin(a) * r)); L = .03 + .09 * jag(i, 5); c.spike([q, q + A((cos(a) * .006, -L * .6, sin(a) * .006)), q + A((cos(a) * .002, -L, 0))], [.022, .016, .001], 'hips', (WET, GRIME), n=3, flat=.25, side=(-sin(a), 0, cos(a)), wet=.3); c.last(weight)   # what the well did to the hem
    both(lambda s, S: side(c, s, S)); head(c); hair(c)
    c.paintif(lambda q: np.clip(fbm(q, 7) * 1.6 - .2, 0, 1) * (q[:, 1] > .86) * (q[:, 1] < 1.36), WET, .7); c.paint((0, 1.18, -.08), (.09, .20, .06), GRIME, .65, .9, .6)
    c.how = dict(tall=1.8, wide=.75, nose=.2, mass=.5, turn=14, look=1.0, feet=['footR', 'footL'], legs=[[f'leg{S}', f'shin{S}', f'foot{S}'] for S in 'RL'], gaze=[['neck', .3], ['head', .6]], door=dict(drop=.0, low=.2, head=.1))
    return c

def side(c, s, S):
    arm, fore, hand, leg, shin, ft = (f'{n}{S}' for n in ('arm', 'fore', 'hand', 'leg', 'shin', 'foot')); at = c.at; a, e, w = at(arm), at(fore), at(hand)
    c.tube([a - A((s * .06, 0, 0)), a + A((s * .01, .012, 0)), lerp(a, e, .5)], [(.045, .050), (.052, .056), (.066, .070)], ['chest', arm, arm], k=.02); D = unit(e - a)
    c.lathe([(.060, .10), (.070, .16), (.088, .235), (.084, .238), (.064, .17), (.030, .12)], a, D, arm, DRESS, n=24, wet=.35, wave=lambda t, i: (.007 * sin(t * 6 + s) * (i in (1, 2, 3)), -.018 * jag(int(t * 4), 3) * (i in (2, 3)))); h = c.hard[-1]; h['col'] = [int(GRIME) if (v - a) @ D > .215 else int(WET) if blot(v, 9) > .1 else int(DRESS) for v in h['v']]
    c.style(col=SKIN, stuff='wet', wet=.55, k=.018, rough=1.0)
    c.tube([lerp(a, e, .3), lerp(a, e, .85), e], [(.026, .028), (.021, .023), (.024, .025)], [arm, arm, fore], col=[SKIN, SKIN, SKIN2]); c.egg(e + A((s * .004, 0, .016)), (.015, .020, .014), fore, k=.01)
    c.tube([e, lerp(e, w, .3), lerp(e, w, .8), w], [(.023, .025), (.024, .027), (.016, .017), (.019, .015)], [fore, fore, fore, hand], col=[SKIN2, SKIN, SKIN, SKIN2]); [c.stroke([lerp(e, w, .15) + A((dx, 0, -.022)), lerp(e, w, .6) + A((dx * 1.6, 0, -.018)), w + A((dx, 0, -.012))], .004, .003, 0x2c363a) for dx in (-.006, .007)]
    c.hand(w, (s * .06, -1, -.10), (0, 0, 1), S, long=.150, wide=.030, r=.0082, claw=.016, col=SKIN2, nail=NAIL, stuff='wet', curl=.26, spread=.18, knuckle=1.55); c.zone(at(f'grip{S}') - A((0, .04, 0)), .15, .8)
    h, k, f = at(leg), at(shin), at(ft); c.tube([lerp(h, k, .3), lerp(h, k, .85), k], [(.045, .048), (.032, .034), (.034, .036)], [leg, leg, shin]); c.tube([k, lerp(k, f, .3) + A((0, 0, .008)), lerp(k, f, .8), f], [(.032, .034), (.031, .037), (.019, .021), (.022, .025)], [shin, shin, shin, ft], col=[SKIN, SKIN, SKIN2, SKIN2])
    c.tube([(s * .085, .048, .085), (s * .085, .052, .035), (s * .088, .038, -.035), (s * .090, .020, -.095)], [(.022, .026), (.026, .032), (.030, .022), (.034, .012)], ft, col=SKIN2, k=.014)
    for i in range(5): x = s * (.066 + i * .0125); c.tube([(x, .018, -.085), (x, .017, -.112 - .012 * (1 - i / 4)), (x, .010, -.128 - .016 * (1 - i / 4))], [.0075, .0078, .006], ft, col=SKIN2, k=.005, sub=3)

def head(c):
    H, J = 'head', 'jaw'; c.style(col=SKIN, stuff='wet', wet=.6, k=.016, rough=.8)
    c.tube([(0, 1.39, .012), (0, 1.47, .0), (0, 1.55, -.02)], [(.034, .036), (.029, .031), (.038, .040)], ['neck', 'neck', 'head'], k=.014)
    c.egg((0, 1.665, -.020), (.072, .088, .088), H, k=.022); c.tube([(0, 1.645, -.080), (0, 1.605, -.094), (0, 1.582, -.090)], [(.050, .026), (.042, .022), (.035, .014)], H, k=.018); c.tube([(0, 1.650, -.100), (0, 1.622, -.116), (0, 1.610, -.114)], [(.0065, .008), (.008, .010), (.0115, .008)], H, k=.009)
    def f(s, S):
        c.tube([(s * .010, 1.676, -.100), (s * .034, 1.682, -.098), (s * .058, 1.664, -.070)], [.008, .009, .008], H, k=.011); c.tube([(s * .064, 1.625, -.040), (s * .053, 1.614, -.074), (s * .030, 1.606, -.096)], [.012, .012, .007], H, k=.011)
        c.cut('egg', (s * .030, 1.648, -.106), (.0205, .0185, .022), H, k=.008, col=0x0c0a0c, stuff='plain', wet=.8); c.eye((s * .030, 1.648, -.090), .0150, H, 0x9a9c92); c.eye((s * .030, 1.643, -.1032), (.0058, .0058, .003), H, 0x060606); c.glint((s * .032, 1.6455, -.1055), .0018)
        c.tube([(s * .058, 1.590, -.032), (s * .054, 1.535, -.046), (s * .040, 1.497, -.080), (s * .014, 1.484, -.100)], [(.008, .016), (.009, .017), (.010, .013), (.011, .012)], J, k=.012); c.paint((s * .030, 1.646, -.11), (.030, .026, .03), 0x1a1c20, .75, .7)
    both(f); c.tube([(-.012, 1.483, -.101), (.012, 1.483, -.101)], .011, J, side=(0, 1, 0), k=.008); c.cut('egg', (0, 1.543, -.096), (.026, .032, .036), H, k=.006, col=0x08080a, stuff='gore', wet=1); c.tube([(0, 1.57, -.045), (0, 1.505, -.048)], [(.036, .016), (.028, .016)], J, col=0x08080a, stuff='gore', wet=1, k=.008)
    arc = lambda r, y, z0, d: (lambda u: (r * sin((u - .5) * PI), y, z0 + d * (abs(u - .5) * 2) ** 2)); c.teeth(arc(.026, 1.575, -.100, .030), 10, .014, .0032, (0, -1, 0), H, col=0x5e5a48, jag=.4, seed=7, blunt=True); c.teeth(arc(.023, 1.506, -.096, .028), 9, .013, .003, (0, 1, 0), J, col=0x5e5a48, jag=.4, seed=3, blunt=True); c.zone((0, 1.60, -.08), .12, 1)

def hair(c):
    # Hair: a cap, then ropes of it, wet, to the waist. In front it is a door.
    c.lathe([(.001, .098), (.040, .090), (.072, .062), (.088, .020), (.092, -.030), (.086, -.034), (.070, .02), (.001, .07)], (0, 1.668, -.016), (0, 1, .05), 'head', HAIR, n=24, wet=.7, squash=(.96, 1.14), wave=lambda t, i: (.0035 * sin(t * 11), (.062 if i in (3, 4, 5) else 0) * max(0, sin(t)) ** 1.5))
    rnd = random.Random(12); 
    def lock(a, r0, L, w, out=0):
        x, z = sin(a), cos(a); front = z < -.05; p0 = A((x * .030, 1.758, -.016 + z * .040)); p1 = A((x * .080, 1.700, -.016 + z * .100)); p2 = A((x * (.090 + r0), 1.60, -.018 + z * (.115 + r0))); y2 = 1.758 - L; p3 = A((x * (.098 + r0 + out), lerp((0, 1.60, 0), (0, y2, 0), .5)[1], (-.028 if front else .02) + z * (.112 + r0 * 1.4 + out))); p4 = A((x * (.092 + r0) + rnd.uniform(-.015, .015), y2, (-.030 if front else .03) + z * (.106 + r0)))
        c.spike([p0, p1, p2, p3, lerp(p3, p4, .6), p4], [w * .5, w, w * 1.05, w * .9, w * .6, .0012], 'head', (HAIR, 0x1a181c) if rnd.random() < .3 else HAIR, n=4, flat=.40, side=(z, 0, -x), wet=.75, sub=2); A_, B_ = (('hairR', 'hairR2') if x > 0 else ('hairL', 'hairL2')) if front else ('hairB', 'hairB2')
        def wt(v): t = float(smooth((1.755 - v[1]) / .10)); u = float(smooth((1.47 - v[1]) / .22)); return {'head': 1 - t, A_: t * (1 - u), B_: t * u}
        c.last(wt)
    for i in range(34): u = i / 33 * 2 - 1; lock(PI + u * 1.30, .000 + .012 * (i % 2), rnd.uniform(.66, .86) - .14 * abs(u), rnd.uniform(.013, .019))
    for i in range(22): u = i / 21 * 2 - 1; lock(PI + u * 1.05, .022, rnd.uniform(.50, .80), rnd.uniform(.008, .014), .006)
    for i in range(24): u = i / 23 * 2 - 1; lock(u * 1.75, .002 + .010 * (i % 2), rnd.uniform(.55, .78), rnd.uniform(.014, .020))

def move(R):
    at = {k: np.array(v) for k, v in R.at.items()}; FOOT = {S: at[f'foot{S}'] for S in 'RL'}; sg = {'R': 1, 'L': -1}
    def feet(p, off):
        for S in 'RL': x, y, f, r = off[S][:4]; tw = off[S][4] if len(off[S]) > 4 else 0; p.reach(f'leg{S}', f'shin{S}', f'foot{S}', FOOT[S] + (sg[S] * x, y, -f), (sg[S] * .15 - sg[S] * tw, 0, -1), R=euler((r, sg[S] * tw, 0)))
    ST = {'R': (0, 0, .04, 0, .5), 'L': (.01, 0, -.03, 0, .3)}   # toes turned in
    def hang(p, S, x=0, el=.10, out=0, g=0, tw=0): p.turn(f'arm{S}', x, 0, sg[S] * out).turn(f'fore{S}', el, sg[S] * tw, 0).turn(f'grip{S}', g)
    def hand(p, S, x, y, z, r=0, g=0, tilt=0, tw=0, pole=None): p.reach(f'arm{S}', f'fore{S}', f'hand{S}', (sg[S] * x, y, z), pole or (sg[S], -.2, .7), R=euler((r, sg[S] * tw, sg[S] * tilt))); p.turn(f'grip{S}', g)
    def hem(p, f=0, b=0, s=0, flare=0): p.turn('skF', f + flare).turn('skB', b - flare).turn('skR', 0, 0, s + flare).turn('skL', 0, 0, s - flare)
    def drape(p, f=.05, b=-.12):  # wet hair hangs from where the head is, whatever the head is doing
        [(p.aim(f'hair{S}', euler((f, 0, 0))), p.aim(f'hair{S}2', euler((f * .7, 0, 0)))) for S in 'RL']; p.aim('hairB', euler((b, 0, 0))); p.aim('hairB2', euler((b * .7, 0, 0)))
    def part(p, k): p.turn('hairR', 0, -.5 * k, .30 * k).turn('hairL', 0, .3 * k, -.18 * k); p.turn('hairR2', 0, 0, -.22 * k).turn('hairL2', 0, 0, .12 * k)    # the curtains, opening: more on one side
    def skip(t, n): i = math.floor(t * n); f = t * n - i; return (i + ease(f * 3.2)) / n      # frames missing
    def idle(t, u):  # stands wrong, dripping. Then the tape slips
        p = Pose(R); a = sin(TAU * u); sl = bump(u, .46, .465, .52) + bump(u, .56, .565, .59); sd = [0, 1, -1, 0][int(u * 40) % 4]; p.move('hips', .015 * a, -.02).turn('hips', 0, 0, .05).turn('torso', -.06, 0, -.06).turn('chest', -.10 + .015 * sin(TAU * u * 3), .03 * a, -.03).turn('neck', -.18).turn('head', -.16 + .20 * sl, .5 * sl * sd, .10 + .35 * sl * sd); drape(p, 0.05, -0.12); feet(p, ST); hang(p, 'R', .10, .16, -.02, -.25 - .3 * sl); hang(p, 'L', .04 + .1 * sl, .12, -.02, -.25); hem(p, .02 * a, .02 * a); return p
    R.clip('idle', 5.0, idle, True)
    W = .95
    def walk(t, u):  # one leg walks, the other is brought. Hair swinging like a wet coat on a hook
        q = u; p = Pose(R); f = {S: foot(q + (0 if S == 'R' else .54), .64, W, .10 if S == 'R' else .025, .6 if S == 'R' else .2) for S in 'RL'}; a, k = sin(TAU * q), cos(TAU * q); jk = max(0, sin(TAU * (u - .30))) ** 4; p.move('hips', -.035 * a, -.045 + .015 * cos(TAU * 2 * q)).turn('hips', 0, .14 * k, .12 * a).turn('torso', -.10, -.10 * k, -.14 * a).turn('chest', -.14, -.10 * k, -.06 * a).turn('neck', -.15, 0, .10 * a).turn('head', -.10 - .12 * jk, .1 * k, .15 * a + .10); drape(p, 0.1, -0.15); feet(p, {'R': (-.01, f['R'][1], f['R'][0], f['R'][2], .2), 'L': (.03, f['L'][1], f['L'][0], f['L'][2], .8)}); hang(p, 'R', .10 - .16 * k, .25, 0, -.3); hang(p, 'L', .25 + .10 * k, .55 + .2 * jk, .02, -.5, .3); hem(p, .12 + .10 * k, -.08 - .06 * k, .05 * a); return p
    R.clip('walk', .95, walk, True, W)
    G = 2.5
    def run(t, u):  # straight at you, head down, arms up from the elbows; every third frame is missing
        q = skip(u, 5); p = Pose(R); f = {S: foot(u + (0 if S == 'R' else .5), .34, G, .22, .8) for S in 'RL'}; a, k = sin(TAU * u), cos(TAU * u); aa, kk = sin(TAU * q), cos(TAU * q); d = sin(TAU * 2 * (u - .02)); p.move('hips', -.03 * a, -.10 - .035 * d).turn('hips', -.20, .18 * k, .10 * a).turn('torso', -.18, -.14 * kk, -.08 * aa).turn('chest', -.20, -.12 * kk, .10 * aa).turn('neck', .05, .10 * aa).turn('head', .10, .25 * aa, .35 * kk).turn('jaw', -.55); drape(p, 0.12, -0.75); part(p, .5 + .2 * aa); feet(p, {S: (-.02, f[S][1], f[S][0], f[S][2], .15) for S in 'RL'}); hand(p, 'R', .18 + .04 * aa, 1.22 + .08 * kk, -.52 - .06 * aa, 1.6 + .3 * aa, -.2); hand(p, 'L', .20 - .04 * aa, 1.12 - .08 * kk, -.50 + .06 * aa, 1.6 - .3 * aa, -.2); hem(p, .28 + .20 * abs(k), -.36 - .1 * abs(k), .08 * a); return p
    R.clip('run', .46, run, True, G)
    def creep(t, u):
        q = skip(u, 4); p = Pose(R); f = {S: foot(q + (0 if S == 'R' else .5), .7, .7, .07, .4) for S in 'RL'}; a = sin(TAU * q); p.move('hips', -.03 * a, -.10).turn('hips', 0, 0, .08 * a).turn('torso', -.20, 0, -.06 * a).turn('chest', -.20).turn('neck', -.10).turn('head', .02, 0, .30 * a + .2); drape(p, 0.1, -0.2); part(p, .2); feet(p, {S: (0, f[S][1], f[S][0], f[S][2], .5) for S in 'RL'}); hang(p, 'R', .5, .6, .05, -.3); hang(p, 'L', .35, .5, .05, -.3); hem(p, .12, -.05, .04 * a); return p
    R.clip('creep', 1.5, creep, True, .7)
    def notice(t, u):  # the head comes up in four jerks, and the hair does not
        q = skip(min(1, t / .55), 4); b_ = bump(t, .30, .5, .78); w = q if t < .55 else 1 - .3 * ease((t - .6) / .15); s = [0, -1, 1, -.4, .3][min(4, int(t / .55 * 4))]; p = Pose(R); p.move('hips', 0, -.03).turn('torso', -.06 + .10 * w).turn('chest', -.10 + .14 * w, .2 * s * (1 - q)).turn('neck', -.18 + .20 * w).turn('head', -.16 + .34 * w, .5 * s * (1 - q), .45 * w).turn('jaw', -.80 * b_); drape(p, 0.05, -0.1); part(p, .85 * w); feet(p, ST); hang(p, 'R', .10 + .25 * w, .16 + .5 * w, .12 * w, -.25); hang(p, 'L', .04 + .25 * w, .12 + .5 * w, .12 * w, -.25); hem(p); return p
    R.clip('notice', .75, notice)
    def gloat(t, u):  # takes your helmet between her hands and leans her forehead on the glass. The hair closes round you both
        p = Pose(R); w = ease(t / .14) * (1 - ease((t - 1.8) / .35)); q = skip(t, 5); s = sin(q * 9); p.move('hips', 0, .01 * w).turn('hips', -.10 * w).turn('torso', -.10 * w).turn('chest', -.08 * w).turn('neck', .05 * w).turn('head', .06 * w, .22 * s * w, .30 * sin(q * 5) * w).turn('jaw', -(.35 + .35 * abs(s)) * w); drape(p, 0.15, -0.1); part(p, .55 * w); feet(p, ST); hand(p, 'R', .17 * w + .34 * (1 - w), 1.46 * w + .86 * (1 - w), -.44 * w, 1.8 * w, -.4 * w, -.2 * w); hand(p, 'L', .17 * w + .34 * (1 - w), 1.46 * w + .86 * (1 - w), -.44 * w, 1.8 * w, -.4 * w, -.2 * w); hem(p, .04 * w); return p
    R.clip('gloat', 2.2, gloat)
    def windup(t, u):
        p = Pose(R); a = ease(t / .35); q = skip(t, 9); s = sin(q * 40); p.move('hips', 0, -.10 * a, .05 * a).turn('torso', -.15 * a).turn('chest', -.15 * a, .10 * s * a).turn('neck', -.2 * a).turn('head', -.1 * a, .4 * s * a, .3 * s * a).turn('jaw', -.3 * a); drape(p, 0.1, -0.2); feet(p, ST); hang(p, 'R', -.3 * a, .4 * a, .15 * a, -.4); hang(p, 'L', -.3 * a, .4 * a, .15 * a, -.4); hem(p); return p
    R.clip('windup', .65, windup)
    def dazed(t, u):  # on her knees in her own hair, paused, with the picture jumping
        p = Pose(R); a = sin(TAU * u); j = (1 if int(u * 24) % 7 == 3 else 0) * .06; p.move('hips', j, -.52, .06).turn('hips', -.10, 0, .05 * a).turn('torso', -.30).turn('chest', -.28).turn('neck', -.35).turn('head', -.20, .1 * a + j * 5, .10).turn('jaw', -.1); drape(p, 0.25, -0.45); feet(p, {'R': (.03, .03, -.36, -1.1), 'L': (.03, .03, -.40, -1.1)}); hand(p, 'R', .24, .16, -.42, 1.2, -.1); hand(p, 'L', .26, .16, -.38, 1.2, -.1); hem(p, .75, -.55, 0, .12); return p
    R.clip('dazed', 3.0, dazed, True)
    def lurk(t, u):  # leans her whole face on the door
        p = Pose(R); a = sin(TAU * u); q = skip(u, 6); s = sin(TAU * q * 2); p.move('hips', 0, -.02, .08).turn('hips', -.06).turn('torso', -.06).turn('chest', -.04, .05 * a).turn('neck', -.02).turn('head', .06, .3 * s, .35 * s).turn('jaw', -.1); drape(p, 0.05, -0.1); part(p, .3); feet(p, ST); hand(p, 'R', .16, 1.42 - .10 * (q % .5), -.30, 2.6, -.2); hand(p, 'L', .20, 1.24, -.30, 2.6, -.2); hem(p, .04); return p
    R.clip('lurk', 4.0, lurk, True)
    def caged(t, u):
        q = skip(u, 8); p = Pose(R); a = sin(TAU * q * 2); b_ = cos(TAU * q * 3); n = sin(TAU * q * 6); p.move('hips', .06 * a, -.08).turn('hips', 0, .25 * a, .1 * b_).turn('torso', -.1).turn('chest', -.05, .25 * b_, .12 * a).turn('neck', 0, .25 * a).turn('head', .1 + .2 * b_, .5 * b_, .6 * a).turn('jaw', -.6); drape(p, 0.1, -0.1); part(p, .5 + .4 * a); feet(p, ST); hand(p, 'R', .20, 1.30 + .12 * n, -.32, 2.0, -.3); hand(p, 'L', .20, 1.22 - .12 * n, -.32, 2.0, -.3); hem(p, .1 * b_, .1 * a, .15 * a, .05); return p
    R.clip('caged', 1.4, caged, True)
    def scare(t, u):
        p = Pose(R); a = ease(t / .11); q = sin(t * 62) * .025 * a; p.turn('torso', -.06 * a).turn('chest', -.04 * a).turn('neck', .02 * a).turn('head', -.04 * a, q * 2, .30 * a + q).turn('jaw', -1.05 * a); drape(p, 0.1, -0.1); part(p, 2.8 * a); feet(p, ST); hand(p, 'R', .34 - .12 * a, .84 + .66 * a, -.02 - .34 * a, 2.1 * a, .1 * a, .2 * a); hand(p, 'L', .34 - .12 * a, .84 + .66 * a, -.02 - .34 * a, 2.1 * a, .1 * a, .2 * a); hem(p); return p
    R.clip('scare', .6, scare)
    def loom(t, u):  # the head tips, and there is one eye
        p = Pose(R); a = ease(u); p.move('hips', 0, -.02).turn('torso', -.06).turn('chest', -.08).turn('neck', -.12 + .10 * a).turn('head', -.10 + .14 * a, .08 * a, .40 * a).turn('jaw', -.05 * a); drape(p, 0.05, -0.1); part(p, .45 * a); feet(p, ST); hang(p, 'R', .08, .14, 0, -.25); hang(p, 'L', .04, .12, 0, -.25); hem(p); return p
    R.clip('loom', 4.0, loom)
    def emerge(t, u):  # out of the television: hands on the floor, one after the other, dragging; then up, back to front, the head last
        q = skip(u, 13) if u < .70 else u; dn = ease((q - .08) / .34); up = ease((q - .62) / .30); hd = ease((q - .84) / .15); a = sin(q * 34); p = Pose(R); flat = 1 - up
        y = (.80 - .56 * dn) * flat + .93 * up; p.move('hips', .03 * a * flat, y - .93, (1.02 - .95 * ease(q / .72)) * flat + .06 * sin(PI * up)).turn('hips', -1.45 * flat - .25 * sin(PI * up), .10 * a * flat, .06 * a * flat).turn('torso', .12 * flat - .55 * sin(PI * up), .12 * a * flat, 0).turn('chest', .25 * flat * dn - .45 * sin(PI * up) - .10 * up, .16 * a * flat).turn('neck', .35 * flat - .55 * up * (1 - hd) - .16 * hd).turn('head', .45 * flat - .45 * up * (1 - hd) - .14 * hd, .3 * a * flat, .25 * a * flat + .10 * hd).turn('jaw', -.35 * flat)
        w = p.where('hips'); by = {'R': (0, 0, 0, 0), 'L': (0, 0, 0, 0)}
        for S in 'RL': s = sg[S]; g = np.array((s * (.10 + .05 * a * s), max(.09, w[1] - .10 * dn - .02), w[2] + .80)) * flat + (FOOT[S] + (0, .05 * sin(PI * up), 0)) * up; p.reach(f'leg{S}', f'shin{S}', f'foot{S}', g, (s * .4, -.3 * flat, -1 * up - .1), R=euler((-1.45 * flat, 0, 0)))
        ch = p.where('chest')
        for S in 'RL':
            s = sg[S]; pull = .5 + .5 * a * s; g = np.array((s * (.24 + .06 * pull), .075 + .07 * pull * (1 - dn * .4) + (.5 * (1 - dn)) * (1 - ease(q * 7)), ch[2] - .28 - .26 * pull)) * flat + np.array((s * .30, .72, -.12 - .10 * sin(PI * up))) * up; hand(p, S, *g, 1.35 * flat + .10, -.15 - .15 * pull, 0, 0, (s, .9 * flat - .2, .4))
        hem(p, .1 * flat, .1 * flat); drape(p, .05 + 1.05 * flat * dn, -.12 - .5 * flat); return p
    R.clip('emerge', 2.1, emerge)
