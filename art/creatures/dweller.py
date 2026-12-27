"""The Tunnel Dweller. The old one, done properly: a man who went down a hole and kept going. Starved black, bald, down on his
knuckles with his knees by his ears, and two red lights where he used to have eyes. He can still stand up. That is the worst part.
"""
from clay import *
from motion import *
SKIN, FACE, PALE, DARK, NAIL = 0x2e2826, 0x3a3230, 0x4a403c, 0x120e0e, 0x0e0b0a

def make():
    c = Clay('dweller', 0.0054); c.tris = 15000; b = c.bone
    b('hips', None, (0, .62, .30)); b('torso', 'hips', (0, .76, .22)); b('chest', 'torso', (0, .98, .05)); b('neck', 'chest', (0, 1.21, -.10)); b('head', 'neck', (0, 1.32, -.18)); b('jaw', 'head', (0, 1.375, -.205))
    for s, S in ((1, 'R'), (-1, 'L')):
        b(f'arm{S}', 'chest', (s * .185, 1.12, -.02)); b(f'fore{S}', f'arm{S}', (s * .40, .72, .10)); b(f'hand{S}', f'fore{S}', (s * .42, .15, -.24)); b(f'grip{S}', f'hand{S}', (s * .42, .10, -.32))
        b(f'leg{S}', 'hips', (s * .09, .60, .30)); b(f'shin{S}', f'leg{S}', (s * .23, .57, -.11)); b(f'foot{S}', f'shin{S}', (s * .20, .085, .16))
    c.style(col=SKIN, stuff='old', wet=.35, k=.022, rough=.8)
    c.tube([(0, .57, .32), (0, .66, .29), (0, .76, .225), (0, .86, .15)], [(.090, .072), (.100, .070), (.066, .048), (.078, .058)], ['hips', 'hips', 'torso', 'torso'])
    c.tube([(0, .84, .165), (0, .95, .085), (0, 1.07, .01), (0, 1.17, -.06)], [(.082, .062), (.118, .092), (.122, .090), (.070, .058)], ['torso', 'chest', 'chest', 'chest'], k=.03)
    c.cut('egg', (0, .80, .11), (.07, .08, .05), 'torso', k=.05)
    c.tube([(0, 1.15, -.05), (0, 1.24, -.115), (0, 1.33, -.165)], [(.042, .046), (.034, .036), (.040, .042)], ['chest', 'neck', 'head'])
    for i in range(12): t = i / 11; P = [(.64, .355), (.78, .275), (.94, .185), (1.10, .085), (1.24, -.065)]; q = t * 3.99; j = int(q); y, z = lerp(P[j], P[j + 1], q - j); c.egg((0, y, z), (.013, .018, .017), 'hips' if t < .15 else 'torso' if t < .45 else 'chest' if t < .88 else 'neck', col=PALE, k=.012)
    both(lambda s, S: side(c, s, S)); head(c)
    # A rag, for decency; it was a pair of trousers in 1974.
    c.style(col=0x26221e, stuff='cloth', wet=.05, k=.014, rough=.6); c.tube([(0, .60, .315), (0, .685, .28)], [(.112, .086), (.110, .080)], 'hips')
    for i in range(16): a = TAU * i / 16; q = A((cos(a) * .108, .62, .305 + sin(a) * .082)); L = .06 + .09 * jag(i, 3); c.spike([q, q + A((cos(a) * .012, -L * .5, sin(a) * .010)), q + A((cos(a) * .008, -L, sin(a) * .006))], [.022, .018, .001], 'hips', (0x26221e, 0x1a1614), n=3, flat=.3, side=(-sin(a), 0, cos(a)), wet=.03)
    c.paint((0, .1, 0), (.6, .16, .5), 0x3a3430, .5, .8, .5)
    c.how = dict(tall=1.5, wide=.95, nose=.30, mass=.7, turn=13, look=1.4, quick=16, feet=['footR', 'footL', 'handR', 'handL'], legs=[[f'leg{S}', f'shin{S}', f'foot{S}'] for S in 'RL'], arms=[[f'arm{S}', f'fore{S}', f'hand{S}'] for S in 'RL'], gaze=[['neck', .35], ['head', .65]], door=dict(drop=.10, neck=-.10, head=.2, low=.35))
    return c

def side(c, s, S):
    arm, fore, hand, leg, shin, ft = (f'{n}{S}' for n in ('arm', 'fore', 'hand', 'leg', 'shin', 'foot')); at = c.at; a, e, w = at(arm), at(fore), at(hand)
    for i in range(8):
        t = i / 7; y = 1.125 - t * .235; z = -.035 + t * .155; r = .104 + .020 * sin(t * PI) - t * .018; bn = 'chest' if t < .72 else 'torso'
        c.tube([(s * .014, y + .045, z + .088), (s * r * .85, y + .035, z + .055), (s * r * 1.05, y, z), (s * r * .75, y - .038, z - .066), (s * .018, y - .035 + t * .015, z - .090)], [.007, .0088, .0095, .0085, .006], bn, col=PALE, k=.010, sub=4); c.stroke([(s * r * .85, y + .018, z + .050), (s * r * 1.05, y - .017, z - .006), (s * r * .75, y - .054, z - .070)], .0075, -.007, DARK)
    c.tube([(s * .012, 1.165, -.125), (s * .09, 1.185, -.105), a + A((-s * .01, .03, 0))], [.009, .009, .012], ['chest', 'chest', arm], col=PALE, k=.012)
    c.tube([(s * .045, 1.02, .135), (s * .10, 1.10, .095), (s * .165, 1.15, .02)], [(.026, .014), (.032, .017), (.026, .022)], ['chest', 'chest', arm], col=PALE, k=.018)
    c.tube([a, lerp(a, e, .25), lerp(a, e, .75), e], [(.038, .040), (.032, .035), (.022, .024), (.027, .028)], [arm, arm, arm, fore]); c.egg(e + A((s * .004, .010, .020)), (.019, .026, .019), fore, col=PALE, k=.012)
    c.tube([e, lerp(e, w, .2), lerp(e, w, .6), lerp(e, w, .9), w], [(.026, .028), (.031, .034), (.021, .023), (.016, .017), (.020, .016)], [fore, fore, fore, fore, hand], k=.018)
    for d in (-.009, .009): c.stroke([lerp(e, w, .3) + A((d, .01, -.02)), lerp(e, w, .95) + A((d, .01, -.012))], .006, .004)
    c.hand(w, (s * .05, -.52, -.85), (0, -.85, .52), S, long=.175, wide=.036, r=.0098, claw=.030, col=SKIN, nail=NAIL, curl=.10, spread=.22, knuckle=1.55); c.zone(at(f'grip{S}'), .18, .7)
    h, k, f = at(leg), at(shin), at(ft); c.tube([h, lerp(h, k, .35), lerp(h, k, .82), k], [(.052, .056), (.048, .053), (.030, .033), (.034, .035)], ['hips', leg, leg, shin], k=.025); c.egg(k + A((s * .004, .014, -.014)), (.024, .027, .024), shin, col=PALE, k=.012)
    c.tube([k, lerp(k, f, .28) + A((0, 0, .016)), lerp(k, f, .7), f], [(.031, .034), (.033, .040), (.019, .022), (.024, .026)], [shin, shin, shin, ft], k=.02)
    c.tube([f + A((0, -.018, .045)), f + A((0, -.012, 0)), f + A((s * .008, -.040, -.075)), f + A((s * .014, -.058, -.13))], [(.021, .021), (.025, .030), (.032, .021), (.037, .013)], ft, k=.016)
    for i in range(5): x = s * (i - 2) * .016; p = f + A((s * .014 + x, -.060, -.125)); q = p + A((x * .25, -.004, -.050 + .005 * i)); c.tube([p, q], [.0095, .0075], ft, k=.006, sub=3); c.spike([q, q + A((0, .0, -.020))], [.006, .001], ft, NAIL, n=4, wet=.5)

def head(c):
    H, J = 'head', 'jaw'; c.style(col=FACE, stuff='old', wet=.35, k=.018, rough=.55)
    # A bald skull with the skin shrunk to it. Below the cheekbones it is all jaw.
    c.egg((0, 1.468, -.180), (.080, .092, .100), H, rot=(-.10, 0, 0), k=.025); c.tube([(0, 1.44, -.245), (0, 1.40, -.275), (0, 1.368, -.278)], [(.056, .030), (.047, .026), (.038, .019)], H, k=.022)
    c.tube([(0, 1.440, -.272), (0, 1.416, -.293), (0, 1.402, -.296)], [(.0075, .009), (.0095, .010), (.012, .008)], H, k=.010)
    def f(s, S):
        c.tube([(s * .010, 1.462, -.270), (s * .036, 1.469, -.268), (s * .064, 1.452, -.242)], [.0115, .0125, .010], H, k=.012); c.tube([(s * .074, 1.418, -.195), (s * .060, 1.408, -.245), (s * .032, 1.398, -.272)], [.013, .0135, .008], H, col=PALE, k=.012)
        c.cut('egg', (s * .034, 1.436, -.282), (.0225, .0195, .026), H, k=.008, col=0x070303, stuff='plain', wet=.7); c.eye((s * .034, 1.436, -.264), .0145, H, 0x4a0504); c.glint((s * .0345, 1.436, -.2765), .0095)
        c.cut('egg', (s * .060, 1.366, -.232), (.013, .032, .030), H, k=.018); c.tube([(s * .078, 1.445, -.16), (s * .090, 1.44, -.148), (s * .086, 1.412, -.152)], [(.006, .018), (.006, .018), (.005, .010)], H, k=.008)
        c.tube([(s * .066, 1.402, -.180), (s * .062, 1.335, -.195), (s * .046, 1.288, -.240), (s * .016, 1.272, -.275)], [(.011, .021), (.012, .022), (.013, .016), (.014, .014)], J, k=.014)
        for i in range(3): c.spike([(s * (.062 - i * .003), 1.392, -.205 - i * .016), (s * (.058 - i * .003), 1.355, -.210 - i * .016), (s * (.052 - i * .004), 1.310, -.218 - i * .014)], [.006, .003, .006], [H] * 4 + [H] * 4 + [J] * 4, 0x2a1414, n=4, wet=.9)
        c.stroke([(s * .012, 1.500, -.262), (s * .045, 1.500, -.245)], .003, -.003); c.stroke([(s * .010, 1.516, -.254), (s * .042, 1.518, -.236)], .003, -.003)
    both(f); c.tube([(-.014, 1.272, -.276), (.014, 1.272, -.276)], .0145, J, side=(0, 1, 0), k=.010)
    c.cut('egg', (0, 1.330, -.258), (.035, .036, .045), H, k=.008, col=0x100405, stuff='gore', wet=1); c.tube([(0, 1.318, -.20), (0, 1.300, -.250)], [(.022, .010), (.013, .006)], J, col=0x3a1618, stuff='wet', wet=1, k=.006)
    arc = lambda r, y, z0, d: (lambda u: (r * sin((u - .5) * PI), y + .004 * (abs(u - .5) * 2) ** 2, z0 + d * (abs(u - .5) * 2) ** 2)); c.teeth(arc(.034, 1.366, -.290, .040), 11, .021, .0049, (0, -1, 0), H, col=0x857a5e, blunt=True, jag=.45, seed=2); c.teeth(arc(.031, 1.294, -.280, .036), 10, .020, .0047, (0, 1, 0), J, col=0x857a5e, blunt=True, jag=.45, seed=6)
    c.zone((0, 1.39, -.24), .14, 1)

def move(R):
    at = {k: np.array(v) for k, v in R.at.items()}; FOOT = {S: at[f'foot{S}'] for S in 'RL'}; HAND = {S: at[f'hand{S}'] for S in 'RL'}; sg = {'R': 1, 'L': -1}
    def feet(p, f, wide=.75, up=.55):
        for S in 'RL': x, y, z = f[S][:3]; r = f[S][3] if len(f[S]) > 3 else -1.5 * y; p.reach(f'leg{S}', f'shin{S}', f'foot{S}', FOOT[S] + (sg[S] * x, y, -z), (sg[S] * wide, up, -1), R=euler((r, -sg[S] * .12, 0)))
    def paws(p, h):  # hands that carry him: sideways, up, forward from where each rests
        for S in 'RL': x, y, z = h[S]; p.reach(f'arm{S}', f'fore{S}', f'hand{S}', HAND[S] + (sg[S] * x, y, -z), (sg[S] * .9, .25, .8), R=euler((-2.6 * y, 0, 0))); p.turn(f'grip{S}', -4 * y)
    def hand(p, S, x, y, z, r=0, g=0, tilt=0, pole=None): p.reach(f'arm{S}', f'fore{S}', f'hand{S}', (sg[S] * x, y, z), pole or (sg[S] * .8, -.3, .7), R=euler((r - 1.02, 0, sg[S] * tilt))); p.turn(f'grip{S}', g)   # r: 0 hangs, 1 flat
    def stand(p, w, lean=0): p.move('hips', 0, .335 * w, -.10 * w).turn('hips', (.34 + lean) * w).turn('torso', .26 * w).turn('chest', .22 * w).turn('neck', .10 * w).turn('head', -.52 * w)   # a man again: about 1.9 m of him
    Z = {'R': (0, 0, 0), 'L': (0, 0, 0)}
    def idle(t, u):  # squatting on his knuckles, breathing through his mouth. The head moves in jerks; the rest of him has not noticed
        p = Pose(R); br = sin(TAU * u * 5); a = sin(TAU * u); K = [0, .55, -.35, .2]; i = int(u * 4) % 4; w = ease((u * 4 % 1) * 8); h = K[i] * w + K[i - 1] * (1 - w); g = [0, .3, -.5, .25]; gg = g[i] * w + g[i - 1] * (1 - w); p.move('hips', .012 * a, .006 * br).turn('torso', .015 * br, 0, .02 * a).turn('chest', .02 * br).turn('neck', .02, h * .4).turn('head', .03, h * .6, gg).turn('jaw', -.06 - .05 * max(0, br)); feet(p, {'R': (0, 0, .02), 'L': (.02, 0, -.05)}); tp = bump(u, .55, .58, .61) + bump(u, .62, .65, .68); paws(p, {'R': (0, .05 * tp, .04), 'L': (0, 0, -.04)}); return p
    R.clip('idle', 5.0, idle, True)
    def gait(W, duty, lift, ph):
        def f(u): g = lambda o, L=1: (lambda q: (0, q[1] * L, q[0]))(foot(u + o, duty, W, lift)); return {'R': g(ph[1]), 'L': g(ph[3])}, {'R': g(ph[0], .9), 'L': g(ph[2], .9)}
        return f
    W = .98; gw = gait(W, .66, .12, (0, .72, .5, .22))
    def walk(t, u):  # knuckles and feet like something from the back of a zoo; shoulder blades sliding, head level
        p = Pose(R); h, f = gw(u); a, k = sin(TAU * u), cos(TAU * u); p.move('hips', -.03 * a, .02 * cos(TAU * 2 * u)).turn('hips', 0, .16 * k, .10 * a).turn('torso', 0, -.12 * cos(TAU * (u - .12)), -.07 * a).turn('chest', .02, -.16 * cos(TAU * (u - .25)), .08 * sin(TAU * (u - .25))).turn('neck', .03, .10 * cos(TAU * (u - .25))).turn('head', .04, .04 * k, -.05 * a).turn('jaw', -.08); feet(p, f); paws(p, h); return p
    R.clip('walk', .84, walk, True, W)
    G = 2.6; gr = gait(G, .30, .20, (0, .50, .12, .62))
    def run(t, u):  # a baboon's gallop, mouth open, eyes dead level: that is all you see of it in the dark
        p = Pose(R); h, f = gr(u); s, k = sin(TAU * u), cos(TAU * u); p.move('hips', 0, .02 + .06 * sin(TAU * (u - .1)), .06 * k).turn('hips', -.16 - .20 * s, .05 * k).turn('torso', .22 * sin(TAU * (u - .07))).turn('chest', .14 * sin(TAU * (u - .13)), -.05 * k, .05 * k).turn('neck', .06 - .10 * sin(TAU * (u - .1))).turn('head', .12 - .08 * sin(TAU * (u - .1)), 0, .07 * k).turn('jaw', -.50 - .12 * s); feet(p, f); paws(p, {S: (h[S][0] - .06, h[S][1], h[S][2] + .10) for S in 'RL'}); return p
    R.clip('run', .42, run, True, G)
    def creep(t, u):
        q = (math.floor(u * 4) + ease((u * 4 % 1) * 2.2)) / 4; p = Pose(R); h, f = gait(.8, .75, .10, (0, .75, .5, .25))(q); a, k = sin(TAU * q), cos(TAU * q); p.move('hips', -.025 * a, -.14).turn('hips', 0, .12 * k, .06 * a).turn('torso', -.06, -.10 * k).turn('chest', -.06, -.10 * k, .05 * a).turn('neck', -.02, .10 * k).turn('head', .16, 0, .30).turn('jaw', -.08); feet(p, f); paws(p, h); return p
    R.clip('creep', 1.5, creep, True, .8)
    def notice(t, u):  # stands up. It takes him most of a second, and he does not stop where you thought he would
        w = ease((t - .10) / .45) * (1 - ease((t - .92) / .18)); q = sin(t * 72) * .02 * bump(t, .5, .62, .95); jw = bump(t, .42, .62, 1.05); p = Pose(R); stand(p, w); p.turn('chest', 0, q).turn('head', .10 * w, q * 2, q * 3).turn('jaw', -.08 - .80 * jw); feet(p, {'R': (-.05 * w, 0, .08 * w, 0), 'L': (-.05 * w, 0, -.06 * w, 0)}, .75 - .45 * w, .55 - .3 * w)
        for S in 'RL': g = np.array((.42, .15, -.24)) * (1 - w) + np.array((.60, .96 + q * 2, -.16)) * w; hand(p, S, *g, 1.02 * (1 - w) + .9 * w, .35 * w, .35 * w)
        return p
    R.clip('notice', 1.1, notice)
    def gloat(t, u):  # hands round your helmet, face to the glass, chattering
        w = ease(t / .14) * (1 - ease((t - 1.75) / .4)); q = sin(t * 34) * w; p = Pose(R); stand(p, .72 * w, -.25); p.turn('chest', -.10 * w, .05 * q).turn('neck', -.10 * w).turn('head', .12 * w, .22 * sin(t * 5) * w, .35 * sin(t * 3.7) * w).turn('jaw', -(.30 + .28 * abs(sin(t * 17))) * w); feet(p, {'R': (0, 0, .10 * w, 0), 'L': (0, 0, -.08 * w, 0)}, .6, .4)
        for S in 'RL': g = np.array((.42, .15, -.24)) * (1 - w) + np.array((.20 + .02 * q, 1.30, -.74)) * w; hand(p, S, *g, 1.02 * (1 - w) + 1.9 * w, -.45 * w, -.25 * w)
        return p
    R.clip('gloat', 2.2, gloat)
    def windup(t, u):
        p = Pose(R); a = ease(t / .35); w = sin(t * 26) * a; p.move('hips', .02 * w, -.12 * a, .12 * a).turn('hips', 0, .08 * w).turn('torso', -.06 * a, -.06 * w).turn('head', .16 * a, 0, .15 * a).turn('jaw', -.35 * a); feet(p, Z); paws(p, Z); return p
    R.clip('windup', .65, windup)
    def dazed(t, u):  # sat down hard, arms round his own shins, rocking
        p = Pose(R); a = sin(TAU * u); p.move('hips', 0, -.46, .06).turn('hips', .26 + .06 * a).turn('torso', -.12).turn('chest', -.18 + .03 * a).turn('neck', -.25, .1 * a).turn('head', -.10, .15 * a, .25 * a).turn('jaw', -.25); feet(p, {'R': (.02, 0, .10), 'L': (.02, 0, .06)}, .35, 1); hand(p, 'R', .20, .30, -.36, .6, -.4, -.3); hand(p, 'L', .24, .24, -.34, .6, -.4, -.3); return p
    R.clip('dazed', 2.8, dazed, True)
    def lurk(t, u):  # stands at the door like a neighbour, and puts one eye to each slat
        p = Pose(R); a = sin(TAU * u); K = [.5, -.4, .2, -.6]; i = int(u * 4) % 4; w = ease((u * 4 % 1) * 6); k = K[i] * w + K[i - 1] * (1 - w); s = sin(TAU * u * 2); stand(p, .85); p.move('hips', 0, 0, .16).turn('chest', -.04, .06 * a).turn('neck', 0, k * .3).turn('head', .08, k * .5, k * .6).turn('jaw', -.14 - .08 * max(0, a)); feet(p, {'R': (-.03, 0, -.14, 0), 'L': (-.03, 0, -.28, 0)}, .3, .3); hand(p, 'R', .26, 1.42 + .05 * s, -.38, 2.75, -.15); hand(p, 'L', .28, 1.24 - .05 * s, -.38, 2.75, -.15); return p
    R.clip('lurk', 4.0, lurk, True)
    def caged(t, u):  # up, and both hands on the bars
        p = Pose(R); a = sin(TAU * u * 2); b_ = cos(TAU * u * 3); n = sin(TAU * u * 6); stand(p, .82 + .06 * b_); p.move('hips', .05 * a, 0, .02).turn('chest', 0, .2 * a, .06 * b_).turn('neck', 0, .25 * b_).turn('head', .1 + .12 * b_, .4 * a, .4 * b_).turn('jaw', -.70 - .1 * a); feet(p, {'R': (0, .04 * max(0, a), .02, 0), 'L': (0, .04 * max(0, -a), -.08, 0)}, .4, .3); hand(p, 'R', .24, 1.36 + .08 * n, -.40, 2.5, -.4); hand(p, 'L', .24, 1.28 - .08 * n, -.40, 2.5, -.4); return p
    R.clip('caged', 1.4, caged, True)
    def scare(t, u):
        a = ease(t / .12); q = sin(t * 64) * .02 * a; p = Pose(R); stand(p, .92 * a); p.turn('chest', 0, q).turn('neck', -.10 * a).turn('head', .14 * a, q * 2, .28 * a + q).turn('jaw', -.95 * a); feet(p, {'R': (0, 0, .06, 0), 'L': (0, 0, -.06, 0)}, .4, .3)
        for S in 'RL': g = np.array((.42, .15, -.24)) * (1 - a) + np.array((.42, 1.52, -.42)) * a; hand(p, S, *g, 1.02 * (1 - a) + 2.1 * a, .15 * a, .3 * a)
        return p
    R.clip('scare', .6, scare)
    def loom(t, u):  # stands up in the dark. Two lights, going up, and then over to one side
        a = ease(u * 1.5); p = Pose(R); stand(p, a); p.turn('head', .04 * a, 0, .60 * ease((u - .5) * 2)).turn('jaw', -.06 - .12 * a); feet(p, {'R': (-.05 * a, 0, .03, 0), 'L': (-.05 * a, 0, -.03, 0)}, .75 - .45 * a, .55 - .3 * a)
        for S in 'RL': g = np.array((.42, .15, -.24)) * (1 - a) + np.array((.27, .54, -.20)) * a; hand(p, S, *g, 1.02 * (1 - a) + .1 * a, 0)
        return p
    R.clip('loom', 4.0, loom)
