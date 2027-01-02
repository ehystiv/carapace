// The ten garden models, made in Blender, and the keepers. Units: 1 ≈ one keeper's height × 2.5.
import { part, merge, box, cyl, cone, ico, ball } from './kit.js';
import { unpack } from './mesh.js';
import MESH from './garden-mesh.js';

const W2 = '#5d3f2c', WARM = '#ffc46b', cache = {};
/** A model and its light version: fewer triangles, for things far away, for slow devices and for measures on the shell. */
const model = name => lite => (cache[lite ? name + '~' : name] ??= unpack(MESH[lite ? name + '~' : name]));

export const GARDEN = ['moss', 'mushroom', 'net', 'plot', 'hive', 'mill', 'glass', 'tree', 'bell', 'moon'].map(model);
/** Spinning part of the windmill, pivot at (0, 1.42, .68). Swinging part of the rain bell, pivot at (0, 1.76, 0). */
export const millBlades = model('blades'), bellBody = model('clapper');

/** Keepers: little cloaked figures. Cloak colour tells the job. */
export const keeper = (color, tool) => (cache['k' + tool] ??= (() => {
  const a = [part(cone(.17, .42, 7), color, { p: [0, .21, 0] }), part(ball(.1, 7, 5), '#f1c9a1', { p: [0, .46, .015] }), part(cone(.135, .24, 7), color, { p: [0, .56, -.025], r: [-.25, 0, 0] })];
  if (tool === 0) a.push(part(cyl(.012, .012, .5, 4), W2, { p: [.19, .27, .04] }), part(box(.12, .03, .03), '#b9b6bd', { p: [.19, .52, .06] }));
  if (tool === 1) a.push(part(cyl(.012, .015, .62, 4), W2, { p: [.19, .31, .06] }), part(ico(.06), WARM, { p: [.19, .65, .06], glow: 1.8 }));
  if (tool === 2) a.push(part(box(.19, .02, .13), '#f3e6c8', { p: [0, .3, .2], r: [.5, 0, 0], glow: .15 }));
  for (const g of a) g.attributes.leaf.array.fill(0); // a green coat is not a leaf: it must not sway in the wind
  return merge(a);
})());
