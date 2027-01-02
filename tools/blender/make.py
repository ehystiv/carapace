"""Models of the game, made with Blender.

    python3 -m venv /tmp/blender && /tmp/blender/bin/pip install bpy==5.3.1
    /tmp/blender/bin/python tools/blender/make.py                       every model
    /tmp/blender/bin/python tools/blender/make.py --only tree,moss      some of them, the others stay as they are
    ... --save /tmp/carapace.blend                                      also keep the scene, to look at it or change it in Blender
    ... --from /tmp/carapace.blend                                      take the models from that file instead of the scripts

Each model has a full version and a light one (`name~`), for things far away and for slow devices.
"""
import json, os, re, sys
from concurrent.futures import ProcessPoolExecutor
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import kit, pack
import body, extras, garden, gear, lands, pets
SETS = {'garden': (garden.GARDEN, 'The things of the garden.'), 'lands': (lands.LANDS, 'The things on the land, region by region.'), 'body': (body.BODY, 'The tortoise and the keepers.'), 'gear': (gear.GEAR, 'What the tortoise can wear.'), 'pets': (pets.PETS, 'The animals on the shell.'), 'extras': (extras.EXTRAS, 'Things that come and go.')}
LIGHT = lambda kind: (True, False) if kind not in ('pets', 'extras') else (True,)  # only one of these at a time is in sight: they need no light version
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'js', 'scene')
arg = lambda k: sys.argv[sys.argv.index(k) + 1] if k in sys.argv else None


def build(job):
    kind, i, full, blend = job; kit.FULL = full; f = SETS[kind][0][i]; name = f.__name__ + ('' if full else '~')
    if blend:
        if bpy.data.filepath != os.path.abspath(blend): bpy.ops.wm.open_mainfile(filepath=os.path.abspath(blend))
        ob = bpy.data.objects[name]; ob.location = (0, 0, 0); bpy.context.view_layer.update()
    else: ob = f().to_blender(name); bpy.context.scene.collection.objects.link(ob); bpy.context.view_layer.update()
    return kind, name, pack.pack(*kit.read(ob), bits=10 if kind not in ('garden', 'body') else 11)


if __name__ == '__main__':
    names = [f.__name__ for l, _ in SETS.values() for f in l]; assert len(names) == len(set(names)), [n for n in names if names.count(n) > 1]
    only = arg('--only'); only = only and only.split(','); jobs = [(k, i, full, arg('--from')) for k, (l, _) in SETS.items() for i, f in enumerate(l) for full in LIGHT(k) if not only or f.__name__ in only]
    with ProcessPoolExecutor() as pool: done = list(pool.map(build, jobs))
    for kind, (l, what) in SETS.items():
        path = os.path.join(OUT, f'{kind}-mesh.js'); new = {n: m for k, n, m in done if k == kind}
        if not new: continue
        old = {k: json.loads(v) for k, v in re.findall(r'^  "([^"]+)": (\{.*\}),$', open(path, encoding='utf-8').read(), re.M)} if os.path.exists(path) else {}
        pack.write(path, {n: new.get(n) or old[n] for f in l for n in (f.__name__, f.__name__ + '~') if n in new or n in old}, what)
        for n, m in new.items(): print(f"{n:16} {m['t']:6} triangles {m['v']:6} points {len(m['d']) // 1024:4} KB")
    if arg('--save'):
        bpy.ops.wm.read_factory_settings(use_empty=True); row = 0
        for kind, (l, _) in SETS.items():
            box = bpy.data.collections.new(kind); bpy.context.scene.collection.children.link(box); far = bpy.data.collections.new(kind + ' (light)'); bpy.context.scene.collection.children.link(far); x = 0
            for f in l:
                for full in LIGHT(kind):
                    kit.FULL = full; ob = f().to_blender(f.__name__ + ('' if full else '~')); (box if full else far).objects.link(ob)
                    if full: wide = max(ob.dimensions.x, 1.5); x += wide * .6
                    ob.location = (x, row if full else row - 4, 0)
                x += wide * .6
            row += 60
        bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(arg('--save')), compress=True)
