"""The Sister. The old one, done properly: a black candle. No feet, no waist, no shoulders to speak of; two hands at prayer and a
veil with nothing behind it. When it comes off, there is a face as long as a door, and a neck that has been waiting to be let out.
"""
from clay import *
from motion import *
BLACK, INNER, LINEN, SKIN, DARK, GOLD, GUM, TOOTH = 0x1a181c, 0x100e12, 0x8a8474, 0x9a9486, 0x1a1210, 0x7a5c26, 0x4a1c20, 0x8e8260
NK = [('nk0', 1.555, .015), ('nk1', 1.61, .005), ('nk2', 1.665, -.008), ('head', 1.72, -.025)]

def make():
    c = Clay('nun', 0.0062); c.tris = 13000; b = c.bone
    b('hips', None, (0, 1.02, .02)); b('torso', 'hips', (0, 1.14, .02)); b('chest', 'torso', (0, 1.34, .02)); up = 'chest'
    for n, y, z in NK: b(n, up, (0, y, z)); up = n
    b('jaw', 'head', (0, 1.80, -.045))
    for n, x, z in (('skF', 0, -.08), ('skB', 0, .12), ('skR', .10, .02), ('skL', -.10, .02)): b(n, 'hips', (x, 1.04, z), spring=[40, 6, .45])
    for s, S in ((1, 'R'), (-1, 'L')): b(f'arm{S}', 'chest', (s * .125, 1.47, .02)); b(f'fore{S}', f'arm{S}', (s * .30, 1.22, .06)); b(f'hand{S}', f'fore{S}', (s * .44, 1.06, -.12)); b(f'grip{S}', f'hand{S}', (s * .455, 1.00, -.20)); b(f'cuff{S}', f'fore{S}', (s * .37, 1.13, -.03), spring=[35, 4, .8])
    c.style(col=BLACK, stuff='drape', wet=.05, k=.03, rough=.8)
    c.tube([(0, 1.00, .02), (0, 1.14, .02), (0, 1.30, .02), (0, 1.43, .02), (0, 1.52, .018), (0, 1.57, .014)], [(.150, .130), (.135, .115), (.140, .110), (.135, .095), (.095, .078), (.052, .050)], ['hips', 'torso', 'torso', 'chest', 'chest', 'nk0'])
    P = [(.112, 1.19), (.143, 1.12), (.156, 1.02), (.172, .88), (.190, .70), (.212, .50), (.240, .30), (.275, .12), (.305, .028), (.295, .018), (.22, .10), (.10, .5)]
    dust = lambda v: ((.22 - v[1]) * 3.4 + blot(v, 8) * .8, 0x4a4238); weight, tint = c.skirt(P, 1.08, .6, 'hips', BLACK, about=(0, .02), n=72, pleats=9, deep=.020, wave=lambda t, y: .05 * max(0, -sin(t)) ** 2 * max(0, .5 - y), stain=dust)
    prof = lambda y: float(np.interp(-y, [-p[1] for p in P[:9]], [p[0] for p in P[:9]])); rows = []
    for i in range(18):  # the scapular: a black plank down the front, with what was stitched on it
        t = i / 17; y = 1.46 - t * 1.30; r = (prof(y) if y < 1.10 else .128 - .03 * max(0, y - 1.36) / .1) + .026; w = .095 / r + .06 * t; rows.append([A((sin(a) * r, y - .035 * jag(int(a * 40) % 9, 3) * (i == 17), .02 - cos(a) * r * (.93 if y > 1.1 else 1))) for a in np.linspace(-w, w, 11)])
    W2 = lambda v: weight(v) if v[1] < 1.10 else {'torso': 1} if v[1] < 1.32 else {'chest': 1}
    c.sheet(rows, 'hips', INNER, .10, .008); c.last(W2, tint)
    for a_, b_ in (((0, .86), (0, .60)), ((-.050, .79), (.050, .79))): z = lambda y: .02 - prof(y) - .036; c.spike([(a_[0], a_[1], z(a_[1])), (b_[0], b_[1], z(b_[1]))], .0085, 'hips', GOLD, n=4, flat=.5, wet=.5); c.last(W2)   # the cross is the right way up. Give her that
    for q in (1, -1):  # beads from the waist
        for i in range(17): t = i / 16; a = -.35 + t * .8; y = 1.03 - .34 * sin(t * PI) - .06 * t; r = prof(y) + .020; c.ball((q * .0 + sin(1.0 + t * .75) * r * (1 if q > 0 else 0) if q > 0 else 0, y, .02 - cos(1.0 + t * .75) * r), .0095, 'hips', DARK, .6, 6) if q > 0 else None; q > 0 and c.last(W2)
    both(lambda s, S: side(c, s, S)); head(c); veil(c)
    c.how = dict(tall=2.1, wide=.7, nose=.18, mass=.4, turn=5, look=1.0, quick=6, feet=[], legs=[], gaze=[['nk0', .12], ['nk1', .12], ['nk2', .16], ['head', .6]], door=dict(drop=.0, torso=-.12, chest=-.16, head=.28, tilt=.15, low=.3))
    return c

def side(c, s, S):
    arm, fore, hand = f'arm{S}', f'fore{S}', f'hand{S}'; at = c.at; a, e, w = at(arm), at(fore), at(hand); c.style(col=BLACK, stuff='drape', wet=.05, k=.022, rough=.7)
    c.tube([a - A((s * .05, .0, 0)), a + A((s * .02, .0, 0)), lerp(a, e, .6), e], [(.060, .062), (.062, .066), (.058, .064), (.060, .068)], ['chest', arm, arm, fore])
    d = unit(w - e); c.lathe([(.056, -.05), (.062, .02), (.074, .09), (.088, .148), (.083, .152), (.060, .08), (.030, .04)], e, d, fore, BLACK, n=22, wet=.05, wave=lambda t, i: (.006 * sin(t * 5 + s), 0), squash=(1, 1.25)); L0 = e
    def drop(v): k = float(np.clip((v - e) @ d / .15, 0, 1)); return {fore: 1 - k * k, f'cuff{S}': k * k} if k > .05 else {fore: 1}
    c.last(drop, lambda v: BLACK)
    c.tube([lerp(e, w, .3), lerp(e, w, .8), w], [(.018, .018), (.014, .014), (.018, .014)], [fore, fore, hand], col=SKIN, stuff='old', k=.01)
    c.hand(w, (s * .10, -.45, -.88), (-s * .95, -.1, 0), S, long=.150, wide=.028, r=.0070, claw=.016, col=SKIN, nail=0x3a3026, stuff='old', curl=.05, spread=.05, knuckle=1.55); c.zone(at(f'grip{S}'), .15, .7)

def head(c):
    H, J = 'head', 'jaw'
    # The neck: folded away under the wimple until it is wanted.
    c.style(col=SKIN, stuff='old', wet=.22, k=.014, rough=1.0); c.tube([(0, 1.54, .015), (0, 1.60, .006), (0, 1.66, -.006), (0, 1.72, -.022), (0, 1.80, -.030)], [(.034, .036), (.030, .032), (.029, .031), (.031, .034), (.042, .044)], ['nk0', 'nk0', 'nk1', 'nk2', 'head'])
    for s in (1, -1): c.tube([(s * .020, 1.55, -.012), (s * .018, 1.64, -.030), (s * .030, 1.74, -.040)], .0065, ['nk0', 'nk1', 'head'], k=.008)
    c.lathe([(.056, -.04), (.066, -.03), (.052, .035), (.044, .038), (.044, -.02)], (0, 1.565, .010), (0, 1, -.10), 'nk0', LINEN, n=20, wet=.04)
    c.style(k=.020, rough=.85)
    c.egg((0, 1.950, -.030), (.072, .098, .092), H, k=.025); c.tube([(0, 1.93, -.088), (0, 1.875, -.106), (0, 1.838, -.104)], [(.052, .030), (.044, .024), (.037, .016)], H, k=.022)
    c.tube([(0, 1.930, -.110), (0, 1.888, -.130), (0, 1.868, -.130)], [(.0065, .009), (.008, .012), (.011, .009)], H, k=.010)
    def f(s, S):
        c.tube([(s * .010, 1.957, -.108), (s * .036, 1.968, -.106), (s * .062, 1.945, -.076)], [.008, .010, .009], H, k=.012); c.tube([(s * .068, 1.890, -.045), (s * .056, 1.876, -.082), (s * .032, 1.866, -.106)], [.012, .012, .007], H, k=.012)
        c.cut('egg', (s * .031, 1.930, -.114), (.021, .026, .026), H, k=.009, col=0x0a0606, stuff='plain', wet=.4); c.glint((s * .031, 1.928, -.098), .0034); c.tube([(s * .030, 1.900, -.116), (s * .034, 1.86, -.108), (s * .036, 1.80, -.095)], [.0035, .003, .002], H, col=0x1c0e0e, k=.004)
        c.cut('egg', (s * .056, 1.830, -.062), (.013, .052, .028), H, k=.020)
        c.tube([(s * .064, 1.850, -.035), (s * .058, 1.765, -.048), (s * .044, 1.690, -.085), (s * .015, 1.665, -.112)], [(.009, .018), (.010, .019), (.011, .014), (.012, .013)], J, k=.013)
        for i in range(4): x = s * (.052 - i * .004); z = -.058 - i * .013; c.spike([(x, 1.842, z), (x * .97, 1.79, z - .004), (x * .88, 1.722 - i * .006, z - .012)], [.005, .0024, .005], [H] * 4 + [H] * 4 + [J] * 4, 0x3a1a1a, n=4, wet=.9)
        for i in range(3): c.stroke([(s * .008, 1.985 + i * .014, -.108 + i * .008), (s * .040, 1.990 + i * .015, -.094 + i * .009)], .003, -.0032)
    both(f); c.tube([(-.014, 1.664, -.113), (.014, 1.664, -.113)], .012, J, side=(0, 1, 0), k=.009)
    c.cut('egg', (0, 1.765, -.106), (.030, .074, .048), H, k=.007, col=0x100506, stuff='gore', wet=1); c.tube([(0, 1.80, -.045), (0, 1.70, -.050)], [(.040, .018), (.030, .018)], J, col=0x100506, stuff='gore', wet=1, k=.010); c.tube([(0, 1.735, -.06), (0, 1.705, -.092), (0, 1.708, -.112)], [(.018, .008), (.015, .007), (.007, .005)], J, col=GUM, stuff='wet', wet=1, k=.006)
    arc = lambda r, y, z0, d: (lambda u: (r * sin((u - .5) * PI), y, z0 + d * (abs(u - .5) * 2) ** 2)); c.teeth(arc(.030, 1.836, -.114, .036), 11, .022, .0036, (0, -1, 0), H, col=TOOTH, jag=.4, seed=7); c.teeth(arc(.026, 1.690, -.108, .032), 10, .020, .0034, (0, 1, 0), J, col=TOOTH, jag=.4, seed=3)
    # Linen round the face, and the coif: a peaked hood that stays when the veil goes
    ring = [(sin(a) * (.080 + .004 * cos(a)), 1.895 + cos(a) * .125, -.060 - .018 * cos(a)) for a in np.linspace(-2.5, 2.5, 17)]; c.spike(ring, [.016] * 17, H, LINEN, n=5, flat=.6, wet=.04)
    c.lathe([(.001, .185), (.030, .165), (.062, .120), (.088, .050), (.098, -.040), (.100, -.140), (.092, -.150), (.085, -.04), (.055, .09), (.001, .14)], (0, 1.955, .012), (0, 1, .12), H, BLACK, n=22, wet=.05, squash=(1, .92), wave=lambda t, i: (.004 * sin(t * 4), 0))
    c.zone((0, 1.84, -.09), .14, 1)

def veil(c):
    # One black cloth over all of it, to a point; it touches the nose and nothing else.
    n = 40; V = lambda t, i: (.012 * sin(t * 9 + i * .3) * min(1, i / 5), -.03 * jag(int(t / TAU * n) % n, 4) * (i == 9))
    c.lathe([(.001, .215), (.034, .190), (.072, .130), (.104, .045), (.120, -.060), (.128, -.170), (.140, -.270), (.158, -.350), (.176, -.430), (.190, -.500), (.183, -.495), (.150, -.35), (.118, -.17), (.094, .04), (.001, .20)], (0, 1.965, -.012), (0, 1, .05), 'head', INNER, n=n, wet=.07, wave=V, wrap=True, squash=(1, 1.06))
    m = len(c.parts); c.style(col=INNER, stuff='drape', wet=.07, k=.02, rough=.5); c.tube([(0, 1.96, -.062), (0, 1.88, -.076), (0, 1.78, -.070)], [(.070, .070), (.062, .066), (.055, .058)], 'head'); c.wrap = c.parts[m:]; del c.parts[m:]

def move(R):
    sg = {'R': 1, 'L': -1}
    def hand(p, S, x, y, z, r=0, g=0, tilt=0, tw=0, pole=None): p.reach(f'arm{S}', f'fore{S}', f'hand{S}', (sg[S] * x, y, z), pole or (sg[S] * .8, -.8, .4), R=euler((r, sg[S] * tw, sg[S] * tilt))); p.turn(f'grip{S}', g)
    def hem(p, f=0, b=0, s=0, flare=0): p.turn('skF', f + flare).turn('skB', b - flare).turn('skR', 0, 0, s + flare).turn('skL', 0, 0, s - flare)
    def long(p, w, wave=0, u=0):  # the neck comes out: three more hands of it
        for i, (n, _, _) in enumerate(NK[1:]): p.move(n, 0, .085 * w, -.030 * w).turn(NK[i][0], -.10 * w + .06 * wave * sin(TAU * u - i * .9), .08 * wave * cos(TAU * u - i * .9), .10 * wave * sin(TAU * u - i * 1.1))
        p.turn('head', .30 * w)
    def pray(p, k=0, y=0): hand(p, 'R', .026, 1.23 + y, -.235, .78, 0, .13, k); hand(p, 'L', .026, 1.23 + y, -.235, .78, 0, .13, k)
    def idle(t, u):  # stands. The thumbs move. Something under the veil is saying a very long word
        p = Pose(R); a = sin(TAU * u); br = sin(TAU * u * 3); p.move('hips', .010 * a, .006 * br).turn('torso', 0, 0, .02 * a).turn('chest', -.02 + .012 * br).turn('nk1', -.04, .06 * a).turn('head', -.10 + .02 * br, .10 * sin(TAU * u + 1), .06 * a).turn('jaw', -.06 - .05 * sin(TAU * u * 11) * max(0, sin(TAU * u * 2))); pray(p, 0, .004 * br); hem(p, .02 * a, .02 * a, .03 * a); return p
    R.clip('idle', 6.0, idle, True)
    def walk(t, u):  # does not step. She arrives. The hem follows a little after
        p = Pose(R); a, k = sin(TAU * u), cos(TAU * u); p.move('hips', .012 * a, .012 * k).turn('hips', -.03).turn('torso', 0, 0, .02 * a).turn('chest', -.03).turn('head', -.10, 0, .05 * a); pray(p); hem(p, -.10 + .03 * a, -.20 - .04 * k, .04 * a, .0); return p
    R.clip('walk', 2.0, walk, True, 3.0)
    def run(t, u):  # leans into it like something hung from the ceiling on a rail; arms out, neck first, mouth to the floor
        p = Pose(R); a, k = sin(TAU * u), cos(TAU * u); p.move('hips', .03 * a, .05 + .03 * k).turn('hips', -.38 + .03 * k, 0, .06 * a).turn('torso', -.10).turn('chest', -.12 + .05 * k, .08 * a); long(p, .85, 1, u); p.turn('head', .22, .10 * a, .22 * k).turn('jaw', -.50 - .10 * a); hand(p, 'R', .24, 1.34 + .05 * a, -.62 - .04 * k, 1.05, .3 + .2 * a, .2); hand(p, 'L', .24, 1.28 - .05 * a, -.62 + .04 * k, 1.05, .3 - .2 * a, .2); hem(p, .06 + .05 * sin(TAU * 2 * u), -.30 + .08 * sin(TAU * 2 * u + 1), .08 * a, .06); return p
    R.clip('run', .9, run, True, 5.6)
    def creep(t, u):
        p = Pose(R); a = sin(TAU * u); p.move('hips', .02 * a, -.02).turn('hips', -.08).turn('chest', -.12, .1 * a); long(p, .35, .6, u); p.turn('head', 0, .15 * a, .30).turn('jaw', -.12); pray(p, 0, .02); hem(p, -.06, -.12, .04 * a); return p
    R.clip('creep', 2.0, creep, True, 1.6)
    def notice(t, u):  # takes the veil from the bottom, like lifting a lid. Then the rest of her neck
        p = Pose(R); up = ease((t - .02) / .26); tear = ease((t - .32) / .30); let = ease((t - .92) / .30); sc = bump(t, .62, .95, 1.75); q = sin(t * 64) * .015 * sc; p.move('hips', 0, .03 * sc).turn('hips', -.05 * sc).turn('chest', -.02 - .08 * sc, -.08 * tear * (1 - let)); long(p, sc, .3 * sc, t); p.turn('head', -.10 * (1 - tear) - .06 * sc, q * 3, .28 * sc + q * 3).turn('jaw', -.06 - .85 * sc)
        g = np.array((.026, 1.23, -.235)) * (1 - up) + np.array((.06, 1.70, -.27)) * up; g = g * (1 - tear) + np.array((.46, 1.52, -.10)) * tear; g = g * (1 - let) + np.array((.44, 1.14, -.30)) * let; hand(p, 'R', *g, .78 + .5 * up - .5 * let, -.5 * up * (1 - let) + .25 * let, .13 * (1 - up)); o = ease((t - .6) / .3); g = np.array((.026, 1.23, -.235)) * (1 - o) + np.array((.44, 1.14, -.30)) * o; hand(p, 'L', *g, .78, .25 * o, .13 * (1 - o)); hem(p, 0, 0, 0, .05 * sc); return p
    R.clip('notice', 1.6, notice)
    def scream(t, u):
        p = Pose(R); sc = bump(t, .05, .32, 1.55); q = sin(t * 64) * .015 * sc; p.move('hips', 0, .03 * sc).turn('chest', -.08 * sc); long(p, .3 + .8 * sc, .4 * sc, t); p.turn('head', -.06 * sc, q * 3, .30 * sc + q * 3).turn('jaw', -.10 - .85 * sc)
        for S in 'RL': hand(p, S, .20 + .26 * sc, 1.20 + .06 * sc, -.34, .78 + .3 * sc, .3 * sc, .3 * sc)
        hem(p, 0, 0, 0, .05 * sc); return p
    R.clip('scream', 1.6, scream)
    def gloat(t, u):  # holds your face up, and lowers hers over it, mouth open, as if it might fit
        p = Pose(R); w = ease(t / .16) * (1 - ease((t - 1.8) / .35)); a = sin(t * 2.6); p.move('hips', 0, .02 * w).turn('hips', -.10 * w).turn('chest', -.12 * w); long(p, .9 * w, .25 * w, t * .5); p.turn('nk0', -.15 * w).turn('nk1', -.15 * w).turn('nk2', -.12 * w).turn('head', -.06 * w, .10 * a * w, .30 * a * w).turn('jaw', -(.45 + .40 * ease(t / 1.4)) * w); hand(p, 'R', .15 * w + .03, 1.28, -.24 - .36 * w, .78 + .3 * w, -.1 * w, 0); hand(p, 'L', .15 * w + .03, 1.28, -.24 - .36 * w, .78 + .3 * w, -.1 * w, 0); hem(p, .03 * w); return p
    R.clip('gloat', 2.2, gloat)
    def windup(t, u):
        p = Pose(R); a = ease(t / .4); q = sin(t * 55) * .02 * a; p.move('hips', 0, .05 * a, .05 * a).turn('hips', .10 * a).turn('chest', .08 * a); long(p, .25 * a); p.turn('head', .1 * a, q * 3, q * 3).turn('jaw', -.4 * a); hand(p, 'R', .34, 1.50, -.10, 1.2, .3); hand(p, 'L', .34, 1.50, -.10, 1.2, .3); hem(p, 0, 0, 0, .10 * a); return p
    R.clip('windup', .65, windup)
    def dazed(t, u):  # the candle has melted: the habit in a heap and the neck laid out over it
        p = Pose(R); a = sin(TAU * u); p.move('hips', .02 * a, -.60, .05).turn('hips', -.10, 0, .05 * a).turn('torso', -.20).turn('chest', -.20 + .02 * a); long(p, .6, .5, u); p.turn('nk0', -.45).turn('nk1', -.45).turn('nk2', -.30).turn('head', .15, .2 * a, .30).turn('jaw', -.35); hand(p, 'R', .32, .42, -.42, .9, .1); hand(p, 'L', .36, .40, -.34, .9, .1); p.turn('skF', .85).turn('skB', -.85).turn('skR', 0, 0, .85).turn('skL', 0, 0, -.85); return p
    R.clip('dazed', 3.4, dazed, True)
    def lurk(t, u):  # hears your confession
        p = Pose(R); a = sin(TAU * u); p.move('hips', 0, 0, .04).turn('hips', -.03).turn('chest', -.08); long(p, .25, .3, u); p.turn('head', -.02, .25 + .1 * a, .35 + .1 * a).turn('jaw', -.10 - .06 * sin(TAU * u * 9) * max(0, a)); pray(p, 0, .03); hem(p, .02 * a, 0, .02 * a); return p
    R.clip('lurk', 4.0, lurk, True)
    def caged(t, u):
        p = Pose(R); a = sin(TAU * u * 2); b_ = cos(TAU * u * 3); n = sin(TAU * u * 6); p.move('hips', .05 * a, .02 * b_).turn('hips', 0, .3 * a, .06 * b_).turn('chest', 0, .2 * b_); long(p, .5 + .2 * b_, 1, u * 2); p.turn('head', -.1, .4 * b_, .4 * a).turn('jaw', -.6 + .1 * a); hand(p, 'R', .22, 1.44 + .1 * n, -.32, 1.5, .1); hand(p, 'L', .22, 1.38 - .1 * n, -.32, 1.5, .1); hem(p, .1 * b_, .1 * a, .15 * a, .08); return p
    R.clip('caged', 1.4, caged, True)
    def scare(t, u):
        p = Pose(R); a = ease(t / .12); q = sin(t * 60) * .02 * a; p.turn('chest', -.06 * a); long(p, .55 * a); p.turn('head', -.06 * a, q * 3, .22 * a + q).turn('jaw', -.95 * a); hand(p, 'R', .03 + .20 * a, 1.23 + .42 * a, -.24 - .10 * a, .78 + .7 * a, .3 * a); hand(p, 'L', .03 + .20 * a, 1.23 + .42 * a, -.24 - .10 * a, .78 + .7 * a, .3 * a); hem(p); return p
    R.clip('scare', .6, scare)
    def loom(t, u):  # the hands stay where they are. The head goes on up
        p = Pose(R); a = ease(u); long(p, .55 * a); p.turn('head', -.10 * (1 - a), 0, .40 * a).turn('jaw', -.06 - .10 * a); pray(p); hem(p); return p
    R.clip('loom', 4.0, loom)
