// Decorations she can wear. Only for the eye.
import { part, merge, box, cyl, cone, ico, ball, dome, torus } from './kit.js';

const TAU = Math.PI * 2, GAY = ['#e8694a', '#f2c14e', '#6fb3c9', '#e79ab3', '#f6efe0'], ROPE = '#6b4f3a';
/** Nothing worn sways like a leaf, whatever its colour. */
const worn = a => { for (const g of a) g.attributes.leaf.array.fill(0); return merge(a); };
const flower = (x, y, z, c, k = 1) => [...[0, 1, 2, 3, 4].map(i => part(ico(.1 * k), c, { p: [x, y + Math.sin(i / 5 * TAU) * .13 * k, z + Math.cos(i / 5 * TAU) * .13 * k] })), part(ico(.08 * k), '#ffd76a', { p: [x + Math.sign(x || 1) * .03, y, z], glow: .3 })];

/** Poles along the edge of the shell with a line between them. kind: 1 flags, 2 lanterns, 3 both. */
function rim(kind, at) {
  const a = [], N = 14, H = 1.25, top = i => { const p = at(.965, (i % N + .5) / N * TAU); p.y += H; return p; };
  for (let i = 0; i < N; i++) {
    const p = top(i), q = top(i + 1), yaw = Math.atan2(-(q.z - p.z), q.x - p.x), side = Math.hypot(q.x - p.x, q.z - p.z), M = 6;
    a.push(part(cyl(.035, .05, H + .2, 5), ROPE, { p: [p.x, p.y - H / 2 - .08, p.z] }), part(ico(.075), '#f2c14e', { p: [p.x, p.y + .05, p.z] }));
    const sag = k => { const u = k / M; return [p.x + (q.x - p.x) * u, p.y - Math.sin(u * Math.PI) * .26, p.z + (q.z - p.z) * u]; };
    for (let k = 0; k < M; k++) { const u = sag(k), v = sag(k + 1), dy = v[1] - u[1]; a.push(part(box(side / M * 1.04, .022, .022), ROPE, { p: [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2, (u[2] + v[2]) / 2], r: [0, yaw, Math.atan2(dy, side / M)] })); }
    for (let k = 1; k < M; k++) { const [x, y, z] = sag(k), lamp = kind === 2 ? k % 2 === 0 : kind === 3 && k % 2 === 0;
      if (lamp) a.push(part(ball(.105, 7, 5), kind === 3 ? GAY[(i + k) % 4] : '#ffcf7a', { p: [x, y - .13, z], glow: 1.1 }), part(cyl(.05, .05, .05, 5), ROPE, { p: [x, y - .02, z] }));
      else if (kind !== 2) a.push(part(cone(.15, .34, 3), GAY[(i * 5 + k) % GAY.length], { p: [x, y - .17, z], r: [Math.PI, yaw, 0], s: [1, 1, .16] })); }
  }
  return worn(a);
}
const HEAD = [null, () => { // straw hat
  const a = [part(cyl(1.02, 1.12, .07, 16), '#e6c67c', { p: [0, 0, 0], jit: .03 }), part(cyl(.5, .64, .46, 12), '#efd391', { p: [0, .25, 0], jit: .02 }), part(cyl(.655, .665, .13, 12), '#c4553f', { p: [0, .1, 0] })];
  return [worn([...a, ...flower(0, .16, .7, '#f6efe0', .8)]), [.5, .98, 0], .12];
}, () => { // flowers
  const a = [part(torus(.84, .07, 5, 18), '#5f8f55', { r: [Math.PI / 2, 0, 0] })]; for (let i = 0; i < 11; i++) { const t = i / 11 * TAU, c = [GAY[3], '#fff6e6', '#f2c14e', '#c9a4e8'][i % 4]; a.push(part(ico(.17), c, { p: [Math.cos(t) * .86, .06, Math.sin(t) * .86], jit: .03, seed: i }), part(ico(.075), '#ffd76a', { p: [Math.cos(t) * .96, .14, Math.sin(t) * .96], glow: .3 })); }
  return [worn(a), [.62, .95, 0], .1];
}, () => { // a sprout
  const a = [part(cyl(.035, .05, .62, 5), '#7ba65c', { p: [0, .3, 0] })]; for (const s of [-1, 1]) a.push(part(ico(.26, 1), s > 0 ? '#9ccf62' : '#86bd58', { p: [0, .68, s * .27], r: [s * .5, 0, 0], s: [.7, .28, 1.15] }));
  return [worn(a), [.6, 1.05, 0], 0];
}, () => { // gold
  const a = [part(cyl(.56, .52, .24, 10), '#f0bd45', { glow: .15 })]; for (let i = 0; i < 6; i++) { const t = i / 6 * TAU; a.push(part(cone(.15, .36, 4), '#f0bd45', { p: [Math.cos(t) * .48, .27, Math.sin(t) * .48], glow: .15 }), part(ico(.07), i % 2 ? '#e8694a' : '#6fd0ff', { p: [Math.cos(t) * .48, .48, Math.sin(t) * .48], glow: .7 })); }
  return [worn(a), [.5, 1.13, 0], .1];
}];
const ring = (r, t, c, o = {}) => part(torus(r, t, 6, 18), c, { r: [0, Math.PI / 2, 0], ...o });
const NECK = [null, () => worn([ring(.9, .19, '#c4553f', { jit: .02 }), ring(.93, .13, '#f1e3c4', { p: [.2, 0, 0] }), ring(.91, .13, '#c4553f', { p: [.36, 0, 0] }),
  part(box(.14, 1.15, .42), '#c4553f', { p: [.2, -.7, .86], r: [-.1, 0, 0] }), part(box(.15, .16, .43), '#f1e3c4', { p: [.2, -1, .89], r: [-.1, 0, 0] })]),
() => { const a = [ring(.95, .07, '#5f8f55')]; for (let i = 0; i < 15; i++) { const t = i / 15 * TAU, c = ['#e79ab3', '#fff6e6', '#f2a35a', '#f2c14e'][i % 4]; a.push(part(ico(.2), c, { p: [i % 2 * .08, Math.cos(t) * .99, Math.sin(t) * .99], jit: .03, seed: i }), part(ico(.085), '#ffd76a', { p: [.16, Math.cos(t) * 1.03, Math.sin(t) * 1.03], glow: .3 })); } return worn(a); },
() => worn([ring(.92, .09, '#7a4632'), part(cyl(.17, .36, .42, 9), '#e2ab45', { p: [0, -1.28, 0] }), part(dome(.17, 9, 3), '#e2ab45', { p: [0, -1.07, 0] }), part(torus(.35, .035, 5, 12), '#f4cf7c', { p: [0, -1.46, 0], r: [Math.PI / 2, 0, 0] }), part(ico(.1), '#7a4632', { p: [0, -1.52, 0] })])];
export const lamp = c => merge([part(cyl(.015, .015, .5, 4), '#5d3f2c', { p: [0, -.25, 0] }), part(cyl(.22, .26, .09, 6), '#5d3f2c', { p: [0, -.5, 0] }), part(cyl(.18, .18, .38, 6), c, { p: [0, -.72, 0], glow: 1.1 }), part(cyl(.25, .2, .08, 6), '#5d3f2c', { p: [0, -.94, 0] })]);
export const GEAR = { rim, head: i => HEAD[i]?.(), neck: i => NECK[i]?.() };
