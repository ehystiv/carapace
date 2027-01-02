"""The animals that can live on the shell. They look towards +z and stand at the height 0. js/scene/pets.js says how they move.

Wings are on the side of +x, with the joint at the origin; the game mirrors them for the other side.
"""
import math, random
import numpy as np
from mathutils import Matrix, Vector, noise
import kit
from kit import Model, TAU, ball, blade, box, join, lathe, melt, place, q, ring, skin, tube
from body import mix
from lands import N3, named

INK = '#241c22'
both = lambda f: [x for k in (-1, 1) for x in f(k)]
oval = lambda: lathe([(math.sin(a), -math.cos(a)) for a in (i / 7 * math.pi for i in range(8))], 12)  # like a ball, with fewer points
E = lambda p, s, c, r=(0, 0, 0), sub=2: (p, (s, s, s) if np.isscalar(s) else s, c, r, sub)  # a lump of a body


def body(m, lumps, tris=1300, size=.0125, spots=None, soft=70, rough=.004, tint=.07):
    """Lumps welded into one skin. Each point takes the colour of the lump it lies on, and blends into the next one."""
    b = melt(join(*[place(ball(1, 3), p, r, s) for p, s, c, r, _ in lumps]), size, tris); b.normal_update()
    for v, n in [(v, v.normal.copy()) for v in b.verts]: v.co += n * N3(*(v.co * 16)) * rough
    back = [((Matrix.Translation(p) @ Matrix.Rotation(r[0], 4, 'X') @ Matrix.Rotation(r[1], 4, 'Y') @ Matrix.Rotation(r[2], 4, 'Z')).inverted(), Vector(s), kit.lin(c)) for p, s, c, r, _ in lumps]
    def paint(p, n):
        d = []
        for M, s, c in back: x = M @ Vector(p); d.append((Vector((x.x / s.x, x.y / s.y, x.z / s.z)).length - 1) * min(s))
        w = [math.exp(-(x - min(d)) * soft * 2) for x in d]; t = sum(w); c = sum((c * (k / t) for (_, _, c), k in zip(back, w)), np.zeros(3))
        over = spots and spots(p, n); return c if over is None or over is False else kit.lin(over)
    m.add(b, lumps[0][2], paint=paint, smooth=85, tint=tint); return m


def eyes(m, x, y, z, r, white=None, iris=None, out=.25):
    """Glossy eyes with a spark of light, turned outwards by `out`."""
    for k in (-1, 1):
        d = Vector((math.sin(out) * k, 0, math.cos(out))); at = Vector((x * k, y, z))
        if white: m.add(ball(r * 1.55, 2), white, p=tuple(at - d * r * .75), shine=.3, tint=0)
        if iris: m.add(place(ball(r * 1.3, 2), s=(1, 1, .45)), iris, p=tuple(at + d * r * .12), r=(0, out * k, 0), shine=.5, tint=0)
        m.add(place(ball(r, 2), s=(1, 1, .7)), INK, p=tuple(at + d * r * (.38 if iris or white else 0)), r=(0, out * k, 0), shine=1, tint=0)
        lit = at + d * r * (.98 if iris or white else .62) + Vector((r * .32, r * .36, 0)); m.add(place(ball(r * .25, 1), s=(1, 1, .5)), '#ffffff', p=tuple(lit), glow=1, tint=0)


def ear(m, p, h, w, c, inside, tilt=.2, lean=0, turn=0):
    """Pointed ears: a cup, open at the front."""
    for k in (-1, 1):
        def cup(g, back): return skin([[(math.sin(a) * w * f * g, y * h, math.cos(a) * w * f * .42 * g + back) for a in (i / q(12, 6) * TAU for i in range(q(12, 6)))] for y, f in ((0, 1), (.3, .95), (.6, .68), (.85, .32))] + [[(0, h * (1 if g == 1 else .9), back)]])
        for g, back, col in ((1, 0, c), (.66, w * .22, inside)): m.add(cup(g, back), col, p=(p[0] * k, p[1], p[2]), r=(lean, turn * k, -tilt * k), smooth=70)


def whiskers(m, x, y, z, l, c='#fff6e6'):
    for k in (-1, 1):
        for i in (-1, 0, 1): m.add(tube([(x * k, y + i * .012, z), ((x + l * .6) * k, y + i * .03, z - .01), ((x + l) * k, y + i * .05 - .01, z - .04)], [.0035, .003, .001], 3, 1), c, tint=0)


def fluff(m, c, r, n, size, color, top, seed=0, squash=(1, 1, 1)):
    """Tufts of fur that lie on a ball."""
    R = random.Random(seed); out = []
    for i in range(n if kit.FULL else n // 2):
        y = 1 - 2 * (i + .5) / n; a = i * 2.39996; h = math.sqrt(1 - y * y); d = Vector((math.cos(a) * h, y, math.sin(a) * h)); p = Vector(c) + Vector((d.x * squash[0], d.y * squash[1], d.z * squash[2])) * r; side = d.cross(Vector((.1, 1, .2))).normalized(); up = side.cross(d); tip = p + (d * .6 - up * .9 + side * R.uniform(-.3, .3)).normalized() * size
        out.append(skin([[tuple(p + side * size * .35 - d * size * .2), tuple(p - side * size * .35 - d * size * .2), tuple(p + d * size * .3)], [tuple(tip)]]))
    m.add(join(*out), color, top=top, smooth=80, tint=.1)


M = lambda name, **o: Model(name, dark=.5, reach=.14, calm=True, **o)


def snail():
    m = M('snail'); S, D = '#dcbd90', '#c19a68'
    body(m, [E((0, .055, .0), (.1, .06, .3), D), E((0, .1, .16), (.085, .085, .13), S), E((0, .2, .225), (.07, .12, .07), S, (.2, 0, 0)), E((0, .29, .25), (.078, .07, .08), '#e8cfa6')], 900, rough=.005)
    for k in (-1, 1):
        m.add(tube([(.035 * k, .33, .26), (.05 * k, .4, .275), (.065 * k, .455, .285)], [.016, .012, .013], 7, 2), S); m.add(ball(.027, 2), INK, p=(.067 * k, .468, .288), shine=1, tint=0); m.add(ball(.007, 1), '#ffffff', p=(.074 * k, .478, .311), glow=1, tint=0); m.add(tube([(.03 * k, .262, .32), (.05 * k, .24, .345)], [.011, .008], 6, 1), D)
    turns = 2.6; n = 64 if kit.FULL else 30; pts, rad = [], []
    for i in range(n + 1):  # the shell grows as it winds
        t = i / n; a = -t * turns * TAU + 2.2; r = .018 + .165 * t ** 1.25; pts.append(((1 - t) * .03, .285 + math.sin(a) * r, -.06 + math.cos(a) * r)); rad.append(.012 + .088 * t ** 1.15)
    col = lambda p, nn: mix(kit.lin('#8a3a2a'), kit.lin('#dd9a62'), min(1, max(0, .5 + .9 * math.sin(math.atan2(p[1] - .285, p[2] + .06) * 9 + math.hypot(p[1] - .285, p[2] + .06) * 26))))
    for k in (-1, 1): m.add(place(tube(pts, rad, 12, 1), s=(k * 1.0, 1, 1)) if k == 1 else place(ball(.07, 2), (-.03, .285, -.06), s=(.9, 1.5, 1.5)), '#b8654a', paint=col, smooth=85, shine=.35, tint=.05)
    return m


def frog():
    m = M('frog'); G, L, P = '#74b551', '#5c9a42', '#dcebaa'; spots = lambda p, n: '#4f8a3a' if n[1] > .2 and N3(p[0] * 13, p[1] * 13, p[2] * 13 + 3) > .33 else None
    body(m, [E((0, .17, -.05), (.18, .15, .21), G), E((0, .14, .08), (.155, .125, .15), P), E((0, .28, .1), (.185, .115, .16), G), E((0, .235, .135), (.165, .085, .14), P), *both(lambda k: [E((.1 * k, .375, .115), .07, G), E((.19 * k, .115, -.1), (.075, .1, .155), L, (0, .25 * k, 0)), E((.21 * k, .03, .03), (.05, .03, .12), L, (0, .35 * k, 0)), E((.135 * k, .1, .17), (.035, .1, .035), G, (.2, 0, .15 * k)), E((.15 * k, .022, .215), (.055, .024, .065), G)])], 1700, spots=spots)
    eyes(m, .108, .395, .172, .04, None, '#f2c14e', .35); smile = [(math.sin(a) * .158, .262 - .02 * math.cos(a * 1.1), .1 + math.cos(a) * .16) for a in (i / 10 * 2.4 - 1.2 for i in range(11))]; m.add(tube(smile, [.002] + [.006] * 9 + [.002], 5, 1), '#3d6a31', tint=0)
    for k in (-1, 1): m.add(ball(.007, 1), '#3d6a31', p=(.03 * k, .318, .255), tint=0); m.add(place(ball(.022, 1), s=(1, .6, .4)), '#ef9f86', p=(.118 * k, .285, .222), r=(0, .6 * k, 0), tint=0)
    for k in (-1, 1):
        for i in (-1, 0, 1): m.add(ball(.017, 1), P, p=((.15 + i * .034) * k, .014, .272 - abs(i) * .012)); m.add(ball(.017, 1), P, p=((.245 + i * .034) * k, .014, .14 - abs(i) * .012))
    return m


def mole():
    m = M('mole'); F, L = '#5d5060', '#77677c'
    body(m, [E((0, .21, -.05), (.21, .2, .26), F), E((0, .15, .05), (.17, .14, .19), L), E((0, .26, .16), (.145, .135, .155), F), E((0, .225, .27), (.065, .055, .08), '#a58a98')], 1200, rough=.008)
    m.add(ball(.04, 2), '#f08a9a', p=(0, .235, .345), shine=.4, tint=0); eyes(m, .07, .315, .29, .017); whiskers(m, .045, .21, .31, .07)
    for k in (-1, 1):
        m.add(place(oval(), s=(.085, .035, .075)), '#eaa7a0', p=(.19 * k, .08, .17), r=(.5, .2 * k, 0))
        for i in range(4): m.add(tube([((.14 + i * .034) * k, .075, .225 - abs(i - 1.5) * .008), ((.138 + i * .037) * k, .05, .27 - abs(i - 1.5) * .01), ((.138 + i * .037) * k, .022, .285 - abs(i - 1.5) * .01)], [.017, .014, .003], 6, 2), '#f6e4cf')
        m.add(place(oval(), s=(.045, .022, .07)), '#eaa7a0', p=(.1 * k, .022, .0))
    hat = place(join(lathe([(.155, 0), (.158, .012), (.122, .02), (.118, .07), (.085, .11), (0, .125)], 20, 2), place(box(.026, .03, .2, .008), (0, .105, 0))), r=(.22, 0, 0)); m.add(hat, '#e6b23c', p=(0, .36, .13), shine=.45, tint=.03)
    m.add(place(lathe([(.03, 0), (.042, .01), (.045, .035), (.036, .04)], 12), r=(TAU / 4 + .1, 0, 0)), '#6d6470', p=(0, .415, .235), shine=.5); m.add(place(ball(.034, 2), s=(1, 1, .5)), '#fff0b0', p=(0, .411, .272), glow=1.8, tint=0); m.add(tube([(0, .17, -.28), (0, .15, -.32), (0, .17, -.335)], [.02, .014, .005], 7, 2), '#eaa7a0'); return m


def firefly():
    m = M('firefly', ground=False); belly = lambda p, n: '#b98a34' if abs((p[2] + 1) % .065 - .0325) < .007 else '#ffe98a'
    m.add(place(lathe([(0, -.19), (.05, -.175), (.095, -.11), (.115, -.02), (.1, .06), (.06, .1), (0, .11)], 22, 3), r=(TAU / 4 + .15, 0, 0)), '#ffe27a', p=(0, .455, -.12), glow=2, paint=belly, tint=0, smooth=85)
    body(m, [E((0, .49, .05), (.095, .09, .12), '#54414f'), E((0, .525, .185), (.092, .088, .082), '#e2694a')], 600, rough=0); eyes(m, .052, .54, .255, .027, '#fff4dc')
    for k in (-1, 1):
        m.add(tube([(.035 * k, .6, .2), (.06 * k, .68, .225), (.1 * k, .72, .27)], [.007, .006, .005], 5, 3), INK); m.add(ball(.02, 1), '#ffe27a', p=(.102 * k, .722, .272), glow=1.4, tint=0); m.add(place(oval(), s=(.075, .03, .13)), '#c9543c', p=(.055 * k, .575, .01), r=(.25, .2 * k, -.35 * k), shine=.6)
        for i in range(3): z = .1 - i * .055; m.add(tube([(.05 * k, .44, z), (.1 * k, .4, z + .01), (.085 * k, .34, z + .03)], [.008, .007, .004], 5, 2), INK)
    return m


def owl():
    m = M('owl'); B, D, P = '#96704f', '#6f4f37', '#ecd9b4'; chest = lambda p, n: '#b08a60' if p[2] > .12 and .17 < p[1] < .47 and abs(p[0]) < .15 and math.sin(p[1] * 85) + math.cos(p[0] * 62 + (int(p[1] * 27) % 2) * 3.1) > 1.15 else None
    body(m, [E((0, .31, -.01), (.205, .27, .195), B), E((0, .28, .075), (.16, .22, .155), P), E((0, .6, 0), (.215, .17, .185), B), E((0, .595, .075), (.165, .125, .13), P)], 1500, spots=chest, rough=.004)
    for k in (-1, 1):
        face = lambda r, d: place(lathe([(r, 0), (r * .98, .008), (r * .6, .016), (0, .018)], 24, 1), r=(TAU / 4, 0, 0)); m.add(face(.1, 0), '#f6e9cd', p=(.088 * k, .615, .16), r=(0, .25 * k, 0), tint=.03); m.add(place(oval(), s=(.06, .06, .03)), '#ffb93a', p=(.092 * k, .617, .174), r=(0, .25 * k, 0), glow=.5, tint=0); m.add(place(oval(), s=(.036, .036, .022)), INK, p=(.095 * k, .617, .193), r=(0, .25 * k, 0), shine=1, tint=0); m.add(ball(.009, 1), '#ffffff', p=(.108 * k, .632, .212), glow=1, tint=0)
        for i in range(4): m.add(place(oval(), s=(.03, .19 - i * .03, .05)), D if i % 2 else '#7d5b41', p=(.195 * k, .345 - i * .012, .07 - i * .058), r=(.35 + i * .05, 0, .13 * k), top='#9c7654')
        m.add(tube([(.12 * k, .71, .05), (.16 * k, .8, .03), (.175 * k, .87, -.01)], [.055, .034, .004], 8, 2), D)
        for i in (-1, 0, 1): m.add(tube([((.08 + i * .01) * k, .035, .08), ((.08 + i * .03) * k, .035, .14), ((.08 + i * .034) * k, .008, .17)], [.019, .016, .004], 6, 2), '#e8a33c')
    m.add(tube([(0, .595, .19), (0, .575, .235), (0, .535, .235)], [.03, .024, .003], 8, 3), '#e8a33c', shine=.4)
    for i in (-1, 0, 1): m.add(place(ball(1, 1), s=(.045, .1, .018)), D, p=(.05 * i, .09, -.2), r=(.5, 0, .2 * i))
    return m


def four(c, sock, x, z0, z1, h, r):
    """Four legs with paws."""
    return both(lambda k: [y for z in (z0, z1) for y in (E((x * k, h * .55, z), (r, h * .6, r * 1.1), c), E((x * k, r * .75, z + r * .45), (r * 1.15, r * .8, r * 1.45), sock))])


def cat():
    m = M('cat'); O, W, D = '#e39a4c', '#f8ead4', '#b96c30'; stripe = lambda p, n: D if p[1] > .2 and p[2] < .05 and abs((p[2] + 1) % .072 - .036) < .013 + N3(p[0] * 9, p[1] * 9, 2) * .005 and n[1] > -.1 else D if p[1] > .5 and p[2] > .08 and min(abs(p[0]), abs(abs(p[0]) - .045)) < .009 else None
    body(m, [E((0, .235, -.06), (.125, .125, .2), O), E((0, .21, .03), (.1, .1, .13), W), E((0, .41, .14), (.145, .125, .12), O), E((0, .365, .215), (.07, .05, .06), W), E((0, .31, .09), (.085, .1, .08), O), *four(O, W, .078, .07, -.18, .16, .037)], 1800, spots=stripe)
    ear(m, (.082, .49, .13), .115, .052, O, '#f2b9a8', .22); eyes(m, .062, .425, .245, .026, None, '#9ccf62'); m.add(place(ball(.016, 1), s=(1.2, .8, .8)), '#e2747a', p=(0, .386, .272), tint=0); whiskers(m, .05, .365, .262, .1)
    t = [(0, .27, -.24), (.02, .31, -.3), (.03, .4, -.32), (.0, .5, -.29), (-.05, .565, -.25)]; m.add(tube(t, [.03, .034, .035, .033, .02], 9, 4), O, paint=lambda p, n: W if p[1] > .52 else D if abs((p[1] + 1) % .08 - .04) < .013 else None, smooth=85); m.add(ring(.088, .012, 20, 6), '#4f9fc0', p=(0, .315, .1), r=(.35, 0, 0)); m.add(ball(.02, 2), '#f2c14e', p=(0, .275, .185), shine=.7); return m


def crab():
    m = M('crab'); R, D, P = '#e2593f', '#c04a33', '#f6bd98'; dots = lambda p, n: '#f08c6c' if n[1] > .4 and N3(p[0] * 17, 3, p[2] * 17) > .36 else None
    m.add(place(lathe([(0, -.085), (.12, -.08), (.175, -.04), (.2, .01), (.185, .055), (.12, .1), (0, .12)], 28, 3), s=(1.15, 1, .86)), R, p=(0, .185, 0), paint=lambda p, n: P if p[1] < .165 else dots(p, n), smooth=85, shine=.2)
    for k in (-1, 1):
        m.add(tube([(.06 * k, .27, .1), (.068 * k, .36, .125)], [.02, .017], 7, 1), R)
        for i in range(3): z = .05 - i * .085; m.add(tube([(.17 * k, .17, z), (.265 * k, .2 - i * .01, z - .015), (.3 * k, .1, z - .025 - i * .01), (.31 * k, .005, z - .02 - i * .015)], [.028, .024, .018, .005], 7, 3), D, top=R)
        m.add(tube([(.15 * k, .19, .13), (.23 * k, .2, .17), (.215 * k, .255, .21)], [.034, .034, .042], 8, 3), D, top=R); claw = melt(join(place(ball(1, 3), (.205 * k, .31, .215), (0, 0, -.1 * k), (.066, .08, .05)), place(ball(1, 3), (.243 * k, .39, .215), (0, 0, .2 * k), (.03, .07, .034)), place(ball(1, 3), (.17 * k, .385, .215), (0, 0, -.2 * k), (.021, .056, .027))), .0105, 420); m.add(claw, '#ee6a4c', top='#f79a7c', smooth=85, shine=.25)
    eyes(m, .068, .378, .14, .029, '#fff4e2'); smile = [(math.sin(a) * .07, .187 - .018 * math.cos(a * 1.6), .174 - (1 - math.cos(a)) * .03) for a in (i / 8 * 2 - 1 for i in range(9))]; m.add(tube(smile, [.002] + [.006] * 7 + [.002], 5, 1), '#8f3324', tint=0); return m


def crow():
    m = M('crow'); B, L, Y = '#34344c', '#454568', '#d9a441'
    body(m, [E((0, .29, -.04), (.15, .155, .21), B, (.25, 0, 0)), E((0, .4, .06), (.1, .13, .1), B), E((0, .51, .1), (.118, .112, .118), L), E((0, .24, -.22), (.065, .035, .11), B, (.3, 0, 0))], 1100, rough=.006)
    m.add(tube([(0, .51, .19), (0, .515, .27), (0, .49, .34)], [.045, .032, .004], 9, 3), Y, shine=.45, low='#b9842f'); eyes(m, .072, .545, .183, .022, '#f0e9d6')
    for k in (-1, 1):
        for i in range(4): m.add(place(oval(), s=(.022, .085 - i * .013, .17 - i * .012)), '#28283e' if i % 2 else '#323250', p=((.14 - i * .004) * k, .345 - i * .045, -.06 - i * .03), r=(.28 + i * .05, 0, .1 * k), top='#55557c', shine=.3)
        m.add(tube([(.06 * k, .17, 0), (.062 * k, .09, -.015), (.06 * k, .02, .015)], [.018, .012, .012], 6, 2), Y)
        for i in (-1, 0, 1): m.add(tube([(.06 * k, .016, .015), ((.06 + i * .035) * k, .014, .075), ((.06 + i * .04) * k, .002, .095)], [.012, .01, .003], 5, 1), Y)
        m.add(tube([(.06 * k, .016, .015), (.06 * k, .004, -.045)], [.012, .003], 5, 1), Y)
    for i in range(3): m.add(place(oval(), s=(.035, .014, .1)), '#28283e', p=((i - 1) * .035, .215, -.255), r=(.3, (i - 1) * -.25, 0), top='#55557c'); m.add(tube([(0, .6 - i * .008, .1 - i * .04), (0, .655 - i * .01, .07 - i * .05), (0, .67 - i * .02, .025 - i * .055)], [.02, .014, .002], 5, 2), B)
    return m


def grub():
    m = M('grub'); R = [(0, .11 + max(0, math.sin(i * 1.05)) * .1, .1 - i * .092, .1 - i * .006) for i in range(5)]
    for i, (x, y, z, r) in enumerate(R):
        m.add(ball(r, 2), '#c9cf52' if i % 2 else '#8cc152', p=(x, y, z), s=(1, 1, .82), top='#dfe06a' if i % 2 else '#a5d56a', smooth=85)
        for k in (-1, 1):
            m.add(place(ball(.022, 1), s=(1, 1.3, 1)), '#d9793c', p=(.055 * k, y - r * .93, z)); m.add(place(ball(.016, 1), s=(.4, 1, 1)), '#e8694a', p=((r * .96) * k, y + .015, z), tint=0)
        if i % 2 == 0: m.add(tube([(0, y + r * .95, z), (0, y + r + .035, z - .012)], [.008, .002], 5, 1), '#5d7a37')
    body(m, [E((0, .25, .185), (.13, .122, .118), '#a5d666'), E((0, .215, .235), (.085, .06, .07), '#cbe88e')], 600, rough=.002); eyes(m, .056, .275, .288, .028); m.add(tube([(-.028, .222, .304), (0, .212, .309), (.028, .222, .304)], [.002, .005, .002], 5, 2), '#4f6b2c', tint=0)
    for k in (-1, 1): m.add(tube([(.045 * k, .35, .18), (.06 * k, .42, .185), (.085 * k, .475, .21)], [.011, .009, .008], 6, 3), '#5d7a37'); m.add(ball(.027, 2), '#e8694a', p=(.087 * k, .48, .212), tint=0); m.add(place(ball(.02, 1), s=(1, .7, .4)), '#f2a08c', p=(.09 * k, .232, .276), r=(0, .5 * k, 0), tint=0)
    return m


def moth():
    m = M('moth', ground=False); m.add(place(lathe([(0, -.15), (.03, -.13), (.06, -.06), (.07, .02), (.055, .09), (0, .11)], 16, 3), r=(TAU / 4 + .12, 0, 0)), '#c9b39a', p=(0, .475, -.08), paint=lambda p, n: '#a98d70' if abs((p[2] + 1) % .05 - .025) < .008 else None, smooth=85)
    m.add(ball(.08, 2), '#f1e6d2', p=(0, .5, .08)); fluff(m, (0, .5, .075), .072, 54, .055, '#f1e6d2', '#fffaf0', 2); m.add(ball(.07, 2), '#e9d9bf', p=(0, .535, .185), smooth=85); eyes(m, .043, .55, .237, .027)
    for k in (-1, 1):
        pts = [(.03 * k, .595, .2), (.06 * k, .66, .215), (.12 * k, .715, .25)]; m.add(tube(pts, [.006, .005, .003], 5, 3), '#a5805f'); a, b = np.array(pts[1]), np.array(pts[2])
        for i in range(6): p = np.array(pts[0]) * (1 - i / 5) ** 2 + a * 2 * (i / 5) * (1 - i / 5) + b * (i / 5) ** 2; m.add(tube([tuple(p - (.0, -.004, .03 * (1 - i * .1))), tuple(p + (0, .0, .0)), tuple(p + (0, .004, .03 * (1 - i * .1)))], [.001, .005, .001], 4, 1), '#8a6a4e')
        for i in range(2): z = .1 - i * .06; m.add(tube([(.04 * k, .45, z), (.08 * k, .41, z + .01), (.07 * k, .36, z + .03)], [.009, .008, .004], 5, 2), '#a5805f')
    return m


def spider():
    m = M('spider'); B, L, D = '#5b4a78', '#7564a0', '#4a3b63'; spots = lambda p, n: '#ffd98a' if min(math.dist(p, (x, y, z)) for x, y, z in ((0, .385, -.1), (.065, .36, -.13), (-.065, .36, -.13), (0, .345, -.2))) < .026 else None
    body(m, [E((0, .24, -.11), (.145, .145, .155), B), E((0, .215, .09), (.112, .1, .105), L)], 1100, spots=spots, rough=.005); eyes(m, .045, .25, .178, .031, '#f6f0ff')
    for k in (-1, 1):
        m.add(ball(.013, 1), INK, p=(.082 * k, .3, .145), shine=1, tint=0); m.add(ball(.009, 1), INK, p=(.045 * k, .315, .155), shine=1, tint=0); m.add(tube([(.025 * k, .17, .175), (.03 * k, .135, .195), (.022 * k, .115, .19)], [.017, .012, .002], 6, 2), D)
        for i in range(4): a = (i - 1.5) * .52; x, z = math.cos(a), math.sin(a); z = -z; m.add(tube([(.07 * k, .2, z * .05 + .05), ((.07 + x * .09) * k, .34, z * .14 + .04), ((.07 + x * .15) * k, .3, z * .2 + .03), ((.07 + x * .215) * k, .1, z * .26 + .02), ((.07 + x * .23) * k, .003, z * .285 + .02)], [.019, .017, .016, .011, .006], 7, 3), D, paint=lambda p, n: L if abs((p[1] + 1) % .1 - .05) < .015 else None, smooth=85)
    return m


def rabbit():
    m = M('rabbit'); F, W, P = '#e6dccd', '#fbf5ec', '#f3b3b0'
    body(m, [E((0, .17, -.07), (.15, .155, .185), F), E((0, .15, .05), (.11, .11, .11), W), E((0, .385, .1), (.122, .115, .115), F), E((0, .35, .175), (.07, .052, .055), W), E((0, .28, .05), (.09, .1, .09), F), *both(lambda k: [E((.115 * k, .1, -.09), (.065, .095, .115), F), E((.1 * k, .03, .02), (.042, .03, .1), W), E((.06 * k, .16, .135), (.032, .035, .06), F, (.4, 0, 0))])], 1600)
    for k in (-1, 1):  # long ears, a little bent
        pts = [(.045 * k, .46, .07), (.06 * k, .58, .05), (.08 * k, .7, .035), (.1 * k, .79, .05)]; m.add(place(tube(pts, [.032, .046, .042, .008], 10, 3)), F, smooth=85); m.add(tube([(x, y, z + .022) for x, y, z in pts], [.014, .03, .026, .002], 8, 3), P, smooth=85)
    fluff(m, (0, .19, -.265), .04, 30, .035, '#ffffff', '#ffffff', 1); m.add(ball(.045, 1), '#ffffff', p=(0, .19, -.265)); eyes(m, .07, .41, .188, .027); m.add(place(ball(.016, 1), s=(1.2, .8, .7)), '#ef8f96', p=(0, .375, .228), tint=0); whiskers(m, .04, .35, .22, .09)
    m.add(place(lathe([(0, -.1), (.012, -.075), (.028, .0), (.034, .04), (.02, .06), (0, .062)], 12, 2), r=(0, 0, 1.15)), '#ee8a3a', p=(.0, .2, .2), smooth=80)
    for i in range(4): m.add(tube([(-.055, .222, .2), (-.1, .245 + i * .012, .19 + i * .012), (-.14, .235 + i * .025, .18 + i * .018)], [.006, .009, .002], 4, 2), '#6fae5a', top='#93cc72')
    return m


def bear():
    m = M('bear'); B, D, P = '#8f5e3d', '#74492f', '#e3c49c'
    body(m, [E((0, .26, -.06), (.175, .18, .215), B), E((0, .24, .05), (.12, .12, .125), '#a8754e'), E((0, .45, .12), (.158, .142, .14), B), E((0, .405, .225), (.074, .058, .062), P), *both(lambda k: [E((.115 * k, .565, .09), (.055, .055, .032), B)]), E((0, .29, -.265), .045, D), *four(B, D, .1, .08, -.19, .17, .058)], 1700, rough=.007)
    for k in (-1, 1): m.add(place(oval(), s=(.032, .032, .014)), P, p=(.115 * k, .565, .118), tint=0); m.add(place(ball(.02, 1), s=(1, .6, .4)), '#d98a68', p=(.1 * k, .41, .228), r=(0, .5 * k, 0), tint=0)
    eyes(m, .062, .475, .24, .023); m.add(place(ball(.026, 2), s=(1.2, .8, .7)), INK, p=(0, .427, .283), shine=.9, tint=0); m.add(tube([(0, .41, .286), (0, .39, .287)], .004, 4, 1), INK, tint=0); m.add(tube([(-.028, .386, .277), (0, .376, .286), (.028, .386, .277)], [.002, .005, .002], 5, 2), INK, tint=0)
    for p, r in (((.045, .372, .275), .017), ((.052, .35, .27), .012), ((.05, .335, .255), .008)): m.add(ball(r, 1), '#ffc23f', p=p, glow=.35, shine=.8, tint=0)
    return m


def hamster():
    m = M('hamster'); O, W, P = '#e2aa62', '#fff2dc', '#f3b3a0'
    body(m, [E((0, .2, -.04), (.2, .185, .215), O), E((0, .17, .07), (.165, .15, .15), W), E((0, .3, .07), (.155, .13, .13), O), *both(lambda k: [E((.085 * k, .245, .15), (.078, .066, .065), W)])], 1300, rough=.006, spots=lambda p, n: '#b57a3c' if abs(p[0]) < .022 + N3(0, p[2] * 9, 1) * .008 and n[1] > .25 and p[2] < .1 else None)
    for k in (-1, 1): m.add(place(oval(), s=(.055, .055, .02)), '#c98d49', p=(.115 * k, .415, .03), r=(0, .3 * k, -.3 * k)); m.add(place(oval(), s=(.036, .036, .014)), P, p=(.12 * k, .415, .046), r=(0, .3 * k, -.3 * k), tint=0); m.add(place(oval(), s=(.036, .02, .062)), P, p=(.09 * k, .018, .13)); m.add(place(oval(), s=(.022, .03, .03)), P, p=(.045 * k, .165, .225))
    eyes(m, .077, .32, .178, .033); m.add(place(ball(.016, 1), s=(1.2, .8, .7)), '#e2747a', p=(0, .285, .215), tint=0); whiskers(m, .05, .255, .205, .08); m.add(place(box(.028, .045, .014, .004), (0, .238, .212)), '#ffffff', tint=0)
    m.add(place(lathe([(0, -.045), (.016, -.03), (.028, .0), (.016, .035), (0, .05)], 10, 2), s=(1, 1, .6)), '#4b4450', p=(0, .172, .25), paint=lambda p, n: '#e9e4ee' if abs(abs(p[0]) - .012) < .004 else None); return m


def chameleon():
    m = M('chameleon'); G, L, Y, O = '#4fb28a', '#6fcfa6', '#f2c14e', '#e88a4e'
    band = lambda p, n: (O if int((p[2] + 1) / .1) % 2 else '#b765a8') if p[1] > .17 and p[2] < .12 and abs((p[2] + 1) % .1 - .05 + N3(p[0] * 8, p[1] * 8, 1) * .015) < .013 else None
    body(m, [E((0, .25, -.03), (.09, .125, .18), G), E((0, .345, .16), (.08, .08, .125), L), E((0, .445, .085), (.034, .09, .07), O, (-.55, 0, 0)), E((0, .2, -.02), (.07, .08, .15), '#a9dfa8'), *both(lambda k: [E((.07 * k, .385, .185), .05, Y), *[y for z in (.08, -.12) for y in (E((.085 * k, .125, z), (.025, .08, .028), G, (0, 0, .3 * k)), E((.1 * k, .028, z + .015), (.034, .026, .05), G))]])], 1600, spots=band, rough=.003)
    for k in (-1, 1): m.add(ball(.02, 2), INK, p=(.108 * k, .395, .205), shine=1, tint=0); m.add(ball(.006, 1), '#ffffff', p=(.123 * k, .404, .215), glow=1, tint=0); m.add(tube([(.071 * k, .325, .2), (.045 * k, .315, .265), (0, .318, .284)], [.003, .005, .004], 5, 3), '#2f7a5e', tint=0)
    n = 30 if kit.FULL else 16; pts = []; rad = []
    for i in range(n + 1): t = i / n; a = 1.35 + t * TAU * 1.55; r = .085 * (1 - t * .8); pts.append((0, .2 + math.sin(a) * r, -.235 - .01 + math.cos(a) * r)); rad.append(.032 * (1 - t) + .009)
    m.add(tube([(0, .25, -.15), *pts], [.05, *rad], 9, 1), G, paint=lambda p, nn: Y if math.sin(math.atan2(p[1] - .2, p[2] + .245) * 7) > .55 else None, smooth=85)
    for i in range(9): z = .07 - i * .03; m.add(tube([(0, .25 + .118 * math.sqrt(max(0, 1 - ((z + .03) / .19) ** 2)), z), (0, .28 + .122 * math.sqrt(max(0, 1 - ((z + .03) / .19) ** 2)), z - .012)], [.011, .002], 5, 1), Y)
    return m


def squirrel():
    m = M('squirrel'); R, W, D = '#c05a30', '#f7e3c4', '#a34a26'
    body(m, [E((0, .18, .0), (.11, .145, .115), R), E((0, .2, .065), (.075, .115, .07), W), E((0, .405, .09), (.11, .1, .11), R), E((0, .375, .165), (.06, .045, .05), W), E((0, .3, .05), (.07, .08, .07), R), *both(lambda k: [E((.085 * k, .1, -.01), (.05, .085, .085), R), E((.08 * k, .026, .07), (.036, .026, .085), D), E((.065 * k, .245, .13), (.024, .026, .07), R, (.1, -.3 * k, 0))])], 1500)
    t = [(0, .09, -.11), (0, .19, -.2), (0, .34, -.215), (0, .49, -.19), (0, .6, -.12), (0, .62, -.05), (0, .575, -.02)]; rad = [.035, .085, .1, .105, .09, .06, .012]; tail = tube(t, rad, 20, 4); tail.normal_update()
    for v, n in [(v, v.normal.copy()) for v in tail.verts]: v.co += n * (.011 * math.sin(math.atan2(n.x, abs(n.z) + .01) * 9 + v.co.y * 22) + .008 * N3(*(v.co * 14)))  # locks of fur
    m.add(tail, '#cf6c3c', paint=lambda p, n: mix(kit.lin('#c8622f'), kit.lin('#eeb27c'), min(1, max(0, (p[1] - .3) * 2.2 + .7 * N3(p[0] * 20, p[1] * 7, p[2] * 7)))), smooth=85)
    ear(m, (.06, .475, .075), .1, .034, R, '#f3c4a0', .15)
    for k in (-1, 1): m.add(tube([(.072 * k, .56, .075), (.082 * k, .615, .068)], [.012, .002], 5, 1), D)
    eyes(m, .058, .43, .172, .026); m.add(place(ball(.015, 1), s=(1.2, .8, .7)), INK, p=(0, .39, .214), shine=.8, tint=0); whiskers(m, .035, .37, .205, .07)
    m.add(lathe([(0, -.055), (.02, -.045), (.04, -.005), (.04, .025), (0, .04)], 12, 2), '#c99a4e', p=(0, .235, .205), shine=.3); m.add(lathe([(.03, -.004), (.05, .0), (.046, .02), (.02, .038), (0, .04)], 12, 2), '#7a5236', p=(0, .262, .205)); m.add(tube([(0, .3, .205), (.006, .325, .2)], .006, 5, 1), '#7a5236'); return m


def bat():
    m = M('bat', ground=False); F, L, P = '#6a4f74', '#7f6290', '#e7a7b4'
    body(m, [E((0, .46, -.01), (.115, .14, .11), F), E((0, .45, .05), (.08, .1, .075), '#cdb0c9'), E((0, .62, .03), (.125, .115, .11), L), E((0, .59, .105), (.055, .042, .04), '#d8bfd6')], 1200, rough=.007)
    ear(m, (.075, .69, .02), .15, .055, F, P, .32); eyes(m, .05, .64, .128, .027, '#fff4dc'); m.add(place(ball(.016, 1), s=(1.3, .8, .7)), P, p=(0, .605, .148), tint=0)
    for k in (-1, 1): m.add(tube([(.02 * k, .575, .138), (.02 * k, .548, .137)], [.007, .001], 5, 1), '#ffffff', tint=0); m.add(tube([(.035 * k, .34, .0), (.04 * k, .3, .01), (.04 * k, .285, .035)], [.012, .01, .004], 5, 2), INK)
    return m


def wolf():
    m = M('wolf'); G, L, D = '#8b91a6', '#e6e9f0', '#6d7388'
    body(m, [E((0, .28, -.07), (.12, .125, .2), G), E((0, .28, .06), (.1, .125, .1), L), E((0, .47, .11), (.135, .118, .118), G), E((0, .43, .2), (.06, .048, .09), L), E((0, .38, .06), (.095, .11, .085), G), *both(lambda k: [E((.09 * k, .43, .13), (.055, .06, .055), L)]), *four(G, L, .078, .07, -.19, .19, .036)], 1900, rough=.006, spots=lambda p, n: D if n[1] > .55 and p[1] > .33 and abs(p[0]) < .05 and p[2] < .1 else None)
    fluff(m, (0, .325, .08), .083, 40, .038, '#dfe2ea', '#ffffff', 5, (1, 1.1, .9)); ear(m, (.082, .55, .09), .135, .055, D, '#e9c3bd', .16); eyes(m, .058, .495, .212, .024, None, '#8fc7e6'); m.add(place(ball(.022, 2), s=(1.2, .85, .8)), INK, p=(0, .452, .285), shine=.9, tint=0)
    t = [(0, .32, -.24), (0, .36, -.3), (0, .45, -.325), (0, .54, -.29)]; m.add(tube(t, [.035, .055, .05, .008], 12, 3), G, paint=lambda p, n: L if p[1] > .47 else None, smooth=85); fluff(m, (0, .4, -.305), .05, 24, .05, G, '#aab0c4', 6); return m


# ---- wings, on the side of +x ------------------------------------------------------------
def membrane(rows, thick=.004):
    """A thin sheet over rows of points, seen from both sides."""
    o = Vector((0, thick, 0)); n = len(rows[0]); return skin([[tuple(Vector(r[i]) + o) for i in range(n)] + [tuple(Vector(r[i]) - o) for i in range(n - 1, -1, -1)] for r in rows])
def firefly_wing():
    m = Model('firefly_wing', ground=False, dark=0, calm=True); leaf = lambda l, w, turn: [[(math.cos(turn) * l * t - math.sin(turn) * w * s * math.sin(t ** .8 * math.pi) ** .6, .01 * math.sin(t * 3), -(math.sin(turn) * l * t + math.cos(turn) * w * s * math.sin(t ** .8 * math.pi) ** .6)) for s in (-1, -.3, .3, 1)] for t in (i / 9 * .97 + .015 for i in range(10))]
    vein = lambda p, n: '#a9d4ea' if abs((math.atan2(p[2], p[0]) * 9) % 1 - .5) < .12 else None
    for l, w, t in ((.25, .05, .08), (.18, .04, .75)): m.add(membrane(leaf(l, w, t)), '#e8f6ff', glow=.5, paint=vein, tint=0, shine=0)
    return m
def moth_wing():
    m = Model('moth_wing', ground=False, dark=0, calm=True)
    def fan(a0, a1, r, wave, n=14): return [[(math.cos(a) * r * f * (1 + wave * math.sin(t * TAU * 2.5)), .012 * math.sin(f * 3), math.sin(a) * r * f * (1 + wave * math.sin(t * TAU * 2.5)) * 1.0) for f in (.06, .35, .65, .86, 1)] for t, a in ((i / n, a0 + (a1 - a0) * i / n) for i in range(n + 1))]
    def paint(eye, r):
        def f(p, n): d = math.hypot(p[0] - eye[0], p[2] - eye[1]); e = math.hypot(p[0], p[2]) / r; return '#ffe3a0' if d < .018 else '#6f4a5e' if d < .037 else '#b9774a' if e > .93 else '#f3dcae' if .68 < e < .78 else None
        return f
    m.add(membrane(fan(-.55, 1.0, .255, .03)[::-1]), '#e9c98f', paint=paint((.145, .035), .255), glow=0, tint=.04); m.add(membrane(fan(-1.35, -.4, .2, .06)[::-1]), '#d99a5e', p=(0, -.01, 0), paint=paint((.085, -.1), .2), tint=.04); return m
def bat_wing():
    m = Model('bat_wing', ground=False, dark=.2, reach=.05, calm=True); top = lambda t: Vector((.235 * t, .09 * math.sin(t * 2.4), -.01)); tips = [Vector((.245, -.08, .0)), Vector((.15, -.15, .0)), Vector((.03, -.13, .0))]; n = 12; rows = []
    for i in range(n + 1):  # from the arm down to a scalloped edge
        t = i / n; a = top(t); low = Vector((.24 * t, -.13 + .05 * abs(math.sin(t * math.pi * 3)) + .09 * t ** 3, 0)); rows.append([a.lerp(low, f) + Vector((0, 0, .014 * math.sin(f * 3))) for f in (0, .33, .66, 1)])
    flat = [[Vector((v.x, v.z, v.y)) for v in r] for r in rows]; b = place(membrane(flat), r=(TAU / 4, 0, 0)); 
    for v in b.verts: v.co.y = -v.co.y
    for f in b.faces: f.normal_flip()
    m.add(b, '#5a4564', low='#7a5c84', tint=.03); m.add(tube([tuple(top(t)) for t in (0, .3, .55, 1)], [.013, .012, .012, .006], 6, 2), '#7f6290'); k = top(.72)
    for t in (Vector((.18, -.085, 0)), Vector((.09, -.085, 0))): m.add(tube([tuple(k), tuple(k.lerp(t, .5) + Vector((.012, 0, .008))), tuple(t)], [.007, .006, .003], 5, 2), '#7f6290')
    return m


PETS = [snail, frog, mole, firefly, owl, cat, crab, crow, grub, moth, spider, rabbit, bear, hamster, chameleon, squirrel, bat, wolf, firefly_wing, moth_wing, bat_wing]
