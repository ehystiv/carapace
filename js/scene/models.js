// The ten garden models, the keepers and the spirit. Units: 1 ≈ one keeper's height × 2.5.
import { part, merge, sway, box, cyl, cone, ico, ball, dome, torus, oct, rng } from './kit.js';

const W = '#7a5236', W2 = '#5d3f2c', GR = '#5f8f55', GR2 = '#8fb562', STONE = '#8b8791', WARM = '#ffc46b';
const cache = {};
const once = (k, f) => () => (cache[k] ??= f());

const moss = once('moss', () => {
  const R = rng(3), a = [];
  const spots = [[0, 0, .34], [.36, .12, .24], [-.3, .2, .27], [.08, -.36, .25], [-.22, -.24, .2], [.3, -.24, .17]];
  spots.forEach(([x, z, r], i) => a.push(part(ico(r, 1), i % 2 ? '#5b9b5a' : '#79b35c', { p: [x, r * .3, z], s: [1, .75, 1], jit: .03, seed: i, top: '#a8d46f' })));
  for (let i = 0; i < 6; i++) { const [x, z, r] = spots[i], h = .16 + R() * .14;
    a.push(part(cyl(.012, .016, h, 4), '#a5c977', { p: [x, r + h / 2, z] }), part(ico(.045), '#b9fff0', { p: [x, r + h + .02, z], glow: 1.3 })); }
  return merge(sway(a, y => Math.min(1, Math.max(0, y) / .7) * .8)); // all of it, so that the lights stay on their stalks
});

const mushroom = once('mushroom', () => {
  const a = [], one = (x, z, h, r, c, tilt) => {
    a.push(part(cyl(r * .22, r * .34, h, 6), '#efe2cb', { p: [x, h / 2, z], r: [0, 0, tilt] }));
    a.push(part(dome(r, 9, 3), c, { p: [x - tilt * h * .5, h * .93, z], s: [1, .8, 1], glow: .55 }));
    a.push(part(cyl(r * .93, r * .4, .07, 9), '#ffe3b0', { p: [x - tilt * h * .5, h * .91, z], glow: 1 }));
    for (let i = 0; i < 4; i++) { const t = i * 1.7 + x; a.push(part(ico(r * .11), '#fff3d8', { p: [x - tilt * h * .5 + Math.cos(t) * r * .55, h * .93 + r * .62, z + Math.sin(t) * r * .55], glow: .7 })); }
  };
  one(0, 0, .85, .42, '#e8694a', .06); one(.42, .16, .5, .27, '#f08a4b', -.12); one(-.34, .26, .38, .22, '#d9554f', .1); one(.1, -.4, .3, .17, '#f2a35a', 0);
  return merge(a);
});

const net = once('net', () => {
  const a = [];
  for (const x of [-.7, .7]) a.push(part(cyl(.035, .055, 1.5, 5), W, { p: [x, .75, 0], r: [0, 0, x * -.06] }), part(ico(.07), WARM, { p: [x * .95, 1.52, 0], glow: 1 }));
  a.push(part(cyl(.02, .02, 1.4, 4), W2, { p: [0, 1.4, 0], r: [0, 0, Math.PI / 2] }));
  for (let i = 0; i < 9; i++) { const x = -.6 + i * .15, sag = Math.cos((i - 4) / 4 * 1.4) * .12; a.push(part(box(.014, .95 + sag, .014), '#d5efef', { p: [x, .92 - sag / 2, 0], glow: .15 })); }
  for (let j = 0; j < 7; j++) a.push(part(box(1.24, .014, .014), '#d5efef', { p: [0, .48 + j * .145, .01 + Math.sin(j) * .03], glow: .15 }));
  const R = rng(9); for (let i = 0; i < 11; i++) a.push(part(oct(.04), '#9ff3ff', { p: [-.58 + R() * 1.16, .48 + R() * .85, .03], glow: 1.1 }));
  a.push(part(box(1.3, .1, .26), W, { p: [0, .13, 0] }), part(box(1.2, .03, .18), '#6fd0dc', { p: [0, .185, 0], glow: .4 }));
  return merge(a);
});

const plot = once('plot', () => {
  const a = [part(box(1.5, .2, 1.1), W, { p: [0, .1, 0] }), part(box(1.38, .06, .98), '#4b352c', { p: [0, .2, 0], jit: .01 })], R = rng(5);
  for (let i = 0; i < 4; i++) { const x = -.52 + i * .35; // cabbages
    a.push(part(ico(.13, 1), '#7fb35f', { p: [x, .3, -.3], jit: .02, top: '#c4e08a', seed: i })); for (let k = 0; k < 4; k++) a.push(part(cone(.07, .2, 3), '#5f9455', { p: [x + Math.cos(k * 1.57) * .13, .27, -.3 + Math.sin(k * 1.57) * .13], r: [Math.sin(k * 1.57) * .9, 0, -Math.cos(k * 1.57) * .9] })); }
  for (const [x, z, r] of [[-.45, .26, .17], [-.1, .32, .12], [.18, .22, .14]]) a.push(part(ball(r, 7, 5), '#e88b3a', { p: [x, .22 + r * .7, z], s: [1, .78, 1] }), part(cyl(.015, .02, .09, 4), GR, { p: [x, .24 + r * 1.45, z] }));
  for (let i = 0; i < 3; i++) { const x = .42 + i * .12; a.push(part(cyl(.012, .012, .8, 4), W2, { p: [x, .58, .25] })); for (let k = 0; k < 4; k++) a.push(part(ico(.07), GR2, { p: [x + (R() - .5) * .1, .35 + k * .17, .25 + (R() - .5) * .1] })); }
  return merge(sway(a, y => Math.min(1, Math.max(0, y - .2) / .7) * .8));
});

const hive = once('hive', () => {
  const a = [part(cyl(.34, .38, .07, 8), W, { p: [0, .42, 0] })];
  for (let i = 0; i < 4; i++) { const t = i * 1.57 + .78; a.push(part(cyl(.035, .035, .42, 4), W2, { p: [Math.cos(t) * .24, .2, Math.sin(t) * .24] })); }
  [.32, .33, .29, .22, .12].forEach((r, i) => a.push(part(torus(r * .72, .085, 5, 10), i % 2 ? '#e5b04e' : '#d59b3d', { p: [0, .52 + i * .125, 0], r: [Math.PI / 2, 0, 0] })));
  a.push(part(cone(.26, .56, 9), '#dba845', { p: [0, .76, 0] }), part(ball(.07, 6, 5), '#3b2417', { p: [0, .56, .3], s: [1, 1, .4] }), part(cyl(.02, .02, .1, 4), W2, { p: [0, 1.1, 0] }));
  const flowers = [];
  for (const [x, z] of [[.45, .2], [-.42, .25], [.3, -.4]]) { flowers.push(part(cyl(.012, .012, .24, 4), GR, { p: [x, .12, z] })); for (let k = 0; k < 5; k++) flowers.push(part(ico(.045), '#f4a6c5', { p: [x + Math.cos(k * 1.256) * .06, .26, z + Math.sin(k * 1.256) * .06] })); flowers.push(part(ico(.04), WARM, { p: [x, .275, z], glow: .5 })); }
  return merge([...a, ...sway(flowers, y => Math.max(0, y) * 1.2)]);
});

const mill = once('mill', () => {
  const a = [part(cyl(.38, .56, 1.5, 8), '#e9dcc6', { p: [0, .75, 0] }), part(cyl(.6, .64, .16, 8), STONE, { p: [0, .08, 0] }), part(cone(.52, .5, 8), '#b5523f', { p: [0, 1.74, 0] }),
    part(box(.26, .46, .08), W2, { p: [0, .38, .5] }), part(box(.17, .2, .07), WARM, { p: [0, 1.06, .43], glow: 1.2 }), part(box(.07, .2, .17), WARM, { p: [.47, .8, 0], glow: 1.2 }),
    part(cyl(.05, .05, .36, 5), W2, { p: [0, 1.42, .48], r: [Math.PI / 2, 0, 0] }), part(torus(.5, .035, 4, 10), W, { p: [0, .98, 0], r: [Math.PI / 2, 0, 0] })];
  return merge(a);
});
/** Spinning part of the windmill, pivot at (0, 1.42, .66). */
export const millBlades = once('blades', () => {
  const a = [part(ico(.09), '#d9b36b')];
  for (let i = 0; i < 4; i++) { const t = i * Math.PI / 2, d = [Math.cos(t), Math.sin(t)];
    a.push(part(box(.86, .035, .03), W, { p: [d[0] * .46, d[1] * .46, 0], r: [0, 0, t] }), part(box(.62, .2, .015), '#fff1d6', { p: [d[0] * .55 - d[1] * .11, d[1] * .55 + d[0] * .11, .01], r: [0, 0, t] })); }
  return merge(a);
});

const glass = once('glass', () => {
  const a = [part(box(1.5, .16, 1), STONE, { p: [0, .08, 0] })], F = '#f3efe2', G = '#bfeee0';
  for (const x of [-.72, -.24, .24, .72]) { for (const z of [-.47, .47]) a.push(part(box(.05, .66, .05), F, { p: [x, .48, z] }));
    for (const k of [-1, 1]) a.push(part(box(.05, .05, .62), F, { p: [x, 1, k * .24], r: [k * .72, 0, 0] })); }
  a.push(part(box(1.5, .06, .06), F, { p: [0, 1.21, 0] }));
  for (const z of [-.47, .47]) a.push(part(box(1.5, .05, .05), F, { p: [0, .8, z] }), part(box(1.4, .6, .015), G, { p: [0, .48, z], glow: .32, shade: .25 }), part(box(1.42, .015, .6), '#dafcf0', { p: [0, 1, z * .51], r: [Math.sign(z) * .72, 0, 0], glow: .32, shade: .25 }));
  for (const x of [-.72, .72]) a.push(part(box(.015, .6, .9), G, { p: [x, .48, 0], glow: .32 }), part(cyl(.01, .47, .4, 3), G, { p: [x, .99, 0], r: [0, x > 0 ? Math.PI / 2 : -Math.PI / 2, 0], s: [1, 1, .05], glow: .25 }));
  for (let i = 0; i < 5; i++) a.push(part(ico(.17, 0), i % 2 ? '#ff9d6e' : '#6fae5a', { p: [-.56 + i * .28, .42 + (i % 2) * .12, (i % 3 - 1) * .2], glow: .35, jit: .03, seed: i }));
  a.push(part(cyl(.05, .05, .5, 6), '#4c4650', { p: [.52, 1.2, -.24] }));
  return merge(sway(a, 0)); // no wind behind glass
});

const tree = once('tree', () => {
  const a = [part(cyl(.17, .34, 1.7, 7), W, { p: [0, .85, 0], jit: .03 }), part(cyl(.09, .13, .8, 5), W, { p: [.32, 1.62, 0], r: [0, 0, -.8] }), part(cyl(.08, .13, .9, 5), W, { p: [-.28, 1.76, .1], r: [.1, 0, .65] })];
  [[0, 2.62, 0, .74], [.72, 2.12, .1, .5], [-.68, 2.3, .16, .56], [.1, 2.28, -.6, .5], [-.1, 2.2, .52, .4]].forEach(([x, y, z, r], i) => a.push(part(ico(r, 1), i % 2 ? '#4f8a5b' : '#639c58', { p: [x, y, z], jit: .06, top: '#a4c86a', seed: i })));
  a.push(part(cyl(.52, .46, .07, 8), W2, { p: [.12, 1.12, .3] }), part(box(.5, .46, .42), '#d8a86b', { p: [.14, 1.38, .36] }), part(cone(.48, .34, 4), '#9d4b45', { p: [.14, 1.78, .36], r: [0, Math.PI / 4, 0] }),
    part(box(.15, .17, .03), WARM, { p: [.05, 1.42, .58], glow: 1.5 }), part(box(.12, .28, .03), W2, { p: [.27, 1.31, .58] }), part(box(.03, .15, .15), WARM, { p: [.395, 1.42, .34], glow: 1.5 }));
  for (let i = 0; i < 7; i++) a.push(part(box(.2, .025, .03), '#c99a62', { p: [-.2, .14 + i * .14, .46 + (6 - i) * .012] }));
  for (const x of [-.3, -.1]) a.push(part(box(.02, 1.06, .02), W2, { p: [x, .56, .5] }));
  a.push(part(ico(.075), WARM, { p: [-.6, 1.72, .3], glow: 1.6 }), part(ico(.075), WARM, { p: [.7, 1.56, .3], glow: 1.6 }));
  return merge(a);
});

const bell = once('bell', () => {
  const a = [part(cyl(.62, .72, .18, 6), STONE, { p: [0, .09, 0] })];
  for (let i = 0; i < 4; i++) { const t = i * Math.PI / 2 + Math.PI / 4; a.push(part(cyl(.055, .075, 1.7, 5), '#8d4f42', { p: [Math.cos(t) * .5, 1, Math.sin(t) * .5] })); }
  a.push(part(box(.98, .08, .98), W2, { p: [0, 1.8, 0] }), part(cone(1.02, .36, 4), '#3f6b73', { p: [0, 2.02, 0], r: [0, Math.PI / 4, 0] }), part(cone(.6, .4, 4), '#4d7f86', { p: [0, 2.3, 0], r: [0, Math.PI / 4, 0] }), part(ico(.09), '#9ff3ff', { p: [0, 2.58, 0], glow: 1.4 }));
  for (let i = 0; i < 4; i++) { const t = i * Math.PI / 2 + Math.PI / 4; a.push(part(ico(.06), WARM, { p: [Math.cos(t) * .72, 1.72, Math.sin(t) * .72], glow: 1.3 })); }
  return merge(a);
});

/** Swinging part of the rain bell, pivot at (0, 1.76, 0). */
export const bellBody = once('clapper', () => merge([part(cyl(.2, .4, .5, 9), '#cf9440', { p: [0, -.46, 0] }), part(dome(.2, 9, 3), '#cf9440', { p: [0, -.21, 0] }), part(torus(.4, .04, 5, 10), '#eec069', { p: [0, -.7, 0], r: [Math.PI / 2, 0, 0], glow: .2 }), part(ico(.09), '#9ff3ff', { p: [0, -.78, 0], glow: .9 })]));

const moon = once('moon', () => {
  const a = [part(ico(.5, 2), '#ffdf9c', { p: [0, 3.5, 0], glow: .6, jit: .012, shade: .06 })], R = rng(12);
  for (let i = 0; i < 7; i++) { const t = R() * 6.28, y = R() * 1.4 - .7, r = Math.sqrt(1 - y * y); a.push(part(cyl(.07 + R() * .07, .05, .03, 7), '#e2c78f', { p: [Math.cos(t) * r * .49, 3.5 + y * .49, Math.sin(t) * r * .49], r: [Math.sin(t) * r * 1.5, 0, -Math.cos(t) * r * 1.5], glow: .5 })); }
  for (let i = 0; i < 15; i++) a.push(part(cyl(.012, .012, .2, 3), '#f2d9a0', { p: [Math.sin(i * .5) * .05, .32 + i * .18, 0] }));
  a.push(part(cyl(.05, .07, .36, 5), W, { p: [0, .18, 0] }), part(torus(.09, .025, 4, 8), '#f2d9a0', { p: [0, .3, 0], r: [Math.PI / 2, 0, 0] }), part(cyl(.3, .36, .06, 7), STONE, { p: [0, .03, 0] }));
  return merge(a);
});

export const GARDEN = [moss, mushroom, net, plot, hive, mill, glass, tree, bell, moon];

/** Keepers: little cloaked figures. Cloak colour tells the job. */
export const keeper = (color, tool) => (cache['k' + tool] ??= (() => {
  const a = [part(cone(.17, .42, 7), color, { p: [0, .21, 0] }), part(ball(.1, 7, 5), '#f1c9a1', { p: [0, .46, .015] }), part(cone(.135, .24, 7), color, { p: [0, .56, -.025], r: [-.25, 0, 0] })];
  if (tool === 0) a.push(part(cyl(.012, .012, .5, 4), W2, { p: [.19, .27, .04] }), part(box(.12, .03, .03), '#b9b6bd', { p: [.19, .52, .06] }));
  if (tool === 1) a.push(part(cyl(.012, .015, .62, 4), W2, { p: [.19, .31, .06] }), part(ico(.06), WARM, { p: [.19, .65, .06], glow: 1.8 }));
  if (tool === 2) a.push(part(box(.19, .02, .13), '#f3e6c8', { p: [0, .3, .2], r: [.5, 0, 0], glow: .15 }));
  for (const g of a) g.attributes.leaf.array.fill(0); // a green coat is not a leaf: it must not sway in the wind
  return merge(a);
})());
