"""The tortoise and the keepers. Each moving piece has its origin where it turns; js/scene/tortoise.js puts them together.

The colours of `scutes` are weights, not colours: red for the dark tone, green for the middle one, blue for the light one.
`robe` is in shades of grey. The game gives both their real colours.
"""
import math, random
import numpy as np
from mathutils import Vector, noise
import kit
from kit import Model, TAU, ball, blade, box, join, lathe, melt, place, q, ring, rock, skin, tube, warp
from lands import N3, named, stone

SKIN = '#8c8a6d'
RX, RZ = 6.6, 5.2
low = lambda a, b, k: lambda y: min(1, max(0, y - a) / b) * k


def height(r):
    """Same terraces as shellHeight in js/scene/tortoise.js."""
    if r < .3: return 7.05
    if r < .36: return 7.05 - (r - .3) / .06 * .85
    if r < .62: return 6.2
    if r < .68: return 6.2 - (r - .62) / .06 * .95
    if r < .9: return 5.25
    return 5.25 - ((r - .9) / .1) ** 1.5 * .5


def mix(a, b, t): return tuple(x * (1 - t) + y * t for x, y in zip(a, b))
def hide(bm, amp=.035):
    """Skin: soft bumps, no sharp folds."""
    bm.normal_update()
    for v, n in [(v, v.normal.copy()) for v in bm.verts]: v.co += n * (N3(*(v.co * 1.1)) * amp + N3(*(v.co * 2.7)) * amp * .5)
    return bm
def tone(color='#918f71', other='#737158', f=.9, most=.6):
    """Two colours of skin that blend into each other."""
    a, b = kit.lin(color), kit.lin(other); return lambda p, n: mix(a, b, min(1, max(0, .35 + N3(p[0] * f + 4, p[1] * f, p[2] * f) * 1.1)) * most)


# ---- shell ---------------------------------------------------------------------------
def ground():
    """Three terraces of grass with walls of rock between them."""
    m = Model('ground', ground=False, dark=.75, reach=.9); n = q(132, 44)
    rows = [(.05, 0), (.13, 0), (.2, 0), (.262, 0), (.292, .01), (.306, -.05), (.308, -.16), (.322, -.3), (.326, -.5), (.345, -.66), (.352, -.83), (.372, 0), (.42, 0), (.48, 0), (.54, 0), (.59, 0), (.613, .01), (.626, -.05), (.628, -.17), (.643, -.34), (.647, -.56), (.664, -.74), (.67, -.93), (.69, 0), (.74, 0), (.79, 0), (.84, 0), (.88, 0), (.915, 0), (.95, 0), (.98, 0), (1.004, -.04), (.985, -.3)]
    if not kit.FULL: rows = [x for i, x in enumerate(rows) if i not in (1, 6, 8, 12, 14, 18, 20, 24, 26, 29)]
    kinds = []; out = []
    for r, d in rows:
        wall = (.3 < r < .36 or .62 < r < .68) and d < -.1 or r > .98; flat = not wall and d == 0; base = (7.05 if r < .36 else 6.2 if r < .68 else 4.8) if d else height(r); ringp = []
        for k in range(n):
            a = k / n * TAU; c, s = math.cos(a), math.sin(a); big = N3(c * 3.1, 2, s * 3.1); fine = N3(c * 13, r * 30, s * 13); w = 1 + (.014 * big + (.014 * fine if wall else .004 * fine)) * (1 if .28 < r < .99 else 0)
            y = base + d + (.045 * N3(c * r * 7, 5, s * r * 7) if flat else .05 * fine if wall else .02 * fine); ringp.append((c * r * RX * w, y, s * r * RZ * w))
        out.append(ringp)
    G = ('#6f9156', '#86a85e', '#9aba68')
    def paint(p, nn):
        r = math.hypot(p[0] / RX, p[2] / RZ); v = N3(p[0] * .9, 1, p[2] * .9) + .5 * N3(p[0] * 2.9, 4, p[2] * 2.9)
        top = 7.05 if r < .33 else 6.2 if r < .65 else height(min(r, .97))
        if nn[1] > .5 and p[1] > top - .13 and r < .99: return G[2] if v > .28 else G[1] if v > -.08 else G[0]
        return ('#7d6a5c', '#6c5a4d', '#8b7767', '#5f5049')[int((p[1] + .12 * N3(p[0] * .8, 0, p[2] * .8)) * 5.2) % 4]
    land = skin([[(0, 7.05, 0)], *out], caps=False); land.normal_update()
    if sum(f.normal.y * f.calc_area() for f in land.faces) < 0:
        for f in land.faces: f.normal_flip()
    m.add(land, G[1], leaf=0, paint=paint, smooth=48, tint=.1); R = random.Random(4); tufts = []
    for i in range(90 if kit.FULL else 24):
        r = R.choice((R.uniform(.06, .28), R.uniform(.38, .6), R.uniform(.7, .97), R.uniform(.7, .97))); a = R.random() * TAU; x, z = math.cos(a) * r * RX, math.sin(a) * r * RZ
        for k in range(3): tufts.append(blade(R.uniform(.1, .2), .022, R.uniform(.02, .07), R.random() * TAU, (x + R.uniform(-.06, .06), height(r) - .03, z + R.uniform(-.06, .06)), steps=1))
    m.add(join(*tufts), '#9cc067', puff=(0, -3, 0), leaf=0, tint=.16); return m


def scutes():
    """Outer shell. Colours are weights: see above."""
    m = Model('scutes', ground=False, dark=.8, reach=.7); D, B, L = (1., 0, 0), (0, 1., 0), (0, 0, 1.); n = q(84, 42)
    def put(bm, paint): # weights stay out of the sRGB curve
        m.add(bm, D, tint=.05, smooth=50, paint=paint)
    skirt = [(.985, 4.86), (1.0, 4.66), (1.012, 4.3), (1.012, 3.9), (1.0, 3.6), (.985, 3.3), (.93, 3.05), (.8, 2.95)]
    put(skin([[(math.cos(a) * r * RX, y, math.sin(a) * r * RZ) for a in (k / n * TAU for k in range(n))] for r, y in skirt]), None)  # closed, so that it throws a whole shadow
    at = lambda a, y, out: ((math.cos(a) * (RX * (1.0 - .035 * max(0, 4.2 - y)) + out)), y, (math.sin(a) * (RZ * (1.0 - .035 * max(0, 4.2 - y)) + out)))
    N, rise = 14, [(0, .40), (.2, .41), (.36, .385), (.4, .345), (.56, .325), (.6, .28), (.77, .255), (.81, .2), (.94, .16), (1.0, .03)] if kit.FULL else [(0, .41), (.38, .36), (.6, .29), (.94, .16), (1.0, .02)]
    for i in range(N):  # large plates, with the rings of their years
        a0 = (i + .5) / N * TAU; side = q(36, 12); R = random.Random(i); ph = R.uniform(-.05, .05)
        def edge(t):  # rounded six-sided outline, points up and down
            k = 1 / max(abs(math.cos(t - j * TAU / 6)) for j in range(6)); return .5 * k + .5 * 1.07
        rows = [[at(a0 + math.cos(t) * edge(t) * f * .212 + ph * (1 - f) * .2, 4.16 + math.sin(t) * edge(t) * f * .76 + .04 * (1 - f), h) for t in (j / side * TAU for j in range(side))] for f, h in rise[1:]]
        def paint(p, nn, a0=a0):
            d = math.atan2(p[2] / RZ, p[0] / RX) - a0; d = (d + math.pi) % TAU - math.pi; u, v = d / .212, (p[1] - 4.16) / .76; f = math.hypot(u, v) / edge(math.atan2(v, u)); t = min(1, max(0, (1.02 - f) / .78)); line = min(abs(f - x) for x in (.38, .58, .79)) < .03
            c = mix(B, L, t * .9) if f < .9 else mix(D, B, .4); return mix(c, D, .45) if line else c
        put(skin([[at(a0, 4.2, rise[0][1])], *rows], caps=False), paint)
    M = 28
    for i in range(M):  # small plates along the edge
        a0 = i / M * TAU; w = TAU / M * .47; J = (-1, -.86, -.4, 0, .4, .86, 1) if kit.FULL else (-1, -.7, .7, 1); prof = [(3.76, .02), (3.7, .17), (3.45, .3), (3.16, .43), (3.02, .42), (3.0, .3), (3.08, -.4)]
        b = skin([[at(a0 + j * w, y, o - (.13 if abs(j) == 1 else 0)) for j in J] for y, o in prof], close=False, caps=False)
        for f in b.faces:
            f.normal_update(); c = f.calc_center_median()
            if f.normal.dot(Vector((math.cos(a0), .0 if c.y > 3.05 else -1.2, math.sin(a0)))) < 0: f.normal_flip()
        put(b, lambda p, nn, i=i: mix(B, L, .45 if p[1] < 3.3 else .1) if i % 2 else mix(D, B, .75 if p[1] < 3.3 else .35))
    return m


def ivy():
    """It hangs from the edge of the shell: held at the top, free at the bottom."""
    m = Model('ivy', ground=False, dark=.45, reach=.35); R = random.Random(21); sw = lambda y: min(1, max(0, 5.2 - y) / 1.4) * .7; stems, lf = [], ([], [])
    for i in range(34):
        a = R.random() * TAU; free = min(a, TAU - a) > .27; n = 2 + R.randrange(4); long = .35 + n * .3; drift = R.uniform(-.06, .06); P = lambda t: (math.cos(a + drift * t) * (RX * 1.0 + .08 + .34 * math.sin(min(1, t * long * 1.1) * 1.57)), 5.0 + .05 * (1 - t) - t * long, math.sin(a + drift * t) * (RZ * 1.0 + .08 + .34 * math.sin(min(1, t * long * 1.1) * 1.57)))
        if free: stems.append(tube([P(t) for t in (0, .3, .65, 1)], [.022, .018, .014, .006], 4, 2))  # none where the neck moves
        k = int((9 if kit.FULL else 4) * n)
        for j in range(k):
            t = (j + .5) / k; x, y, z = P(t); s = (.13 if kit.FULL else .2) * (1.15 - .45 * t) * R.uniform(.8, 1.25); e = a + R.uniform(-.9, .9); off = R.uniform(-.15, .15) * (1.15 - .6 * t)
            tang = Vector((-math.sin(a), 0, math.cos(a))); o = Vector((math.cos(e), R.uniform(.1, .5), math.sin(e))).normalized(); c = Vector((x, y, z)) + tang * off + o * .05; d = (Vector((0, -1, 0)) + tang * R.uniform(-.7, .7) + o * .35).normalized(); w = d.cross(o).normalized(); up = w.cross(d); up = up if up.dot(o) > 0 else -up
            pts = [c, c + w * s * .8 + d * s * .35, c + w * s * .42 + d * s * .8, c + d * s * 1.55 + up * s * -.1, c - w * s * .42 + d * s * .8, c - w * s * .8 + d * s * .35]; mid = c + d * s * .6 + up * s * .22; b = skin([[tuple(p) for p in pts], [tuple(mid)]], caps=False)
            for f in b.faces:
                f.normal_update()
                if f.normal.dot(up) < 0: f.normal_flip()
            if free: lf[j % 2].append(b)
    m.add(join(*stems), '#6b6a45', leaf=sw); m.add(join(*lf[0]), '#6da05c', top='#8fbf6c', leaf=sw, tint=.18); m.add(join(*lf[1]), '#8ab867', top='#a9d27a', leaf=sw, tint=.18, seed=3); return m


def belly():
    m = Model('belly', ground=False, dark=.3, reach=.8); b = lathe([(0, 1.5), (.75, 1.3), (.9, 3.2 - 2.9 + .2), (.97, .1), (.86, -.55), (.6, -1.0), (.3, -1.14), (0, -1.16)], 44, 3)
    seam = lambda p, n: '#857a58' if min(abs(p[2]), abs((p[0] + 20) % 2.1 - 1.05)) < .09 and p[1] < 2.9 else None
    m.add(place(b, s=(6.1, 1, 4.75)), '#a59870', p=(0, 3.2, 0), low='#b5a87e', paint=seam, smooth=80, tint=.08)
    for r, t, p, turn in ((1.0, .2, (6.66, 4.46, 0), (0, 0, -1.15)), (1.03, .22, (6.38, 4.34, 0), (0, 0, -1.15)), *(((1.2, .2, (x * 1.01, 2.84, z * 1.02), (-.18 * (1 if z > 0 else -1), 0, .12 * (1 if x > 0 else -1))) for x in (3.5, -3.5) for z in (2.45, -2.45)))):
        m.add(hide(place(ring(r, t, 32, 10), p, turn), .03), SKIN, paint=tone(), smooth=80, tint=.06)  # folds of skin where neck and legs come out
    return m


# ---- limbs --------------------------------------------------------------------------------
def scales(m, at, y0, y1, seed):
    """Hard plates on the front of a leg, in rows like bricks."""
    R = random.Random(seed); bm = []; rows = 7 if kit.FULL else 4
    for i in range(rows):
        for j in range(4 - i % 2):
            a = (j - 1.5 + .5 * (i % 2)) * .5 + R.uniform(-.06, .06); y = y1 + (y0 - y1) * i / max(1, rows - 1) + R.uniform(-.04, .04); k = R.uniform(.19, .25); rr = at(y) - .035; bm.append(place(place(ball(1, 1), s=(.3 * k, k * .8, k)), (math.cos(a) * rr, y, math.sin(a) * rr), (0, -a, 0)))
    m.add(join(*bm), '#7f7d62', top='#98967a', tint=.12, smooth=80)


def leg():
    """A whole leg, straight, with the sole at the origin. The game bends it at the knee; its top stays under the shell."""
    m = Model('leg', ground=True, dark=.5, reach=.5); prof = [(0, 0), (.6, 0), (1.28, 0), (1.38, .055), (1.36, .165), (1.22, .385), (1.13, .75), (1.13, 1.15), (1.17, 1.55), (1.22, 1.95), (1.24, 2.35), (1.22, 2.75), (1.12, 3.15), (.8, 3.5), (0, 3.65)]
    fold = lambda a, y: 1 + (.022 * math.sin(y * 9 + math.sin(a * 2) * 1.3) if y > .3 else 0) + (.035 * math.cos(a * 4.5) if y < .335 else 0); b = lathe(prof, 40, 4, wave=fold); hide(b)
    for v in b.verts:
        if v.co.y < .035: v.co.y = 0
    m.add(b, '#89876b', paint=tone('#8b8969', '#6d6b53'), smooth=80, tint=.08); scales(m, lambda y: np.interp(y, [.385, .75, 1.15, 1.55, 2.35], [1.22, 1.13, 1.13, 1.17, 1.24]), 2.15, .58, 3)
    for a in (-.75, -.26, .26, .75):  # claws
        c, s = math.cos(a), math.sin(a); m.add(tube([(c * 1.2, .305, s * 1.2), (c * 1.45, .245, s * 1.42), (c * 1.66, .115, s * 1.58), (c * 1.72, .025, s * 1.62)], [.2, .2, .11, .015], 10, 3), '#e8dcc0', low='#c9b892', top='#f5ecd6', tint=.04)
    return m


def neck():
    """The whole neck, straight, from its root in the shell to the inside of the head. The game bends it at three joints."""
    m = Model('neck', ground=False, dark=.45, reach=.5); long = 3.72; r = lambda x: 1.03 - .1 * x; n = 52 if kit.FULL else 24
    prof = [(0, -1.0)] + [(1.03 * math.cos(t), 1.03 * math.sin(t)) for t in (-1.1, -.7, -.35)] + [(r(x) * (1 + .03 * math.sin(x * TAU / .3625)), x) for x in (long * k / n for k in range(n + 1))] + [(r(long) * .8, long + .3), (r(long) * .45, long + .5), (0, long + .56)]
    b = place(lathe(prof, 36, 1), r=(0, 0, -TAU / 4)); hide(b, .025)
    skin_, near, pale = tone(), tone('#98967a', '#7f7d63', .9, .55), kit.lin('#b0ab8a'); m.add(b, SKIN, paint=lambda p, nn: mix(mix(skin_(p, nn), near(p, nn), min(1, max(0, p[0] - 2) / 1.2)), pale, min(1, max(0, -.25 - p[1] / r(p[0])) * 1.6)), smooth=80, tint=.08); bm = []
    k = 0; x = 1.0
    while x < 3.3: bm.append(place(rock(1, k, 1, rough=.1), (x, r(x) - .03, .1 * math.sin(k * 2.3)), (0, k, 0), (.2, .1, .24))); k += 1; x += .28 if kit.FULL else .5
    return m.add(join(*bm), '#75735a', top='#95937a', tint=.12)


def tail():
    m = Model('tail', ground=False, dark=.4, reach=.4); b = hide(tube([(1.9, .75, 0), (1.0, .5, 0), (.3, .2, 0), (-.45, -.22, 0), (-1.0, -.62, 0), (-1.35, -.72, 0)], [.6, .62, .52, .34, .17, .02], 22, 5), .02); m.add(b, SKIN, paint=tone(), smooth=80, tint=.08)
    for k in range(4): x = .2 - k * .32; m.add(rock(1, k, 1), '#75735a', p=(x, .58 - k * .2 - .03 * k, 0), r=(0, 0, .55), s=(.15 - k * .02, .1, .11), top='#95937a')
    return m


# ---- head ------------------------------------------------------------------------------------
def head():
    m = Model('head', ground=False, dark=.6, reach=.4); E = lambda c, s: place(ball(1, 3), c, s=s)
    lump = [E((.68, .12, 0), (1.27, .93, .98)), E((-.1, -.05, 0), (.75, .8, .8)), E((1.5, -.02, 0), (.92, .66, .8)), E((2.0, -.05, 0), (.52, .47, .56)), E((1.35, -.25, 0), (.95, .55, .84))] + [E((1.05, .7, s * .56), (.52, .19, .3)) for s in (-1, 1)]
    b = melt(join(*lump), .062, 3400)
    for v in b.verts:  # the roof of the mouth is flat, and the beak hangs over it
        x, y = v.co.x, v.co.y; t = min(1, max(0, (x - .75) / .5)); k = min(1, max(0, (x - 2.2) / .2)) * max(0, 1 - abs(v.co.z) / .3); floor = -1.2 * (1 - t) + (-.36 - .16 * k) * t
        if y < floor: v.co.y = floor
    hide(b, .022); base, beak, chin = tone('#98967a', '#7f7d63', .9, .55), kit.lin('#c6bb92'), kit.lin('#b4b092')
    def paint(p, n):
        if n[1] < -.85 and p[0] > 1.0 and abs(p[1] + .38) < .1: return '#7d3f45'
        t = min(1, max(0, (p[0] - 1.45) * 1.7)) * min(1, max(0, (.3 - p[1]) * 2.6)); return mix(mix(base(p, n), chin, min(1, max(0, .05 - p[1]) * 1.3)), beak, t)
    m.add(b, '#98967a', paint=paint, smooth=80, tint=.07)
    plates = [place(rock(1, i, 2, rough=.1), (x, y, z), (0, i, 0), (k, k * .35, k)) for i, (x, y, z, k) in enumerate(((.55, 1.0, 0, .33), (.05, .88, .25, .25), (.05, .88, -.25, .25), (1.02, .88, 0, .25), (1.4, .66, .0, .2), (.25, .8, .6, .2), (.25, .8, -.6, .2)))]
    m.add(join(*plates), '#77755b', top='#918f75', tint=.1)
    def eye(s):
        turn = lambda b: place(place(b, r=(s * TAU / 4, 0, 0)), (1.12, .38, s * .8), (0, s * .32, 0)); rr = .3; arc = lambda a, b, k, r=rr: [(r * math.sin(a + (b - a) * i / k), r * math.cos(a + (b - a) * i / k)) for i in range(k + 1)]; f = lambda p: skin([[(x * math.cos(t), y, x * math.sin(t)) for t in (j / q(24, 10) * TAU for j in range(q(24, 10)))] if x > 1e-4 else [(0, y, 0)] for x, y in p], caps=False)
        m.add(turn(f(arc(0, .66, 4, rr + .004))), '#1b1719', shine=.9, tint=0); m.add(turn(f(arc(.66, .95, 2, rr + .002))), '#a8702f', shine=.7, tint=0, paint=lambda p, n: None); m.add(turn(f(arc(.95, 2.4, 6))), '#efe6cf', shine=.4, tint=0)
        for size, x, up, glow in ((.2, .5, .42, 1), (.1, -.12, -.36, .8)): m.add(turn(place(f(arc(0, size, 2, .307)), r=(-s * up, 0, -x))), '#ffffff', glow=glow, tint=0)  # flat, so that the lid passes over them
        m.add(turn(place(ring(.318, .05, 32, 8), (0, .09, 0), s=(1, .8, 1))), '#85836a', tint=.04, smooth=80)
        m.add(place(ball(.085, 1), s=(1, .7, .5)), '#3f3d2e', p=(2.37, .13, s * .2), r=(0, -s * .9, 0))
        m.leaves((.98, .84, s * .7), .25, 60, .1, '#7fae5f', '#b7dc80', 4 + s, core='#5f8d4c', squash=(1.5, .6, .8), leaf=0, sub=2)
    eye(1); eye(-1); return m
def jaw():
    """Lower jaw: it turns at the origin."""
    m = Model('jaw', ground=False, dark=.4, reach=.3); b = melt(join(place(ball(1, 3), (.72, -.1, 0), s=(.98, .36, .7)), place(ball(1, 3), (1.25, -.08, 0), s=(.55, .28, .46))), .055, 900)
    for v in b.verts: v.co.y = min(v.co.y, .0 + .035 * min(1, max(0, v.co.x - .6)) * 2)
    m.add(hide(b, .015), '#c2b78e', paint=lambda p, n: '#a9505a' if n[1] > .9 and abs(p[2]) < .5 * (1 - (p[0] / 1.9) ** 4) and p[0] < 1.6 else None, low='#a39a76', smooth=70, tint=.05); m.add(place(warp(ball(1, 2), .1, 2, 1), s=(.5, .07, .27)), '#d0717a', p=(.85, .03, 0), tint=.04); return m
def lid():
    """Half a shell around the eye, open below. The game turns it: behind the eye when open, in front of it when shut."""
    m = Model('lid', ground=False, dark=0); r = .322; m.add(lathe([(r, 0)] + [(r * math.cos(a), r * math.sin(a)) for a in (i / 8 * TAU / 4 for i in range(1, 8))] + [(0, r)], 28), '#87856a', tint=.03, smooth=80)
    return m.add(ring(r, .02, 28, 6), '#75735a', tint=.03)


# ---- keepers --------------------------------------------------------------------------------------
def robe():
    """Cloak and hood, in shades of grey."""
    m = Model('robe', dark=.6, reach=.16); fold = lambda a, y: 1 + .055 * math.sin(a * 9) * max(0, 1 - y / .34)
    m.add(lathe([(.1, .015), (.168, 0), (.176, .02), (.16, .1), (.128, .22), (.1, .32), (.085, .385), (.05, .41), (0, .415)], 26, 2, wave=fold), '#e6e6e6', low='#b4b4b4', top='#ffffff', tint=.05, smooth=80)
    hood = []; n = q(20, 10); steps = 8 if kit.FULL else 4  # open at the front, with a soft tip that falls back
    for i in range(steps + 1):
        t = i / steps; r = .128 * math.cos(t * 1.35) ** .8 + .002; y = .4 + .29 * t; back = -.015 - .11 * t ** 2.2; row = []
        for j in range(n): a = j / n * TAU; open_ = max(0, math.sin(a)) ** 2 * max(0, 1 - t * 1.55); row.append((math.cos(a) * r, y + .02 * open_, math.sin(a) * r * (1 - .62 * open_) + back))
        hood.append(row)
    m.add(skin([*hood, [(0, .685, -.15)]], caps=False), '#ececec', low='#c4c4c4', top='#ffffff', tint=.05, smooth=80)
    brim = [(math.cos(t) * .104, .475 + math.sin(t) * .098, .062 - .02 * math.sin(t)) for t in (i / 14 * TAU for i in range(15))]; m.add(tube(brim, .019, 6, 1), '#ffffff', tint=.02)
    for s in (-1, 1): m.add(tube([(s * .085, .345, 0), (s * .14, .28, .03), (s * .15, .245, .075)], [.045, .046, .05], 9, 2), '#dedede', top='#ffffff', low='#bcbcbc', tint=.04)
    return m
def figure():
    """Face, hands, boots and belt, the same for everyone."""
    m = Model('figure', dark=.45, reach=.12); S = '#f1c9a1'; m.add(ball(.088, 2), S, p=(0, .473, .025), s=(1, 1.02, .95), top='#f8d8b6', tint=.02)
    for s in (-1, 1):
        m.add(ball(.0125, 1), '#33231d', p=(s * .032, .487, .106), s=(1, 1.3, .6), tint=0); m.add(ball(.018, 1), '#ee9f86', p=(s * .05, .457, .093), s=(1, .7, .5), tint=0); m.add(ball(.028, 1), S, p=(s * .152, .238, .09), tint=.02); m.add(ball(.05, 1), '#5d3f2c', p=(s * .06, .02, .135), s=(.8, .55, 1.2), top='#7a5236')
    m.add(ball(.015, 1), '#eab48c', p=(0, .468, .113), tint=0); m.add(ring(.117, .011, 22, 5), '#6b4a33', p=(0, .262, 0)); m.add(box(.032, .028, .012, .004), '#eec069', p=(0, .262, .124), shine=.5); return m
def hoe():
    m = Model('hoe', dark=.3, reach=.1); m.add(tube([(.185, .01, .085), (.19, .3, .09), (.19, .55, .08)], .0115, 6, 1), '#8a6242'); m.add(tube([(.19, .545, .08), (.19, .565, .1), (.19, .545, .135)], .01, 6, 2), '#8d8b93', shine=.5); m.add(box(.1, .055, .012, .004), '#b9b6bd', p=(.19, .52, .14), r=(.35, 0, 0), shine=.6)
    m.add(lathe([(0, .0), (.16, .006), (.155, .018), (.085, .03), (.075, .07), (0, .08)], 18), '#e6c67c', p=(0, .3, -.15), r=(-1.35, 0, 0), top='#f2d998'); return m  # straw hat on the back
def staff():
    m = Model('staff', dark=.3, reach=.1); m.add(tube([(.185, .005, .09), (.19, .3, .092), (.187, .6, .085), (.2, .69, .085), (.235, .7, .085), (.25, .665, .085)], [.013, .012, .011, .011, .01, .008], 7, 2), '#7a5236')
    m.add(lathe([(.022, -.045), (.036, -.03), (.04, 0), (.032, .032), (0, .045)], 10), '#ffc46b', p=(.25, .605, .085), glow=1.8, tint=0); m.add(lathe([(.03, .03), (.034, .042), (0, .066)], 8), '#5d3f2c', p=(.25, .605, .085)); m.add(ring(.037, .005, 10, 4), '#5d3f2c', p=(.25, .57, .085)); return m
def book():
    m = Model('book', dark=.3, reach=.1); W = lambda u: .018 * math.sin(abs(u) * math.pi)  # open pages
    for s in (-1, 1):
        rows = [[(s * .088 * k / 5, .0 + W(k / 5) + .004, z) for k in range(6)] for z in (-.062, .062)]; page = skin([rows[0] + [(x, -.006, z) for x, y, z in rows[0][::-1]], rows[1] + [(x, -.006, z) for x, y, z in rows[1][::-1]]]); m.add(page, '#f6ead0', p=(0, .285, .165), r=(.5, 0, 0), glow=.15, tint=.02, smooth=40)
        for k in range(3): m.add(box(.052, .002, .006, 0), '#9a8468', p=(s * .045, .309 - .016 * k, .15 + .028 * k), r=(.5, 0, 0), tint=0)
    m.add(box(.19, .01, .134, .003), '#8a4a3c', p=(0, .277, .161), r=(.5, 0, 0))
    m.add(lathe([(0, -.1), (.025, -.08), (.055, -.02), (.06, .02), (.03, .03), (0, .03)], 14, 2), '#f3eee6', p=(0, .435, .08), r=(-.15, 0, 0), s=(1, 1, .6), tint=.06); return m  # white beard


BODY = [ground, scutes, ivy, belly, leg, neck, tail, head, jaw, lid, named('stepstone', stone, 1, 4, '#9a8f8a', '#a9c474', 9, (1, .9, 1), .0), robe, figure, hoe, staff, book]
