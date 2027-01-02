// Decorations she can wear, made in Blender (tools/blender/gear.py). Only for the eye.
import * as T from '../../vendor/three.min.js';
import { merge } from './kit.js';
import { model, tinted } from './models.js';
import MESH from './gear-mesh.js';

const TAU = Math.PI * 2, GAY = ['#e8694a', '#f2c14e', '#6fb3c9', '#e79ab3', '#f6efe0'];
const piece = Object.fromEntries(Object.keys(MESH).filter(name => !name.endsWith('~')).map(name => [name, model(name, MESH)]));

/** Poles along the edge of the shell with a line between them. kind: 1 flags, 2 lanterns, 3 both, 4 blue drops, 5 coral flags and pearls. */
function rim(kind, at, lite) {
  const a = [], N = 14, H = 1.25, M = 6, up = new T.Vector3(0, 1, 0), foot = i => at(.965, (i % N + .5) / N * TAU);
  for (let i = 0; i < N; i++) {
    const p = foot(i), d = foot(i + 1).sub(p), turn = new T.Quaternion().setFromAxisAngle(up, Math.atan2(-d.z, d.x)), long = Math.hypot(d.x, d.z);
    const put = (g, u, y, wide = 1) => a.push(g.clone().applyMatrix4(new T.Matrix4().compose(p.clone().addScaledVector(d, u).add(new T.Vector3(0, y, 0)), turn, new T.Vector3(wide, 1, 1))));
    put(piece.pole(lite), 0, 0); put(piece.rope(lite), 0, H, long);
    for (let k = 1; k < M; k++) { const y = H - Math.sin(k / M * Math.PI) * .26;
      const c = { 3: GAY[(i + k) % 4], 4: ['#7fd4ff', '#4fa8e8'][k / 2 % 2], 5: '#ffe3d6' }[kind] ?? '#ffcf7a';
      if (kind > 1 && k % 2 === 0) { put(tinted(piece.bulb(lite), c), k / M, y); put(piece.cap(lite), k / M, y); }
      else if (kind !== 2 && kind !== 4) put(tinted(piece.flag(lite), kind === 5 ? ['#ff7f6b', '#f2a0a8', '#ff9f5e'][(i + k) % 3] : GAY[(i * 5 + k) % GAY.length]), k / M, y); }
  }
  return merge(a);
}
/** On the head: model, place, and how far it leans. */
const HEAD = [null, [piece.hat, [.5, .98, 0], .12], [piece.wreath, [.62, .95, 0], .1], [piece.sprout, [.6, 1.05, 0], 0], [piece.crown, [.5, 1.13, 0], .1], [piece.lily, [.55, .98, 0], .08], [piece.rainbow, [.45, .95, 0], .06]], NECK = [null, piece.scarf, piece.garland, piece.chime, piece.beads];
export const lamp = (c, lite) => merge([piece.holder(lite), tinted(piece.pane(lite), c)]);
/** The models are copies, so that whoever wears them can throw them away. */
export const GEAR = { rim, head: (i, lite) => HEAD[i] && [HEAD[i][0](lite).clone(), ...HEAD[i].slice(1)], neck: (i, lite) => NECK[i]?.(lite).clone() };
