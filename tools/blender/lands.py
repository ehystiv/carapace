"""What stands on the land, region by region, from the ash plain (0) to the sea (8). Names in js/scene/world.js say where each one goes.

Models in shades of grey (tuft, pebble, crystals, shards) take their colour in the game.
"""
import math, random
import bmesh
import numpy as np
from mathutils import Vector, noise
import kit
from kit import Model, TAU, ball, blade, box, join, lathe, melt, petal, place, prism, q, ring, rock, skin, tube, warp

N3 = lambda x, y, z: noise.noise(Vector((x, y, z)))
low = lambda a, b, k=.8: lambda y: min(1, max(0, y - a) / b) * k
def named(name, f, *a, **k):
    def make(): return f(name, *a, **k)
    make.__name__ = name; return make


def rough(bm, amp, freq, seed=0):
    """Uneven surface: points move along their normals."""
    bm.normal_update()
    for v in bm.verts: v.co += v.normal * N3(v.co.x * freq + seed * 5.1, v.co.y * freq, v.co.z * freq) * amp
    return bm
def strata(colors, size, wave=.25, f=.5):
    """Layers of rock: bands of colour that follow the height."""
    return lambda p, n: colors[int((p[1] + N3(p[0] * f, 7, p[2] * f) * wave + 99) / size) % len(colors)]


# ---- rocks, used in many regions ---------------------------------------------
def stone(name, r, seed, color, top, cuts=12, s=(1.2, .8, 1), y=.25, low_=None, sides=0, moss=None):
    m = Model(name, dark=.7, reach=r); m.add(rock(r * 1.08, seed, 3, s=s), color, p=(0, r * y, 0), top=top, low=low_, tint=.1, seed=seed)
    for i in range(sides): a = i * 2.3 + seed; k = r * (.3 + .1 * (i % 2)); m.add(rock(k, seed + i + 9, 2 if kit.FULL else 1, 8), color, p=(math.cos(a) * r * 1.2, k * .35, math.sin(a) * r), s=(1.1, .8, 1), top=top, tint=.1, seed=seed + i)
    if moss: m.leaves((r * .1, r * .55, 0), r * .62, 150, r * .16, *moss, seed, squash=(1.3, .45, 1.05), under=False, sub=2, leaf=.15)
    return m


def tuft(name='tuft'):
    m = Model(name, dark=.5, reach=.3, ground=True); R = random.Random(3); n = q(11, 6); bl = []
    for i in range(n): a = i * 2.4; d = .13 * math.sqrt(i / n); h = R.uniform(.38, .78); bl.append(blade(h, .03, R.uniform(.08, .28), a + R.uniform(-.5, .5), (math.cos(a) * d, 0, math.sin(a) * d), steps=3))
    m.add(join(*bl), '#ffffff', low='#9a9a9a', leaf=low(0, .8), puff=(0, -.4, 0), tint=.14); return m
def pebble(name='pebble'): return Model(name, dark=.3, reach=.5).add(rock(1, 4, 1, s=(1.15, .7, 1)), '#e8e8e8', top='#ffffff', tint=.1)


# ---- 0, the ash plain ------------------------------------------------------------
def shrub(name='shrub'):
    m = Model(name, dark=.4, reach=.4); R = random.Random(5)
    def grow(p, d, l, r, k):
        e = [p[i] + d[i] * l for i in range(3)]; mid = [(p[i] + e[i]) / 2 + R.uniform(-.1, .1) * l for i in range(3)]; m.add(tube([p, mid, e], [r, r * .8, r * .55 if k else .004], 5 if k > 1 else 4, 2), '#564a58', low='#7a6a72' if k < 2 else None, span=(0, 1.6), tint=.1)
        if k:
            for i in range(3 if k > 1 else 2 if kit.FULL else 1): a = R.random() * TAU; s = .75; grow(e if i else mid, Vector((d[0] + math.cos(a) * s, d[1] * .8 + .15, d[2] + math.sin(a) * s)).normalized(), l * .62, r * .55, k - 1)
    for i in range(4): a = i * 1.57 + .4; grow((math.cos(a) * .08, -.05, math.sin(a) * .08), Vector((math.cos(a) * .55, .85, math.sin(a) * .55)).normalized(), .75, .055, 2)
    return m


def boat(name, color, dark_, seed):
    m = Model(name, dark=.75, reach=.9); n = 14 if kit.FULL else 7; W = lambda u: .66 * (1 - abs(u) ** 2.6) + .03; K = lambda u: .0 + .42 * abs(u) ** 3; T = lambda u: .85 + .35 * abs(u) ** 2.4; secs = []
    for i in range(n + 1):
        u = -1 + 2 * i / n; w, a, b = W(u), K(u), T(u); out = [(w * math.sin(t * TAU / 4) ** .7, a + (b - a) * (1 - math.cos(t * TAU / 4)) ** .9) for t in (0, .3, .55, .8, 1)]; ins = [(max(z - .06, 0), y + .05 * (1 - j / 4)) for j, (z, y) in enumerate(out)]
        secs.append([(u * 1.9, y, z) for z, y in out] + [(u * 1.9, y, z) for z, y in ins[::-1]] + [(u * 1.9, y, -z) for z, y in ins[1:]] + [(u * 1.9, y, -z) for z, y in out[::-1][:-1]])
    bands = lambda p, n: '#54443c' if abs((p[1] * 5.2) % 1 - .5) > .46 else dark_ if p[1] < .3 else None
    tilt = (.16, 0, .05); P = (0, -.12, 0); hull = skin(secs)
    m.add(hull, color, p=P, r=tilt, paint=bands if kit.FULL else None, top='#a98a68', tint=.13, smooth=40, seed=seed)
    for s in (-1, 1): m.add(tube([(u * 1.9, T(u) + .01, s * (W(u) - .02)) for u in (-1, -.8, -.5, 0, .5, .8, 1)], .045, 5, 2), '#6d5140', p=P, r=tilt)
    for x in (-.9, 0, .95): m.add(place(box(.26, .05, 1.2 * (1 - abs(x / 1.9) ** 2.6), .012), (x, .62, 0)), '#7d5d48', p=P, r=tilt, top='#a08062')
    m.add(tube([(.25, .1, 0), (.3, 1.4, .02), (.2, 2.9, 0)], [.075, .06, .035], 8, 2), '#6d5140', p=P, r=(.16, 0, -.12)); m.add(tube([(-.45, 2.2, 0), (.95, 2.45, 0)], .035, 6, 1), '#6d5140', p=P, r=(.16, 0, -.12))
    rag = []; c = 6 if kit.FULL else 3
    for k, f in ((.02, 1), (-.0, -1)):
        b = skin([[(-.4 + i / c * (1.2 - j * .28), 2.18 + i / c * .22 - j * (.34 + .16 * math.sin(i * 1.9 + seed)), k + .07 * math.sin(i * 1.3 + j)) for i in range(c + 1)] for j in range(4)], close=False, caps=False)
        for x in b.faces:
            x.normal_update()
            if x.normal.z * f < 0: x.normal_flip()
        rag.append(b)
    m.add(join(*rag), '#cbbfae', p=P, r=(.16, 0, -.12), low='#a4968a', tint=.1, leaf=0); m.add(ring(.16, .035, 14, 6), '#b9a587', p=(-.6, .74, .2), r=(.2, 0, .1)); return m


def bones(name='bones'):
    m = Model(name, dark=.6, reach=.3)
    for i in range(4): x = i * .13 - .2; h = .24 - abs(i - 1.4) * .04; m.add(tube([(x, 0, -.13), (x + .02, h * .8, -.12), (x + .03, h, 0), (x + .02, h * .8, .12), (x, 0, .13)], [.01, .018, .022, .018, .01], 5, 2), '#e6dcd4', low='#a89a98')
    m.add(tube([(-.3, .2, 0), (0, .25, 0), (.34, .12, 0)], [.02, .03, .018], 6, 2), '#e6dcd4'); m.add(warp(ball(.1, 2), .03, 8, 2), '#e6dcd4', p=(.43, .08, .02), s=(1.35, .85, .8), low='#a89a98', paint=lambda p, n: '#4a3f46' if abs(p[0] - .47) < .03 and abs(p[1] - .11) < .03 else None); return m


def lighthouse(name):
    m = Model(name, dark=.6, reach=4); m.add(rock(6.6, 3, 3, 14), '#5d5265', p=(0, -.6, 0), s=(1.1, .6, 1), top='#7a6c7c', tint=.1)
    for i in range(6): a = i * 1.05; m.add(rock(1.8 + i % 3 * .5, i, 2, 8), '#574c60', p=(math.cos(a) * 6.3, .2, math.sin(a) * 5.6), top='#7a6c7c', tint=.1)
    lean = (0, 0, .06); m.add(lathe([(2.5, 1), (2.0, 5), (1.6, 11), (1.35, 17), (1.3, 20)], 22, 2), '#75657a', r=lean, paint=lambda p, n: '#8d6a6c' if int(p[1] / 3.4) % 2 else None, tint=.14)
    m.add(lathe([(1.3, 19.6), (2.3, 20.2), (2.35, 20.5), (1.2, 20.55)], 18), '#574c60', r=lean, smooth=35)
    for i in range(10): a = i / 10 * TAU; i != 3 and m.add(tube([(math.cos(a) * 2.2, 20.4, math.sin(a) * 2.2), (math.cos(a) * 2.2, 21.5, math.sin(a) * 2.2)], .07, 4, 1), '#463c50', r=lean)
    m.add(ring(2.2, .08, 20, 4), '#463c50', p=(-1.28, 21.45, 0), r=lean); m.add(lathe([(1.0, 20.5), (1.05, 22.6), (0, 22.7)], 10), '#ffc46b', r=lean, glow=1.3, tint=.0); m.add(lathe([(1.35, 22.5), (1.1, 23.1), (.4, 23.9), (.1, 24.6), (0, 25.2)], 14, 2), '#574c60', r=lean)
    for y, a in ((6, 1.3), (11, 1.8), (16, 1.4)): m.add(box(.55, 1.1, .3, .08), '#3a3144', p=(math.cos(a) * (2.05 - y * .045) - y * .06, y, math.sin(a) * (2.05 - y * .045)), r=(0, TAU / 4 - a, 0))
    return m


# ---- 1, the copper dunes -----------------------------------------------------------
REDS = ['#b85f3c', '#d9824e', '#c56c43', '#e29a62', '#a9522f']
def hoodoo(name, prof, seed):
    """Column of worn slabs welded together: (radius, height of the middle, half thickness)."""
    m = Model(name, dark=.75, reach=.9); R = random.Random(seed); slabs_ = []
    for i, (r, y, h) in enumerate(prof): slabs_.append(place(rock(1, seed + i * 3, 3, rough=.08, s=(r, h * 1.15, r), edge=.05), (R.uniform(-.07, .07), y, R.uniform(-.07, .07)), (R.uniform(-.06, .06), i * 1.1, R.uniform(-.06, .06))))
    slabs_.append(tube([(0, -.2, 0), (0, prof[-1][1], 0)], [prof[0][0] * .7, prof[-1][0] * .6], 10, 1)); m.add(melt(join(*slabs_), .075, 1300), REDS[1], paint=strata(REDS, .3, .2, .7), tint=.08, smooth=44, seed=seed, top='#eba263')
    for i in range(5): a = i * 1.35 + seed; m.add(rock(.3 + .1 * (i % 3), i + seed, 1), '#b85f3c', p=(math.cos(a) * 1.25, .05, math.sin(a) * 1.2), top='#eba263')
    return m
def arch(name, R_, r, seed, top=1.15):
    m = Model(name, dark=.7, reach=r * 1.6); n = 9; at = lambda t: (math.cos(t) * R_, math.sin(t) * R_ * top, .12 * R_ * math.sin(t * 2)); T = [math.pi * (-.08 + 1.16 * i / (n - 1)) for i in range(n)]; U = [abs(i / (n - 1) * 2 - 1) for i in range(n)]
    parts = [place(rock(r * (1 + .75 * u ** 3), seed + i * 5, 3, rough=.14, s=(1, 1.1, 1.05), edge=.05), at(t), (i, t, 0)) for i, (t, u) in enumerate(zip(T, U))] + [tube([at(t) for t in T], [r * (.8 + .7 * u ** 3) for u in U], 9, 2)]
    m.add(melt(join(*parts), r * .13, 1600), REDS[1], paint=strata(REDS, r * .42, r * .3, .5 / r), tint=.08, smooth=44, top='#eba263')
    for i in range(6): s = -1 if i % 2 else 1; k = r * (.55 + .2 * (i % 3)); m.add(rock(k, i + seed, 2), '#b85f3c', p=(s * R_ * (.75 + .12 * i), k * .2, (i - 2.5) * r * .6), top='#eba263', tint=.1)
    return m
def cactus(name, arms, h, r, seed):
    m = Model(name, dark=.6, reach=.5, calm=True); G, GT = '#6a9a60', '#a3c47c'; rib = lambda a, y: 1 + .09 * math.cos(a * 10); m.add(lathe([(r * .8, -.1), (r, h * .2), (r * 1.08, h * .6), (r * .9, h * .88), (r * .5, h * .98), (0, h)], 20, 2, wave=rib), G, top=GT, low='#4f7f52', tint=.07, smooth=180)
    for a, y, l, up in arms:
        c, s = math.cos(a), math.sin(a); k = r * .58; m.add(tube([(c * r * .6, y, s * r * .6), (c * (r + l * .7), y + .02, s * (r + l * .7)), (c * (r + l), y + .25, s * (r + l)), (c * (r + l), y + up * .8, s * (r + l)), (c * (r + l), y + up, s * (r + l))], [k * .8, k, k, k * .95, k * .3], 11, 3), G, top=GT, tint=.07, smooth=180); flower_(m, c * (r + l), y + up, s * (r + l))
    flower_(m, r * .3, h * .97, r * .2)
    for i in range(3): m.add(rock(.1 + i * .03, i, 1, 6), '#b8623e', p=(math.cos(i * 2.2) * r * 1.8, .03, math.sin(i * 2.2) * r * 1.8), top='#eba263')
    return m
def flower_(m, x, y, z, c='#ff9db0', r=.13, n=6, leaf=0, heart='#ffe08a', glow=.3):
    bl = [place(petal(r * 1.15, r * .8, .4), (x, y, z), (0, -a, 0)) for a in (i / n * TAU for i in range(n))]; m.add(join(*bl), c, glow=glow, leaf=leaf, tint=.06); m.add(ball(r * .3, 1 if kit.FULL else 0), heart, p=(x, y + r * .15, z), glow=.5, leaf=leaf)


# ---- 2, the petrified wood --------------------------------------------------------------
def deadtree(name, h, r, seed, n=6, tris=1100, caps=0, color='#b9bdb0', size=None):
    m = Model(name, dark=.6, reach=h * .13); R = random.Random(seed); bend = [(R.uniform(-.06, .06) * h, R.uniform(-.06, .06) * h) for _ in range(5)]; bend[0] = (0, 0)
    at = lambda t: [np.interp(t, [0, .25, .5, .75, 1], [b[k] for b in bend]) for k in (0, 1)]; limbs = [tube([(at(t)[0], h * t - .1 * (t == 0) * h * .2, at(t)[1]) for t in (0, .25, .5, .75, 1)], [r * 1.25, r * .78, r * .62, r * .42, r * .12], 10)]
    for i in range(5): a = i * 1.26 + seed; c, s = math.cos(a), math.sin(a); limbs.append(tube([(c * r * .5, h * .11, s * r * .5), (c * r * 1.1, h * .03, s * r * 1.1), (c * r * 2., -h * .015, s * r * 2)], [r * .5, r * .42, r * .1], 6))
    for i in range(n):
        t = .42 + .5 * i / n; a = i * 2.4 + seed; l = h * R.uniform(.2, .32) * (1.15 - t * .5); x, z = at(t); c, s = math.cos(a), math.sin(a); k = r * (.5 - .3 * t); e = (x + c * l, h * t + l * .75, z + s * l); mid = (x + c * l * .55, h * t + l * .22, z + s * l * .55)
        limbs.append(tube([(x, h * t - .1, z), mid, e], [k, k * .75, k * .18], 7))
        for j in (-1, 1): b = a + j * .8; limbs.append(tube([mid, (mid[0] + math.cos(b) * l * .35, mid[1] + l * .3, mid[2] + math.sin(b) * l * .35)], [k * .55, k * .16], 5, 1))
    bark = lambda p, n: '#8e9388' if N3(p[0] * 5 / r * .4, p[1] * .9 / r * .4, p[2] * 5 / r * .4) > .14 else None
    m.add(melt(join(*limbs), size or r * .22, tris), color, low='#9a9f93', top='#d3d6c9', paint=bark if kit.FULL else None, smooth=180, tint=.1, seed=seed)
    for i in range(caps): a = .6 + i * .5; y = h * (.1 + i * .075); x, z = at(y / h); k = r * (.7 - .05 * i); m.add(lathe([(0, -.03), (k * .9, -.02), (k, .02), (k * .7, .1), (0, .13)], 12), '#74e0c8', p=(x + math.cos(a) * r * .8, y, z + math.sin(a) * r * .8), glow=.8, top='#b8fff0', tint=.03)
    return m
def log(name='log'):
    m = Model(name, dark=.7, reach=.8); rings = lambda p, n: ('#e0d8b2' if int(math.hypot(p[1] - .42, p[2]) * 17) % 2 else '#b9ae86') if abs(n[0]) > .8 and abs(p[0]) > 2.3 else '#8e9388' if N3(p[0], p[1] * 6, p[2] * 6) > .14 else None
    def end(x): return [[(x, .42 + math.sin(a) * k, math.cos(a) * k) for a in (i / q(18) * TAU for i in range(q(18)))] for k in (.05, .16, .27, .37)]
    body = [[(x, .42 + math.sin(a) * k * (1 + .06 * math.sin(a * 3 + x)), math.cos(a) * k * (1 + .06 * math.sin(a * 3 + x))) for a in (i / q(18) * TAU for i in range(q(18)))] for x, k in ((-2.5, .43), (-1.5, .45), (-.5, .44), (.6, .48), (1.6, .5), (2.5, .56))]
    m.add(skin([*end(-2.5), *body, *[[(2.5, y if k < 3 else y, z) for _, y, z in e] for k, e in enumerate(end(2.5)[::-1])]]), '#a9ae9f', paint=rings, top='#cdd1c2', smooth=45, tint=.08); m.add(tube([(.3, .7, .1), (.45, 1.2, .3), (.4, 1.5, .5)], [.17, .1, .05], 7), '#a9ae9f')
    for x, k in ((-1.3, .2), (-1.0, .14), (1.5, .17)): m.add(lathe([(0, 0), (k * .9, 0), (k, .03), (k * .6, .1), (0, .12)], 11), '#74e0c8', p=(x, .55, .42), glow=.8, top='#b8fff0')
    m.leaves((-.4, .8, 0), .34, 90, .1, '#6d8a72', '#a4c07a', 3, squash=(1.8, .35, .9), under=False, leaf=0); return m
def glowcaps(name='glowcaps'):
    m = Model(name, dark=.5, reach=.25)
    for i, (x, z, h, r) in enumerate(((0, 0, .32, .12), (-.2, .13, .22, .09), (.18, .12, .17, .075), (.08, -.17, .12, .06))): m.add(tube([(x, 0, z), (x + .015, h * .5, z), (x, h, z)], [.03, .018, .016], 6, 2), '#dfe5d2'); m.add(lathe([(r * .2, -.01), (r * .95, -.03), (r, .0), (r * .7, r * .55), (0, r * .85)], 12, 2), '#74e0c8', p=(x, h, z), glow=1.1, top='#b8fff0', tint=.02)
    return m


# ---- 3, the mirror marsh -----------------------------------------------------------------
def reeds(name, n, seed):
    m = Model(name, dark=.45, reach=.5); R = random.Random(seed); stems, heads, bl = [], [], []; sw = low(0, 3, .7)
    for i in range(n):
        a = i * 2.4; d = .62 * math.sqrt(i / n); x, z, h = math.cos(a) * d, math.sin(a) * d, R.uniform(1.3, 2.9); t = R.uniform(-.16, .16); top = (x + t, h, z + t * .6)
        stems.append(tube([(x, -.3, z), (x + t * .3, h * .5, z), top, (x + t * 1.1, h + .42, z + t * .66)], [.03, .024, .018, .006], 4, 1)); heads.append(place(lathe([(0, -.24), (.06, -.2), (.078, -.1), (.078, .1), (.06, .19), (0, .22)], 8), top, (0, 0, -t * .4)))
        for k in range(3 if kit.FULL else 1): bl.append(blade(R.uniform(1.0, 2.0), .045, R.uniform(.25, .8), R.random() * 6.3, (x, -.1, z), steps=4))
    m.add(join(*stems), '#8aa655', low='#5f7d40', leaf=sw); m.add(join(*heads), '#7a4d33', top='#96664a', leaf=sw, tint=.1); m.add(join(*bl), '#8fb058', low='#5d8045', leaf=sw, puff=(0, -1, 0), tint=.12); return m
def lily(name, flower):
    m = Model(name, ground=False, dark=.3, reach=.3, calm=True); R = random.Random(4)
    for i, (x, z, r) in enumerate(((0, 0, .6), (.8, .35, .42), (-.35, .78, .34))):
        n = q(20, 9); cut = i * 2 + .5; pts = [(x + math.cos(cut + .22 + k / n * (TAU - .44)) * r, 0, z + math.sin(cut + .22 + k / n * (TAU - .44)) * r) for k in range(n + 1)]; c = (x + math.cos(cut) * r * .12, 0, z + math.sin(cut) * r * .12)
        up = lambda p, y: (p[0], y, p[2]); mid = [(c[0] + (p[0] - c[0]) * .8, .02, c[2] + (p[2] - c[2]) * .8) for p in pts]; b = skin([[up(p, -.03) for p in [c, *pts]], [up(p, .045) for p in [c, *pts]], [c, *mid], [(c[0], .018, c[2])]]); m.add(b, '#6fa35a', top='#8fc06a', tint=.1, seed=i, smooth=60, paint=lambda p, n, c=c: '#a9d184' if (math.atan2(p[2] - c[2], p[0] - c[0]) * 3.2) % 1 < .16 and n[1] > .5 else None)
    if flower:
        for k, (n, r, t, c) in enumerate(((8, .24, .35, '#ffc2dd'), (7, .19, .8, '#ffd7ea'), (5, .12, 1.15, '#fff0f7'))): m.add(join(*[place(ball(1, 1), (.1 + math.cos(a) * r * .7 * math.cos(t), .07 + r * .75 * math.sin(t), math.sin(a) * r * .7 * math.cos(t)), (0, -a, t), (r * .62, r * .1, r * .3)) for a in (i / n * TAU + k * .4 for i in range(n))]), c, glow=.3, tint=.04)
        m.add(ball(.05, 1), '#ffd76a', p=(.1, .13, 0), glow=.5)
    return m
def willow(name='willow'):
    m = Model(name, dark=.55, reach=1.2); R = random.Random(8); limbs = [tube([(0, -.15, 0), (.1, 1, 0), (-.08, 2.2, .05), (0, 3.6, 0)], [.5, .32, .27, .14], 10)]
    for i in range(5): a = i * 1.26 + .3; c, s = math.cos(a), math.sin(a); limbs += [tube([(c * .2, .4, s * .2), (c * .5, .1, s * .5), (c * .85, -.06, s * .85)], [.2, .17, .05], 6), tube([(0, 2.1 + i * .15, 0), (c * .55, 2.8 + i * .1, s * .55), (c * 1.2, 3.5, s * 1.2)], [.17, .12, .04], 6)]
    m.add(melt(join(*limbs), .085, 700), '#6a5644', top='#8a7a5a', smooth=180, tint=.14, leaf=0)
    for i, (x, y, z, r) in enumerate(((0, 4.25, 0, 1.35), (1.15, 3.85, .3, .9), (-1.1, 3.9, .35, .95), (.2, 3.85, -1.1, .9), (-.1, 3.75, 1.1, .85))): m.leaves((x, y, z), r, int(130 * r), .42, '#7aa85e', '#c3da7c', i, core='#5f8c54', squash=(1.1, .72, 1.1), sub=2 if i == 0 else 1)
    bl = []
    for i in range(q(44, 20)): a = i * 2.4; d = 1.35 + .65 * (i * .618 % 1); l = R.uniform(1.3, 2.7); bl.append(place(blade(l, .085, .12, 0, steps=4), (math.cos(a) * d, 3.75 - .25 * (d - 1.3), math.sin(a) * d), (math.pi, a, 0)))
    m.add(join(*bl), '#8fb565', low='#b5cf78', puff=(0, 2.5, 0), tint=.14); return m
def waterflower(name='waterflower'):
    m = Model(name, dark=.4, reach=.3); sw = low(0, .6)
    for i, (x, z, h) in enumerate(((0, 0, .42), (.16, .1, .3), (-.13, .1, .24))): m.add(tube([(x, 0, z), (x + .02, h * .6, z), (x, h, z)], .012, 4, 2), '#6f9a44', leaf=sw); flower_(m, x, h, z, '#ffd7ea' if i else '#ffc2dd', .1 - .015 * i, 6, sw)
    m.add(join(*[blade(.3, .022, .14, i * 1.3, (0, 0, 0), steps=2) for i in range(6)]), '#86ab52', low='#5d8045', leaf=sw, puff=(0, -.3, 0)); return m
def umbrellas(name):
    m = Model(name, dark=.5, reach=3)
    for i in range(3):
        x, z, h, r = i * 9 - 9, i * 2, 6 + i * 4, 6 - i; m.add(tube([(x, -2, z), (x + .5, h * .5, z), (x, h + .6, z)], [1.3, .7, .8], 12, 3), '#d9cdb0', low='#a89c80', tint=.08, leaf=0)
        for k in range(6): a = k * 1.05; m.add(tube([(x, h * .72, z), (x + math.cos(a) * r * .4, h * .9, z + math.sin(a) * r * .4), (x + math.cos(a) * r * .8, h + .5, z + math.sin(a) * r * .8)], [.4, .26, .1], 5, 2), '#c9bd9f', leaf=0)
        m.leaves((x, h + .6, z), r * 1.15, 190, 1.35, ('#7c9f5e', '#98b76a')[i % 2], '#c3d684', i, core='#67894f', squash=(1.1, .32, 1.1), leaf=0)
        m.add(join(*[place(blade(2 + k % 3, .1, .2, 0, steps=3), (x + math.cos(k * 2.4) * r * .95, h + .2, z + math.sin(k * 2.4) * r * .95), (math.pi, 0, 0)) for k in range(q(16))]), '#8fb065', puff=(x, h - 3, z), leaf=0)
    return m


# ---- 4, the buried city ----------------------------------------------------------------------
def tower(name, w, h, top, seed):
    m = Model(name, dark=.7, reach=.9); R = random.Random(seed); wall = '#b09278'; B = lambda *a, **k: m.add(*a, **k)
    bricks = lambda p, n: '#9b7e66' if N3(p[0] * 2, p[1] * 1.1, p[2] * 2) > .2 else None
    n = 9 if kit.FULL else 1; a = w / 2; rows = [[(x * (1 - .05 * i / n), -1 + (h) * i / n, z * (1 - .05 * i / n)) for x, z in ((a, a * .86), (a * .86, a), (0, a), (-a * .86, a), (-a, a * .86), (-a, 0), (-a, -a * .86), (-a * .86, -a), (0, -a), (a * .86, -a), (a, -a * .86), (a, 0))] for i in range(n + 1)]
    m.add(skin(rows), wall, low='#94785f', span=(-1, h * .6), paint=bricks if kit.FULL else None, tint=.08, smooth=50, seed=seed)
    for y, k in ((h - 1, 1.16), (h * .45, 1.07)): m.add(box(w * k * .97, .16, w * k * .97, .05), '#8b6f5b', p=(0, y, 0), top='#c8a98a'); m.add(box(w * k * .9, .14, w * k * .9, .04), '#9b7e66', p=(0, y - .14, 0))
    for f in range(int((h - 1.4) / .95)):
        for side in range(4):
            for s in (-.24, .24):
                if R.random() < .3: continue
                y = .55 + f * .95
                if abs(y - h * .45) < .35: continue
                lit = R.random() < .5; t = side * TAU / 4; d = a * (1 - .05 * (y + 1) / h); at = lambda u, v, o: place(v, (u * math.cos(t) + (d + o) * math.sin(t), y, -u * math.sin(t) + (d + o) * math.cos(t)), (0, t, 0))
                arch_ = [(-.11, -.2), (.11, -.2), (.11, .1), (.06, .2), (-.06, .2), (-.11, .1)]; m.add(at(s * w, prism(arch_, .05, 0), 0), '#ffc25e' if lit else '#4a3944', glow=1.3 if lit else 0, tint=0)
                if kit.FULL: m.add(at(s * w, place(box(.34, .05, .12, 0), (0, -.23, .0)), 0), '#c8a98a')
    if top == 'dome':
        m.add(lathe([(w * .56, 0), (w * .56, w * .12), (w * .6, w * .16), (w * .6, w * .3), (w * .5, w * .55), (w * .3, w * .76), (w * .07, w * .86), (0, w * .88)], 24, 2, wave=lambda a, y: 1 + .015 * math.cos(a * 12)), '#5f8f96', p=(0, h - .95, 0), top='#8fbcc0', low='#4a737c', smooth=60); m.add(lathe([(.1, 0), (.05, .12), (.11, .25), (.04, .4), (.03, .7), (0, 1)], 8), '#eec069', p=(0, h - 1 + w * .88, 0), shine=.7)
    if top == 'roof':
        k = w * .62; n = 4 if kit.FULL else 1
        for i in range(n): u, v = i / n, (i + 1) / n; f = lambda t: k * (1 - t) ** 1.15 + .02; m.add(skin([[(x * r, y, z * r) for x, z in ((1, 1), (-1, 1), (-1, -1), (1, -1))] for r, y in ((f(u) + .04, h - .9 + u * w * 1.3 - .03), (f(u) + .03, h - .9 + u * w * 1.3 + .05), (f(v), h - .9 + v * w * 1.3))]), ('#a55a48', '#b5665a')[i % 2], low='#8a4a3c', smooth=25)
        m.add(ball(.09, 1), '#eec069', p=(0, h - .85 + w * 1.3, 0), shine=.7)
    if top == 'broken':
        for i in range(9): x = R.uniform(-.42, .42) * w; z = R.choice((-.4, .4)) * w; (x, z) = (x, z) if i % 2 else (z, x); m.add(box(w * .26, R.uniform(.3, 1.1), w * .2, .04), wall, p=(x, h - .75, z), r=(R.uniform(-.06, .06), 0, R.uniform(-.08, .08)), top='#c8a98a', seed=i)
    for i in range(6): a_ = i * 1.05 + seed; m.add(rock(.3 + .12 * (i % 3), i + seed, 1, 8), '#9b7e66', p=(math.cos(a_) * w * .8, .0, math.sin(a_) * w * .8), top='#c8a98a', tint=.1)
    return m
def gate(name='gate'):
    m = Model(name, dark=.7, reach=.8)
    for s in (-1, 1): H = 3.7; m.add(lathe([(.36, .1), (.34, .3), (.31, 1.8), (.28, H - .35), (.28, H - .25)], 24, 2, wave=lambda a, y: 1 + .035 * math.cos(a * 12)), '#cbb08c', p=(s * 1.3, -.3, 0), low='#a88a6a', smooth=60); m.add(box(.9, .3, .9, .05), '#bfa27e', p=(s * 1.3, -.1, 0), top='#dcc4a0'); m.add(ring(.34, .06, 20, 6), '#cbb08c', p=(s * 1.3, .1, 0)); m.add(ring(.3, .05, 20, 6), '#cbb08c', p=(s * 1.3, H - .62, 0)); m.add(box(.8, .2, .8, .05), '#bfa27e', p=(s * 1.3, H - .46, 0), top='#dcc4a0')
    m.add(box(3.7, .5, .8, .06, 2), '#bfa27e', p=(0, 3.58, 0), r=(0, 0, .05), top='#dcc4a0', tint=.1); m.add(box(3.9, .14, .95, .04), '#cbb08c', p=(0, 3.9, 0), r=(0, 0, .05), top='#e4cfae')
    for i in range(7): m.add(ring(.12, .03, 12, 5), '#a88a6a', p=(-1.5 + i * .5, 3.58 + (-1.5 + i * .5) * .05, .41), r=(TAU / 4, 0, 0))
    m.leaves((1.1, 3.75, .3), .4, 70, .16, '#7f9455', '#b5b868', 2, squash=(1.4, .8, .7), leaf=0)
    return m
def rubble(name='rubble'):
    m = Model(name, dark=.75, reach=.7); m.add(rough(box(1.1, .8, 1.5, .08, 2), .05, 2), '#a88a70', p=(0, .2, 0), r=(.3, .4, .2), top='#c8a98a', tint=.1); m.add(lathe([(.3, -.7), (.28, 0), (.3, .7)], 20, 2, wave=lambda a, y: 1 + .04 * math.cos(a * 10)), '#cbb08c', p=(1.05, .22, .3), r=(TAU / 4, 0, .5), top='#e0c8a4', smooth=55)
    for i in range(7): a = i * 1.4; m.add(rock(.16 + .07 * (i % 3), i, 1, 7), '#8b6f5b', p=(math.cos(a) * 1.05, .05, math.sin(a) * 1.0), top='#b39271')
    return m
def lantern(name='lantern'):
    m = Model(name, dark=.6, reach=.4); I = '#4a3f46'; m.add(lathe([(.16, 0), (.15, .06), (.07, .12), (.05, .3), (.045, 1.45), (.08, 1.5), (.14, 1.56), (0, 1.57)], 10), I, smooth=40); m.add(lathe([(.1, 1.57), (.125, 1.86), (0, 1.87)], 6), '#ffc25e', glow=1.5, tint=0, smooth=20)
    for i in range(6): a = i / 6 * TAU; m.add(tube([(math.cos(a) * .105, 1.56, math.sin(a) * .105), (math.cos(a) * .135, 1.88, math.sin(a) * .135)], .012, 4, 1), I)
    m.add(lathe([(.2, 1.86), (.19, 1.9), (.09, 2.02), (.03, 2.06), (.035, 2.1), (0, 2.16)], 6), I, top='#6b5c64', smooth=20); return m
def slabs(name='slabs'):
    m = Model(name, dark=.7, reach=.4)
    for i, (x, z, a, w) in enumerate(((0, 0, .1, .62), (.62, .18, .5, .46), (-.1, .56, -.3, .4), (.5, -.42, 1.1, .36))): m.add(rough(box(w, .1, w * .78, .03), .02, 4, i), ('#c9ab86', '#b39271')[i % 2], p=(x, .03, z), r=(.04 * (i - 1), a, .05), top='#dcc4a0', tint=.12, seed=i)
    return m
def observatory(name):
    m = Model(name, dark=.6, reach=4); m.add(lathe([(5.8, -2), (5.3, 3), (4.7, 10), (4.3, 18), (4.2, 22)], 30, 2, wave=lambda a, y: 1 + .02 * math.cos(a * 15)), '#94736a', low='#7d5f58', tint=.1)
    for r, y in ((5.1, 7), (4.7, 14), (4.9, 22.6)): m.add(lathe([(r - .8, y - .4), (r, y - .2), (r + .1, y + .2), (r - .7, y + .4)], 30), '#b08f7c', smooth=40)
    m.add(lathe([(4.3, 22.6), (4.5, 24), (4.5, 25.4), (3.9, 27.4), (2.5, 29.2), (.7, 30.1), (0, 30.2)], 32, 2, wave=lambda a, y: 1 + .02 * math.cos(a * 16)), '#4f7f8a', top='#86b4ba', low='#3f6670'); m.add(lathe([(.6, 30), (.3, 30.8), (.6, 31.5), (.2, 32.4), (.1, 34.5), (0, 36)], 10), '#eec069', shine=.7)
    for i in range(42): a = i * 2.4; y = 2.5 + i * .47; r = np.interp(y, [-2, 3, 10, 18, 22], [5.8, 5.3, 4.7, 4.3, 4.2]); m.add(prism([(-.32, -.6), (.32, -.6), (.32, .3), (.16, .62), (-.16, .62), (-.32, .3)], .4, 0), '#ffc25e' if i % 4 else '#4a3944', p=(math.cos(a) * r, y, math.sin(a) * r), r=(0, TAU / 4 - a, 0), glow=1.3 if i % 4 else 0, tint=0)
    return m


# ---- 5, the snow pass ---------------------------------------------------------------------------
def fir(name, n, h, r, seed):
    m = Model(name, dark=.6, reach=.7, calm=False); R = random.Random(seed); m.add(tube([(0, -.15, 0), (0, h * .3, 0)], [.17, .12], 8, 1), '#5a4338', leaf=0)
    for k in range(n):
        t = k / n; y = h * (.17 + .68 * t); w = r * (1 - t) ** .9 + .16; d = h * .3 * (1 - .25 * t); ph = R.random() * 6; pts = 9 if k < n - 2 else 6
        zig = lambda a, ph=ph, pts=pts: abs(((a + ph) * pts / TAU) % 1 * 2 - 1); wave = lambda a, yy, y=y, d=d: 1 + .26 * (zig(a) - .6) * min(1, max(0, 1 - (yy - y) / d * 1.5))
        b = lathe([(w * .35, y + d * .12), (w, y - d * .1), (w * .86, y + d * .04), (w * .6, y + d * .33), (w * .3, y + d * .7), (0, y + d * 1.12)], pts * 2 if kit.FULL else pts * 4, 1, wave=wave)
        snow = lambda p, n, y=y, d=d, w=w: '#f7fbff' if n[1] > .2 and math.hypot(p[0], p[2]) < w * (.8 - .12 * math.sin(p[0] * 9) * math.cos(p[2] * 8)) else None
        m.add(b, ('#4b827b', '#437470')[k % 2], low='#315b57', paint=snow, smooth=62, tint=.08, seed=k, leaf=0)
    m.add(warp(ball(.55, 2), .12, 2, seed), '#f4f8fd', p=(0, -.05, 0), s=(1.5, .35, 1.4)); return m
def snowman(name='snowman'):
    m = Model(name, dark=.6, reach=.6); W = '#f7fbff'
    for r, y, i in ((.72, .5, 1), (.5, 1.4, 2), (.36, 2.08, 3)): m.add(warp(ball(r, 3 if r > .6 else 2), .04, 2.5, i), W, p=(0, y, 0), s=(1, .93, 1), low='#d5e2f0', tint=.02)
    m.add(lathe([(.07, 0), (.045, .2), (0, .46)], 9, 1), '#f08a4b', p=(0, 2.08, .33), r=(TAU / 4, 0, 0), tint=.1)
    for x in (-.13, .13): m.add(ball(.045, 1), '#2b2530', p=(x, 2.2, .32))
    for i in range(5): a = -.9 + i * .45; m.add(ball(.026, 0), '#2b2530', p=(math.sin(a) * .18, 1.98 - math.cos(a) * .06 + .02, .32 + .02 * math.cos(a)))
    for i in range(3): m.add(ball(.05, 1), '#2b2530', p=(0, 1.6 - i * .2, .46 + i * .02))
    m.add(ring(.35, .09, 22, 8), '#c9524a', p=(0, 1.83, 0)); m.add(box(.17, .6, .07, .03), '#c9524a', p=(.2, 1.55, .47), r=(-.1, 0, .12)); m.add(box(.175, .08, .075, .02), '#f1e3c4', p=(.225, 1.35, .495), r=(-.1, 0, .12))
    for s in (-1, 1): m.add(tube([(s * .42, 1.5, 0), (s * .8, 1.75, .08), (s * 1.1, 2.1, .1)], [.04, .03, .018], 6), '#5a4338'); m.add(tube([(s * .85, 1.8, .08), (s * 1.15, 1.85, .2)], [.022, .01], 5, 1), '#5a4338')
    m.add(lathe([(.42, 0), (.42, .035), (.25, .05), (.25, .4), (.22, .42), (0, .42)], 20), '#3a3440', p=(.03, 2.36, 0), r=(-.08, 0, -.1), smooth=40); m.add(lathe([(.255, .05), (.26, .13)], 20), '#c9524a', p=(.03, 2.36, 0), r=(-.08, 0, -.1)); return m
def snowmound(name='snowmound'): return Model(name, dark=.4, reach=.4).add(warp(ball(.3, 2), .09, 3.5, 3), '#f4f8fd', p=(0, .04, 0), s=(1.7, .6, 1.3), low='#cfdded', tint=.02).add(ball(.15, 1), '#f4f8fd', p=(.42, .03, .2), s=(1.3, .6, 1))
def twig(name='twig'):
    m = Model(name, dark=.4, reach=.3); R = random.Random(2)
    for i in range(5): a = i * 1.3; x, z = math.cos(a) * .22, math.sin(a) * .22; h = R.uniform(.35, .6); m.add(tube([(x * .2, -.03, z * .2), (x * .7, h * .6, z * .7), (x * 1.4, h, z * 1.4)], [.025, .017, .006], 5, 2), '#6f5a58', top='#ffffff'); m.add(ball(.035, 1), '#d8584f', p=(x * 1.4, h, z * 1.4)) if i % 2 else None
    m.add(warp(ball(.2, 1), .05, 4, 1), '#f4f8fd', p=(0, 0, 0), s=(1.4, .35, 1.2)); return m
def mountain(name):
    m = Model(name, dark=.3, reach=6); n, k = (64, 22) if kit.FULL else (28, 9); rows = []
    for j in range(k):
        t = j / k; row = []
        for i in range(n): a = i / n * TAU; c, s = math.cos(a), math.sin(a); r = 20 * (1 - t) ** 1.25 + 1.2 * (1 - t); rid = 1 - abs(N3(c * 1.7, t * 1.1, s * 1.7 + 3)) * 2; r *= .74 + .42 * rid; row.append((c * r, -3 + 36 * t + 3.2 * N3(c * 2.4, t * 3, s * 2.4) * (1 - t * .5), s * r))
        rows.append(row)
    snow = lambda p, n: '#ffffff' if p[1] + N3(p[0] * .25, 0, p[2] * .25) * 9 + n[1] * 9 > 17 else '#8fa0bb' if N3(p[0] * .3, p[1] * .3, p[2] * .3) > .1 else None
    return m.add(skin([*rows, [(0, 34, 0)]], caps=False), '#7f90ad', paint=snow, smooth=32, tint=.05)


# ---- 6, the glass fields ------------------------------------------------------------------------------
def crystals(name, list_, seed, scale=1, glow=.42):
    """Hard edges on purpose: these are cut stones."""
    m = Model(name, dark=.35, reach=.8 * scale, calm=True); R = random.Random(seed)
    for i, (x, z, h, r, tx, tz) in enumerate(list_):
        sides = 6; e = h * R.uniform(.72, .82); ph = R.random(); k = [R.uniform(.85, 1.15) for _ in range(sides)]; oct_ = lambda f, y, lift=0: [(math.cos(a) * r * f * k[j], y + (lift * (j % 3 - 1)), math.sin(a) * r * f * k[j]) for j, a in enumerate(j / sides * TAU + ph for j in range(sides))]
        b = skin([oct_(.62, -.25 * scale), oct_(.95, h * .3), oct_(1.05, e, h * .035), [(r * R.uniform(-.25, .25), h, r * R.uniform(-.25, .25))]])
        if kit.FULL: bmesh.ops.bevel(b, geom=[x for x in b.edges if x.calc_face_angle(0) > .5], offset=r * .07, segments=1, profile=.5, affect='EDGES')
        m.add(b, '#dddddd', p=(x, 0, z), r=(tx, 0, tz), low='#8c8c8c', span=(-.2 * scale, h * .9), top='#ffffff', smooth=8, tint=.16, seed=i + seed, glow=glow)
    return m
def shardlist(n, seed, h0, h1, r0, spread):
    R = random.Random(seed); out = [(0, 0, h1, r0 * 1.25, .04, -.05)]
    for i in range(1, n): a = i * 2.4 + seed; d = spread * (.45 + .55 * i / n); l = .2 + .5 * i / n; out.append((math.cos(a) * d, math.sin(a) * d, R.uniform(h0, h1 * .75), r0 * R.uniform(.5, .95), math.sin(a) * l, -math.cos(a) * l))
    return out


# ---- 7, the salt flats -----------------------------------------------------------------------------------
def salt(name, heaps, seed):
    m = Model(name, dark=.45, reach=.7); R = random.Random(seed)
    for i, (x, z, r, h) in enumerate(heaps): m.add(rough(lathe([(r * 1.15, -.05), (r, .06 * h), (r * .72, .36 * h), (r * .4, .7 * h), (r * .12, .97 * h), (0, h)], 22, 2), .06, 2.4, seed + i), '#fff8f2', p=(x, 0, z), low='#ecd6d6', tint=.03, seed=i)
    for i in range(7): a = i * .95 + seed; m.add(rock(.1 + .05 * (i % 3), i, 1, 9), '#ffffff', p=(math.cos(a) * heaps[0][2] * 1.25, .04, math.sin(a) * heaps[0][2] * 1.25), glow=.1, smooth=15)
    return m
def flagpole(name='flagpole'):
    m = Model(name, dark=.4, reach=.5); m.add(tube([(0, -.15, 0), (.02, 1.2, 0), (-.02, 2.5, 0)], [.06, .05, .035], 8, 2), '#8b6f5b'); m.add(ball(.07, 2), '#eec069', p=(-.02, 2.54, 0), shine=.6); fl = []
    c = 10 if kit.FULL else 4
    for k, f in ((.012, 1), (-.012, -1)):
        b = skin([[(i / c * 1.05, (1.72 if j == 0 else 2.34 if j == 2 else 2.03) + (0 if i < c or j != 1 else 0) - .06 * (i / c) ** 2, k + .09 * math.sin(i / c * 7) * i / c) if not (i == c and j == 1) else (.82, 1.98, k + .05) for i in range(c + 1)] for j in range(3)], close=False, caps=False)
        for x in b.faces:
            x.normal_update()
            if x.normal.z * f < 0: x.normal_flip()
        fl.append(b)
    m.add(join(*fl), '#e8796b', low='#d2625a', paint=lambda p, n: '#fff0e4' if abs(p[1] - 2.03 + .05 * p[0]) < .05 else None); 
    for i in range(5): a = i * 1.3; m.add(rock(.16, i, 1), '#fff8f2', p=(math.cos(a) * .17, .03, math.sin(a) * .17), low='#ecd6d6')
    return m
def saltcell(name='saltcell'):
    m = Model(name, ground=True, dark=.3, reach=.2); P = [(math.cos(i / 6 * TAU) * .68 * (1 + .1 * math.sin(i * 5)), math.sin(i / 6 * TAU) * .68 * (1 + .1 * math.cos(i * 3))) for i in range(6)]
    for i in range(6): (a, b), (c, d) = P[i], P[(i + 1) % 6]; m.add(rough(tube([(a, .0, b), ((a + c) / 2 * 1.03, .015, (b + d) / 2 * 1.03), (c, .0, d)], [.055, .04, .055], 6, 3), .03, 9, i), '#ffffff', low='#f0dcdc', tint=.02)
    return m
def ribs(name):
    m = Model(name, dark=.55, reach=1.6); B, L = '#fff6ec', '#d8c3bb'
    for i in range(9): r = 3.7 - abs(i - 4) * .38; x = i * 2.3 - 9.2; m.add(tube([(x + .5, r * 1.02, 0)] + [(x + .5 * math.cos(t) - .9 * (1 - math.cos(t)), r * math.cos(t) + .2, s * r * .95 * math.sin(t)) for s in (1,) for t in (.45, .95, 1.5, 2.0)], [.38, .33, .32, .28, .2], 7, 2), B, low=L, span=(-1, 3)); m.add(tube([(x + .5, r * 1.02, 0)] + [(x + .5 * math.cos(t) - .9 * (1 - math.cos(t)), r * math.cos(t) + .2, -r * .95 * math.sin(t)) for t in (.45, .95, 1.5, 2.0)], [.38, .33, .32, .28, .2], 7, 2), B, low=L, span=(-1, 3)); m.add(warp(ball(.62, 1), .15, 2, i), B, p=(x + .5, r * 1.02 + .1, 0), s=(1.2, .9, .9), low=L)
    m.add(tube([(10, 3, 0), (12.5, 2.6, 0), (15.5, 1.4, 0), (18.5, .1, 0)], [1.2, 1.9, 1.3, .25], 14, 3), B, low=L, s=(1, 1, 1)); m.add(tube([(11, .9, 1.3), (14.5, -.1, 1.5), (18, -.3, .3)], [.4, .36, .15], 8), B, low=L); m.add(tube([(11, .9, -1.3), (14.5, -.1, -1.5), (18, -.3, -.3)], [.4, .36, .15], 8), B, low=L)
    for s in (-1, 1): m.add(ball(.5, 2), '#8d7a80', p=(12.6, 2.9, s * 1.5), s=(1, .8, .5))
    return m


# ---- 8, the sea ----------------------------------------------------------------------------------------------
def palm(name, h, lean, seed, n=9):
    m = Model(name, dark=.5, reach=.6); R = random.Random(seed); X = lambda t: lean * t * t; pts = [X(t) for t in (0, .33, .66, 1)]
    m.add(tube([(X(i / 14), h * i / 14 - .1, 0) for i in range(15)], [(.23 - .1 * i / 14) * (1.12 if i % 2 else .94) + (.08 if i == 0 else 0) for i in range(15)], 9, 1), '#94704f', low='#7a5a42', top='#b08c66', smooth=70, tint=.12, leaf=0); rib, lf = [], []; top = Vector((X(1), h, 0))
    for i in range(n):
        a = i / n * TAU + R.uniform(-.15, .15); l = R.uniform(1.7, 2.1); up = R.uniform(.25, .7); c, s = math.cos(a), math.sin(a); f = lambda t: top + Vector((c * l * t, up * math.sin(t * 2.2) * .9 - 1.25 * t * t, s * l * t)); rib.append(tube([tuple(f(t)) for t in (0, .35, .7, 1)], [.035, .026, .018, .005], 4, 2)); k = 12 if kit.FULL else 7
        for j in range(k):
            t = .12 + .86 * j / (k - 1); w = .62 * math.sin(min(1, t * 1.15) * math.pi * .78 + .5) * (1 if kit.FULL else 1.05)
            for d in (-1, 1): b = a + d * 1.0; p = f(t); e = Vector((math.cos(b), -.38, math.sin(b))) * w; side = Vector((c, 0, s)) * (.075 if kit.FULL else .13); bm = bmesh.new(); v = [bm.verts.new(x) for x in (p - side, p + side, p + e * .6 + side * .6 + Vector((0, .05, 0)), p + e, p + e * .6 - side * .8 + Vector((0, .05, 0)))]; bm.faces.new(v); bm.faces.new([bm.verts.new(x.co + Vector((0, -.012, 0))) for x in v[::-1]]); lf.append(bm)
    for b in lf:
        for x in b.faces: x.normal_update()
        fs = list(b.faces)
        if fs[0].normal.y < 0: [x.normal_flip() for x in fs]
    m.add(join(*rib), '#9dbb62', leaf=1); m.add(join(*lf), '#77ad5e', top='#a9d070', puff=(top.x, h - 1.2, 0), tint=.14, leaf=1)
    for i in range(4): a = i * 1.6; m.add(ball(.13, 2), '#7a5236', p=(top.x + math.cos(a) * .17, h - .16, math.sin(a) * .17), s=(1, 1.1, 1))
    return m
def coral(name='coral'):
    m = Model(name, dark=.5, reach=.4); R = random.Random(6)
    for i in range(7): a = i * .9; d = .1 + .05 * (i % 2); x, z = math.cos(a) * d, math.sin(a) * d; h = R.uniform(.35, .62); e = (x * 2.6, h, z * 2.6); m.add(tube([(x * .5, -.05, z * .5), (x * 1.3, h * .5, z * 1.3), e], [.06, .045, .05], 7, 2), '#ff9d8a', top='#ffc9ba', low='#e0736a', glow=.08); m.add(tube([(x * 1.3, h * .5, z * 1.3), (x * 1.5 - z * .9, h * .8, z * 1.5 + x * .9)], [.04, .038], 6, 1), '#ff9d8a', top='#ffc9ba', glow=.08)
    return m
def starfish(name='starfish'):
    m = Model(name, dark=.3, reach=.2); n = q(30, 10); R_ = lambda a: .11 + .15 * max(0, math.cos(a * 5)); ring_ = lambda k, y: [(math.cos(a) * R_(a) * k, y, math.sin(a) * R_(a) * k) for a in (i / n * TAU for i in range(n))]
    m.add(skin([ring_(1, 0), ring_(.97, .03), ring_(.55, .065), [(0, .085, 0)]]), '#ff8f6b', top='#ffb48f', smooth=70, paint=lambda p, n: '#ffd9bd' if (math.hypot(p[0], p[2]) * 16) % 1 < .3 and n[1] > .6 else None); return m
def shell(name='shell'):
    m = Model(name, dark=.5, reach=.2); pts = []; n = 24
    for i in range(n): t = i / (n - 1); a = t * TAU * 3.2; r = .13 * (1 - t) ** 1.1 + .004; pts.append(((-.05 + t * .34), .1 + math.cos(a) * r * .55, math.sin(a) * r * .55, .11 * (1 - t) ** 1.1 + .006))
    m.add(tube([p[:3] for p in pts], [p[3] for p in pts], 9, 1), '#ffe3d0', top='#fff3e8', paint=lambda p, n: '#f2b8a0' if (p[0] * 22 + p[2] * 6) % 1 < .3 else None, smooth=70); m.add(place(ball(1, 2), s=(.03, .075, .06)), '#e89a8a', p=(-.11, .08, .07)); return m


# ---- land in bloom ----------------------------------------------------------------------------------------------
def greentree(name, heads, seed, color, top, core):
    m = Model(name, dark=.55, reach=.9); limbs = [tube([(0, -.1, 0), (.05, .7, 0), (-.04, 1.4, .03), (0, 2.1, 0)], [.3, .18, .15, .07], 9)]
    for x, y, z, r in heads[1:]: limbs.append(tube([(0, 1.05, 0), (x * .5, y * .68, z * .5), (x * .85, y * .9, z * .85)], [.12, .09, .05], 6))
    for i in range(5): a = i * 1.26; limbs.append(tube([(math.cos(a) * .12, .3, math.sin(a) * .12), (math.cos(a) * .42, -.04, math.sin(a) * .42)], [.11, .04], 6, 1))
    m.add(melt(join(*limbs), .06, 500), '#7a5236', top='#94704f', smooth=180, tint=.14, leaf=0)
    for i, (x, y, z, r) in enumerate(heads): m.leaves((x, y, z), r, int(430 * r), .2, color, top, i + seed, core=core, sub=2 if i == 0 else 1)
    return m
def meadow(name, colors, seed):
    m = Model(name, dark=.4, reach=.3); R = random.Random(seed); bl, sw = [], low(0, .8)
    for i in range(7):
        a = i * 2.4; d = 1.0 * math.sqrt((i + .3) / 7); x, z, h = math.cos(a) * d, math.sin(a) * d, R.uniform(.4, .8); m.add(tube([(x, -.05, z), (x + .03, h * .6, z), (x, h, z)], .014, 4, 2), '#6fa35a', leaf=sw); flower_(m, x, h, z, colors[i % len(colors)], .15, 6, sw, glow=.2)
        bl += [blade(R.uniform(.25, .5), .03, .14, R.random() * 6.3, (x + R.uniform(-.1, .1), 0, z + R.uniform(-.1, .1)), steps=2) for _ in range(3 if kit.FULL else 1)]
    m.add(join(*bl), '#8fc062', low='#5f9450', leaf=sw, puff=(0, -2, 0), tint=.14); return m


LANDS = [tuft, pebble,
    named('ashrock1', stone, 1, 3, '#82778a', '#ac9aa4', sides=3), named('ashrock2', stone, 1, 8, '#7a6f80', '#a4929a', 9, (1.5, .6, 1.1), .2, sides=2), shrub, named('boat1', boat, '#9c5b4a', '#7d463a', 1), named('boat2', boat, '#5f7f86', '#4a666e', 2), bones, named('mark0', lighthouse),
    named('hoodoo1', hoodoo, [(1.1, .2, .5), (.86, .85, .42), (1.0, 1.4, .36), (.74, 1.95, .42), (.62, 2.5, .38), (.86, 3.0, .3), (.66, 3.45, .36)], 1), named('hoodoo2', hoodoo, [(1.2, .2, .5), (.9, .85, .5), (.66, 1.55, .5), (.52, 2.25, .5), (.46, 2.9, .46), (.95, 3.45, .34), (.72, 3.9, .34)], 4), named('arch', arch, 2.6, .7, 2),
    named('cactus1', cactus, [(.1, .95, .3, .9), (3.3, .7, .26, .75)], 2.3, .25, 1), named('cactus2', cactus, [(2.9, .5, .2, .6)], 1.4, .3, 2), named('dunerock', stone, .75, 5, '#c26d45', '#eba263', 10, (1.4, .7, 1), .2, sides=3), named('mark1', arch, 13, 3, 5, 1.05),
    named('deadtree1', deadtree, 7, .55, 1), named('deadtree2', deadtree, 6, .5, 5, 5), named('deadtree3', deadtree, 6.5, .6, 9, 6, 1100, 4), log, named('mossrock', stone, .9, 6, '#6d8a72', '#a4c07a', 10, (1.1, .75, 1), .2, sides=2, moss=('#7ba667', '#b5d27e')), glowcaps, named('mark2', deadtree, 30, 2.6, 14, 9, 1900, 0, '#a3a99c', .55),
    named('reeds1', reeds, 7, 1), named('reeds2', reeds, 5, 6), named('lily1', lily, False), named('lily2', lily, True), willow, waterflower, named('mark3', umbrellas),
    named('tower1', tower, 1.9, 8, 'dome', 1), named('tower2', tower, 1.6, 9.5, 'roof', 2), named('tower3', tower, 2.2, 6, 'broken', 3), gate, rubble, lantern, slabs, named('mark4', observatory),
    named('fir1', fir, 6, 4.9, 1.35, 1), named('fir2', fir, 5, 3.6, 1.15, 2), named('snowrock', stone, 1, 11, '#76839a', '#f7fbff', 11, (1.1, .9, 1), .25, sides=2), snowman, snowmound, twig, named('mark5', mountain),
    named('crystals1', crystals, shardlist(6, 1, 1, 4.4, .32, .55), 1), named('crystals2', crystals, shardlist(4, 5, .9, 3, .3, .45), 2), named('crystals3', crystals, shardlist(8, 9, .6, 2.1, .2, .7), 3), named('shards', crystals, shardlist(5, 3, .25, .75, .07, .2), 4, .25, .7), named('mark6', crystals, [(math.cos(i * 1.9) * i * 1.1, math.sin(i * 1.9) * i, 26 - i * 3.2, 2.1 - i * .17, math.sin(i * 1.9) * .1 * i, -math.cos(i * 1.9) * .1 * i) for i in range(7)], 5, 6, .4),
    named('salt1', salt, [(0, 0, 1.25, 1.5)], 1), named('salt2', salt, [(0, 0, .95, 1.15), (1.35, .4, .65, .75), (-.5, 1.1, .5, .55)], 4), flagpole, saltcell, named('mark7', ribs),
    named('palm1', palm, 4, .7, 1), named('palm2', palm, 3.1, 1.1, 4, 8), coral, named('searock', stone, .85, 13, '#a68f7a', '#cfd08a', 10, (1.15, .75, 1), .18, sides=3), starfish, shell,
    named('tree1', greentree, [(0, 2.35, 0, 1.0), (.75, 1.95, .2, .66), (-.6, 1.9, -.25, .6)], 1, '#6fa85f', '#c4e283', '#54905a'), named('tree2', greentree, [(0, 2.6, 0, .85), (.55, 2.0, -.3, .62), (-.6, 2.15, .2, .66), (.05, 1.85, .55, .5)], 5, '#86b75c', '#d2e68c', '#66994f'),
    named('meadow1', meadow, ['#ff9db0', '#fff3e6', '#ffd66b'], 1), named('meadow2', meadow, ['#b79bff', '#fff3e6', '#ff9db0'], 2), named('meadow3', meadow, ['#ff8a5c', '#ffd66b', '#fff3e6'], 3),
]
