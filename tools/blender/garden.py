"""The ten things that grow on the shell. Units: 1 is about one keeper's height times 2.5. The foot is at y = 0."""
import itertools as it, math, random
from mathutils import Vector, noise
import kit
from kit import Model, TAU, ball, blade, box, lathe, melt, join, petal, prism, place, ring, rock, tube, warp, skin

W, W2, W3, GR, GR2, STONE, WARM, DEW = '#7a5236', '#5d3f2c', '#9a6e4a', '#5f8f55', '#8fb562', '#8b8791', '#ffc46b', '#9ff3ff'
low = lambda a, b, k=.8: lambda y: min(1, max(0, y - a) / b) * k  # low growth: holds on to its base


def flower(m, x, y, z, c, r=.07, heart=WARM, leaf=None, n=6, glow=0):
    """Open flower that looks up."""
    bm = []
    for i in range(n):
        a = i / n * TAU + x * 9; bm.append(place(petal(r * 1.15, r * .75), (x, y, z), (0, -a, 0)))
    m.add(join(*bm), c, leaf=leaf, tint=.08, glow=glow); m.add(ball(r * .3, 1), heart, p=(x, y + r * .1, z), glow=.5, leaf=leaf)


def grass(m, at, color='#86b660', root='#55834a', leaf=None):
    """Tufts: (height, width, bend, turn, place) of each blade. Lit as one soft mass."""
    for _, g in it.groupby(at, key=lambda b: round(b[4][0] / .3) * 9 + round(b[4][2] / .3)):
        g = list(g); c = [sum(b[4][k] for b in g) / len(g) for k in (0, 2)]; m.add(join(*[blade(h, w, d, t, p, steps=2) for h, w, d, t, p in g]), color, low=root, leaf=leaf, puff=(c[0], -.35, c[1]), tint=.12)


def moss():
    m = Model('moss', dark=.6, reach=.3); R = random.Random(3); sw = low(0, .7)
    spots = [(0, 0, .33), (.34, .12, .24), (-.29, .2, .26), (.08, -.35, .24), (-.22, -.24, .2), (.3, -.24, .17)]
    for i, (x, z, r) in enumerate(spots):
        c, t = ('#6bac61', '#b2dc76') if i % 2 else ('#80ba60', '#c8ea86')
        m.leaves((x, r * .26, z), r, int(560 * r), .075, c, t, i, core='#6ba258', squash=(1, .78, 1), leaf=sw, under=False, sub=2 if i < 2 else 1, long=1.1)
    for i, (x, z, r) in enumerate(spots):
        h = .16 + R.random() * .14; b = R.uniform(-.05, .05); y = r * .28 + r * .62
        m.add(tube([(x, y, z), (x + b * .3, y + h * .6, z), (x + b, y + h, z + b * .5)], [.014, .01, .008], 4, 2), '#a5c977', leaf=sw)
        m.add(lathe([(0, -.05), (.036, -.03), (.046, .002), (.03, .035), (0, .062)], 8, 1), '#b9fff0', p=(x + b, y + h + .03, z + b * .5), glow=1.3, leaf=sw, tint=0)
    return m


def mushroom():
    m = Model('mushroom', dark=.75, reach=.5)
    def one(x, z, h, r, c, c2, tilt, n):
        lean = lambda y: -tilt * y * y / h  # the stem bends
        m.add(tube([(x + lean(y), y, z) for y in (-.01, h * .12, h * .5, h * .8, h * .96)], [r * .36, r * .34, r * .2, r * .17, r * .2], 11, 2), '#f3e8d4', low='#cdb594', span=(0, h * .5))
        X = x + lean(h); m.add(lathe([(r * .2, 0), (r * .3, -.05 * r), (r * .42, -.16 * r), (r * .4, -.1 * r), (r * .2, .03 * r)], 12), '#fff3dc', p=(X, h * .78, z), r=(0, 0, tilt))
        gills = lambda p, k: '#ffe9c2' if int((math.atan2(p[2] - z, p[0] - X) + 9) * 24 / TAU) % 2 else '#f2c487'
        m.add(lathe([(r * .15, .02 * r), (r * .5, -.02 * r), (r * .93, -.07 * r)], 24), '#ffe3b0', p=(X, h * .93, z), r=(0, 0, tilt), glow=1, paint=gills, tint=0)
        m.add(lathe([(r * .9, -.08 * r), (r * .99, -.06 * r), (r * 1.0, .04 * r), (r * .9, .3 * r), (r * .66, .56 * r), (r * .34, .73 * r), (0, .79 * r)], 20 if r < .3 else 26, 2 if r > .25 else 1, wave=lambda a, y: 1 + .02 * math.sin(a * 3 + x * 9)), c, p=(X, h * .93, z), r=(0, 0, tilt), glow=.5, low=c2, span=(h * .93 - .1 * r, h * .93 + .5 * r), smooth=70)
        bm = []
        for i in range(n):
            u = math.sqrt((i + .4) / n) * .8; a = i * 2.4 + x * 5; k = r * (.1 + .05 * math.sin(i * 5 + x)); y = .79 * r * (1 - u ** 2.5) - .01 * r
            bm.append(place(ball(1, 1 if k > .045 else 0), (X + math.cos(a) * u * r * .97, h * .93 + y, z + math.sin(a) * u * r * .97), (math.sin(a) * u, 0, -math.cos(a) * u), (k, k * .45, k)))
        m.add(join(*bm), '#fff6e2', glow=.7, tint=0)
    one(0, 0, .85, .42, '#e8603f', '#f79a5f', .1, 11); one(.42, .16, .5, .27, '#f08a4b', '#ffc27a', -.14, 7); one(-.34, .26, .38, .22, '#d9554f', '#f28b6a', .12, 6); one(.1, -.4, .3, .17, '#f2a35a', '#ffd08a', 0, 5)
    R = random.Random(4); grass(m, [(R.uniform(.12, .22), .018, R.uniform(.03, .09), R.random() * 6, (x + math.cos(i * 2.1) * .1, 0, z + math.sin(i * 2.1) * .1)) for x, z in ((0, .2), (-.3, .05), (.3, -.1)) for i in range(5)], leaf=low(0, .4)); return m


def net():
    m = Model('net', dark=.6)
    for x in (-.7, .7):
        m.add(tube([(x, -.02, 0), (x * 1.01, .5, 0), (x * .97, 1.1, .01), (x * .93, 1.5, 0)], [.06, .046, .042, .036], 8), W, low=W2)
        m.add(ring(.05, .014, 12, 5), '#d9c49a', p=(x * .945, 1.36, 0)); m.add(ring(.05, .014, 12, 5), '#d9c49a', p=(x * .95, 1.33, 0))
        m.add(ball(.068, 2), WARM, p=(x * .93, 1.52, 0), glow=1, tint=0)
        m.add(tube([(x * .97, .9, 0), (x * 1.0, .4, .05), (x * 1.01, .0, .07)], .012, 4), '#d9c49a')
    sag = lambda u: -.1 * math.cos(u * 1.45)
    m.add(tube([(u * .67, 1.44 + sag(u) * .5, 0) for u in (-1, -.6, -.2, .2, .6, 1)], .019, 6, 2), W2)
    at = lambda u, v: (u * (.62 - .03 * math.sin(v * math.pi)), .44 + v * (1. + sag(u) * .5) - (1 - v) * sag(u) * .6, .05 * math.sin(v * math.pi) * math.cos(u * 1.5) + .01)
    bm = [tube([at(-1 + i * .2, v / 5) for v in range(6)], .0085, 3, 1) for i in range(11)] + [tube([at(u / 4, j / 8) for u in range(-4, 5)], .0085, 3, 1) for j in range(9)]
    m.add(join(*bm), '#dcf4f2', glow=.15, tint=0)
    R = random.Random(9)
    for i in range(16):
        x, y, z = at(-1 + R.randrange(11) * .2, R.randrange(9) / 8); r = R.uniform(.022, .038); m.add(lathe([(0, -r), (r * .8, -r * .5), (r * .8, r * .2), (0, r * 1.7)], 7, 2), DEW, p=(x, y - r * .6, z), glow=1.1, tint=0)
    for z in (-.115, .115): m.add(box(1.3, .13, .035, .01), W3, p=(0, .13, z), top='#b08458')
    for x in (-.64, .64): m.add(box(.04, .14, .26, .01), W3, p=(x, .13, 0), top='#b08458')
    m.add(box(1.26, .05, .22, 0), W2, p=(0, .06, 0)); m.add(box(1.25, .02, .2, 0), '#6fd0dc', p=(0, .165, 0), shine=.9, tint=0)
    for x in (-.4, .4): m.add(box(.07, .05, .28, .01), W2, p=(x, .025, 0))
    for x, r in ((-.2, .05), (.3, .035)): m.add(ring(r, .006, 14, 4), '#d8fbff', p=(x, .176, 0), tint=0)
    return m


def cabbage(m, x, y, z, r, sw, seed):
    R = random.Random(seed); m.add(warp(ball(r * .62, 2), r * .1, 9, seed), '#a9d27a', p=(x, y + r * .55, z), top='#dcf0a6', leaf=sw); bm = []
    for ringi, (n, tilt, s) in enumerate(((5, .35, .9), (6, .95, 1.15))):
        for i in range(n):
            a = i / n * TAU + ringi * .5 + seed; w = s * r * .55; rows = []
            for k, (u, f) in enumerate(((.15, .35), (.6, 1), (1.08, .6))):
                out = math.sin(tilt * (.5 + u * .7)) * u * r * s; up = math.cos(tilt * (.5 + u * .7)) * u * r * s * 1.05
                rows.append([(x + math.cos(a) * (out - abs(t) * .0 + c * r * .18) - math.sin(a) * t * w * f, y + up + c * r * .2, z + math.sin(a) * (out + c * r * .18) + math.cos(a) * t * w * f) for t, c in ((-1, .5), (0, 0), (1, .5))])
            back = [[(px - math.cos(a) * .004, py - .006, pz - math.sin(a) * .004) for px, py, pz in row] for row in rows]
            bm.append(skin([row + b[::-1] for row, b in zip(rows, back)]))
    m.add(join(*bm), '#6ea35a', top='#9ccb72', leaf=sw, tint=.12, seed=seed)


def plot():
    m = Model('plot', dark=.8, reach=.4); R = random.Random(5); sw = low(.2, .7)
    for z in (-.53, .53):
        for y in (.065, .17): m.add(box(1.48, .1, .045, .012), W3 if y > .1 else W, p=(0, y, z), r=(0, 0, R.uniform(-.006, .006)), top='#b08458', seed=int(y * 100 + z * 9))
    for x in (-.725, .725):
        for y in (.065, .17): m.add(box(.045, .1, 1.04, .012), W3 if y > .1 else W, p=(x, y, 0), top='#b08458', seed=int(y * 90 + x * 9))
        for z in (-.52, .52): m.add(box(.055, .28, .055, .014), W2, p=(x * .992, .13, z), top=W3)
    n = (18, 10) if kit.FULL else (9, 7); H = lambda x, z: .205 + .035 * math.cos(z * 11.4) + .012 * noise.noise(Vector((x * 9, z * 9, 0)))
    m.add(skin([[(-.7 + i / n[0] * 1.4, H(-.7 + i / n[0] * 1.4, .5 - j / n[1]), .5 - j / n[1]) for i in range(n[0] + 1)] for j in range(n[1] + 1)], close=False, caps=False), '#54392c', top='#6b4a38', tint=.14)
    for i in range(4): cabbage(m, -.52 + i * .345, .22, -.28, .15 + .012 * (i % 2), sw, i)
    for x, z, r in ((-.45, .26, .17), (-.1, .32, .115), (.17, .22, .14)):
        m.add(lathe([(0, .1 * r), (r * .5, 0), (r * .95, .45 * r), (r * .97, .95 * r), (r * .55, 1.42 * r), (r * .16, 1.38 * r), (0, 1.28 * r)], 27, 2 if r > .15 else 1, wave=lambda a, y: .93 + .07 * abs(math.cos(a * 4.5))), '#e98432', p=(x, .215, z), top='#f8ae55', low='#c8642a', leaf=sw, smooth=80)
        y = .215 + r * 1.3; m.add(tube([(x, y, z), (x + .01, y + .05, z), (x + .035, y + .085, z + .01)], [.022, .014, .016], 6), GR, leaf=sw)
    m.add(tube([(-.62, .24, .1), (-.35, .26, .06), (-.1, .24, .12), (.1, .25, .05), (.3, .25, .1)], .011, 5), GR, leaf=sw)
    bm = []
    for i, x in enumerate((-.62, -.3, -.02, .04, .3)):
        a = i * 1.9; c = (x + math.cos(a) * .04, .27, .09 + math.sin(a) * .05); pts = [(math.cos(k / 7 * TAU) * .065 * (1 + .25 * math.cos(k / 7 * TAU * 3)), math.sin(k / 7 * TAU) * .065) for k in range(7)]; bm.append(place(prism(pts, .01, 0), c, (-1.3, 0, a)))
    m.add(join(*bm), '#6a9f52', top='#8dbf64', leaf=sw)
    for i in range(3):
        x = .42 + i * .12; z = .25; m.add(tube([(x, .2, z), (x + .01, .98 - i * .03, z)], .011, 5, 1), W3, leaf=sw)
        vine = [(x + math.cos(t * 2.1 + i) * .028, .22 + t * .09, z + math.sin(t * 2.1 + i) * .028) for t in range(8)]; m.add(tube(vine, .008, 4, 2), GR, leaf=sw); bm = []
        for k in range(13 if kit.FULL else 7):
            a = k * 2.2 + i; y = .28 + k * (.047 if kit.FULL else .09); bm.append(place(ball(1, 0), (x + math.cos(a) * .05, y, z + math.sin(a) * .05), (.5 * math.sin(a), -a, -.5), (.046, .012, .034)))
        m.add(join(*bm), '#7fae58', top='#aed578', leaf=sw, tint=.12, seed=i)
        for k in range(3): a = k * 2.6 + i * 2; m.add(tube([(x + math.cos(a) * .05, .5 + k * .15, z + math.sin(a) * .05), (x + math.cos(a) * .065, .43 + k * .15, z + math.sin(a) * .065)], [.013, .008], 5), '#d8694e' if i == 1 else '#c6dd7e', leaf=sw)
    m.add(tube([(.38, .9, .25), (.7, .88, .25)], .009, 4, 1), W3, leaf=sw); return m


def hive():
    m = Model('hive', dark=.75, reach=.5)
    m.add(lathe([(0, .385), (.36, .385), (.385, .4), (.385, .44), (.36, .455), (0, .455)], 24), W3, top='#b98d60', smooth=40)
    for i in range(4):
        a = i * TAU / 4 + .78; c, s = math.cos(a), math.sin(a); m.add(tube([(c * .3, 0, s * .3), (c * .25, .2, s * .25), (c * .23, .4, s * .23)], [.04, .034, .04], 7), W2, top=W)
    m.add(ring(.262, .016, 20, 5), W, p=(0, .17, 0))
    prof = [(0, .455)]; N = 9
    for i in range(N):
        t = (i + .5) / N; r = .325 * math.sqrt(max(0, 1 - (t * .97) ** 2.6)); y = .455 + t * .6; prof += [(r + .002, y - .033), (r + .03, y), (r + .002, y + .031)]
    m.add(lathe(prof + [(0, 1.075)], 22), '#dfa847', top='#f2c866', low='#c58a34', span=(.45, 1.0), smooth=80, tint=.1)
    m.add(tube([(0, 1.06, 0), (.0, 1.12, 0), (.045, 1.145, 0), (.06, 1.1, 0), (.03, 1.07, 0)], .014, 6), W2)
    m.add(place(ball(1, 2), s=(.075, .07, .03)), '#2c190f', p=(0, .56, .335)); m.add(ring(.08, .018, 16, 6), '#c58a34', p=(0, .56, .345), r=(math.pi / 2 - .1, 0, 0))
    m.add(box(.2, .018, .1, .006), W3, p=(0, .475, .38), top='#b98d60')
    R = random.Random(2)  # bees at the door
    for x, y, z, a in ((.16, .66, .41, .5), (-.14, .78, .37, 2.4), (.05, .485 + .015, .4, 1)):
        m.add(ball(1, 1), '#f2b632', p=(x, y, z), r=(0, a, 0), s=(.03, .02, .02), paint=lambda p, n, x=x, z=z, a=a: '#3b2417' if abs((p[0] - x) * math.cos(a) - (p[2] - z) * math.sin(a) + .004) < .008 else None, tint=0); m.add(ball(1, 1), '#eefaff', p=(x, y + .022, z), r=(0, a, .3), s=(.014, .004, .028), tint=0)
    sw = lambda y: max(0, y) * 1.2
    for i, (x, z) in enumerate(((.45, .2), (-.42, .25), (.3, -.4), (.37, .1), (-.36, .12))):
        h = (.25, .25, .25, .15, .17)[i]; c = ('#f4a6c5', '#fbe3ef', '#f4a6c5', '#c9a4e8', '#c9a4e8')[i]; m.add(tube([(x, 0, z), (x + .01, h * .5, z), (x, h, z)], .01, 5), GR, leaf=sw); flower(m, x, h + .01, z, c, .085 if i < 3 else .055, leaf=sw)
        grass(m, [(.15, .02, .06, k * 2.1 + i, (x, 0, z)) for k in range(4)], leaf=sw)
    return m


def mill():
    m = Model('mill', dark=.8, reach=.6); R = random.Random(8); sm = 60
    m.add(lathe([(.56, 0), (.53, .2), (.47, .6), (.42, 1.0), (.395, 1.3), (.4, 1.47)], 24, 2), '#eee2cd', low='#cdb99c', span=(.05, .7), tint=.07, smooth=sm)
    for i in range(13):
        a = i / 13 * TAU + .24; m.add(rock(.12, i, 1, 7), STONE, p=(math.cos(a) * .55, .05 + .02 * (i % 2), math.sin(a) * .55), r=(0, -a, 0), s=(.66, .85 + .25 * (i % 2), 1.2), top='#a5a0a8', tint=.1, seed=i)
    # roof of shingles, in rows
    n = 8 if kit.FULL else 3; f = lambda t: .55 * (1 - t) ** .92 + .012; y = lambda t: 1.465 + .5 * t
    for k in range(n):
        t0, t1 = k / n, (k + 1) / n; rows = [(f(t0) - (.06 if k else .15), y(t0) + (0 if k else .01)), (f(t0) + .008, y(t0) - .012), (f(t0) + .006, y(t0) + .004), (max(f(t1) - .004, 0), y(t1))]
        m.add(lathe(rows, 22, wave=lambda a, h, k=k: 1 + .012 * (1 if int(a / TAU * 22 + k * .5) % 2 else -1)), ('#b5523f', '#c05f47')[k % 2], low='#a0483a', tint=.14, seed=k, smooth=30)
    m.add(ball(.035, 1), '#eec069', p=(0, 1.965, 0), shine=.6)
    arch = lambda w, h, n=7: [(-w / 2, 0), (w / 2, 0)] + [(math.cos(i / n * math.pi) * w / 2, h - w / 2 + math.sin(i / n * math.pi) * w / 2) for i in range(n + 1)]
    m.add(prism(arch(.33, .52), .1, .012), '#a89f9c', p=(0, .03, .5), r=(-.1, 0, 0)); m.add(prism(arch(.25, .47), .1, .01), W2, p=(0, .03, .52), r=(-.1, 0, 0), top=W)
    for x in (-.06, .0, .06): m.add(box(.006, .38, .01, 0), '#3f2a1d', p=(x, .25, .548), r=(-.1, 0, 0))
    m.add(ball(.016, 1), '#eec069', p=(.08, .24, .56), shine=.6); m.add(box(.34, .05, .14, .015), '#9a949c', p=(0, .025, .585))
    def window(a, y, w, h):
        r = .56 - y * .125 - .012; c, s = math.cos(a), math.sin(a); at = lambda d, t, u: (c * (r + d) - s * t, y + u, s * (r + d) + c * t); turn = (0, TAU / 4 - a, 0)
        m.add(box(w, h, .03, 0), WARM, p=at(0, 0, 0), r=turn, glow=1.2, tint=0)
        for k in (-1, 1): m.add(box(.025, h + .04, .05, .006), W, p=at(.006, k * w / 2, 0), r=turn); m.add(box(w + .07, .028, .06, .006), W, p=at(.006, 0, k * h / 2), r=turn)
        m.add(box(.012, h, .04, 0), W, p=at(.004, 0, 0), r=turn); m.add(box(w, .012, .04, 0), W, p=at(.004, 0, 0), r=turn)
    window(TAU / 4, 1.13, .15, .17); window(0, .72, .15, .18); window(TAU / 2, .72, .15, .18)
    # gallery
    m.add(lathe([(.42, .955), (.53, .955), (.54, .975), (.53, .99), (.42, .99)], 24), W3, top='#b98d60', smooth=40); n = 12
    for i in range(n):
        a = (i + .5) / n * TAU; c, s = math.cos(a), math.sin(a); m.add(box(.022, .15, .022, .005), W, p=(c * .515, 1.06, s * .515), r=(0, -a, 0)); m.add(tube([(c * .44, .82, s * .44), (c * .51, .955, s * .51)], .014, 4, 1), W2)
    m.add(ring(.515, .013, 24, 5), W3, p=(0, 1.135, 0))
    m.add(tube([(0, 1.42, .3), (0, 1.42, .6)], .05, 10, 1), W2); m.add(ring(.055, .014, 12, 5), '#eec069', p=(0, 1.42, .5), r=(TAU / 4, 0, 0), shine=.5)
    m.leaves((-.5, .12, .22), .09, 26, .06, '#5f9455', '#a4cc70', 1, sub=1, leaf=.1); m.leaves((.44, .1, .36), .07, 20, .05, '#5f9455', '#a4cc70', 2, sub=1, leaf=.1); return m


def blades():
    """Turning part of the mill, around the origin."""
    m = Model('blades', ground=False, dark=.5, reach=.3); m.add(lathe([(0, -.05), (.07, -.05), (.09, 0), (.06, .05), (0, .075)], 14, 2), '#d9b36b', r=(TAU / 4, 0, 0), shine=.5)
    for i in range(4):
        a = i * TAU / 4; R = lambda bm: place(bm, r=(0, 0, a))
        m.add(R(place(box(.84, .036, .032, .008), (.46, 0, 0))), W, top=W3)
        for y in (.08, .155, .225): m.add(R(place(box(.64, .012, .012, 0), (.55, y, .004))), W3)
        for k in range(8 if kit.FULL else 5): x = .24 + k * (.62 / (7 if kit.FULL else 4)); m.add(R(place(box(.012, .23, .014, 0), (x, .113, .002))), W3)
        n = 8 if kit.FULL else 3; cloth = lambda z: [[(.25 + k / n * .6, .012 + v * .2, z + .012 * math.sin(k / n * math.pi * 3) * math.sin(v * math.pi)) for k in range(n + 1)] for v in (0, .5, 1)]
        for z, turn in ((.03, 1), (.026, -1)):
            s = skin(cloth(z), close=False, caps=False)
            for f in s.faces:
                f.normal_update()
                if f.normal.z * turn < 0: f.normal_flip()
            m.add(R(s), '#fff1d6', tint=.04)
    return m


def glass():
    m = Model('glass', dark=.75, reach=.5, calm=True); F = '#f6f1e4'; R = random.Random(6)
    m.add(box(1.48, .09, .98, .02), '#77727c', p=(0, .045, 0))
    for z in (-.46, .46):
        for i in range(7): m.add(box(.2, .085, .06, .016), STONE, p=(-.63 + i * .21, .125, z), top='#aaa6ae', tint=.14, seed=i + int(z * 9))
    for x in (-.715, .715):
        for i in range(4): m.add(box(.06, .085, .2, .016), STONE, p=(x, .125, -.315 + i * .21), top='#aaa6ae', tint=.14, seed=i + int(x * 9))
    leafs = [(R.uniform(-.68, .68), R.uniform(.24, .56), R.uniform(.05, .13), R.choice(('#5c9a52', '#79b35c', '#8fc06a', '#4f8a5b', '#79b35c', '#ff9d6e', '#f4a6c5'))) for _ in range(46)]
    def seen(u, v):  # plants behind the panes
        for x, y, r, c in leafs:
            if (u - x) ** 2 + (v - y) ** 2 < r * r * (1 if c[1] != 'f' else .35): return kit.srgb(kit.lin(c) * .6 + kit.lin('#bfeee0') * .4)
        return '#cdf2e6' if (u * 1.3 + v) % .5 < .12 else '#bfe9de'
    def hexa(c): return c if isinstance(c, str) else '#%02x%02x%02x' % tuple(int(x * 255) for x in c)
    def pane(a, b, c, d, n, k, paint=None, out=(0, 0, 1)):
        n, k = kit.q(n, 2), kit.q(k, 2); V = lambda *p: Vector(p); a, b, c, d = (Vector(x) for x in (a, b, c, d))
        bm = skin([[tuple(a.lerp(b, i / n).lerp(d.lerp(c, i / n), j / k)) for i in range(n + 1)] for j in range(k + 1)], close=False, caps=False)
        for f in bm.faces:
            f.normal_update()
            if f.normal.dot(Vector(out)) < 0: f.normal_flip()
        m.add(bm, '#c6efe4', glow=.3, tint=.03, paint=paint)
    for s in (-1, 1):
        pane((-.7, .17, s * .468), (.7, .17, s * .468), (.7, .79, s * .468), (-.7, .79, s * .468), 30, 13, lambda p, n: hexa(seen(p[0], p[1])), (0, 0, s))
        pane((-.72, .8, s * .485), (.72, .8, s * .485), (.72, 1.2, .0), (-.72, 1.2, .0), 8, 4, lambda p, n: '#dcfbf2' if (p[0] + p[1]) % .48 < .14 else '#c9f0e8', (0, 1, s))
        pane((s * .722, .17, -.45), (s * .722, .17, .45), (s * .722, .79, .45), (s * .722, .79, -.45), 20, 13, lambda p, n: hexa(seen(p[2] + .2 * s, p[1])), (s, 0, 0))
        pane((s * .722, .79, -.45), (s * .722, .79, .45), (s * .722, 1.19, .0), (s * .722, 1.19, .0), 6, 3, None, (s, 0, 0))
    for x in (-.72, -.24, .24, .72):
        for z in (-.47, .47): m.add(box(.045, .66, .045, .01), F, p=(x, .48, z))
        for k in (-1, 1): m.add(box(.042, .042, .635, .01), F, p=(x, 1.005, k * .24), r=(k * .69, 0, 0))
    for x in (-.48, 0, .48):
        for k in (-1, 1): m.add(box(.02, .62, .03, 0), F, p=(x, .48, k * .467)); m.add(box(.02, .03, .63, 0), F, p=(x, 1.0, k * .242), r=(k * .69, 0, 0))
    for z in (-.47, .47): m.add(box(1.49, .045, .05, .01), F, p=(0, .8, z)); m.add(box(1.46, .022, .03, 0), F, p=(0, .5, z * 1.0))
    for x in (-.72, .72): m.add(box(.045, .045, .95, .01), F, p=(x, .8, 0)); m.add(box(.03, .022, .92, 0), F, p=(x, .5, 0)); m.add(box(.035, .4, .03, 0), F, p=(x, 1.0, 0))
    m.add(tube([(-.75, 1.215, 0), (.75, 1.215, 0)], .03, 8, 1), F)
    for i in range(9): m.add(lathe([(.016, 0), (.014, .02), (0, .055)], 5), F, p=(-.68 + i * .17, 1.235, 0))
    m.add(box(.03, .5, .25, .008), W3, p=(.735, .42, 0)); m.add(box(.012, .2, .17, 0), '#bfe9de', p=(.746, .53, 0), shine=.9); m.add(ball(.014, 1), '#eec069', p=(.749, .4, .08), shine=.6)
    m.add(tube([(.5, .95, -.24), (.5, 1.34, -.24)], .042, 10, 1), '#4c4650'); m.add(lathe([(.045, 1.33), (.065, 1.345), (.065, 1.37), (.0, 1.43)], 10), '#5d5763', p=(.5, 0, -.24))
    return m


def tree():
    m = Model('tree', dark=.62, reach=.7); R = random.Random(7)
    limbs = [tube([(.02, -.05, 0), (-.03, .5, .02), (.04, 1.0, 0), (.02, 1.5, 0), (0, 2.1, 0)], [.3, .2, .17, .15, .08], 10), tube([(.03, 1.3, 0), (.3, 1.62, .02), (.62, 1.9, .06)], [.13, .1, .05], 8), tube([(0, 1.35, .02), (-.25, 1.75, .08), (-.55, 2.05, .13)], [.13, .1, .05], 8), tube([(.02, 1.5, 0), (.07, 1.9, -.3), (.1, 2.1, -.5)], [.11, .08, .04], 8)]
    for i in range(6): a = i * 1.05 + .3; c, s = math.cos(a), math.sin(a); limbs.append(tube([(c * .08, .42, s * .08), (c * .2, .12, s * .2), (c * (.38 + .05 * (i % 2)), -.01, s * .4)], [.1, .1, .03], 7))
    bark = lambda p, n: None if noise.noise(Vector((p[0] * 16, p[1] * 2.2, p[2] * 16))) < .12 else '#5f3f2a'
    m.add(melt(join(*limbs), .045, 1500), W, low='#6a4a34', top='#8d6646', span=(0, .6), smooth=180, paint=bark if kit.FULL else None, tint=.1, leaf=0)
    for i, (x, y, z, r) in enumerate(((0, 2.66, 0, .66), (.7, 2.14, .1, .43), (-.64, 2.33, .15, .49), (.1, 2.3, -.58, .43), (-.1, 2.24, .5, .34))):
        m.leaves((x, y, z), r, int(520 * r), .17, ('#76b060', '#659f5e')[i % 2], ('#cde889', '#b5db7c')[i % 2], i, core='#55905a', sub=2)
    # the house
    for i in range(7 if kit.FULL else 4): n = 7 if kit.FULL else 4; m.add(box(.94 / n - .006, .04, .9 * math.sqrt(max(.2, 1 - ((i + .5) / n * 2 - 1) ** 2)) + .05, .008), W3, p=(.12 - .47 + (i + .5) * .94 / n, 1.135, .3), top='#b98d60', tint=.12, seed=i)
    m.add(tube([(.05, .75, .12), (.3, 1.11, .5)], .028, 6, 1), W2); m.add(tube([(.0, .8, .12), (-.12, 1.11, .52)], .028, 6, 1), W2)
    m.add(box(.44, .44, .38, .012), '#d8a86b', p=(.14, 1.375, .36), low='#b98a52', paint=lambda p, n: '#b07f4b' if abs((p[1] * 13) % 1 - .5) < .06 else None)
    for y in range(1, 6): 
        for z in (.172, .552): m.add(box(.45, .008, .006, 0), '#a87746', p=(.14, 1.155 + y * .075, z))
        m.add(box(.006, .008, .385, 0), '#a87746', p=(.362, 1.155 + y * .075, .36))
    for x in (-.08, .36):
        for z in (.17, .55): m.add(box(.035, .46, .035, .006), W2, p=(x, 1.38, z))
    roof = lambda k: (.33 * (1 - k) + .012, 1.59 + k * .36)
    N = 5 if kit.FULL else 2
    for i in range(N):
        a, b = roof(i / N), roof((i + 1) / N); rows = []
        for h, y in ((a[0] - .03, a[1] - .005), (a[0] + .014, a[1] - .018), (a[0] + .012, a[1] + .012), (b[0], b[1])): rows.append([(x, y, z) for x, z in ((h, h * .92), (h, 0), (h, -h * .92), (0, -h * .92), (-h, -h * .92), (-h, 0), (-h, h * .92), (0, h * .92))])
        m.add(skin(rows), ('#9d4b45', '#aa564c')[i % 2], p=(.14, 0, .36), low='#84393a', smooth=25)
    m.add(ball(.025, 1), '#eec069', p=(.14, 1.97, .36))
    for p, r in (((.05, 1.43, .556), 0), ((.368, 1.43, .34), TAU / 4)):
        m.add(box(.14, .16, .01, 0), WARM, p=p, r=(0, r, 0), glow=1.5, tint=0); o = (0, .004) if r == 0 else (.004, 0)
        for k in (-1, 1): m.add(box(.17, .018, .022, .004), W2, p=(p[0] + o[0], p[1] + k * .08, p[2] + o[1]), r=(0, r, 0)); d = k * .075; m.add(box(.018, .17, .022, .004), W2, p=(p[0] + o[0] + (d if r == 0 else 0), p[1], p[2] + o[1] + (0 if r == 0 else d)), r=(0, r, 0))
        m.add(box(.01, .16, .016, 0), W2, p=p, r=(0, r, 0)); m.add(box(.14, .01, .016, 0), W2, p=p, r=(0, r, 0))
    m.add(box(.12, .27, .02, .005), W2, p=(.265, 1.295, .556), top=W); m.add(ball(.01, 1), '#eec069', p=(.225, 1.29, .57))
    for x in (-.3, -.1): m.add(tube([(x - .0, .0, .55), (x, .6, .5), (x, 1.16, .46)], .013, 5), W2)
    for i in range(9): y = .1 + i * .118; m.add(tube([(-.3, y, .545 - y * .075), (-.1, y, .545 - y * .075)], .011, 5, 1), '#c99a62')
    for x, y, z in ((-.52, 1.86, .28), (.58, 1.68, .26)):
        m.add(tube([(x, y, z), (x, y - .12, z)], .006, 4, 1), W2); m.add(lathe([(0, .07), (.035, .05), (.05, 0), (.035, -.05), (0, -.065)], 10, 2), WARM, p=(x, y - .17, z), glow=1.6, tint=0); m.add(lathe([(.03, .05), (.035, .07), (0, .085)], 8), W2, p=(x, y - .17, z))
    grass(m, [(R.uniform(.12, .24), .02, R.uniform(.03, .1), i, (math.cos(i // 4 * 1.7) * .34 + R.uniform(-.05, .05), 0, math.sin(i // 4 * 1.7) * .33 + R.uniform(-.05, .05))) for i in range(16)], leaf=low(0, .4)); return m


def roof4(m, half, y, h, c, c2, lift=.1, seg=6, flare=.55, ribs=True):
    """Square roof with a curved slope and raised corners."""
    n = seg if kit.FULL else 2; rows = []; steps = 7 if kit.FULL else 3
    def at(t, u):  # t: 0 at the edge, 1 at the top; u: 0..4 round the sides
        k = half * (1 - t) ** (1 + flare) * .55 + half * (1 - t) * .45; i = int(u) % 4; f = (u - int(u)) * 2 - 1; cx = ((1, f), (-f, 1), (-1, -f), (f, -1))[i]; return (cx[0] * k, y + h * t + lift * abs(f) ** 3 * (1 - t) ** 2, cx[1] * k)
    for t in [i / steps for i in range(steps)]: rows.append([at(t, j / n) for j in range(4 * n)])
    m.add(skin([[(x * .9, yy - .03, z * .9) for x, yy, z in rows[0]], [(x, yy - .025, z) for x, yy, z in rows[0]], *rows, [(0, y + h, 0)]]), c, low=c2, span=(y, y + h * .6), smooth=42, tint=.06)
    if ribs:
        for i in range(4): m.add(tube([tuple(np_add(at(t / 5, i), (0, .012, 0))) for t in range(6)], [.026] * 5 + [.02], 6, 1), c2)
    return at
def np_add(a, b): return tuple(x + y for x, y in zip(a, b))


def bell():
    m = Model('bell', dark=.8, reach=.6)
    for r, y, h in ((.7, 0, .09), (.6, .09, .08)): m.add(lathe([(r - .01, y), (r, y + .02), (r, y + h - .02), (r - .025, y + h), (0, y + h)], 8, 1), STONE, top='#aaa5ae', r=(0, TAU / 16, 0), smooth=35, tint=.1)
    for i in range(4):
        a = i * TAU / 4 + TAU / 8; c, s = math.cos(a) * .5, math.sin(a) * .5
        m.add(tube([(c, .15, s), (c, 1.0, s), (c, 1.8, s)], [.062, .055, .055], 12, 2), '#9c5546', low='#7c4238'); m.add(lathe([(.09, 0), (.095, .03), (.07, .07), (.06, .09)], 12), '#77727c', p=(c, .165, s))
        for y in (.5, 1.45): m.add(ring(.058, .01, 12, 5), '#eec069', p=(c, y, s), shine=.6)
        for dx, dz in ((1, 0), (0, 1)): m.add(tube([(c, 1.45, s), (c - math.copysign(.09, c) * dx, 1.68, s - math.copysign(.09, s) * dz), (c - math.copysign(.2, c) * dx, 1.75, s - math.copysign(.2, s) * dz)], .02, 5, 2), W2)
    for k in (-.354, .354): m.add(box(1.0, .07, .07, .012), W2, p=(0, 1.78, k), top=W); m.add(box(.07, .07, 1.0, .012), W2, p=(k, 1.795, 0), top=W)
    m.add(box(.8, .05, .09, .01), W, p=(0, 1.8, 0))
    for k in range(4):  # low rail
        a = k * TAU / 4; c, s = math.cos(a), math.sin(a)
        if k != 1: m.add(box(.68, .03, .03, .008), W3, p=(c * .354, .46, s * .354), r=(0, TAU / 4 - a, 0)); m.add(box(.68, .025, .025, .006), W3, p=(c * .354, .33, s * .354), r=(0, TAU / 4 - a, 0))
    top = roof4(m, .7, 1.84, .4, '#47808a', '#346069', .09); roof4(m, .4, 2.14, .36, '#5694a0', '#3c6d77', .06)
    m.add(lathe([(.05, 2.44), (.06, 2.48), (.03, 2.5), (.02, 2.53)], 10), '#eec069', shine=.6); m.add(ball(.075, 2), DEW, p=(0, 2.575, 0), glow=1.4, tint=0)
    for i in range(4):
        x, y, z = top(0, i); x *= .95; z *= .95; m.add(tube([(x, y, z), (x, y - .1, z)], .006, 4, 1), W2); m.add(lathe([(.02, .06), (.045, .04), (.052, 0), (.045, -.04), (.02, -.06)], 10), WARM, p=(x, y - .16, z), glow=1.3, tint=0); m.add(lathe([(.024, .055), (.03, .07), (0, .08)], 8), W2, p=(x, y - .16, z))
    return m


def clapper():
    """The bell itself. It hangs from the origin."""
    m = Model('clapper', ground=False, dark=.4, reach=.4)
    m.add(tube([(0, .02, 0), (0, -.06, 0)], .03, 8, 1), W2); m.add(ring(.05, .016, 14, 6), '#b9803a', p=(0, -.06, 0), r=(TAU / 4, 0, 0), shine=.6)
    m.add(lathe([(.3, -.7), (.385, -.715), (.43, -.69), (.4, -.62), (.33, -.48), (.275, -.32), (.24, -.2), (.17, -.11), (0, -.09)], 24, 1), '#cf9440', low='#b57b30', top='#e9bb62', shine=.7, smooth=70)
    for r, y in ((.392, -.6), (.37, -.565), (.262, -.25)): m.add(ring(r, .012, 24, 4), '#eec069', p=(0, y, 0), shine=.8)
    for i in range(8): a = i * TAU / 8; m.add(ball(.022, 0), '#eec069', p=(math.cos(a) * .318, -.42, math.sin(a) * .318), shine=.8)
    m.add(lathe([(.3, -.7), (.27, -.5), (0, -.3)], 16), '#5d3f1f'); m.add(ball(.085, 2), DEW, p=(0, -.78, 0), glow=.9, tint=0); return m


def moon():
    m = Model('moon', dark=.45, reach=.5); R = random.Random(12); pits = []
    for i in range(15):
        a = i * 2.4; y = 1 - 2 * (i + .5) / 15; k = math.sqrt(1 - y * y); pits.append((Vector((math.cos(a) * k, y, math.sin(a) * k)), R.uniform(.13, .36)))
    bm = ball(.49, 3); depth = {}
    for v in bm.verts:
        d = v.co.normalized(); h = .012 * noise.noise(d * 3)
        for c, r in pits:
            u = d.angle(c) / r
            if u < 1.4: h += r * .075 * (-1 if u < .7 else -1 + (u - .7) / .3 * 1.35 if u < 1 else .35 * (1 - (u - 1) / .4))
        v.co = d * (.487 + h)
    def face(p, n):
        d = Vector((p[0], p[1] - 3.5, p[2])); k = (d.length - .487) / .02; d.normalize(); s = noise.noise(d * 1.7 + Vector((4, 0, 0))); return '#ecd091' if k < -.5 else '#ffefc0' if k > .25 else '#fadb9b' if s > .12 else '#ffe3a4'
    m.add(bm, '#ffdf9c', p=(0, 3.5, 0), glow=.6, smooth=180, paint=face, tint=.03)
    m.add(tube([(0, .25, 0), (.04, .9, .01), (-.03, 1.7, 0), (.03, 2.5, -.01), (0, 3.02, 0)], .0125, 5, 5), '#f2d9a0'); m.add(ring(.05, .014, 12, 5), '#f2d9a0', p=(0, 3.02, 0))
    m.add(lathe([(.33, -.02), (.345, .02), (.3, .05), (0, .055)], 12, 1), STONE, top='#aaa5ae', smooth=40)
    for i in range(8): a = i * TAU / 8 + .2; m.add(rock(.065, i, 1 if kit.FULL else 0), '#9a949c', p=(math.cos(a) * .31, .025, math.sin(a) * .31), s=(1, .7, 1), top='#b9b4bb')
    m.add(tube([(0, .05, 0), (0, .36, 0)], [.06, .05], 9, 1), W, top=W3)
    for k in range(3): m.add(ring(.062, .015, 14, 5), '#f2d9a0', p=(0, .24 + k * .026, 0))
    return m


GARDEN = [moss, mushroom, net, plot, hive, mill, glass, tree, bell, moon, blades, clapper]
