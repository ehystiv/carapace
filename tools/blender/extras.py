"""Things that come and go: the spirit, the egg, what friends leave beside the road, and food."""
import math, random
import bmesh
import numpy as np
from mathutils import Vector
import kit
from kit import Model, TAU, ball, join, lathe, place, q, ring, rock, skin, tube
from body import mix
from lands import N3
from pets import E, body, membrane, oval

M = lambda name, **o: Model(name, dark=.4, reach=.3, calm=True, **o)


def spirit():
    """A small sky whale made of light. It swims towards +x."""
    m = Model('spirit', ground=False, dark=.15, reach=.4, calm=True); C, L = '#8fe9ff', '#e4fdff'; rows = []; n = q(28, 14); steps = 26 if kit.FULL else 13
    for i in range(steps + 1):
        t = i / steps; x = 1.42 - t * 3.95; w = .78 * math.sqrt(max(.0004, 1 - max(0, 1 - t / .53) ** 2.6)) if t < .53 else .78 * (1 - ((t - .526) / .474) ** 1.35) + .05; h = w * (.86 if t < .6 else .86 + (t - .6) * .6); y = .34 * max(0, t - .55) ** 1.5 * 2; row = []
        for k in range(n): a = k / n * TAU; c, s = math.cos(a), math.sin(a); flat = 1 if s > 0 else .84; row.append((x, y + s * h * flat, c * w * .92))
        rows.append(row)
    def paint(p, nn): under = min(1, max(0, (-p[1] + .34 * max(0, (1.42 - p[0]) / 3.95 - .55) ** 1.5 * 2 - .05) * 4)); groove = .82 if under > .5 and p[0] > -.3 and abs((p[2] + 3) % .13 - .065) < .02 else 1; return np.array(mix(kit.lin(C), kit.lin(L), under)) * groove * (1 + .12 * N3(p[0] * 2, p[1] * 2, p[2] * 2))
    b = skin(rows); m.add(b, C, glow=.75, paint=paint, tint=0, smooth=85)
    for s in (-1, 1):
        fluke = [[(-2.35 - .75 * u - .25 * u * u + (v - .5) * (.62 * (1 - u) ** .6 + .03), 0, s * (.02 + u * .95)) for v in (0, .33, .66, 1)] for u in (i / 8 for i in range(9))]; f = membrane(fluke if s < 0 else [r[::-1] for r in fluke], .035)
        for v in f.verts: v.co.y += .18 + .16 * abs(v.co.z) ** 1.4
        m.add(f, C, glow=.9, tint=0, smooth=75)
        m.add(ball(.085, 2), '#17304a', p=(.9, .05, s * .492), shine=1, tint=0); m.add(ball(.024, 1), '#ffffff', p=(.94, .09, s * .565), glow=1.5, tint=0); m.add(place(oval(), s=(.09, .05, .03)), '#ffc9dc', p=(.77, -.1, s * .555), r=(0, 0, 0), glow=.9, tint=0)
        m.add(tube([(1.395, -.1, s * .0), (1.36, -.11, s * .15), (1.2, -.16, s * .325), (.98, -.15, s * .47), (.84, -.06, s * .54)], [.014, .014, .014, .014, .006], 5, 3), '#4fa9c9', glow=.5, tint=0)
        for x, y, z, r in ((.3, .585, .26, .055), (-.02, .6, .24, .045), (-.32, .585, .22, .042), (-.62, .545, .19, .036), (-.95, .49, .15, .03), (.05, .46, .48, .03), (-.5, .42, .42, .026)): m.add(ball(r, 1), '#fff3c4', p=(x, y, s * z), glow=2, tint=0)
    return m
def fin():
    """On the side of +z, with the joint at the origin."""
    m = Model('fin', ground=False, dark=0, calm=True); rows = [[(.18 - .55 * u - .35 * u * u + (v - .5) * (.62 * (1 - u ** 2.2) + .05), .03 * math.sin(u * 3), 1.35 * u) for v in (0, .25, .5, .75, 1)] for u in (i / 9 for i in range(10))]; return m.add(membrane([r[::-1] for r in rows], .03), '#8fe9ff', glow=.85, tint=0, smooth=75)


PIECES = 15
def egg():
    """Broken into pieces that fit together: a bowl that stays in the nest, and 14 more from the sides to the tip. `leaf` holds the number of the piece; js/scene/egg.js takes them apart."""
    m = M('egg', ground=False); R = random.Random(4); spots = [(R.random() * TAU, R.uniform(-.85, .9), R.uniform(.12, .27), R.random() < .5) for _ in range(20)]; rim = -.3
    def at(d, off=0): return Vector((d[0] * (1 - .1 * d[1]), 1.25 + 1.28 * d[1], d[2] * (1 - .1 * d[1]))) + off * out(d)
    def out(d): return Vector((d[0], d[1] * .8 + .06, d[2])).normalized()  # close to the true normal, and the same for the two sides of a crack
    def paint(p, n):
        y = (p[1] - 1.25) / 1.28; a = math.atan2(p[2], p[0]); r = math.hypot(p[0], p[2]) / (1 - .1 * y)
        if math.hypot(r, y) < .98: return '#fbf0da' if math.hypot(r, y) < .955 else '#d9c6a0'
        for t, h, r, green in spots:
            d = math.hypot(((a - t + math.pi) % TAU - math.pi) * math.sqrt(max(.02, 1 - h * h)), y - h) + .035 * N3(p[0] * 5, p[1] * 5, p[2] * 5)
            if d < r: return ('#8fae63' if green else '#c39a68') if d < r * .72 else ('#b9c98e' if green else '#dabb8e')
        return None
    # which piece each small triangle belongs to: the nearest of a few seeds, with noise, so that cracks run in zigzag
    bm = ball(1, 4); bm.verts.ensure_lookup_table(); bm.faces.ensure_lookup_table(); dirs = [v.co.normalized() for v in bm.verts]; seeds = []
    for i in range(PIECES - 1): y = rim + .1 + (1 - rim - .14) * (i + .5) / (PIECES - 1); a = i * 2.39996 + R.uniform(-.3, .3); k = math.sqrt(1 - y * y); seeds.append(Vector((math.cos(a) * k, y, math.sin(a) * k)))
    def piece(c): c = c + Vector([.16 * N3(*(c * 4 + Vector((o, 0, 0)))) for o in (0, 9, 18)]); return 0 if c.y < rim else 1 + min(range(len(seeds)), key=lambda i: (seeds[i] - c).length)
    own = [piece(f.calc_center_median().normalized()) for f in bm.faces]; near = [[g.index for e in f.edges for g in e.link_faces if g is not f] for f in bm.faces]
    for _ in range(6):  # no crumbs: a triangle goes with two of its neighbours
        for i, l in enumerate(near):
            o = [own[j] for j in l]; best = max(o, key=o.count)
            if o.count(best) > 1: own[i] = best
    for k in range(PIECES):  # only the largest part of each piece stays, the rest goes to a neighbour
        left = {i for i, o in enumerate(own) if o == k}; parts = []
        while left:
            go = [left.pop()]; part = set(go)
            while go:
                for j in near[go.pop()]:
                    if j in left: left.remove(j); part.add(j); go.append(j)
            parts.append(part)
        for part in sorted(parts, key=len)[:-1]:
            o = [own[j] for i in part for j in near[i] if own[j] != k]
            for i in part: own[i] = max(o, key=o.count)
    for k in range(PIECES):
        b = bmesh.new(); outer, inner = {}, {}; faces = [f for f, o in zip(bm.faces, own) if o == k]
        for f in faces:
            for v in f.verts:
                if v.index not in outer: d = dirs[v.index]; outer[v.index] = b.verts.new(at(d)); inner[v.index] = b.verts.new(at(d, -.055))
            vs = [v.index for v in f.verts]; b.faces.new([outer[i] for i in vs]); b.faces.new([inner[i] for i in reversed(vs)])
            for l in f.loops:
                if any(own[g.index] != k for g in l.edge.link_faces): i, j = l.vert.index, l.link_loop_next.vert.index; b.faces.new([outer[j], outer[i], inner[i], inner[j]])
        m.add(b, '#f1e4c8', paint=paint, smooth=50, tint=.04, leaf=k / 200)
        P, N = m.P[-1], m.N[-1]; d = np.c_[P[:, 0], (P[:, 1] - 1.25) / 1.28, P[:, 2]]; O = np.array([out(x) for x in d / np.linalg.norm(d, axis=1)[:, None]]); c = (N * O).sum(1)[:, None]; m.N[-1] = np.where(c > .75, O, np.where(c < -.75, -O, N))
    bm.free(); return m
def nest():
    m = M('nest'); R = random.Random(7); out = ([], [])
    for i in range(44):
        a = i * .7 + R.uniform(-.2, .2); r = 1.15 + R.uniform(-.14, .2); y = .08 + (i % 5) * .085 + R.uniform(-.02, .03); l = R.uniform(.5, .85); pts = [(math.cos(a + d) * (r + R.uniform(-.06, .06)), y + R.uniform(-.05, .08), math.sin(a + d) * (r + R.uniform(-.06, .06))) for d in (-l * .8, -l * .25, l * .3, l * .8)]; out[i % 3 == 0].append(tube(pts, [.022, .05, .047, .015], 6, 2))
    m.add(join(*out[0]), '#8a6a45', top='#a5835a', tint=.2); m.add(join(*out[1]), '#a88a5c', top='#c4a776', tint=.2)
    for i in range(18): a = i * 2.4; b = place(oval(), s=(.13, .025, .06)); m.add(b, '#7ba65c', p=(math.cos(a) * (1.12 + i % 3 * .1), .42 + .04 * (i % 2), math.sin(a) * (1.12 + i % 3 * .1)), r=(.3, a * 2, .3), top='#9cc476', leaf=0)
    return m


def cairn():
    """Stones with a pole. The banner is a piece of its own, in the colour of a friend."""
    m = M('cairn')
    for i, (r, y, c) in enumerate(((.78, .3, '#a39a94'), (.57, .93, '#8f8680'), (.38, 1.4, '#b3aaa2'))): m.add(rock(1, 11 + i, 2, rough=.08, edge=.16), c, p=(0, y, 0), r=(0, i * 1.3, .05 * (i - 1)), s=(r * 1.15, r * .6, r), top='#b9b894', tint=.1, smooth=45)
    for k in range(7): a = k * 2.1; m.add(rock(1, 20 + k, 1), '#9a918b', p=(math.cos(a) * .95, .05, math.sin(a) * .85), s=.1 + .03 * (k % 3))
    m.add(tube([(.66, 0, 0), (.63, .9, .012), (.61, 1.9, -.01), (.62, 2.65, 0)], [.06, .052, .05, .042], 9, 2), '#6b4f3a'); m.add(ball(.13, 2), '#ffd98a', p=(.62, 2.74, 0), glow=1.4, tint=0); m.add(ring(.06, .018, 12, 5), '#d9b070', p=(.62, 2.58, 0)); m.add(ring(.06, .018, 12, 5), '#d9b070', p=(.62, 1.98, 0)); return m
def banner():
    m = M('banner', ground=False); rows = []
    for i in range(13): u = i / 12; h = .33 * (1 - u * .62); w = .09 * math.sin(u * 7) * u ** .5; rows.append([(.66 + 1.15 * u - (.16 * (1 - abs(v)) if i == 12 else 0), 2.27 + h * v - .06 * u * u, w + d) for v, d in ((-1, .012), (-.5, .012), (0, .012), (.5, .012), (1, .012), (1, -.012), (.5, -.012), (0, -.012), (-.5, -.012), (-1, -.012))])
    return m.add(skin(rows), '#ffffff', paint=lambda p, n: '#d4d4d4' if abs(abs(p[1] - 2.27 + .06 * ((p[0] - .66) / 1.15) ** 2) - .25 * (1 - (p[0] - .66) / 1.15 * .62)) < .035 else None, tint=.02, smooth=75)


def fodder():
    m = M('fodder', ground=False); R = random.Random(3); out = ([], [])
    for i in range(20 if kit.FULL else 10):
        a = i * 2.4; lean = R.uniform(.12, .5); c, s = math.cos(a), math.sin(a); w = R.uniform(.06, .095); rows = []
        for k in range(7): u = k / 6; r = .07 + lean * u ** 1.6; y = -.5 + 1.05 * u - .14 * u ** 3; z = w * math.sin(min(1, u * .9 + .12) * math.pi) ** .7 + .006; rows.append([(c * (r + d) - s * z * e, y, s * (r + d) + c * z * e) for e, d in ((-1, 0), (0, .028), (1, 0), (0, .012))])
        out[i % 2].append(skin(rows))
    m.add(join(*out[0]), '#8fb562', top='#b2d183', tint=.14, leaf=0, smooth=70); m.add(join(*out[1]), '#b9d070', top='#d4e594', tint=.14, leaf=0, smooth=70)
    for y in (-.1, -.05, 0.0): m.add(ring(.15, .03, 16, 6), '#c99a62', p=(0, y - .05, 0))
    return m


EXTRAS = [spirit, fin, egg, nest, cairn, banner, fodder]
