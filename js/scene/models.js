// The garden, the keepers and the pieces of the tortoise, made in Blender. Units: 1 ≈ one keeper's height × 2.5.
import * as T from '../../vendor/three.min.js';
import { merge } from './kit.js';
import { unpack } from './mesh.js';
import MESH from './garden-mesh.js';
import BODY from './body-mesh.js';
import EXTRAS from './extras-mesh.js';

const cache = {};
/** A model and its light version: fewer triangles, for things far away, for slow devices and for measures on the shell. */
export const model = (name, from = MESH) => lite => (cache[lite ? name + '~' : name] ??= unpack(from[lite ? name + '~' : name]));

export const GARDEN = ['moss', 'mushroom', 'net', 'plot', 'hive', 'mill', 'glass', 'tree', 'bell', 'moon'].map(name => model(name));
/** Spinning part of the windmill, pivot at (0, 1.42, .68). Swinging part of the rain bell, pivot at (0, 1.76, 0). */
export const millBlades = model('blades'), bellBody = model('clapper');

/** Pieces of the tortoise and of the keepers, by name. */
export const body = Object.fromEntries(Object.keys(BODY).filter(name => !name.endsWith('~')).map(name => [name, model(name, BODY)]));

/** Things that come and go: spirit, egg, food. They have no light version. */
export const extra = Object.fromEntries(Object.keys(EXTRAS).map(name => [name, model(name, EXTRAS)]));
/** The same model in a colour: white parts take it in full, grey ones a darker tone. */
export const tinted = (g, color) => { g = g.clone(); const a = g.attributes.color.array, c = new T.Color(color); for (let i = 0; i < a.length; i += 3) { a[i] *= c.r; a[i + 1] *= c.g; a[i + 2] *= c.b; } return g; };
/** Keepers: little cloaked figures. Cloak colour tells the job, and so does what they carry. */
export const keeper = (color, tool, lite) => (cache[`keeper ${tool} ${!!lite}`] ??= (() => {
  const own = [body.hoe, body.staff, body.book][tool]; return merge([tinted(body.robe(lite), color), body.figure(lite), ...own ? [own(lite)] : []]);
})());
