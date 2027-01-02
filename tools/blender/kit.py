"""Modelling kit on top of Blender. Coordinates are those of the game: y is up, x right, z towards the viewer.

A model is a list of parts. Each part becomes corners with a position, a normal, a colour, a glow and a leaf value.
`Model.to_blender` makes one Blender object of them. `read` takes the corners back from an object, so an object
changed by hand in Blender is exported in the same way.
"""
import math, random
import bmesh, bpy
import numpy as np
from mathutils import Euler, Matrix, Vector, noise
from mathutils.bvhtree import BVHTree

TAU = math.pi * 2
FULL = True  # False while the light version of a model is made


def lin(h):
    if not isinstance(h, str): return np.array(h, float)
    c = np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)])
    return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)


def srgb(c):
    c = np.clip(c, 0, 1)
    return np.where(c <= .0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - .055)


def q(n, least=3):
    """Number of segments: fewer in the light version."""
    return max(least, n if FULL else round(n * .5))


def spline(pts, steps):
    """Smooth line through the points. Works for points of any size, so radii can travel with positions."""
    p = [np.array(x, float) for x in pts]
    if steps < 2 or len(p) < 3: return p
    e = [2 * p[0] - p[1], *p, 2 * p[-1] - p[-2]]; out = []
    for i in range(1, len(p)):
        a, b, c, d = e[i - 1:i + 3]
        for k in range(steps):
            t = k / steps
            out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return out + [p[-1]]


def place(bm, p=(0, 0, 0), r=(0, 0, 0), s=1):
    s = (s, s, s) if np.isscalar(s) else s
    # same order of turns as three.js: x first, then y, then z, all about the axes of the thing
    m = Matrix.Translation(p) @ Matrix.Rotation(r[0], 4, 'X') @ Matrix.Rotation(r[1], 4, 'Y') @ Matrix.Rotation(r[2], 4, 'Z') @ Matrix.Diagonal((*s, 1))
    bm.transform(m)
    return bm


# ---- shapes ----------------------------------------------------------------
def skin(rings, close=True, caps=True):
    """Surface over rings of points. A ring of one point closes the shape."""
    bm = bmesh.new(); rows = [[bm.verts.new(v) for v in ring] for ring in rings]
    for a, b in zip(rows, rows[1:]):
        n = max(len(a), len(b))
        for i in range(n if close else n - 1):
            j = (i + 1) % n
            f = [a[i], a[j], b[0]] if len(b) == 1 else [a[0], b[j], b[i]] if len(a) == 1 else [a[i], a[j], b[j], b[i]]
            bm.faces.new(f)
    if caps:
        if len(rows[0]) > 2: bm.faces.new(rows[0][::-1])
        if len(rows[-1]) > 2: bm.faces.new(rows[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm


def lathe(profile, seg=16, steps=1, wave=None):
    """Turned shape: (radius, height) from the bottom to the top. `wave(angle, height)` changes the radius."""
    seg = q(seg, 5); steps = max(1, steps if FULL else steps // 2); rings = []
    for r, y in spline(profile, steps):
        if r < 1e-4: rings.append([(0, y, 0)]); continue
        rings.append([((k := r * (wave(a, y) if wave else 1)) * math.cos(a), y, k * math.sin(a)) for a in (i / seg * TAU for i in range(seg))])
    return skin(rings)


def tube(pts, radii, seg=8, steps=3):
    """Round line through points, with a radius at each one."""
    seg = q(seg); steps = max(1, steps if FULL else steps // 2)
    radii = [radii] * len(pts) if np.isscalar(radii) else radii
    line = spline([(*p, r) for p, r in zip(pts, radii)], steps); P = [Vector(x[:3]) for x in line]; rings = []; side = None
    for i, p in enumerate(P):
        d = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized()
        if side is None: side = d.orthogonal().normalized()
        side = (side - d * side.dot(d)).normalized(); up = d.cross(side); r = max(line[i][3], 0)
        rings.append([tuple(p)] if r < 1e-4 else [tuple(p + side * math.cos(a) * r + up * math.sin(a) * r) for a in (k / seg * TAU for k in range(seg))])
    return skin(rings)


def ring(r, t, seg=20, side=8):
    """Ring lying on the ground."""
    seg = q(seg, 6); side = q(side, 4); bm = bmesh.new()
    v = [[bm.verts.new(((r + t * math.cos(b)) * math.cos(a), t * math.sin(b), (r + t * math.cos(b)) * math.sin(a))) for b in (k / side * TAU for k in range(side))] for a in (i / seg * TAU for i in range(seg))]
    for i in range(seg):
        for k in range(side): bm.faces.new([v[i][k], v[i][(k + 1) % side], v[(i + 1) % seg][(k + 1) % side], v[(i + 1) % seg][k]])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm


def box(x, y, z, bevel=.02, seg=1):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=(x, y, z), verts=bm.verts)
    if bevel and (FULL or bevel > .05): bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(bevel, x * .45, y * .45, z * .45), segments=seg if FULL else 1, profile=.5, affect='EDGES')
    return bm


def prism(outline, depth, bevel=.01):
    """Flat outline (x, y) with a thickness along z."""
    bm = bmesh.new(); f = bm.faces.new([bm.verts.new((x, y, -depth / 2)) for x, y in outline])
    out = bmesh.ops.extrude_face_region(bm, geom=[f]); bmesh.ops.translate(bm, vec=(0, 0, depth), verts=[v for v in out['geom'] if isinstance(v, bmesh.types.BMVert)])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if bevel and FULL: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=1, profile=.5, affect='EDGES')
    return bm


def ball(r, sub=2):
    """Even sphere. `sub`: 0 has 20 triangles, 1 has 80, 2 has 320, 3 has 1280."""
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=(sub if FULL else max(0, sub - 1)) + 1, radius=r)
    return bm


def warp(bm, amp, freq=1.5, seed=0):
    """Push points in and out with soft noise."""
    o = Vector((seed * 7.3, seed * 3.1, seed * 5.7))
    for v in bm.verts:
        d = v.co.normalized() if v.co.length > 1e-6 else Vector((0, 1, 0)); v.co += d * noise.noise(v.co * freq + o) * amp
    return bm


def rock(r, seed=0, detail=3, cuts=None, rough=.16, s=(1, 1, 1), edge=.1):
    """Boulder: the hull of a few points on a sphere, with worn edges."""
    R = random.Random(seed * 991 + 7); n = (9, 11, 15, 20)[detail]; bm = bmesh.new()
    for i in range(n):
        y = 1 - 2 * (i + .5) / n; a = i * 2.39996 + R.uniform(-.35, .35); k = math.sqrt(1 - y * y); d = r * R.uniform(1 - rough * 1.6, 1 + rough * .4); bm.verts.new((math.cos(a) * k * d * s[0], y * d * s[1], math.sin(a) * k * d * s[2]))
    out = bmesh.ops.convex_hull(bm, input=bm.verts); junk = {v for v in out['geom_interior'] + out['geom_unused'] if isinstance(v, bmesh.types.BMVert)}; bmesh.ops.delete(bm, geom=list(junk), context='VERTS')
    bmesh.ops.dissolve_limit(bm, angle_limit=.16, verts=bm.verts, edges=bm.edges)
    if detail and (FULL or detail > 2): bmesh.ops.bevel(bm, geom=bm.edges[:], offset=edge * r, segments=2 if FULL and detail > 2 else 1, profile=.6, affect='EDGES', clamp_overlap=True)
    return bm


def petal(l, w, up=.25):
    """One petal from the origin along x: a low tent."""
    return skin([[(0, 0, 0), (l * .6, l * up * .7, w / 2), (l, l * up * .8, 0), (l * .6, l * up * .7, -w / 2)], [(l * .55, l * up * .45, 0)]])


def blade(h, w, bend, turn, p=(0, 0, 0), flat=.35, steps=3):
    """Blade of grass or a narrow leaf: closed, so it shows from both sides."""
    steps = steps if FULL else 2; c, s = math.cos(turn), math.sin(turn); rings = []
    for i in range(steps):
        t = i / steps; k = w * (1 - t ** 1.6) * (.75 + t * .6); x = bend * t * t; y = h * (t - .18 * t * t * min(1, abs(bend) / h)); f = k * flat
        rings.append([(p[0] + c * dx - s * dz, p[1] + dy, p[2] + s * dx + c * dz) for dx, dy, dz in ((x - f, y, 0), (x, y, k), (x + f, y, 0), (x, y, -k))] if flat > .5 else
                     [(p[0] + c * dx - s * dz, p[1] + dy, p[2] + s * dx + c * dz) for dx, dy, dz in ((x - f, y, -k), (x - f, y, k), (x + f, y, 0))])
    return skin([*rings, [(p[0] + c * bend, p[1] + h * (1 - .18 * min(1, abs(bend) / h)), p[2] + s * bend)]], caps=False)


def join(*bms):
    out = bmesh.new()
    for b in bms:
        me = bpy.data.meshes.new('t'); b.to_mesh(me); b.free(); out.from_mesh(me); bpy.data.meshes.remove(me)
    return out


def melt(bm, size, tris=None):
    """Weld shapes that cross each other into one surface, as Blender's voxel remesh does, then thin it out."""
    me = bpy.data.meshes.new('melt'); bm.to_mesh(me); bm.free(); ob = bpy.data.objects.new('melt', me); bpy.context.scene.collection.objects.link(ob)
    m = ob.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = size
    m = ob.modifiers.new('s', 'SMOOTH'); m.factor = .5; m.iterations = 4
    deps = bpy.context.evaluated_depsgraph_get(); deps.update(); n = sum(len(p.vertices) - 2 for p in ob.evaluated_get(deps).data.polygons)
    if tris: m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, (tris if FULL else tris * .4) / n)
    deps = bpy.context.evaluated_depsgraph_get(); deps.update(); out = bmesh.new(); out.from_mesh(ob.evaluated_get(deps).data)
    bpy.data.objects.remove(ob); bpy.data.meshes.remove(me); return out


# ---- model -------------------------------------------------------------------
class Model:
    def __init__(self, name, ground=True, reach=.9, dark=.62, calm=False):
        """`reach` and `dark`: how far and how strong the shade between parts is. `calm`: nothing moves in the wind."""
        self.name, self.ground, self.reach, self.dark, self.calm = name, ground, reach, dark, calm
        self.P, self.N, self.C, self.G, self.L = [], [], [], [], []

    def add(self, bm, color, p=(0, 0, 0), r=(0, 0, 0), s=1, top=None, low=None, span=None, glow=0, shine=0, leaf=None, smooth=50, tint=.05, seed=1, puff=None, paint=None):
        """`top`: colour of what looks up. `low`: colour of the foot, blended over the heights `span`. `glow`: light of its own at night.
        `shine`: gloss of metal, glass and ice. `puff`: centre from which normals point away, for foliage.
        `leaf`: how much it moves in the wind, a number or a function of the height. `paint(p, n)`: any other colour, or None."""
        place(bm, p, r, s); me = bpy.data.meshes.new('part'); bm.to_mesh(me); bm.free()
        me.set_sharp_from_angle(angle=math.radians(smooth)); me.calc_loop_triangles()
        V = np.array([v.co for v in me.vertices]); CN = np.array([tuple(n.vector) for n in me.corner_normals])
        tl = np.array([t.loops for t in me.loop_triangles]).ravel(); tv = np.array([t.vertices for t in me.loop_triangles]).ravel(); bpy.data.meshes.remove(me)
        P, N = V[tv], CN[tl]
        if puff is not None:
            d = P - np.array(puff); d /= np.linalg.norm(d, axis=1)[:, None] + 1e-9; N = d * .8 + N * .2; N /= np.linalg.norm(N, axis=1)[:, None]
        C = np.tile(lin(color), (len(P), 1))
        if low is not None:
            a, b = span or (P[:, 1].min(), P[:, 1].max()); t = np.clip((P[:, 1] - a) / (b - a + 1e-9), 0, 1)[:, None]; C = lin(low) * (1 - t) + C * t
        if top is not None:
            t = np.clip(N[:, 1] * 1.25 - .2, 0, 1)[:, None]; C = C * (1 - t) + lin(top) * t
        if paint:
            for i in range(len(P)):
                x = paint(P[i], N[i])
                if x is not None: C[i] = lin(x)
        if tint: C = C * np.array([1 + noise.noise(Vector(x) * 3.1 + Vector((seed * 9.1, 0, 0))) * tint * 2 for x in P])[:, None]
        c = lin(color); leafy = c[1] > c[0] * 1.12 and c[1] > c[2] * 1.35  # foliage sways unless told otherwise, as in js/scene/kit.js
        L = np.array([leaf(y) for y in P[:, 1]]) if callable(leaf) else np.full(len(P), (0 if self.calm else float(leafy)) if leaf is None else leaf)
        for k, x in zip('PNCGL', (P, N, C, np.full(len(P), -shine if shine else glow), L)): getattr(self, k).append(x)
        return self

    def leaves(self, c, r, n, size, color, top, seed=0, core=None, squash=(1, 1, 1), leaf=None, under=True, sub=2, long=1.5):
        """Head of foliage: a soft dark core, and leaves that lie on it."""
        R = random.Random(seed * 77 + 5); sq = np.array(squash); c = np.array(c, float)
        self.add(warp(ball(r * .9, sub), r * .28, 1.6 / r, seed), core or color, p=c, s=squash, top=color if core else top, leaf=leaf, seed=seed)
        if not FULL: n = round(n * .4); size *= 1.5
        bm = bmesh.new()
        for i in range(n):
            y = 1 - 2 * (i + .5) / n; a = i * 2.39996 + R.uniform(-.3, .3)
            if not under and y < -.45: continue
            k = math.sqrt(1 - y * y); d = Vector((math.cos(a) * k, y, math.sin(a) * k)); o = Vector((seed * 7.3, seed * 3.1, seed * 5.7))
            rad = r * .9 + noise.noise(d * r * .9 * (1.6 / r) + o) * r * .28; t = d.orthogonal().normalized(); t.rotate(Matrix.Rotation(R.random() * TAU, 3, d)); t = (t + Vector((0, -.35, 0))).normalized()
            up = (d * R.uniform(.35, .8) + t).normalized(); side = d.cross(t).normalized(); z = size * R.uniform(.75, 1.25); base = d * (rad - size * .12); w = z * .5
            pts = [base, base + up * z * .55 * long / 1.5 + side * w, base + up * z * long / 1.5 * 1.15 - d * z * .12, base + up * z * .55 * long / 1.5 - side * w]
            v = [bm.verts.new(np.array(x) * sq + c) for x in pts]; f = bm.faces.new(v); f.normal_update()
            if f.normal.dot(d) < 0: f.normal_flip()
        return self.add(bm, color, top=top, puff=c - np.array([0, r * .3, 0]), leaf=leaf, tint=.16, seed=seed)

    def tint_all(self, f):
        self.C = [f(p, c) for p, c in zip(self.P, self.C)]

    def to_blender(self, name):
        """One object: colours in `Col`, glow (below 0: gloss) in `glow`, wind in `leaf`."""
        P, N, C, G, L = (np.concatenate(x) for x in (self.P, self.N, self.C, self.G, self.L))
        key, first, back = np.unique(np.round(np.c_[P, G, L], 5), axis=0, return_index=True, return_inverse=True); order = np.argsort(first); rank = np.empty_like(order); rank[order] = np.arange(len(order)); ix = rank[back.ravel()]; pick = first[order]
        tri = ix.reshape(-1, 3); ok = (tri[:, 0] != tri[:, 1]) & (tri[:, 1] != tri[:, 2]) & (tri[:, 0] != tri[:, 2]); tri = tri[ok]; keep = np.repeat(ok, 3)
        me = bpy.data.meshes.new(name); W = P[pick]; me.from_pydata(np.c_[W[:, 0], -W[:, 2], W[:, 1]].tolist(), [], tri.tolist()); me.update()
        assert len(me.polygons) == len(tri)
        me.polygons.foreach_set('use_smooth', [True] * len(tri)); n = N[keep]; me.normals_split_custom_set(np.c_[n[:, 0], -n[:, 2], n[:, 1]].tolist())
        me.attributes.new('Col', 'FLOAT_COLOR', 'CORNER').data.foreach_set('color', np.c_[C[keep], np.ones(keep.sum())].ravel())
        for k, x in (('glow', G), ('leaf', L)): me.attributes.new(k, 'FLOAT', 'POINT').data.foreach_set('value', x[pick])
        ob = bpy.data.objects.new(name, me); ob['ground'], ob['reach'], ob['dark'] = self.ground, self.reach, self.dark; me.materials.append(material()); return ob


def material():
    """Shows the colours and the light of a model in Blender. The game has its own."""
    m = bpy.data.materials.get('carapace')
    if m: return m
    m = bpy.data.materials.new('carapace'); t = m.node_tree; b = t.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = .85
    c = t.nodes.new('ShaderNodeAttribute'); c.attribute_name = 'Col'; g = t.nodes.new('ShaderNodeAttribute'); g.attribute_name = 'glow'; x = t.nodes.new('ShaderNodeMath'); x.operation = 'MAXIMUM'; x.inputs[1].default_value = 0
    t.links.new(c.outputs['Color'], b.inputs['Base Color']); t.links.new(c.outputs['Color'], b.inputs['Emission Color']); t.links.new(g.outputs['Fac'], x.inputs[0]); t.links.new(x.outputs[0], b.inputs['Emission Strength']); return m


# ---- export --------------------------------------------------------------------
def read(ob):
    """Corners of a Blender object, in the coordinates of the game, with the shade between parts worked into the colours."""
    deps = bpy.context.evaluated_depsgraph_get(); me = ob.evaluated_get(deps).to_mesh(); me.calc_loop_triangles(); M = np.array(ob.matrix_world)
    tl = np.array([t.loops for t in me.loop_triangles]).ravel(); tv = np.array([t.vertices for t in me.loop_triangles]).ravel()
    V = np.array([v.co for v in me.vertices]) @ M[:3, :3].T + M[:3, 3]; N = np.array([tuple(n.vector) for n in me.corner_normals])[tl] @ np.linalg.inv(M[:3, :3]); N /= np.linalg.norm(N, axis=1)[:, None] + 1e-9
    def values(name, least):
        a = me.attributes.get(name)
        if a is None: return np.full((len(tl), 4), least)
        col = a.data_type in ('FLOAT_COLOR', 'BYTE_COLOR'); x = np.empty(len(a.data) * (4 if col else 1)); a.data.foreach_get('color' if col else 'value', x); x = x.reshape(len(a.data), -1); return x[tl if a.domain == 'CORNER' else tv]
    flip = lambda x: np.c_[x[:, 0], x[:, 2], -x[:, 1]]
    P, N = flip(V)[tv], flip(N); C = values('Col', .8)[:, :3]; G = values('glow', 0.)[:, 0]; L = values('leaf', 0.)[:, 0]
    key, first, back = np.unique(np.round(np.c_[P, N, C], 4), axis=0, return_index=True, return_inverse=True); light = shade(P, N[first], P[first], G[first], ob.get('ground', True), ob.get('reach', .9), ob.get('dark', .62))
    return P, N, C * light[back.ravel()][:, None], G, L


RAYS = [Vector((math.cos(i * 2.39996) * math.sqrt((i + .5) / 40), math.sin(i * 2.39996) * math.sqrt((i + .5) / 40), math.sqrt(1 - (i + .5) / 40))) for i in range(40)]
def shade(P, N, at, G, ground, reach, dark):
    """How much open sky each point sees: 1 in the open, less in corners."""
    tree = BVHTree.FromPolygons([tuple(p) for p in P], [(i, i + 1, i + 2) for i in range(0, len(P), 3)]); out = np.ones(len(at)); floor = min(0, P[:, 1].min()) if ground else -1e9
    for i, (p, n) in enumerate(zip(at, N)):
        n = Vector(n); o = Vector(p) + n * .006; turn = n.to_track_quat('Z', 'Y'); hit = 0
        for r in RAYS:
            d = turn @ r; far = tree.ray_cast(o, d, reach)[3]
            if d.y < 0 and (o.y - floor) / -d.y < (far if far is not None else reach): far = max(0, (o.y - floor) / -d.y)
            if far is not None: hit += 1 - far / reach
        out[i] = 1 - min(1, 1.5 * hit / len(RAYS)) * dark * (.35 if G[i] > 0 else 1)
    return out
