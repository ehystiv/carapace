// The land that scrolls past: terrain strips, props per region, sky and weather.
import * as T from '../../vendor/three.min.js';
import { merge, MAT, PROP, hash, rng } from './kit.js';
import { GARDEN } from './models.js';
import { unpack } from './mesh.js';
import MESH from './lands-mesh.js';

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
const made = {};
/** A copy of a model from lands-mesh.js, ready to be placed. `k`: size. `ky`: height, when it differs. `tint`: colour for the models in shades of grey. `light`: the version with fewer triangles. */
function use(name, light, k = 1, ky = k, tint = null) {
  const id = light ? name + '~' : name, g = (made[id] ??= unpack(MESH[id])).clone(); g.scale(k, ky, k); // also turns the normals the right way
  if (tint) { const c = mixA.set(tint), a = g.attributes.color; for (let i = 0; i < a.count; i++) a.setXYZ(i, a.getX(i) * c.r, a.getY(i) * c.g, a.getZ(i) * c.b); }
  return g;
}
const any = (R, ...l) => l[Math.floor(R() * l.length)];
const boat = (R, L) => use(any(R, 'boat1', 'boat2'), L);
const crystal = R => any(R, '#7fd8ff', '#b79bff', '#ff9fe0', '#8effd8');
/** Large things of each region: (random numbers, height of the ground, light version) => model, or null for none. */
export const PROPS = [
  (R, y, L) => { const k = R(), s = .7 + R() * 1.6; return k < .5 ? use(any(R, 'ashrock1', 'ashrock2'), L, s, s * (.8 + R() * .5)) : k < .93 ? use('shrub', L, .8 + R() * .5) : boat(R, L); }, // ash plain
  (R, y, L) => { const k = R(), s = 1 + R() * 1.5; return k < .3 ? use(any(R, 'hoodoo1', 'hoodoo2'), L, s * .9, s * (.85 + R() * .3)) : k < .42 ? use('arch', L, .9 + R() * .4) : k < .7 ? use(any(R, 'cactus1', 'cactus1', 'cactus2'), L, .85 + R() * .35) : use('dunerock', L, s); }, // dunes
  (R, y, L) => { const k = R(); return k < .72 ? use(k < .25 ? 'deadtree3' : any(R, 'deadtree1', 'deadtree2'), L, .8 + R() * .5, .7 + R() * .8) : k < .85 ? use('log', L) : use('mossrock', L, .8 + R() * .5); }, // petrified wood
  (R, y, L) => { const k = R(); if (y < -.5) { const g = use(k < .5 ? 'lily2' : 'lily1', L, .8 + R() * .5); g.translate(0, -.42 - y, 0); return g; } // marsh: the leaves float
    return k < .7 ? use(any(R, 'reeds1', 'reeds2'), L, 1, .85 + R() * .3) : k < .85 ? use('willow', L, .9 + R() * .25) : use('mossrock', L, .8); },
  (R, y, L) => { const k = R(); return k < .6 ? use(any(R, 'tower1', 'tower2', 'tower3'), L, .8 + R() * .5, .6 + R() * .8) : k < .78 ? use('gate', L) : use('rubble', L); }, // buried city
  (R, y, L) => { const k = R(), s = .8 + R() * .9; return k < .68 ? use(any(R, 'fir1', 'fir2'), L, s) : k < .9 ? use('snowrock', L, s) : use('snowman', L); }, // snow pass
  (R, y, L) => { const s = .7 + R() * .5; return use(any(R, 'crystals1', 'crystals2', 'crystals3'), L, s, s * (.8 + R() * .4), crystal(R)); }, // glass fields
  (R, y, L) => { const k = R(), s = .5 + R(); return k < .6 ? use(any(R, 'salt1', 'salt2'), L, s) : k < .8 ? boat(R, L) : use('flagpole', L); }, // salt flats
  (R, y, L) => { const k = R(); return y < -1 ? null : k < .5 ? use(any(R, 'palm1', 'palm2'), L, .9 + R() * .25) : k < .7 ? use('coral', L, .8 + R() * .5) : use('searock', L, .8 + R() * .5); }, // the sea
];

/** One enormous thing now and then, on the horizon. The sea has none. */
export const landmark = (b, L) => MESH['mark' + b] && use('mark' + b, L);

/** Small things close to the path, different in every region. */
const tuft = (R, L, a, b, h = 1) => use('tuft', L, .8 + R() * .5, (.7 + R() * .6) * h, R() < .5 ? a : b);
export const COVER = [
  (R, L) => (R() < .7 ? tuft(R, L, '#8d7a70', '#a5907f') : use('bones', L)),
  (R, L) => (R() < .6 ? tuft(R, L, '#c9a45c', '#e0bf73') : use('dunerock', L, .25 + R() * .25)),
  (R, L) => (R() < .5 ? tuft(R, L, '#6f9a6c', '#8fb57c') : use('glowcaps', L)),
  (R, L) => (R() < .75 ? tuft(R, L, '#7fac4e', '#a9c95e', 1.4) : use('waterflower', L)),
  (R, L) => { const k = R(); return k < .3 ? use('lantern', L) : k < .65 ? use('slabs', L) : tuft(R, L, '#b59a5c', '#cdb473'); },
  (R, L) => use(R() < .5 ? 'snowmound' : 'twig', L, .8 + R() * .5),
  (R, L) => use('shards', L, .8 + R() * .6, .8 + R() * .6, crystal(R)),
  (R, L) => (R() < .6 ? use('saltcell', L, .8 + R() * .4) : use('shards', L, .6, .45, '#ffe6ee')),
  (R, L) => { const k = R(); return k < .35 ? tuft(R, L, '#9fae5c', '#c6cf7c', 1.3) : use(k < .65 ? 'starfish' : 'shell', L, .9 + R() * .4); },
];
/** What grows where the land is in bloom. */
export function growth(R, L) { const k = R(), s = .7 + R() * .8; return k < .34 ? use(any(R, 'tree1', 'tree2'), L, s) : k < .78 ? use(any(R, 'meadow1', 'meadow2', 'meadow3'), L) : tuft(R, L, '#8bbd5c', '#acd56e', 1.9); }

// ---- chunks ------------------------------------------------------------
const CW = 26, ZN = -96, ZF = 34; // width of a strip, its far end, and where the finer rows begin
/** Rows of the land, from behind the camera to the far end: close together where she walks. */
const ROWS = [126, 119, 112, 105, 98, 92, 86, 80, 75, 70, 65, 60, 56, 52, 48, 44, 41, 37.5, ...Array.from({ length: 79 }, (_, k) => { const t = k / 78; return ZF + (ZN - ZF) * (t * .55 + t * t * .45); })];
const SPOT = [['spot', 4]];
/** Smooth ground for one strip. Neighbours share the heights and the slopes of their common edge, so no seam shows. */
export function landGeometry(b, x0, pal, bloom, light) {
  const nx = light ? 13 : 26, N = ROWS.length, W = nx + 3, high = new Float32Array(W * (N + 2)), step = CW / nx, zAt = j => ROWS[j] ?? (j < 0 ? 2 * ROWS[0] - ROWS[1] : 2 * ROWS[N - 1] - ROWS[N - 2]);
  for (let j = -1; j <= N; j++) for (let i = -1; i <= nx + 1; i++) high[(j + 1) * W + i + 1] = ground(b, x0 + i * step, zAt(j), bloom);
  const count = (nx + 1) * N, pos = new Float32Array(count * 3), nor = new Float32Array(count * 3), col = new Float32Array(count * 3), ix = new Uint16Array(nx * (N - 1) * 6);
  const g1 = new T.Color(pal.g1), g2 = new T.Color(pal.g2), path = new T.Color(pal.path), c = new T.Color(), v = new T.Vector3();
  /** Small bumps that only the light sees. */
  const bump = (x, z) => noise(x * .55, z * .55) * .5 + noise(x * 1.3 + 7, z * 1.3) * .16;
  for (let j = 0, o = 0; j < N; j++) for (let i = 0; i <= nx; i++, o += 3) {
    const at = (j + 1) * W + i + 1, x = x0 + i * step, z = ROWS[j], near = smooth(60, 20, Math.abs(z)), e = .5, h = bump(x, z);
    pos[o] = i * step; pos[o + 1] = high[at]; pos[o + 2] = z;
    const sx = (high[at + 1] - high[at - 1]) / (2 * step), sz = (high[at + W] - high[at - W]) / (zAt(j + 1) - zAt(j - 1));
    v.set(-sx - (bump(x + e, z) - h) / e * .5 * near, 1, -sz - (bump(x, z + e) - h) / e * .5 * near).normalize().toArray(nor, o);
    const patch = noise(x * .13, z * .13) * .7 + noise(x * .41 + 20, z * .41) * .35 + (noise(x * 1.1, z * 1.1 + 30) - .5) * .3 * near, edge = Math.abs(z) + (noise(x * .35 + 3, z * .2) - .5) * 2.4;
    c.copy(g1).lerp(g2, Math.min(1, patch)).lerp(path, (1 - smooth(3.5, 7.5, edge)) * .75).multiplyScalar(1 - Math.min(.16, Math.hypot(sx, sz) * .16)).toArray(col, o); // steep places are darker
  }
  for (let j = 0, o = 0; j < N - 1; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, d = a + nx + 1; ix.set([a, a + 1, d, a + 1, d + 1, d], o); o += 6; }
  const g = new T.BufferGeometry(); for (const [name, a, size] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 3], ['glow', new Float32Array(count), 1], ['leaf', new Float32Array(count), 1]]) g.setAttribute(name, new T.BufferAttribute(a, size));
  g.setIndex(new T.BufferAttribute(ix, 1)); g.computeBoundingSphere(); return g;
}
/** `light`: only models with few triangles. Otherwise things far from the road use them. */
function buildChunk(index, b, bloom = 0, planted = null, light = false) {
  const pal = paletteOf(b, bloom), kinds = planted ? planted.map((n, i) => (n ? i : -1)).filter(i => i >= 0) : [], R = rng(index * 71 + b * 13 + 5), x0 = index * CW, geo = landGeometry(b, x0, pal, bloom, light);
  const group = new T.Group(), land = new T.Mesh(geo, MAT); land.receiveShadow = true; group.add(land);
  const parts = [], m = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0);
  /** Put a model on the ground, turned at random. */
  const put = (g, x, z, s, sink = .15) => { if (!g) return; const y = ground(b, x0 + x, z, bloom); g.applyMatrix4(m.compose(new T.Vector3(x, y - sink, z), q.setFromAxisAngle(up, R() * 6.28), new T.Vector3(s, s, s))); parts.push(g); g.computeBoundingBox();
    const bb = g.boundingBox, top = bb.max.y, r = Math.max(bb.max.x - x, x - bb.min.x, bb.max.z - z, z - bb.min.z), low = top - y < 1.7, a = new Float32Array(g.attributes.position.count * 4);
    for (let i = 0; i < a.length; i += 4) { a[i] = x; a[i + 1] = top; a[i + 2] = z; a[i + 3] = low ? -1 : r * .8; } g.setAttribute('spot', new T.BufferAttribute(a, 4)); };
  const n = [15, 13, 22, 26, 15, 22, 24, 9, 9][b];
  for (let i = 0; i < n; i++) { const z = R() < .22 ? 14.5 + R() * 11 : -9.5 - Math.pow(R(), 1.4) * 62, x = R() * CW; const y = ground(b, x0 + x, z, bloom), near = z > 10, g = R() < bloom * .75; if (g && y < -.4) continue; const L = light || z < -24; put(g ? growth(R, L) : PROPS[b](R, y, L), x, z, near ? .5 : .8 + R() * .5); }
  if (bloom) for (let i = 0; i < 16 * bloom; i++) { const x = R() * CW, z = (R() < .25 ? 1 : -1) * (7.5 + R() * 16); if (ground(b, x0 + x, z, bloom) > -.3) put(growth(R, light || z < -14), x, z, z > 0 ? .5 : .8); }
  for (let i = 0; i < Math.min(5, kinds.length); i++) { const x = R() * CW, z = -(8.5 + R() * 9); if (ground(b, x0 + x, z, bloom) > -.3) put(GARDEN[kinds[Math.floor(R() * kinds.length)]](true).clone(), x, z, 1.35, .05); }
  if (index % 4 === 0) put(landmark(b, light), 6 + R() * 12, -72, 1, 1);
  for (let i = 0; i < 30; i++) { const z = (R() < .55 ? -1 : 1) * (5.2 + R() * R() * 16), x = R() * CW; if (ground(b, x0 + x, z, bloom) > -.35) put(R() < bloom * .8 ? growth(R, true) : COVER[b](R, light || z < -14), x, z, z > 0 ? .75 : 1, .03); }
  // small gravel along the path
  for (let i = 0; i < 16; i++) { const z = (R() < .5 ? -1 : 1) * (5.5 + R() * 5), x = R() * CW; const r = .08 + R() * .2; put(use('pebble', true, r, r, R() < .5 ? pal.g1 : pal.g2), x, z, 1, 0); }
  if (parts.length) { const pm = new T.Mesh(merge(parts, SPOT), PROP); pm.renderOrder = -.5; pm.castShadow = true; pm.receiveShadow = true; group.add(pm); }
  // the far side, seen when the camera goes round: no shadows out there
  parts.length = 0; const Q = rng(index * 53 + b * 29 + 11), tall = index % 4 === 2;
  for (let i = 0; i < n * .7; i++) { const z = 54 + Math.pow(Q(), 1.3) * 58, x = Q() * CW, y = ground(b, x0 + x, z, bloom), g = Q() < bloom * .75; if (g && y < -.4) continue; put(g ? growth(Q, true) : PROPS[b](Q, y, true), x, z, .9 + Q() * .6); }
  if (tall) put(landmark(b, true), 6 + Q() * 12, 92, 1, 1);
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
    this.water = new T.Mesh(new T.PlaneGeometry(400, 330, 60, 48), new T.MeshStandardMaterial({ transparent: true, opacity: .82, roughness: .25, metalness: .1, depthWrite: false }));
    this.foam = { value: 0 }; this.foamT = { value: 0 }; this.water.material.onBeforeCompile = sh => { sh.uniforms.uFoam = this.foam; sh.uniforms.uT = this.foamT; sh.vertexShader = 'varying vec3 vW;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vW = (modelMatrix * vec4(position, 1.)).xyz;');
      sh.fragmentShader = 'varying vec3 vW; uniform float uFoam, uT;\n' + sh.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n vec2 rip = vec2(cos(vW.x * .5 + uT * 1.1) * .05 + cos(vW.x * 1.7 + vW.z * .9 + uT * 1.5) * .06 + cos(vW.x * 3.1 - vW.z * 2.3 - uT * 1.9) * .05, sin(vW.z * .7 - uT * .8) * .05 + cos(vW.z * 2.1 - vW.x * .8 + uT * 1.2) * .06 + cos(vW.z * 3.7 + vW.x * 1.9 + uT * 2.1) * .05); float off = distance(vW, cameraPosition); rip /= 1. + off * off / 1200.; normal = normalize(normal + (viewMatrix * vec4(rip.x, 0., rip.y, 0.)).xyz);`).replace('#include <opaque_fragment>', `#include <opaque_fragment>\n float w = sin(vW.x * .35 + uT * .4) * .5 + sin(vW.x * .9 - uT * .7) * .25; float s = -vW.z - 9.6 + w; float band = 0.; for (int i = 0; i < 3; i++) { float at = mod(float(i) * 2.6 - uT * .75, 7.8); band += smoothstep(.34, .0, abs(s - at)) * smoothstep(7.8, 3., at) * smoothstep(-.2, .6, at); }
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
    for (let i = first; i <= last && limit > 0; i++) if (!this.chunks.some(c => c.userData.index === i)) { const c = buildChunk(i, this.target, this.bloom[this.target], this.planted[this.target], this.light); this.chunks.push(c); this.scene.add(c); limit--; }
    for (const c of this.chunks) c.position.x = c.userData.index * CW - this.x;
  }
  regrow(old) { const u = old.userData, c = buildChunk(u.index, this.target, this.bloom[this.target], this.planted[this.target], this.light); c.position.copy(old.position); c.userData.born = 0; for (const x of old.children.filter(m => m.userData.keep)) c.add(x); this.drop(old); this.chunks[this.chunks.indexOf(old)] = c; this.scene.add(c); }
  /** Leave something on the ground: from now on it belongs to the land. */
  leave(mesh) { const wx = mesh.position.x + this.x, c = this.chunks.find(k => k.userData.index === Math.floor(wx / CW)); if (!c) return this.scene.remove(mesh); mesh.userData.keep = true; c.attach(mesh); }
  heightAt(x, z) { return ground(this.under(), x + this.x, z, this.bloom[this.under()]); }
  /** Height of the drawn land, triangle by triangle: feet need it exact. */
  landAt(x, z) {
    const c = this.chunks.find(k => k.userData.index === Math.floor((x + this.x) / CW)); if (!c) return this.heightAt(x, z);
    const p = c.children[0].geometry.attributes.position, nx = p.count / ROWS.length - 1, at = Math.min(nx - 1e-6, Math.max(0, (x - c.position.x) / CW * nx)), i = Math.floor(at), u = at - i;
    if (z > ROWS[0] || z <= ZN) return this.heightAt(x, z); let j = 0; while (ROWS[j + 1] >= z) j++;
    const w = (ROWS[j] - z) / (ROWS[j] - ROWS[j + 1]), h = (a, b) => p.getY((j + b) * (nx + 1) + i + a), right = h(1, 0), back = h(0, 1);
    return u + w <= 1 ? h(0, 0) * (1 - u - w) + right * u + back * w : h(1, 1) * (u + w - 1) + right * (1 - w) + back * (1 - u);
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
World.tmp = new T.Color(); World.white = new T.Color('#ffffff');
