// The land that scrolls past: terrain strips, props per region, sky and weather.
import * as T from '../../vendor/three.min.js';
import { part, merge, MAT, PROP, box, cyl, cone, ico, oct, torus, dome, hash, rng } from './kit.js';
import { GARDEN } from './models.js';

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

// the same places in another state; blended in by `bloom` (0 to 1)
const LUSH = [
  { top: '#3f74a8', mid: '#ffc79a', low: '#fff0c4', g1: '#7fa562', g2: '#b9c983', path: '#e6d3a0', sun: '#ffe0a8', water: '#3f9db0', drift: 'fly', stars: 0 },
  { top: '#4377b0', mid: '#a9cfd6', low: '#fff0c0', g1: '#7fae52', g2: '#b6cc66', path: '#cdbf7d', sun: '#ffeec0', drift: 'fly', stars: 0 },
  { top: '#2c6a86', mid: '#8cc4a8', low: '#eef3bf', g1: '#4f8a4c', g2: '#86b35a', path: '#9aa56a', sun: '#fff3c0', drift: 'fly', stars: 0 },
  { top: '#3a78ab', mid: '#9fd0d4', low: '#fbf0c8', g1: '#4f9152', g2: '#8fbc5c', path: '#a5b46c', sun: '#fff3c8', water: '#3c8fb8', drift: 'fly', stars: 0 },
  { top: '#33467f', mid: '#c98a9a', low: '#ffd59a', g1: '#7f9a55', g2: '#b5b868', path: '#cbb283', sun: '#ffd9a0', drift: 'fly', stars: .3 },
  { top: '#3a75bd', mid: '#a5d0ea', low: '#f3f1e2', g1: '#6fa560', g2: '#a9cc7c', path: '#c3cf9c', sun: '#fff4dc', drift: 'spark', stars: 0 },
  { top: '#1c2560', mid: '#6a5ab0', low: '#e0a5c8', g1: '#4b7f6c', g2: '#83a86a', path: '#8f9a80', sun: '#ffdcf0', drift: 'fly', stars: .8 },
  { top: '#4a86bd', mid: '#aedbe0', low: '#fff1dc', g1: '#9fbd86', g2: '#dcdcae', path: '#efe3c2', sun: '#fff0d4', water: '#4fb3c0', drift: 'none', stars: 0 },
];
const mixA = new T.Color(), mixB = new T.Color(), mixes = {};
export function paletteOf(r, bloom = 0) {
  const k = Math.round(bloom * 20) / 20; if (!k || !LUSH[r]) return PALETTE[r];
  return (mixes[r + '_' + k] ??= (() => { const o = { ...PALETTE[r] }, l = LUSH[r]; for (const n in l) o[n] = typeof l[n] === 'number' ? (o[n] ?? 0) * (1 - k) + l[n] * k : l[n][0] === '#' ? '#' + mixA.set(o[n] ?? l[n]).lerp(mixB.set(l[n]), k).getHexString() : k > .5 ? l[n] : o[n]; return o; })());
}

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function noise(x, z) { const xi = Math.floor(x), zi = Math.floor(z), u = smooth(0, 1, x - xi), v = smooth(0, 1, z - zi);
  return (hash(xi, zi) * (1 - u) + hash(xi + 1, zi) * u) * (1 - v) + (hash(xi, zi + 1) * (1 - u) + hash(xi + 1, zi + 1) * u) * v; }

const BEHIND = [20, 16, 18, 13, 12, 34, 18, 3, 11];
function ground(b, x, z, bloom = 0) {
  if (b === 0 && bloom > .95) b = 8;
  const away = smooth(6.5, 26, Math.abs(z)), far = smooth(20, 85, -z);
  const n = noise(x * .06, z * .06), m = noise(x * .17 + 40, z * .17);
  let h = away * (n * 5 - 1) + far * noise(x * .025 + 9, z * .02) * 26 + m * .35;
  if (b === 1) h = away * (Math.abs(Math.sin(x * .05 + z * .11 + n * 2)) * 5) + far * n * 14 + m * .15;
  if (b === 3) h = away * (n * 5.4 - 2.7) + far * n * 12 + m * .3;
  if (b === 4) h = away * (n * 3.5 - .5) + far * n * 9 + m * .2;
  if (b === 5) h = away * (n * 7) + far * noise(x * .04, z * .03) * 44 + m * .3;
  if (b === 7) h = away * (n * 1.1 - .55) + m * .06;
  if (b === 8) h = m * .3 + smooth(9, 30, z) * n * 4 - smooth(8, 20, -z) * 5;
  if (z > 50) h += smooth(50, 118, z) * (noise(x * .027 + 70, z * .022) * .8 + .2) * BEHIND[b]; // hills on the side of the camera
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

/** Small things close to the path, different in every region. */
const COVER = [
  R => (R() < .7 ? tuft(R, '#8d7a70', '#a5907f') : [part(ico(.16), '#cfc2c0', { p: [0, .06, 0], s: [1.4, .6, 1], jit: .02 }), part(cone(.09, .3, 5), '#e2d6cf', { p: [.25, .05, .1], r: [0, 0, 1.2] })]),
  R => (R() < .6 ? tuft(R, '#c9a45c', '#e0bf73') : [0, 1, 2].map(i => part(ico(.13 + i * .05), '#b8623e', { p: [i * .28 - .3, .05, i * .1], jit: .03, top: '#eba263' }))),
  R => (R() < .5 ? tuft(R, '#6f9a6c', '#8fb57c') : [0, 1, 2].flatMap(i => [part(cyl(.025, .035, .3, 4), '#d6dcc8', { p: [i * .2 - .2, .15, i % 2 * .15] }), part(dome(.11, 6, 2), '#74e0c8', { p: [i * .2 - .2, .29, i % 2 * .15], glow: 1.1 })])),
  R => (R() < .75 ? tuft(R, '#6f9a44', '#a0bd58', 1.4) : [part(ico(.1), '#ffd7ea', { p: [0, .35, 0], glow: .3 }), part(cyl(.015, .02, .35, 4), '#6f9a44', { p: [0, .17, 0] })]),
  R => { const k = R(); if (k < .3) return [part(cyl(.04, .06, 1.7, 5), '#4a3f46', { p: [0, .8, 0] }), part(box(.24, .3, .24), '#ffc25e', { p: [0, 1.72, 0], glow: 1.5 }), part(cone(.24, .2, 4), '#4a3f46', { p: [0, 1.97, 0], r: [0, .78, 0] })]; return k < .65 ? [part(box(.7, .08, .5), '#c9ab86', { p: [0, .04, 0], r: [0, R() * 3, .05] }), part(box(.4, .08, .4), '#b39271', { p: [.6, .03, .25], r: [0, R() * 3, 0] })] : tuft(R, '#b59a5c', '#cdb473'); },
  R => (R() < .5 ? [part(ico(.28, 1), '#f4f8fd', { p: [0, .06, 0], s: [1.6, .6, 1.2] })] : [0, 1, 2, 3].map(i => part(cyl(.015, .03, .5, 4), '#6f5a58', { p: [i * .08 - .1, .22, 0], r: [i * .2 - .3, 0, i * .25 - .35], top: '#ffffff' }))),
  R => { const c = ['#7fd8ff', '#b79bff', '#ff9fe0'][Math.floor(R() * 3)]; return [0, 1, 2].map(i => part(cyl(.01, .07, .5 + R() * .4, 4), c, { p: [i * .16 - .16, .2, 0], r: [i * .3 - .3, 0, .3 - i * .3], glow: .7 })); },
  R => (R() < .6 ? [0, 1, 2, 3, 4].map(i => part(box(.05, .05, .9), '#ffffff', { p: [Math.cos(i * 1.257) * .6, .03, Math.sin(i * 1.257) * .6], r: [0, -i * 1.257, 0] })) : [part(oct(.16), '#ffe6ee', { p: [0, .1, 0], glow: .25 }), part(oct(.1), '#ffffff', { p: [.2, .06, .1], glow: .25 })]),
  R => { const k = R(); if (k < .35) return tuft(R, '#9fae5c', '#c6cf7c', 1.3); if (k < .65) return Array.from({ length: 5 }, (_, i) => part(cone(.08, .36, 4), '#ff8f6b', { p: [Math.cos(i * 1.257) * .15, .05, Math.sin(i * 1.257) * .15], r: [Math.sin(i * 1.257) * 1.57, 0, -Math.cos(i * 1.257) * 1.57] })); return [part(cone(.13, .34, 7), '#ffe3d0', { p: [0, .08, 0], r: [0, 0, 1.4] }), part(ico(.1), '#f6c7b6', { p: [-.1, .06, 0] })]; },
];
function tuft(R, a, b, h = 1) { return Array.from({ length: 6 }, (_, i) => part(cone(.045, (.35 + R() * .4) * h, 3), i % 2 ? a : b, { p: [(R() - .5) * .4, .18 * h, (R() - .5) * .4], r: [(R() - .5) * .8, 0, (R() - .5) * .8] })); }

function growth(R) {
  const k = R(), s = .7 + R() * .8;
  if (k < .34) { const g = ['#4f8a5b', '#639c58', '#7bab52'][Math.floor(R() * 3)]; return [part(cyl(.14 * s, .26 * s, 1.8 * s, 6), '#7a5236', { p: [0, .8 * s, 0], jit: .03 }), part(ico(1.15 * s, 1), g, { p: [0, 2.3 * s, 0], jit: .1, top: '#b4d274', seed: s * 60 }), part(ico(.75 * s, 1), g, { p: [.7 * s, 1.8 * s, .2], jit: .08, top: '#b4d274', seed: s * 30 })]; }
  if (k < .78) { const c = ['#ff9db0', '#ffd66b', '#fff3e6', '#b79bff', '#ff8a5c'][Math.floor(R() * 5)]; return Array.from({ length: 7 }, (_, i) => { const x = (R() - .5) * 2, z = (R() - .5) * 2, h = .35 + R() * .45; return [part(cyl(.02, .025, h, 4), '#6fa35a', { p: [x, h / 2, z] }), part(ico(.13), c, { p: [x, h, z], glow: .25, seed: i })]; }).flat(); }
  return Array.from({ length: 6 }, (_, i) => part(cone(.1, .9 + R() * .5, 3), i % 2 ? '#7bab52' : '#9cc563', { p: [(R() - .5) * .8, .4, (R() - .5) * .8], r: [(R() - .5) * .7, 0, (R() - .5) * .7] }));
}

// ---- chunks ------------------------------------------------------------
const CW = 26, ZN = -96, ZF = 34, REST = [126, 112, 98, 86, 75, 65, 56, 48, 41]; // rows of land behind the camera
const SPOT = [['spot', 4]];
function buildChunk(index, b, bloom = 0, planted = null) {
  const pal = paletteOf(b, bloom), kinds = planted ? planted.map((n, i) => (n ? i : -1)).filter(i => i >= 0) : [], nx = 13, nz = 44, nb = REST.length, pos = [], col = [], R = rng(index * 71 + b * 13 + 5);
  const g1 = new T.Color(pal.g1), g2 = new T.Color(pal.g2), pa = new T.Color(pal.path), c = new T.Color(), x0 = index * CW;
  const zs = Array.from({ length: nz + 1 + nb }, (_, k) => { if (k < nb) return REST[k]; const t = (k - nb) / nz; return ZF + (ZN - ZF) * (t * .55 + t * t * .45); });
  const jx = (i, j) => (i === 0 || i === nx ? 0 : (hash(x0 + i, j) - .5) * .9);
  const P = (i, j) => { const x = i / nx * CW + jx(i, j), z = zs[j + nb] + (j > -nb && j < nz ? (hash(j, x0 + i % nx + (i === nx ? CW : 0)) - .5) * .5 : 0); const wx = x0 + i / nx * CW; return [x, ground(b, wx + jx(i, j), z, bloom), z]; };
  const tri = (p, q, r) => { pos.push(...p, ...q, ...r); const mx = (p[0] + q[0] + r[0]) / 3 + x0, mz = (p[2] + q[2] + r[2]) / 3, h = hash(mx * 3, mz * 3);
    c.copy(g1).lerp(g2, noise(mx * .13, mz * .13) * .75 + h * .25); const onPath = 1 - smooth(3.5, 7.5, Math.abs(mz)); c.lerp(pa, onPath * .75);
    for (let i = 0; i < 3; i++) col.push(c.r, c.g, c.b); };
  for (let i = 0; i < nx; i++) for (let j = -nb; j < nz; j++) { const a = P(i, j), d = P(i + 1, j), e = P(i, j + 1), f = P(i + 1, j + 1); tri(a, d, e); tri(d, f, e); }
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  geo.setAttribute('glow', new T.Float32BufferAttribute(new Float32Array(pos.length / 3), 1)); geo.computeVertexNormals(); geo.computeBoundingSphere();
  const group = new T.Group(), land = new T.Mesh(geo, MAT); land.receiveShadow = true; group.add(land);
  const parts = [], m = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0);
  const put = (list, x, z, s, sink = .15) => { const y = ground(b, x0 + x, z, bloom); m.compose(new T.Vector3(x, y - sink, z), q.setFromAxisAngle(up, R() * 6.28), new T.Vector3(s, s, s)); let top = -99, r = 0; for (const g of list) { parts.push(g.applyMatrix4(m)); g.computeBoundingBox(); const bb = g.boundingBox; top = Math.max(top, bb.max.y); r = Math.max(r, bb.max.x - x, x - bb.min.x, bb.max.z - z, z - bb.min.z); }
    const low = top - y < 1.7; for (const g of list) { const a = new Float32Array(g.attributes.position.count * 4); for (let i = 0; i < a.length; i += 4) { a[i] = x; a[i + 1] = top; a[i + 2] = z; a[i + 3] = low ? -1 : r * .8; } g.setAttribute('spot', new T.BufferAttribute(a, 4)); } };
  const n = [15, 13, 22, 26, 15, 22, 24, 9, 9][b];
  for (let i = 0; i < n; i++) { const z = R() < .22 ? 14.5 + R() * 11 : -9.5 - Math.pow(R(), 1.4) * 62, x = R() * CW; const y = ground(b, x0 + x, z, bloom), near = z > 10, g = R() < bloom * .75; if (g && y < -.4) continue; put(g ? growth(R) : PROPS[b](R, y), x, z, near ? .5 : .8 + R() * .5); }
  if (bloom) for (let i = 0; i < 16 * bloom; i++) { const x = R() * CW, z = (R() < .25 ? 1 : -1) * (7.5 + R() * 16); if (ground(b, x0 + x, z, bloom) > -.3) put(growth(R), x, z, z > 0 ? .5 : .8); }
  for (let i = 0; i < Math.min(5, kinds.length); i++) { const x = R() * CW, z = -(8.5 + R() * 9); if (ground(b, x0 + x, z, bloom) > -.3) put([GARDEN[kinds[Math.floor(R() * kinds.length)]]().clone()], x, z, 1.35, .05); }
  if (index % 4 === 0) put(landmark(b, R), 6 + R() * 12, -72, 1, 1);
  for (let i = 0; i < 30; i++) { const z = (R() < .55 ? -1 : 1) * (5.2 + R() * R() * 16), x = R() * CW; if (ground(b, x0 + x, z, bloom) > -.35) put(R() < bloom * .8 ? growth(R).slice(0, 8) : COVER[b](R), x, z, z > 0 ? .75 : 1, .03); }
  // small gravel along the path
  for (let i = 0; i < 16; i++) { const z = (R() < .5 ? -1 : 1) * (5.5 + R() * 5), x = R() * CW; put([part(ico(.08 + R() * .2), pal.g1, { jit: .03, top: pal.g2, seed: i })], x, z, 1, 0); }
  if (parts.length) { const pm = new T.Mesh(merge(parts, SPOT), PROP); pm.renderOrder = -.5; pm.castShadow = true; pm.receiveShadow = true; group.add(pm); }
  // the far side, seen when the camera goes round: no shadows out there
  parts.length = 0; const Q = rng(index * 53 + b * 29 + 11), tall = index % 4 === 2;
  for (let i = 0; i < n * .7; i++) { const z = 54 + Math.pow(Q(), 1.3) * 58, x = Q() * CW, y = ground(b, x0 + x, z, bloom), g = Q() < bloom * .75; if (g && y < -.4) continue; put(g ? growth(Q) : PROPS[b](Q, y), x, z, .9 + Q() * .6); }
  if (tall) put(landmark(b, Q), 6 + Q() * 12, 92, 1, 1);
  if (parts.length) { const far = new T.Mesh(merge(parts, SPOT), PROP); far.renderOrder = -.5; group.add(far); }
  group.userData = { index, b, bloom, born: 9 };
  return group;
}

const SKY_FRAG = `
varying vec3 vDir; uniform vec3 top, mid, low, sunCol, sunDir; uniform float stars, aurora, time, dark;
float h(vec3 p){ return fract(sin(dot(p, vec3(12.99,78.23,37.71)))*43758.5453); }
float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(vec3(i,0.)),h(vec3(i+vec2(1,0),0.)),f.x),mix(h(vec3(i+vec2(0,1),0.)),h(vec3(i+vec2(1,1),0.)),f.x),f.y); }
void main(){ vec3 d=normalize(vDir); float y=max(d.y,0.);
  vec3 c=mix(low,mid,smoothstep(0.,.2,y)); c=mix(c,top,smoothstep(.12,.62,y));
  float s=max(dot(d,sunDir),0.); c+=sunCol*(pow(s,18.)*.28+pow(s,140.)*.3); c=mix(c,mix(vec3(1.,.96,.86),vec3(.86,.9,1.)*(.82+.3*n2(d.xy*70.)),smoothstep(.4,.6,dark)),smoothstep(.9982,.9986,s)*smoothstep(-.01,.03,d.y));
  if(stars>.25){ float slot=floor(time/7.); float q=fract(time/7.)*7.; vec2 a=vec2(h(vec3(slot,1.,2.))*1.6-.8,.55+h(vec3(slot,5.,2.))*.25); vec2 pt=vec2(d.x,d.y)-a+vec2(.55,.3)*q*.9; float al=dot(pt,normalize(vec2(.55,.3))); float ac=length(pt-al*normalize(vec2(.55,.3))); if(d.z<0.) c+=stars*smoothstep(.0022,.0,ac)*smoothstep(.16,.0,al)*step(0.,al)*smoothstep(1.,.3,q)*1.6; }
  float cl=n2(vec2(d.x/(y+.16)*1.3+time*.006,d.z/(y+.16)*2.6)); cl=smoothstep(.55,.95,cl*.7+n2(vec2(d.x/(y+.16)*4.+time*.01,d.z/(y+.16)*6.))*.35); c=mix(c,mix(low,vec3(1.),.25),cl*.4*smoothstep(.02,.16,y)*(1.-smoothstep(.4,.8,y)));
  vec3 g=floor(d*150.); float st=step(.9972,h(g)); vec3 f=fract(d*150.)-.5; c+=stars*st*smoothstep(.45,.0,length(f))*smoothstep(.05,.35,y)*(.65+.35*sin(time*2.+h(g+3.)*40.));
  if(aurora>.01){ float a=0.; for(int i=0;i<3;i++){ float k=float(i); float w=n2(vec2(d.x*3.+time*.05+k*3.,k+time*.03)); a+=smoothstep(.1,.0,abs(y-.2-k*.09-w*.17))*(.4+.6*n2(vec2(d.x*26.+k*9.,time*.3))); } c+=aurora*a*mix(vec3(.15,.95,.65),vec3(.6,.3,1.),smoothstep(.2,.5,y))*.5; }
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
}`;

export class World {
  constructor(scene, shadowSize, reach = 150) {
    this.scene = scene; this.reach = reach; this.x = 0; this.region = 0; this.target = 0; this.pal = null; this.chunks = []; this.time = 0; this.bloom = []; this.planted = []; this.level = this.wantLevel = -.5; this.hurry = 1;
    this.sky = new T.Mesh(new T.SphereGeometry(300, 24, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false,
      vertexShader: 'varying vec3 vDir; void main(){ vDir=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: SKY_FRAG,
      uniforms: { top: { value: new T.Color() }, mid: { value: new T.Color() }, low: { value: new T.Color() }, sunCol: { value: new T.Color() }, sunDir: { value: new T.Vector3(-.32, .12, -1).normalize() }, stars: { value: 0 }, aurora: { value: 0 }, time: { value: 0 }, dark: { value: 0 } } }));
    this.sky.renderOrder = -1; scene.add(this.sky);
    scene.fog = new T.Fog('#000', 40, 120);
    this.sun = new T.DirectionalLight('#fff', 2); this.sun.position.set(-16, 26, 14); this.sun.castShadow = true;
    const sc = this.sun.shadow; sc.mapSize.set(shadowSize, shadowSize); Object.assign(sc.camera, { left: -19, right: 19, top: 19, bottom: -15, near: 2, far: 75 }); sc.bias = -.0006; sc.normalBias = .06;
    this.back = new T.DirectionalLight('#fff', 1); this.back.position.set(-10, 9, -26);
    this.hemi = new T.HemisphereLight('#fff', '#555', 1); scene.add(this.sun, this.back, this.hemi);
    this.water = new T.Mesh(new T.PlaneGeometry(400, 330, 60, 48), new T.MeshStandardMaterial({ transparent: true, opacity: .82, roughness: .25, metalness: .1, flatShading: true, depthWrite: false }));
    this.foam = { value: 0 }; this.foamT = { value: 0 }; this.water.material.onBeforeCompile = sh => { sh.uniforms.uFoam = this.foam; sh.uniforms.uT = this.foamT; sh.vertexShader = 'varying vec3 vW;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vW = (modelMatrix * vec4(position, 1.)).xyz;');
      sh.fragmentShader = 'varying vec3 vW; uniform float uFoam, uT;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `#include <opaque_fragment>\n float w = sin(vW.x * .35 + uT * .4) * .5 + sin(vW.x * .9 - uT * .7) * .25; float s = -vW.z - 9.6 + w; float band = 0.; for (int i = 0; i < 3; i++) { float at = mod(float(i) * 2.6 - uT * .75, 7.8); band += smoothstep(.34, .0, abs(s - at)) * smoothstep(7.8, 3., at) * smoothstep(-.2, .6, at); }
 band += smoothstep(1.1, .1, s) * .7; float glint = smoothstep(.985, 1., sin(vW.x * 2.3 + uT * 1.3) * sin(vW.z * 3.1 - uT * 1.7)); gl_FragColor.rgb += (band * uFoam * .75 + glint * .55); gl_FragColor.a = min(1., gl_FragColor.a + band * uFoam * .3);`); };
    this.water.rotation.x = -Math.PI / 2; this.water.position.set(0, -.5, -35); scene.add(this.water);
    const N = 260, p = new Float32Array(N * 3); for (let i = 0; i < N; i++) { p[i * 3] = (Math.random() - .5) * 70; p[i * 3 + 1] = Math.random() * 24; p[i * 3 + 2] = (Math.random() - .5) * 50 - 4; }
    const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(p, 3));
    const cv = document.createElement('canvas'); cv.width = cv.height = 32; const x = cv.getContext('2d'), gr = x.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, '#fff'); gr.addColorStop(.4, 'rgba(255,255,255,.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32);
    this.dust = new T.Points(pg, new T.PointsMaterial({ size: .16, map: new T.CanvasTexture(cv), transparent: true, depthWrite: false })); this.dust.frustumCulled = false; scene.add(this.dust);
  }
  /** Move to a region: at once, or let the land and the sky change gradually. */
  setRegion(r, now = false) {
    this.target = r; if (!now && this.pal) return;
    const p = paletteOf(r, this.bloom[r]); this.region = r; this.level = this.wantLevel;
    this.pal = {}; for (const k in p) this.pal[k] = typeof p[k] === 'string' && p[k][0] === '#' ? new T.Color(p[k]) : Array.isArray(p[k]) ? [...p[k]] : p[k];
    this.pal.waterA = p.water ? 1 : 0; this.pal.water = new T.Color(p.water ?? '#5f9f9e');
    for (const c of this.chunks) this.drop(c); this.chunks = []; this.fill();
  }
  drop(c) { this.scene.remove(c); c.children.forEach(m => { if (!m.userData.keep) m.geometry.dispose(); }); }
  fill(limit = 99) {
    const first = Math.floor((this.x - this.reach) / CW), last = Math.floor((this.x + this.reach) / CW);
    this.chunks = this.chunks.filter(c => (c.userData.index >= first - 1 && c.userData.index <= last + 1) || (this.drop(c), false));
    for (let i = first; i <= last && limit > 0; i++) if (!this.chunks.some(c => c.userData.index === i)) { const c = buildChunk(i, this.target, this.bloom[this.target], this.planted[this.target]); this.chunks.push(c); this.scene.add(c); limit--; }
    for (const c of this.chunks) c.position.x = c.userData.index * CW - this.x;
  }
  regrow(old) { const u = old.userData, c = buildChunk(u.index, this.target, this.bloom[this.target], this.planted[this.target]); c.position.copy(old.position); c.userData.born = 0; for (const x of old.children.filter(m => m.userData.keep)) c.add(x); this.drop(old); this.chunks[this.chunks.indexOf(old)] = c; this.scene.add(c); }
  /** Leave something on the ground: from now on it belongs to the land. */
  leave(mesh) { const wx = mesh.position.x + this.x, c = this.chunks.find(k => k.userData.index === Math.floor(wx / CW)); if (!c) return this.scene.remove(mesh); mesh.userData.keep = true; c.attach(mesh); }
  heightAt(x, z) { return ground(this.under(), x + this.x, z, this.bloom[this.under()]); }
  /** Height of the drawn land, triangle by triangle: feet need it exact. */
  landAt(x, z) {
    const c = this.chunks.find(k => k.userData.index === Math.floor((x + this.x) / CW)); if (!c) return this.heightAt(x, z);
    c.updateMatrixWorld(); World.ray.set(World.from.set(x, 60, z), World.down); return World.ray.intersectObject(c.children[0], false)[0]?.point.y ?? this.heightAt(x, z);
  }
  /** Region of the land under the tortoise right now. */
  under() { return this.chunks.find(c => c.userData.index === Math.floor((this.x + 8 * (this.dir ?? 1)) / CW))?.userData.b ?? this.target; }
  update(dt, move) {
    this.time += dt; this.x += move; this.fill(1); this.foamT.value = this.time;
    this.foam.value += (((this.target === 8 || (this.target === 0 && this.bloom[0] > .95)) ? 1 : 0) - this.foam.value) * Math.min(1, dt * 2);
    // land that changed is rebuilt piece by piece, and springs up
    this.pace = (this.pace ?? 0) - dt; if (this.pace < 0) { const old = this.chunks.find(c => c.userData.b !== this.target && (c.position.x + CW / 2) * (this.dir ?? 1) > 78) ?? this.chunks.filter(c => c.userData.b === this.target && Math.abs((this.bloom[this.target] ?? 0) - c.userData.bloom) > .12).sort((a, b) => Math.abs(a.position.x + 13) - Math.abs(b.position.x + 13))[0]; if (old) this.regrow(old); this.pace = .22; }
    for (const c of this.chunks) { const u = c.userData; if (u.born < 1.6 && c.children[1]) { u.born += dt; const x = Math.min(1, u.born / 1.5); c.children[1].scale.y = Math.max(.02, 1 + 2.7 * Math.pow(x - 1, 3) + 1.7 * Math.pow(x - 1, 2)); } }
    const goal = paletteOf(this.target, this.bloom[this.target]), p = this.pal, k = 1 - Math.exp(-dt * .35 * this.hurry), c = World.tmp;
    for (const n of ['top', 'mid', 'low', 'sun', 'g1']) p[n].lerp(c.set(goal[n]), k);
    for (const n of ['si', 'fill', 'stars', 'aurora']) p[n] += (goal[n] - p[n]) * k;
    p.fog[0] += (goal.fog[0] - p.fog[0]) * k; p.fog[1] += (goal.fog[1] - p.fog[1]) * k;
    p.waterA += ((goal.water ? 1 : 0) - p.waterA) * k; if (goal.water) p.water.lerp(c.set(goal.water), k);
    const u = this.sky.material.uniforms; u.top.value.copy(p.top); u.mid.value.copy(p.mid); u.low.value.copy(p.low); u.sunCol.value.copy(p.sun); u.stars.value = p.stars; u.aurora.value = p.aurora; u.time.value = this.time;
    const f = this.scene.fog; f.color.copy(p.low).lerp(p.mid, .35); f.near = p.fog[0]; f.far = p.fog[1];
    this.sun.color.copy(p.sun); this.sun.intensity = p.si; this.back.color.copy(p.low); this.back.intensity = p.si * .55;
    this.hemi.color.copy(p.mid).lerp(World.white, .55); this.hemi.groundColor.copy(p.g1); this.hemi.intensity = p.fill;
    this.level += Math.sign(this.wantLevel - this.level) * Math.min(Math.abs(this.wantLevel - this.level), dt * (this.wantLevel < -3 ? 1 : .55)); this.water.position.y = this.level;
    this.water.visible = p.waterA > .02;
    if (this.water.visible) { const m = this.water.material; m.color.copy(p.water); m.opacity = .84 * Math.min(1, p.waterA * 1.5); const a = this.water.geometry.attributes.position; for (let i = 0; i < a.count; i++) a.setZ(i, Math.sin(a.getX(i) * .5 + this.time * 1.1) * .07 + Math.cos(a.getY(i) * .7 + this.time * .8) * .07); a.needsUpdate = true; }
    this.weather(dt, move, goal.drift);
  }
  weather(dt, move, kind) {
    const a = this.dust.geometry.attributes.position, m = this.dust.material, t = this.time;
    const cfg = { ash: ['#e8d9dc', .15, [-.6, .25, .2], .5], sand: ['#ffe0ab', .13, [-5, .1, .6], .55], fly: ['#d9ffa0', .26, [0, 0, 0], .95], snow: ['#ffffff', .24, [-1.6, -2.4, .4], .95], spark: ['#d8ccff', .22, [0, .35, 0], .9], none: ['#ffffff', .1, [-.8, 0, 0], .25] }[kind];
    m.color.lerp(World.tmp.set(cfg[0]), .03); m.size += (cfg[1] - m.size) * .03; m.opacity += (cfg[3] * (kind === 'fly' || kind === 'spark' ? .75 + .25 * Math.sin(t * 2) : 1) - m.opacity) * .05;
    for (let i = 0; i < a.count; i++) {
      let x = a.getX(i) + (cfg[2][0] * (1 - Math.abs(this.gust ?? 0)) + (this.gust ?? 0) * 13 + Math.sin(t * .7 + i) * .4) * dt - move, y = a.getY(i) + (cfg[2][1] + Math.cos(t * .9 + i * 1.7) * .3) * dt, z = a.getZ(i) + (cfg[2][2] + Math.sin(t * .5 + i * 2.3) * .4) * dt;
      if (x < -36) x += 72; if (x > 36) x -= 72; if (y < 0) y += 24; if (y > 24) y -= 24; if (z > 22) z -= 50; if (z < -28) z += 50;
      a.setXYZ(i, x, y, z);
    }
    a.needsUpdate = true;
  }
}
World.tmp = new T.Color(); World.white = new T.Color('#ffffff'); World.ray = new T.Raycaster(); World.from = new T.Vector3(); World.down = new T.Vector3(0, -1, 0);
