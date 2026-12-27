// The land that scrolls past: terrain strips, props per region, sky and weather.
import * as T from '../../vendor/three.min.js';
import { part, merge, MAT, box, cyl, cone, ico, oct, torus, dome, hash, rng } from './kit.js';

// top/mid/low: sky; g1/g2: ground; sun: colour, strength; fill: strength of soft light; ui: accent for the interface
export const PALETTE = [
  { top: '#2c2f55', mid: '#a9738c', low: '#f0ae8c', g1: '#6f6475', g2: '#8d7a80', sun: '#ffc09a', si: 2.4, fill: 1.25, stars: .35, aurora: 0, fog: [38, 120], drift: 'ash', path: '#94828a' },
  { top: '#3a4a7c', mid: '#e58f63', low: '#ffd08a', g1: '#c26f43', g2: '#e09a5a', sun: '#ffcf8f', si: 3, fill: 1.3, stars: .1, aurora: 0, fog: [44, 135], drift: 'sand', path: '#e3a566' },
  { top: '#16323f', mid: '#4f8a87', low: '#c9d9a8', g1: '#4e6a5e', g2: '#6f8c70', sun: '#e8f0b4', si: 2.3, fill: 1.2, stars: .3, aurora: 0, fog: [30, 105], drift: 'fly', path: '#7f8f74' },
  { top: '#22405a', mid: '#7ba9a0', low: '#f3dfa8', g1: '#4f7050', g2: '#7d9a58', sun: '#fff0b8', si: 2.6, fill: 1.35, stars: .1, aurora: 0, fog: [34, 115], drift: 'fly', path: '#8b9a63', water: '#5f9f9e' },
  { top: '#1c1e44', mid: '#7d4a78', low: '#f29a5e', g1: '#a07a58', g2: '#c39a68', sun: '#ffb070', si: 2.5, fill: 1.15, stars: .7, aurora: 0, fog: [36, 120], drift: 'sand', path: '#c8a273' },
  { top: '#2f5490', mid: '#8fb2d6', low: '#e2dfe6', g1: '#9db6d2', g2: '#d5e2f0', sun: '#fff0dc', si: 2.3, fill: 1.35, stars: .1, aurora: .15, fog: [28, 100], drift: 'snow', path: '#dbe6f0' },
  { top: '#0d0f2c', mid: '#3b2f6e', low: '#7f6bb8', g1: '#39335f', g2: '#574a86', sun: '#b9c4ff', si: 2.3, fill: 1.25, stars: 1, aurora: 1, fog: [36, 125], drift: 'spark', path: '#655a94' },
  { top: '#5c79b0', mid: '#e8b3c0', low: '#ffe9d6', g1: '#e2ccd0', g2: '#f7ebe6', sun: '#ffe4cc', si: 2.4, fill: 1.3, stars: 0, aurora: 0, fog: [50, 150], drift: 'none', path: '#f3e2e0', water: '#eba8b8' },
  { top: '#3f74a8', mid: '#ffc79a', low: '#fff0c4', g1: '#dcb98a', g2: '#efd5a6', sun: '#ffe0a8', si: 3, fill: 1.4, stars: 0, aurora: 0, fog: [70, 190], drift: 'spark', path: '#efd3a4', water: '#3f9db0' },
];

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function noise(x, z) { const xi = Math.floor(x), zi = Math.floor(z), u = smooth(0, 1, x - xi), v = smooth(0, 1, z - zi);
  return (hash(xi, zi) * (1 - u) + hash(xi + 1, zi) * u) * (1 - v) + (hash(xi, zi + 1) * (1 - u) + hash(xi + 1, zi + 1) * u) * v; }

function ground(b, x, z) {
  const away = smooth(6.5, 26, Math.abs(z)), far = smooth(20, 85, -z);
  const n = noise(x * .06, z * .06), m = noise(x * .17 + 40, z * .17);
  let h = away * (n * 5 - 1) + far * noise(x * .025 + 9, z * .02) * 26 + m * .35;
  if (b === 1) h = away * (Math.abs(Math.sin(x * .05 + z * .11 + n * 2)) * 5) + far * n * 14 + m * .15;
  if (b === 3) h = away * (n * 5.4 - 2.7) + far * n * 12 + m * .3;
  if (b === 4) h = away * (n * 3.5 - .5) + far * n * 9 + m * .2;
  if (b === 5) h = away * (n * 7) + far * noise(x * .04, z * .03) * 44 + m * .3;
  if (b === 7) h = away * (n * 1.1 - .55) + m * .06;
  if (b === 8) h = m * .3 + smooth(9, 30, z) * n * 4 - smooth(8, 20, -z) * 5;
  return h;
}

// ---- props -------------------------------------------------------------
const PROPS = [
  (R, y) => { const k = R(), s = .7 + R() * 1.6; // ash plain: boulders, dry shrubs, old boats
    if (k < .5) return [part(ico(s, 0), '#7d7280', { p: [0, s * .3, 0], s: [1.2, .8, 1], jit: .15, seed: s * 99, top: '#a4929a' })];
    if (k < .93) return Array.from({ length: 5 }, (_, i) => part(cyl(.02, .06, 1.2 + R(), 4), '#4f4350', { p: [Math.cos(i * 1.3) * .3, .5, Math.sin(i * 1.3) * .3], r: [Math.sin(i * 1.3) * .5, 0, -Math.cos(i * 1.3) * .5] }));
    return boat(R); },
  (R) => { const k = R(), s = 1 + R() * 1.5; // dunes: arches, wind-cut columns, cacti
    if (k < .3) return [0, 1, 2, 3].map(i => part(cyl(s * (.75 - i * .09), s * (.85 - (i % 2) * .22), s * .9, 7), i % 2 ? '#b85f3c' : '#d9824e', { p: [i * .1 * s, s * (.45 + i * .88), 0], jit: .08, seed: i + s }));
    if (k < .42) return [part(torus(2.6, .7, 6, 12), '#c96f45', { p: [0, .6, 0], r: [0, R() * 3, 0], jit: .16, s: [1, 1.15, 1] })];
    if (k < .7) return [part(cyl(.22, .28, 2, 7), '#6f9a5e', { p: [0, 1, 0] }), part(dome(.22, 7, 3), '#6f9a5e', { p: [0, 2, 0] }), part(cyl(.13, .13, .5, 6), '#6f9a5e', { p: [.36, 1.1, 0], r: [0, 0, 1.57] }), part(cyl(.13, .13, .7, 6), '#7ba667', { p: [.6, 1.45, 0] }), part(ico(.14), '#ff9db0', { p: [.6, 1.85, 0], glow: .5 })];
    return [part(ico(s * .7, 0), '#c26d45', { p: [0, .2, 0], jit: .12, s: [1.4, .7, 1], seed: s * 50, top: '#eba263' })]; },
  (R) => { const k = R(), h = 4 + R() * 6; // petrified wood
    if (k < .72) { const a = [part(cyl(.16 + h * .02, .3 + h * .06, h, 7), '#b9bdb0', { p: [0, h / 2, 0], jit: .07, seed: h, shade: .15 })];
      for (let i = 0; i < 5; i++) { const t = i * 2.4 + h, y = h * (.45 + i * .11), l = 1.1 + R() * 1.5; a.push(part(cyl(.04, .13, l, 5), '#a7ac9f', { p: [Math.cos(t) * l * .4, y + l * .28, Math.sin(t) * l * .4], r: [Math.sin(t) * .95, 0, -Math.cos(t) * .95] })); }
      if (k < .25) a.push(...[0, 1, 2].map(i => part(dome(.32 - i * .06, 7, 2), '#74e0c8', { p: [.3 + h * .05, 1 + i * .5, 0], s: [1, .5, 1], glow: .8 }))); return a; }
    if (k < .85) return [part(cyl(.4, .5, 5, 8), '#a9ae9f', { p: [0, .4, 0], r: [0, R() * 3, 1.57], jit: .08 }), part(cyl(.3, .3, 5.05, 8), '#d6cfa6', { p: [0, .4, 0], r: [0, 0, 1.57], s: [.01, 1, .01] })];
    return [part(ico(.9, 0), '#6d8a72', { p: [0, .2, 0], jit: .12, top: '#a4c07a' })]; },
  (R, y) => { const k = R(); // marsh: reeds, lily pads, willows
    if (y < -.5) return [part(cyl(.6 + R() * .5, .6, .05, 8), '#6fa35a', { p: [0, -.42 - y, 0] }), ...(k < .5 ? [part(ico(.2), '#ffd7ea', { p: [.1, -.3 - y, 0], glow: .35 })] : [])];
    if (k < .7) return Array.from({ length: 7 }, (_, i) => { const h = 1.2 + R() * 1.6, x = (R() - .5) * 1.2, z = (R() - .5) * 1.2; return [part(cyl(.02, .04, h, 4), '#7d9a4c', { p: [x, h / 2, z], r: [(R() - .5) * .2, 0, (R() - .5) * .2] }), part(cyl(.08, .08, .4, 5), '#7a4d33', { p: [x, h, z] })]; }).flat();
    if (k < .85) { const a = [part(cyl(.25, .5, 3.4, 7), '#5c4a3b', { p: [0, 1.7, 0], jit: .08 }), part(ico(1.8, 1), '#6d9a58', { p: [0, 4, 0], s: [1.25, .75, 1.25], jit: .16, top: '#b9d070' })];
      for (let i = 0; i < 12; i++) { const t = i * .52; a.push(part(cone(.18, 2 + R(), 4), '#82aa5c', { p: [Math.cos(t) * 1.9, 2.8, Math.sin(t) * 1.9], r: [Math.PI, 0, 0] })); } return a; }
    return [part(ico(.7, 0), '#7c8a70', { p: [0, .1, 0], jit: .1, top: '#a0ba68' })]; },
  (R) => { const k = R(), h = 4 + R() * 10; // buried city
    if (k < .6) { const w = 1.3 + R() * 1.3, a = [part(box(w, h, w), '#a88a70', { p: [0, h / 2 - 1, 0], r: [0, R(), 0], shade: .08 }), part(box(w * 1.16, .3, w * 1.16), '#8b6f5b', { p: [0, h - 1, 0] })];
      const top = R(); if (top < .4) a.push(part(dome(w * .6, 9, 4), '#5f8f96', { p: [0, h - .85, 0] }), part(cone(.08, .9, 4), '#eec069', { p: [0, h + w * .6 - .5, 0] })); else if (top < .7) a.push(part(cone(w * .8, w * 1.4, 4), '#a55a48', { p: [0, h - .85 + w * .7, 0], r: [0, .78, 0] }));
      for (let i = 0; i < h * .9; i++) if (R() < .75) a.push(part(box(.22, .42, w + .06), R() < .55 ? '#ffc25e' : '#4a3944', { p: [(R() - .5) * w * .7, .6 + i * .95, 0], glow: 0, }));
      for (const g of a.slice(3)) { const c = g.attributes.color; if (c.getX(0) > .8) g.attributes.glow.array.fill(1.3); } return a; }
    if (k < .78) return [-1, 1].map(s => part(cyl(.3, .36, 4, 8), '#cbb08c', { p: [s * 1.3, 1.6, 0] })).concat(part(box(3.6, .5, .8), '#bfa27e', { p: [0, 3.7, 0], r: [0, 0, R() * .1] }));
    return [part(box(1, .8, 1.4), '#a88a70', { p: [0, .1, 0], r: [R(), R(), R()] }), part(ico(.5), '#8b6f5b', { p: [1, .1, .3], jit: .1 })]; },
  (R) => { const k = R(), s = .8 + R() * .9; // snow pass
    if (k < .68) return [part(cyl(.12 * s, .2 * s, 1.2 * s, 6), '#5a4338', { p: [0, .5 * s, 0] }), ...[0, 1, 2, 3].map(i => part(cone((1.35 - i * .28) * s, 1.4 * s, 7), '#3f6b68', { p: [0, (1.3 + i * .85) * s, 0], r: [0, i, 0], top: '#f5f9ff', jit: .04, seed: i }))];
    if (k < .9) return [part(ico(s, 0), '#76839a', { p: [0, .3, 0], jit: .16, top: '#f7fbff', seed: s * 40 })];
    return [part(cyl(.5, .8, .8, 8), '#eef4fb', { p: [0, .3, 0] }), part(ico(.6, 1), '#f7fbff', { p: [0, 1.1, 0] }), part(ico(.4, 1), '#f7fbff', { p: [0, 1.9, 0] }), part(cone(.07, .5, 5), '#f08a4b', { p: [.45, 1.9, 0], r: [0, 0, -1.57] }), part(torus(.42, .1, 5, 10), '#c9524a', { p: [0, 1.6, 0], r: [1.57, 0, 0] })]; },
  (R) => { const n = 2 + Math.floor(R() * 5), c = ['#7fd8ff', '#b79bff', '#ff9fe0', '#8effd8'][Math.floor(R() * 4)]; // glass fields
    return Array.from({ length: n }, (_, i) => { const h = 1 + R() * 3.6, t = R() * 6.28, l = i ? .25 + R() * .35 : .05; return part(cyl(.02, .2 + h * .07, h, 5), c, { p: [Math.cos(t) * l * 1.8, h * .42, Math.sin(t) * l * 1.8], r: [Math.sin(t) * l, 0, -Math.cos(t) * l], glow: .42, shade: .35, seed: i }); }); },
  (R) => { const k = R(), s = .5 + R() * 1; // salt flats
    if (k < .6) return [part(cone(1.2 * s, 1.5 * s, 7), '#fffaf5', { p: [0, .6 * s, 0], jit: .05, shade: .05 })];
    if (k < .8) return boat(R);
    return [part(cyl(.05, .06, 2.4, 5), '#8b6f5b', { p: [0, 1.1, 0] }), part(box(.9, .5, .03), '#e8796b', { p: [.5, 2, 0] })]; },
  (R, y) => { const k = R(); // the sea
    if (y < -1) return [];
    if (k < .5) return [part(cyl(.12, .2, 4, 6), '#8a664a', { p: [.25, 1.9, 0], r: [0, 0, -.13], jit: .03 }), ...Array.from({ length: 7 }, (_, i) => part(cone(.32, 2.1, 3), '#6fa35a', { p: [.5 + Math.cos(i * .9) * .9, 3.75, Math.sin(i * .9) * .9], r: [Math.sin(i * .9) * 1.9, 0, -Math.cos(i * .9) * 1.9], s: [1, 1, .4], top: '#a8cc6a' }))];
    if (k < .7) return [part(ico(.2 + R() * .2), '#ffb3a0', { p: [0, .05, 0], s: [1, .5, 1], glow: .1 })];
    return [part(ico(.8, 0), '#a68f7a', { p: [0, .1, 0], jit: .12, top: '#cfd08a' })]; },
];
function boat(R) { const a = [], c = ['#9c5b4a', '#5f7f86', '#a98a5a'][Math.floor(R() * 3)], t = R() * .5 - .25;
  for (const z of [-1, 1]) a.push(part(box(3.4, .9, .1), c, { p: [0, .4, z * .55], r: [z * .35, 0, 0] })); a.push(part(box(3.2, .1, .9), '#6d5140', { p: [0, .05, 0] }), part(cyl(.05, .07, 3, 5), '#6d5140', { p: [.2, 1.6, 0], r: [0, 0, t] }), part(box(.1, .9, 1.4), c, { p: [1.7, .4, 0] }), part(box(.1, .9, 1.4), c, { p: [-1.7, .4, 0] })); return a; }

// far landmarks: one enormous thing now and then, on the horizon
function landmark(b, R) {
  const s = 1;
  if (b === 0) return [part(cyl(5, 7, 5, 9), '#5d5265', { p: [0, 0, 0], jit: .6 }), part(cyl(1.2, 2.2, 22, 8), '#6a5d70', { p: [0, 10, 0], r: [0, 0, .06] }), part(box(4.5, 2, 4.5), '#574c60', { p: [-1.2, 21, 0], r: [0, .4, .06] }), part(ico(1), '#ffc46b', { p: [-1.3, 23, 0], glow: 1.4 })]; // dead lighthouse
  if (b === 1) return [part(torus(13, 3, 7, 18), '#b3603f', { p: [0, 1, 0], r: [0, .3, 0], jit: .7 })];
  if (b === 2) return [part(cyl(2, 4.5, 26, 9), '#a3a99c', { p: [0, 12, 0], jit: .4 }), ...Array.from({ length: 9 }, (_, i) => part(cyl(.3, 1.1, 12, 6), '#979d90', { p: [Math.cos(i * .7) * 4.6, 24 + (i % 3) * 2, Math.sin(i * .7) * 4.6], r: [Math.sin(i * .7) * .9, 0, -Math.cos(i * .7) * .9] }))];
  if (b === 3) return [0, 1, 2].map(i => part(dome(6 - i, 10, 4), i % 2 ? '#8fae63' : '#6f9156', { p: [i * 9 - 9, 6 + i * 4, i * 2], s: [1.3, .5, 1.3], jit: .2 })).concat([0, 1, 2].map(i => part(cyl(.6, 1, 8 + i * 4, 7), '#d9cdb0', { p: [i * 9 - 9, 2 + i * 2, i * 2] })));
  if (b === 4) return [part(cyl(4, 5.5, 26, 10), '#8d6c62', { p: [0, 11, 0] }), part(dome(5, 12, 5), '#4f7f8a', { p: [0, 24, 0] }), part(cone(.4, 6, 5), '#eec069', { p: [0, 31, 0] }), ...Array.from({ length: 26 }, (_, i) => part(box(.7, 1.3, .4), '#ffc25e', { p: [Math.cos(i * 2.4) * 4.9, 3 + i * .75, Math.sin(i * 2.4) * 4.9], r: [0, -i * 2.4 + 1.57, 0], glow: 1.3 }))];
  if (b === 5) return [part(cone(18, 34, 7), '#7f90ad', { p: [0, 14, 0], jit: 1.2, top: '#ffffff' })];
  if (b === 6) return Array.from({ length: 6 }, (_, i) => part(cyl(.2, 2.4 - i * .2, 28 - i * 3.4, 6), i % 2 ? '#9a7fff' : '#6fcfff', { p: [Math.cos(i * 1.9) * i * 1.1, 10 - i, Math.sin(i * 1.9) * i], r: [Math.sin(i * 1.9) * .1 * i, 0, -Math.cos(i * 1.9) * .1 * i], glow: .4, shade: .3 }));
  if (b === 7) return Array.from({ length: 9 }, (_, i) => part(torus(3.4 - Math.abs(i - 4) * .35, .35, 5, 10), '#fff6ec', { p: [i * 2.3 - 9, .3, 0], r: [0, 1.57, 0] })); // whale ribs
  return [];
}

// ---- chunks ------------------------------------------------------------
const CW = 26, ZN = -96, ZF = 34;
function buildChunk(index, b) {
  const pal = PALETTE[b], nx = 13, nz = 44, pos = [], col = [], R = rng(index * 71 + b * 13 + 5);
  const g1 = new T.Color(pal.g1), g2 = new T.Color(pal.g2), pa = new T.Color(pal.path), c = new T.Color(), x0 = index * CW;
  const zs = Array.from({ length: nz + 1 }, (_, j) => { const t = j / nz; return ZF + (ZN - ZF) * (t * .55 + t * t * .45); });
  const jx = (i, j) => (i === 0 || i === nx ? 0 : (hash(x0 + i, j) - .5) * .9);
  const P = (i, j) => { const x = i / nx * CW + jx(i, j), z = zs[j] + (j && j < nz ? (hash(j, x0 + i % nx + (i === nx ? CW : 0)) - .5) * .5 : 0); const wx = x0 + i / nx * CW; return [x, ground(b, wx + jx(i, j), z), z]; };
  const tri = (p, q, r) => { pos.push(...p, ...q, ...r); const mx = (p[0] + q[0] + r[0]) / 3 + x0, mz = (p[2] + q[2] + r[2]) / 3, h = hash(mx * 3, mz * 3);
    c.copy(g1).lerp(g2, noise(mx * .13, mz * .13) * .75 + h * .25); const onPath = 1 - smooth(3.5, 7.5, Math.abs(mz)); c.lerp(pa, onPath * .75);
    for (let i = 0; i < 3; i++) col.push(c.r, c.g, c.b); };
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = P(i, j), d = P(i + 1, j), e = P(i, j + 1), f = P(i + 1, j + 1); tri(a, d, e); tri(d, f, e); }
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  geo.setAttribute('glow', new T.Float32BufferAttribute(new Float32Array(pos.length / 3), 1)); geo.computeVertexNormals(); geo.computeBoundingSphere();
  const group = new T.Group(), land = new T.Mesh(geo, MAT); land.receiveShadow = true; group.add(land);
  const parts = [], m = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0);
  const put = (list, x, z, s, sink = .15) => { const y = ground(b, x0 + x, z); m.compose(new T.Vector3(x, y - sink, z), q.setFromAxisAngle(up, R() * 6.28), new T.Vector3(s, s, s)); for (const g of list) parts.push(g.applyMatrix4(m)); };
  const n = [15, 13, 22, 26, 15, 22, 24, 9, 9][b];
  for (let i = 0; i < n; i++) { const z = R() < .25 ? 11 + R() * 13 : -9.5 - Math.pow(R(), 1.4) * 62, x = R() * CW; const y = ground(b, x0 + x, z), near = z > 10; put(PROPS[b](R, y), x, z, near ? .6 : .8 + R() * .5); }
  if (index % 4 === 0) put(landmark(b, R), 6 + R() * 12, -72, 1, 1);
  // small gravel along the path
  for (let i = 0; i < 16; i++) { const z = (R() < .5 ? -1 : 1) * (5.5 + R() * 5), x = R() * CW; put([part(ico(.08 + R() * .2), pal.g1, { jit: .03, top: pal.g2, seed: i })], x, z, 1, 0); }
  if (parts.length) { const pm = new T.Mesh(merge(parts), MAT); pm.castShadow = true; pm.receiveShadow = true; group.add(pm); }
  group.userData = { index, b };
  return group;
}

const SKY_FRAG = `
varying vec3 vDir; uniform vec3 top, mid, low, sunCol, sunDir; uniform float stars, aurora, time;
float h(vec3 p){ return fract(sin(dot(p, vec3(12.99,78.23,37.71)))*43758.5453); }
float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(vec3(i,0.)),h(vec3(i+vec2(1,0),0.)),f.x),mix(h(vec3(i+vec2(0,1),0.)),h(vec3(i+vec2(1,1),0.)),f.x),f.y); }
void main(){ vec3 d=normalize(vDir); float y=max(d.y,0.);
  vec3 c=mix(low,mid,smoothstep(0.,.2,y)); c=mix(c,top,smoothstep(.12,.62,y));
  float s=max(dot(d,sunDir),0.); c+=sunCol*(pow(s,18.)*.28+pow(s,140.)*.3); c=mix(c,vec3(1.,.96,.86),smoothstep(.9982,.9986,s));
  float cl=n2(vec2(d.x/(y+.16)*1.3+time*.006,d.z/(y+.16)*2.6)); cl=smoothstep(.55,.95,cl*.7+n2(vec2(d.x/(y+.16)*4.+time*.01,d.z/(y+.16)*6.))*.35); c=mix(c,mix(low,vec3(1.),.25),cl*.4*smoothstep(.02,.16,y)*(1.-smoothstep(.4,.8,y)));
  vec3 g=floor(d*150.); float st=step(.9972,h(g)); vec3 f=fract(d*150.)-.5; c+=stars*st*smoothstep(.45,.0,length(f))*smoothstep(.05,.35,y)*(.65+.35*sin(time*2.+h(g+3.)*40.));
  if(aurora>.01){ float a=0.; for(int i=0;i<3;i++){ float k=float(i); float w=n2(vec2(d.x*3.+time*.05+k*3.,k+time*.03)); a+=smoothstep(.1,.0,abs(y-.2-k*.09-w*.17))*(.4+.6*n2(vec2(d.x*26.+k*9.,time*.3))); } c+=aurora*a*mix(vec3(.15,.95,.65),vec3(.6,.3,1.),smoothstep(.2,.5,y))*.5; }
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
}`;

export class World {
  constructor(scene, shadowSize) {
    this.scene = scene; this.x = 0; this.region = 0; this.target = 0; this.pal = null; this.chunks = []; this.time = 0;
    this.sky = new T.Mesh(new T.SphereGeometry(300, 24, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false,
      vertexShader: 'varying vec3 vDir; void main(){ vDir=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: SKY_FRAG,
      uniforms: { top: { value: new T.Color() }, mid: { value: new T.Color() }, low: { value: new T.Color() }, sunCol: { value: new T.Color() }, sunDir: { value: new T.Vector3(-.32, .12, -1).normalize() }, stars: { value: 0 }, aurora: { value: 0 }, time: { value: 0 } } }));
    this.sky.renderOrder = -1; scene.add(this.sky);
    scene.fog = new T.Fog('#000', 40, 120);
    this.sun = new T.DirectionalLight('#fff', 2); this.sun.position.set(-16, 26, 14); this.sun.castShadow = true;
    const sc = this.sun.shadow; sc.mapSize.set(shadowSize, shadowSize); Object.assign(sc.camera, { left: -19, right: 19, top: 19, bottom: -15, near: 2, far: 75 }); sc.bias = -.0006; sc.normalBias = .06;
    this.back = new T.DirectionalLight('#fff', 1); this.back.position.set(-10, 9, -26);
    this.hemi = new T.HemisphereLight('#fff', '#555', 1); scene.add(this.sun, this.back, this.hemi);
    this.water = new T.Mesh(new T.PlaneGeometry(260, 150, 40, 22), new T.MeshStandardMaterial({ transparent: true, opacity: .82, roughness: .25, metalness: .1, flatShading: true, depthWrite: false }));
    this.water.rotation.x = -Math.PI / 2; this.water.position.set(0, -.5, -34); scene.add(this.water);
    const N = 260, p = new Float32Array(N * 3); for (let i = 0; i < N; i++) { p[i * 3] = (Math.random() - .5) * 70; p[i * 3 + 1] = Math.random() * 24; p[i * 3 + 2] = (Math.random() - .5) * 50 - 4; }
    const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(p, 3));
    const cv = document.createElement('canvas'); cv.width = cv.height = 32; const x = cv.getContext('2d'), gr = x.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, '#fff'); gr.addColorStop(.4, 'rgba(255,255,255,.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32);
    this.dust = new T.Points(pg, new T.PointsMaterial({ size: .16, map: new T.CanvasTexture(cv), transparent: true, depthWrite: false })); this.dust.frustumCulled = false; scene.add(this.dust);
  }
  /** Move to a region: at once, or let the land and the sky change gradually. */
  setRegion(r, now = false) {
    this.target = r; if (!now && this.pal) return;
    const p = PALETTE[r]; this.region = r;
    this.pal = {}; for (const k in p) this.pal[k] = typeof p[k] === 'string' && p[k][0] === '#' ? new T.Color(p[k]) : Array.isArray(p[k]) ? [...p[k]] : p[k];
    this.pal.waterA = p.water ? 1 : 0; this.pal.water = new T.Color(p.water ?? '#5f9f9e');
    for (const c of this.chunks) this.drop(c); this.chunks = []; this.fill();
  }
  drop(c) { this.scene.remove(c); c.children.forEach(m => m.geometry.dispose()); }
  fill(limit = 99) {
    const first = Math.floor((this.x - 62) / CW), last = Math.floor((this.x + 78) / CW);
    this.chunks = this.chunks.filter(c => c.userData.index >= first || (this.drop(c), false));
    for (let i = first; i <= last && limit > 0; i++) if (!this.chunks.some(c => c.userData.index === i)) { const c = buildChunk(i, this.target); this.chunks.push(c); this.scene.add(c); limit--; }
    for (const c of this.chunks) c.position.x = c.userData.index * CW - this.x;
  }
  /** Region of the land under the tortoise right now. */
  under() { return this.chunks.find(c => c.userData.index === Math.floor((this.x + 8) / CW))?.userData.b ?? this.target; }
  update(dt, move) {
    this.time += dt; this.x += move; this.fill(1);
    const goal = PALETTE[this.target], p = this.pal, k = 1 - Math.exp(-dt * .35), c = World.tmp;
    for (const n of ['top', 'mid', 'low', 'sun', 'g1']) p[n].lerp(c.set(goal[n]), k);
    for (const n of ['si', 'fill', 'stars', 'aurora']) p[n] += (goal[n] - p[n]) * k;
    p.fog[0] += (goal.fog[0] - p.fog[0]) * k; p.fog[1] += (goal.fog[1] - p.fog[1]) * k;
    p.waterA += ((goal.water ? 1 : 0) - p.waterA) * k; if (goal.water) p.water.lerp(c.set(goal.water), k);
    const u = this.sky.material.uniforms; u.top.value.copy(p.top); u.mid.value.copy(p.mid); u.low.value.copy(p.low); u.sunCol.value.copy(p.sun); u.stars.value = p.stars; u.aurora.value = p.aurora; u.time.value = this.time;
    const f = this.scene.fog; f.color.copy(p.low).lerp(p.mid, .35); f.near = p.fog[0]; f.far = p.fog[1];
    this.sun.color.copy(p.sun); this.sun.intensity = p.si; this.back.color.copy(p.low); this.back.intensity = p.si * .55;
    this.hemi.color.copy(p.mid).lerp(World.white, .55); this.hemi.groundColor.copy(p.g1); this.hemi.intensity = p.fill;
    this.water.visible = p.waterA > .02;
    if (this.water.visible) { const m = this.water.material; m.color.copy(p.water); m.opacity = .84 * Math.min(1, p.waterA * 1.5); const a = this.water.geometry.attributes.position; for (let i = 0; i < a.count; i++) a.setZ(i, Math.sin(a.getX(i) * .5 + this.time * 1.1) * .07 + Math.cos(a.getY(i) * .7 + this.time * .8) * .07); a.needsUpdate = true; this.water.geometry.computeVertexNormals(); }
    this.weather(dt, move, goal.drift);
  }
  weather(dt, move, kind) {
    const a = this.dust.geometry.attributes.position, m = this.dust.material, t = this.time;
    const cfg = { ash: ['#e8d9dc', .15, [-.6, .25, .2], .5], sand: ['#ffe0ab', .13, [-5, .1, .6], .55], fly: ['#d9ffa0', .26, [0, 0, 0], .95], snow: ['#ffffff', .24, [-1.6, -2.4, .4], .95], spark: ['#d8ccff', .22, [0, .35, 0], .9], none: ['#ffffff', .1, [-.8, 0, 0], .25] }[kind];
    m.color.lerp(World.tmp.set(cfg[0]), .03); m.size += (cfg[1] - m.size) * .03; m.opacity += (cfg[3] * (kind === 'fly' || kind === 'spark' ? .75 + .25 * Math.sin(t * 2) : 1) - m.opacity) * .05;
    for (let i = 0; i < a.count; i++) {
      let x = a.getX(i) + (cfg[2][0] + Math.sin(t * .7 + i) * .4) * dt - move, y = a.getY(i) + (cfg[2][1] + Math.cos(t * .9 + i * 1.7) * .3) * dt, z = a.getZ(i) + (cfg[2][2] + Math.sin(t * .5 + i * 2.3) * .4) * dt;
      if (x < -36) x += 72; if (x > 36) x -= 72; if (y < 0) y += 24; if (y > 24) y -= 24; if (z > 22) z -= 50; if (z < -28) z += 50;
      a.setXYZ(i, x, y, z);
    }
    a.needsUpdate = true;
  }
}
World.tmp = new T.Color(); World.white = new T.Color('#ffffff');
