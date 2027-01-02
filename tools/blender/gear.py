"""What the tortoise can wear. js/scene/gear.js places the small pieces along the rim of the shell.

`flag`, `bulb` and `pane` are white: the game gives them their colour.
"""
import math, random
import numpy as np
from mathutils import Vector
import kit
from kit import Model, TAU, ball, box, join, lathe, place, q, ring, skin, tube
from body import mix
from lands import N3

GAY = ['#e8694a', '#f2c14e', '#6fb3c9', '#e79ab3', '#f6efe0']; ROPE = '#6b4f3a'
M = lambda name, **o: Model(name, ground=False, dark=.45, reach=.3, calm=True, **o)
GOLD = dict(shine=.75, tint=.03)


def bloom(m, c, out, size, color, turn=0, n=6, heart='#ffd76a', glow=.3, core=.3):
    """A flower at `c` that looks towards `out`: two rings of cupped petals."""
    out = Vector(out).normalized(); a = out.cross(Vector((.13, .9, .41))).normalized(); b = out.cross(a); c = Vector(c); bms = []
    for ring_, k, lift in ((0, 1, .18), (1, .68, .5)) if kit.FULL else ((0, 1, .25),):
        for i in range(n):
            t = turn + (i + ring_ * .5) / n * TAU; d = a * math.cos(t) + b * math.sin(t); s = out.cross(d); w = size * k * 2.1 / n * 1.35
            P = lambda u, v, h: tuple(c + d * size * k * u + s * w * v + out * size * (h + lift * u * k))
            rim = [P(.1, 0, 0), P(.5, -.8, .06), P(.86, -.72, .1), P(1, 0, .02), P(.86, .72, .1), P(.5, .8, .06)]; bms.append(skin([[P(.5, 0, -.1)], rim, [P(.55, 0, .0)]], caps=False))
    m.add(join(*bms), color, smooth=70, tint=.08); m.add(ball(size * core, 1), heart, p=tuple(c + out * size * .18), glow=glow, tint=.04)


def leafy(m, at, n, size, seed, c='#5f8f55', top='#8dba6c'):
    """Small leaves along a line: at(t) gives the point and the way out."""
    R = random.Random(seed); out = []
    for i in range(n if kit.FULL else n // 2):
        p, o, along = at((i + R.random() * .5) / n); d = (along * R.choice((-1, 1)) + o * R.uniform(.2, .9)).normalized(); s = d.cross(o).normalized(); l = size * R.uniform(.8, 1.3); p = p + o * size * .2
        out.append(skin([[tuple(p), tuple(p + d * l * .45 + s * l * .3), tuple(p + d * l), tuple(p + d * l * .45 - s * l * .3)], [tuple(p + d * l * .45 + o * l * .14)]]))
    m.add(join(*out), c, top=top, tint=.12, smooth=80)


def pole():
    """Stands on the rim of the shell, 1.25 high."""
    m = M('pole'); m.add(tube([(0, -.2, 0), (.008, .3, .006), (-.006, .8, -.004), (0, 1.25, 0)], [.05, .045, .04, .035], 9, 2), ROPE, paint=lambda p, n: '#8a6a4e' if (p[1] * 6 + N3(p[0] * 9, p[1] * 2, p[2] * 9)) % 1 < .25 else None)
    m.add(ball(.07, 2), '#f2c14e', p=(0, 1.3, 0), **GOLD); m.add(ring(.045, .016, 10, 5), '#d9b070', p=(0, 1.2, 0)); return m
def rope():
    """From one pole to the next, along x from 0 to 1. The game stretches it."""
    return M('rope').add(tube([(u / 10, -math.sin(u / 10 * math.pi) * .26, 0) for u in range(11)], .015, 5, 1), ROPE, tint=.1)
def flag():
    """Hangs from the rope, in the plane of x and y."""
    m = M('flag'); rows = [[(x * .145 * (1 - t), -.34 * t, .03 * math.sin(t * 5 + x * 1.5) + o) for x, o in ((-1, .006), (0, .006), (1, .006), (1, -.006), (0, -.006), (-1, -.006))] for t in (0, .25, .5, .75, .97)]
    m.add(skin(rows), '#ffffff', paint=lambda p, n: '#d8d8d8' if p[1] > -.03 else None, tint=.03, smooth=60); return m
def bulb():
    m = M('bulb'); m.add(lathe([(0, -.13), (.05, -.12), (.095, -.06), (.1, .0), (.08, .07), (.045, .1)], 14, 2), '#ffffff', p=(0, -.14, 0), glow=1.1, paint=lambda p, n: '#dcdcdc' if abs((math.atan2(p[2], p[0]) / TAU * 8) % 1 - .5) > .42 else None, tint=0, smooth=85); return m
def cap():
    """What holds a bulb on the rope."""
    return M('cap').add(lathe([(.05, -.055), (.054, -.03), (.03, .0), (.018, .03), (0, .03)], 10), ROPE, shine=.3)


def hat():
    m = M('hat'); wavy = lambda a, y: 1 + .025 * math.sin(a * 3 + 1) + .012 * math.sin(a * 7)
    weave = lambda p, n: '#c9a558' if (math.hypot(p[0], p[2]) * 9 + p[1] * 9) % 1 < .28 else None
    brim = lathe([(.55, -.03), (1.0, -.07), (1.12, -.035), (1.12, .0), (1.0, .0), (.7, .03), (.6, .05)], 48, 3, wave=wavy)
    for v in brim.verts: r = math.hypot(v.co.x, v.co.z); v.co.y += .09 * max(0, r - .6) * math.cos(math.atan2(v.co.z, v.co.x) * 2 + .6)
    m.add(brim, '#ecd08c', paint=weave, smooth=70); m.add(lathe([(.64, -.03), (.62, .14), (.575, .34), (.5, .46), (.36, .5), (.18, .46), (0, .45)], 36, 3), '#f2d998', paint=weave, smooth=75)
    m.add(lathe([(.645, .03), (.665, .05), (.655, .16), (.625, .175)], 36, 1), '#c4553f', tint=.04, smooth=70)
    for k in (-1, 1): m.add(place(lathe([(0, 0), (.07, .1), (.075, .2), (0, .25)], 10, 2), s=(1, 1, .35)), '#c4553f', p=(-.1, .1, .645), r=(0, 0, k * 1.35)); m.add(tube([(-.1, .1, .655), (-.1 + k * .09, .0, .74), (-.1 + k * .13, -.02, .86)], [.03, .045, .03], 6, 2), '#b04a36')
    bloom(m, (.03, .17, .67), (.1, .25, 1), .15, '#f6efe0', n=7); bloom(m, (.2, .13, .64), (.35, .2, 1), .09, '#e79ab3', 1); return m


def around(r, y=0, x=None):
    """A circle, lying (`y`) or standing round the neck (`x`)."""
    def at(t):
        a = t * TAU; o = Vector((math.cos(a), 0, math.sin(a))) if x is None else Vector((0, math.cos(a), math.sin(a))); along = Vector((-math.sin(a), 0, math.cos(a))) if x is None else Vector((0, -math.sin(a), math.cos(a)))
        return o * r + (Vector((0, y, 0)) if x is None else Vector((x, 0, 0))), o, along
    return at


def wreath():
    m = M('wreath'); at = around(.84)
    for s in (0, 1): m.add(tube([tuple(at(i / 24)[0] + at(i / 24)[1] * .035 * math.cos(i * 1.571 + s * math.pi) + Vector((0, .035 * math.sin(i * 1.571 + s * math.pi), 0))) for i in range(25)], .032, 6, 2), '#5f7a45')
    leafy(m, lambda t: (at(t)[0], (at(t)[1] + Vector((0, .6, 0))).normalized(), at(t)[2]), 54, .17, 2); C = [GAY[3], '#fff6e6', '#f2c14e', '#c9a4e8']
    for i in range(11): p, o, _ = at(i / 11); bloom(m, p + Vector((0, .07, 0)) + o * .05, o + Vector((0, .7, 0)), .2 if i % 2 else .165, C[i % 4], i, 5 + i % 3, heart='#ffd76a' if i % 4 != 2 else '#b0693a')
    return m
def sprout():
    m = M('sprout'); m.add(tube([(0, -.06, 0), (.02, .2, .02), (-.01, .42, 0), (0, .62, 0)], [.06, .045, .038, .03], 9, 4), '#7ba65c', low='#a5bf72')
    for s, c, t in ((1, '#9ccf62', '#bfe587'), (-1, '#86bd58', '#a9d876')):
        rows = []
        for i in range(10):
            u = i / 9; w = .2 * math.sin(min(1, u * 1.08 + .04) * math.pi) ** .75 + .008; z = s * .52 * u; y = .61 + .2 * math.sin(u * 2.3); rows.append([(x * w, y + .05 * abs(x) + d, z) for x, d in ((-1, 0), (-.5, 0), (0, -.012), (.5, 0), (1, 0), (.5, -.022), (0, -.034), (-.5, -.022))])
        m.add(skin(rows), c, paint=lambda p, n, t=t: t if abs(p[0]) < .02 or abs((abs(p[2]) * 9 - abs(p[0]) * 5) % 1 - .5) < .09 else None, smooth=70, tint=.05)
    m.add(ball(.05, 2), '#c5e58c', p=(0, .655, 0), s=(1, 1.4, 1)); m.add(ball(.045, 2), '#dff6ff', p=(.05, .72, .28), s=(1, .8, 1), shine=1, tint=0); return m
def crown():
    m = M('crown'); n = 6; G, H = '#f0bd45', '#ffe08a'; rows = []; seg = 96 if kit.FULL else 48
    for h, r0 in ((0, .0), (1, .0), (1, -.045), (0, -.045)):
        row = []
        for i in range(seg): a = i / seg * TAU; t = abs(((a / TAU * n) % 1) - .5) * 2; top = .14 + .34 * max(0, t - .12) ** 1.25; y = -.12 + (top + .12) * h; r = .54 + .05 * h * (y + .12) / .5 + r0; row.append((math.cos(a) * r, y, math.sin(a) * r))
        rows.append(row)
    m.add(skin([*rows, rows[0]], caps=False), G, glow=0, shine=.8, tint=.03, smooth=45)
    for y, t in ((-.1, .035), (.06, .02)): m.add(ring(.553 + .05 * (y + .12) / .5, t, 48, 6), H, p=(0, y, 0), **GOLD)
    for i in range(n):
        a = i / n * TAU; c, s = math.cos(a), math.sin(a); m.add(ball(.062, 2), '#e8694a' if i % 2 else '#6fd0ff', p=(c * .585, .47, s * .585), glow=.6, tint=0); b = a + TAU / n / 2; m.add(place(ball(1, 2), s=(.03, .05, .05)), '#6fd0ff' if i % 2 else '#e8694a', p=(math.cos(b) * .57, -.02, math.sin(b) * .57), r=(0, -b, 0), glow=.35, tint=0)
        for k in range(1, 4): b = a + TAU / n * k / 4; m.add(ball(.014, 1), H, p=(math.cos(b) * .568, .03, math.sin(b) * .568), **GOLD)
    return m


def scarf():
    m = M('scarf'); R, W = '#c4553f', '#f1e3c4'; knit = lambda u: .012 * math.sin(u * 160)
    for x, r, t, c, k in ((0, .93, .16, R, 1), (.2, .945, .135, W, 2), (.37, .92, .125, R, 3)):
        pts = []; n = 40 if kit.FULL else 22
        for i in range(n + 1): a = i / n * TAU; w = .035 * math.sin(a * 3 + k); pts.append((x + w, math.cos(a) * (r + .02 * math.sin(a * 5 + k)), math.sin(a) * (r + .02 * math.sin(a * 5 + k))))
        m.add(tube(pts, [t] * (n + 1), 14, 2), c, paint=lambda p, n, c=c: mix(kit.lin(c), kit.lin('#8f3a2a' if c == R else '#cdbb94'), .55) if (math.atan2(p[2], p[1]) * 14 + p[0] * 9) % 1 < .22 else None, smooth=85)
    def strip(x0, l, turn): # a loose end
        rows = []
        for i in range(12 if kit.FULL else 7):
            u = i / (11 if kit.FULL else 6); y = -.55 - l * u; z = .98 + .05 * math.sin(u * 5 + turn); w = .2 + .03 * u; rows.append([(x0 + turn * .12 * u + d, y, z + s * w) for s, d in ((-1, .0), (-.5, .05), (.0, .065), (.5, .05), (1, .0), (.5, -.05), (0, -.065), (-.5, -.05))])
        return skin(rows)
    for x0, l, turn in ((.28, .68, 1), (.1, .5, -1)):
        m.add(strip(x0, l, turn), R, paint=lambda p, n, e=-.55 - l: W if .08 < p[1] - e < .15 or .2 < p[1] - e < .25 else None, smooth=75, tint=.07); F = []
        for i in range(7): z = .98 + .05 * math.sin(5 + turn) + (i / 6 - .5) * .42; F.append(tube([(x0 + turn * .12, -.53 - l, z), (x0 + turn * .13, -.63 - l, z + .01)], [.022, .014], 5, 1))
        m.add(join(*F), W)
    return m.add(place(ball(1, 3), s=(.21, .17, .2)), R, p=(.18, -.47, .96), tint=.08)
def garland():
    m = M('garland'); at = around(.93, x=.05)
    for s in (0, 1): m.add(tube([tuple(at(i / 28)[0] + at(i / 28)[1] * .04 * math.cos(i * 1.571 + s * math.pi) + Vector((.04 * math.sin(i * 1.571 + s * math.pi), 0, 0))) for i in range(29)], .034, 6, 2), '#5f7a45')
    leafy(m, lambda t: (at(t)[0], (at(t)[1] + Vector((.7 * math.sin(t * 90), 0, 0))).normalized(), at(t)[2]), 76, .19, 5); C = ['#e79ab3', '#fff6e6', '#f2a35a', '#f2c14e']
    for i in range(15): p, o, _ = at(i / 15); k = .05 if i % 2 else -.04; bloom(m, p + Vector((k + .05, 0, 0)) + o * .07, o + Vector((.75, 0, 0)), .24 if i % 2 else .19, C[i % 4], i, 5 + i % 3, heart='#ffd76a' if i % 4 != 3 else '#b0693a')
    return m
def beads():
    """Drops of water on a cord."""
    m = M('beads'); at = around(.93); rim = lambda a, r: (.05 + .05 * math.cos(a), math.cos(a) * r, math.sin(a) * r)
    m.add(tube([rim(i / 40 * TAU, .95) for i in range(41)], .03, 6, 1), '#d8c9a4')
    for i in range(17):
        a = math.pi + (i - 8) / 8 * 2.35; big = 1 - abs(i - 8) / 11; r = .07 + .07 * big; p = rim(a, 1.0)
        drop = lathe([(0, -r * 1.05), (r * .62, -r * .85), (r, -r * .1), (r * .72, r * .7), (r * .25, r * 1.5), (0, r * 1.95)], 14 if kit.FULL else 9, 2)
        m.add(drop, '#7fd0f2' if i % 2 else '#4fa6de', top='#d8f4ff', p=(p[0] + .02, p[1] - r * .9, p[2] * 1.03), shine=.95, tint=.02, smooth=85)
    return m
def chime():
    m = M('chime'); m.add(place(ring(.92, .085, 56, 10), r=(0, 0, TAU / 4), s=(1.0, 1, 1)), '#7a4632', paint=lambda p, n: '#d9b070' if abs(math.hypot(p[1], p[2]) - .92) < .09 and abs(abs(p[0]) - .066) < .014 and (math.atan2(p[2], p[1]) * 16) % 1 < .55 else None)
    for a in (.5, 1.1, 1.7, 2.3): 
        for s in (-1, 1): m.add(ball(.035, 1), '#e2ab45', p=(.0, math.cos(a) * 1.0, s * math.sin(a) * 1.0), **GOLD)
    m.add(place(ring(.08, .022, 14, 6), r=(TAU / 4, 0, 0)), '#e2ab45', p=(0, -1.04, 0), **GOLD)
    m.add(lathe([(0, .22), (.09, .21), (.17, .13), (.2, .0), (.235, -.13), (.33, -.24), (.365, -.29), (.345, -.31), (.26, -.25), (.19, -.1), (0, .1)], 36, 3), '#e2ab45', p=(0, -1.3, 0), smooth=75, **GOLD)
    for y, r in ((-1.27, .212), (-1.45, .262)): m.add(ring(r, .014, 32, 5), '#f4cf7c', p=(0, y, 0), **GOLD)
    m.add(tube([(0, -1.2, 0), (0, -1.55, 0)], .018, 6, 1), '#7a4632'); m.add(ball(.085, 2), '#8a5238', p=(0, -1.59, 0), shine=.5); return m

def lily():
    """A water lily on its leaf."""
    m = M('lily'); seg = 40 if kit.FULL else 24; R = (.02, .4, .75, 1.0); rows = []
    for i in range(seg + 1): # a round leaf with a notch, a little cupped
        a = .16 + i / seg * (TAU - .32); up = [(math.cos(a) * r, .09 * r * r + .03 * r * math.sin(a * 4 + 1), math.sin(a) * r) for r in R]; rows.append(up + [(x, y - .04, z) for x, y, z in reversed(up)])
    m.add(skin(rows), '#4f8f5f', top='#7fb96e', paint=lambda p, n: '#a8d48a' if abs((math.atan2(p[2], p[0]) * 11 / TAU) % 1 - .5) < .05 and n[1] > 0 else None, smooth=70)
    bloom(m, (0, .1, 0), (0, 1, 0), .74, '#f3a9c4', 0, 9, glow=.35, core=.2); bloom(m, (0, .18, 0), (0, 1, 0), .55, '#fbd3df', .3, 8, glow=.35, core=.24); bloom(m, (0, .27, 0), (0, 1, 0), .36, '#fff3f2', .1, 7, glow=.4, core=.34)
    m.add(ball(.05, 2), '#dff6ff', p=(.72, .1, .42), s=(1, .7, 1), shine=1, tint=0); m.add(ball(.035, 2), '#dff6ff', p=(.2, .07, -.86), s=(1, .7, 1), shine=1, tint=0); return m
def rainbow():
    """An arch along the head, a little turned, so that it shows from the side and from the front. A small cloud at each foot."""
    m = M('rainbow'); n = 26 if kit.FULL else 16; C, S = math.cos(.5) * .86, math.sin(.5) * .86; P = lambda u, y, v=0: (u * C - v * S, y, u * S + v * C)
    for k, c in enumerate(('#e8604f', '#f59a4a', '#f7d558', '#86cc6a', '#5fb6e6', '#9a86e0')):
        r = 1.06 - k * .075; m.add(tube([P(math.cos(i / n * math.pi) * r, .1 + math.sin(i / n * math.pi) * r) for i in range(n + 1)], .041, 6, 1), c, glow=.35, tint=0, smooth=85)
    for s in (-1, 1):
        for x, y, z, r in ((0, .08, .86, .2), (.16, .04, .74, .14), (-.15, .05, .98, .15), (.05, .04, 1.05, .15), (-.1, .03, .7, .13)): m.add(ball(r, 2), '#f7f4ff', low='#c8cdec', p=P(s * z, y, x), tint=.02, smooth=85)
    return m


def holder():
    """Hangs from the origin. The glass is a piece of its own, because its colour can change."""
    m = M('holder'); W = '#5d3f2c'; m.add(tube([(0, .02, 0), (.01, -.14, .006), (0, -.3, 0)], .016, 6, 2), W); m.add(place(ring(.055, .014, 12, 5), r=(TAU / 4, 0, 0)), '#8a7a5a', p=(0, -.34, 0), shine=.5)
    m.add(lathe([(.265, -.545), (.27, -.515), (.2, -.475), (.1, -.43), (.05, -.39), (0, -.385)], 8, 1), W, top='#7d5a40', smooth=30); m.add(lathe([(0, -.985), (.14, -.975), (.215, -.95), (.24, -.905), (.19, -.9), (0, -.9)], 8, 1), W, top='#7d5a40', smooth=30)
    for i in range(4): a = (i + .5) / 4 * TAU; c, s = math.cos(a), math.sin(a); m.add(tube([(c * .2, -.91, s * .2), (c * .215, -.72, s * .215), (c * .205, -.53, s * .205)], .014, 5, 1), W)
    return m
def pane(): return M('pane').add(lathe([(.155, -.905), (.182, -.84), (.19, -.72), (.182, -.6), (.155, -.535)], 18, 2), '#ffffff', glow=1.1, paint=lambda p, n: '#d6d6d6' if abs(p[1] + .72) > .15 else None, tint=0, smooth=85)


GEAR = [pole, rope, flag, bulb, cap, hat, wreath, sprout, crown, scarf, garland, chime, beads, lily, rainbow, holder, pane]
