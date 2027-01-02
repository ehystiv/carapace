// The animals that can live on the shell, one at a time, made in Blender (tools/blender/pets.py). They look towards +z and stay within the room that paths.js keeps free.
import { unpack } from './mesh.js';
import MESH from './pets-mesh.js';

/** Joint of the wings and how fast they beat. */
const WINGS = { firefly: [[.03, .56, .04], 19], moth: [[.05, .52, .06], 8], bat: [[.09, .52, -.01], 11] };
/** How each one moves: steps a second, height of a hop, how fast it goes, share of the time on the move; `side`: walks sideways; `fly`: never lands. */
const GAIT = { walk: [5, .035, .8, .5], crawl: [2, .006, .3, .7], hop: [3.2, .16, 1, .45], side: [7, .02, .9, .5], fly: [1.6, .06, .8, .75] };
const MOVES = { snail: 'crawl', grub: 'crawl', chameleon: 'crawl', frog: 'hop', rabbit: 'hop', crow: 'hop', owl: 'hop', squirrel: 'hop', crab: 'side', firefly: 'fly', moth: 'fly', bat: 'fly' };
export const gait = id => { const k = MOVES[id] ?? 'walk', [rate, high, pace, busy] = GAIT[k]; return { kind: k, rate, high, pace, busy }; };

const cache = {};
/** Wider than its room: make it smaller. */
const fit = g => { const p = g.attributes.position; let r = 0; for (let i = 0; i < p.count; i++) r = Math.max(r, Math.hypot(p.getX(i), p.getZ(i))); if (r > .34) g.scale(.34 / r, .34 / r, .34 / r); return g; };
export const petBody = id => (cache[id] ??= fit(unpack(MESH[id])));
/** The model is the wing on the side of +x. The other one is its mirror image, with the triangles turned round. */
const wing = (id, k) => (cache[id + k] ??= (() => { const g = unpack(MESH[id + '_wing']); if (k < 0) { for (const a of [g.attributes.position, g.attributes.normal]) for (let i = 0; i < a.count; i++) a.setX(i, -a.getX(i)); const x = g.index.array; for (let i = 0; i < x.length; i += 3) [x[i], x[i + 1]] = [x[i + 1], x[i]]; } return g; })());
/** Wings that beat: { at: [x, y, z] of the joint, geo, side, rate }, or none. */
export const petWings = id => (WINGS[id] ? [-1, 1].map(k => ({ at: [WINGS[id][0][0] * k, WINGS[id][0][1], WINGS[id][0][2]], geo: wing(id, k), side: k, rate: WINGS[id][1] })) : []);
