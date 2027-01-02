// The garden, the keepers and the pieces of the tortoise, made in Blender. Units: 1 ≈ one keeper's height × 2.5.
import * as T from '../../vendor/three.min.js';
import { merge } from './kit.js';
import { unpack } from './mesh.js';
import MESH from './garden-mesh.js';
import BODY from './body-mesh.js';

const cache = {};
/** A model and its light version: fewer triangles, for things far away, for slow devices and for measures on the shell. */
const model = (name, from = MESH) => lite => (cache[lite ? name + '~' : name] ??= unpack(from[lite ? name + '~' : name]));

export const GARDEN = ['moss', 'mushroom', 'net', 'plot', 'hive', 'mill', 'glass', 'tree', 'bell', 'moon'].map(name => model(name));
/** Spinning part of the windmill, pivot at (0, 1.42, .68). Swinging part of the rain bell, pivot at (0, 1.76, 0). */
export const millBlades = model('blades'), bellBody = model('clapper');

/** Pieces of the tortoise and of the keepers, by name. */
export const body = Object.fromEntries(Object.keys(BODY).filter(name => !name.endsWith('~')).map(name => [name, model(name, BODY)]));

/** Keepers: little cloaked figures. Cloak colour tells the job, and so does what they carry. */
export const keeper = (color, tool, lite) => (cache[`keeper ${tool} ${!!lite}`] ??= (() => {
  const robe = body.robe(lite).clone(), a = robe.attributes.color.array, c = new T.Color(color); for (let i = 0; i < a.length; i += 3) { a[i] *= c.r; a[i + 1] *= c.g; a[i + 2] *= c.b; }
  const own = [body.hoe, body.staff, body.book][tool]; return merge([robe, body.figure(lite), ...own ? [own(lite)] : []]);
})());
