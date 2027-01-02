// Models made in Blender (tools/blender), read from the text in the files *-mesh.js.
import * as T from '../../vendor/three.min.js';

/** One model as a geometry with the same attributes as the parts of kit.js, plus an index. See tools/blender/pack.py for the other half. */
export function unpack({ v, t, at, step, glow, d }) {
  const b = new Uint8Array(d.length); for (let i = 0; i < b.length; i++) { const c = d.charCodeAt(i); b[i] = c < 92 ? c - 35 : c < 127 ? c - 36 : c - 70; }
  let o = 0; const short = () => { const x = b[o++]; return x < 128 ? x : (x & 127) << 8 | b[o++]; };
  /** Running sum of small signed differences. */
  const plane = (next, mask) => { const out = new Uint16Array(v); for (let i = 0, a = 0; i < v; i++) { const x = next(); a = (a + (x & 1 ? -(x + 1 >> 1) : x >> 1)) & mask; out[i] = a; } return out; }, byte = () => b[o++];
  const pos = new Float32Array(v * 3), nor = new Float32Array(v * 3), col = new Float32Array(v * 3), gl = new Float32Array(v), leaf = new Float32Array(v), ix = new Uint16Array(t * 3);
  for (let k = 0; k < 3; k++) { const p = plane(short, 4095); for (let i = 0; i < v; i++) pos[i * 3 + k] = at[k] + p[i] * step; }
  const nx = plane(byte, 63), ny = plane(byte, 63), n = new T.Vector3();
  for (let i = 0; i < v; i++) { const x = nx[i] / 31.5 - 1, y = ny[i] / 31.5 - 1, z = 1 - Math.abs(x) - Math.abs(y), u = Math.max(-z, 0); n.set(x - Math.sign(x) * u, y - Math.sign(y) * u, z).normalize().toArray(nor, i * 3); }
  for (let k = 0; k < 3; k++) { const c = plane(byte, 63); for (let i = 0; i < v; i++) col[i * 3 + k] = LIGHT[c[i]]; }
  for (let i = 0; i < v; i++) gl[i] = glow[b[o++]];
  for (let i = 0; i < v; i++) leaf[i] = b[o++] / 200;
  for (let i = 0, top = 0; i < t * 3; i++) { const k = top - short(); ix[i] = k; if (k === top) top++; }
  const g = new T.BufferGeometry(); for (const [name, a, size] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 3], ['glow', gl, 1], ['leaf', leaf, 1]]) g.setAttribute(name, new T.BufferAttribute(a, size));
  g.setIndex(new T.BufferAttribute(ix, 1)); g.computeBoundingSphere(); return g;
}
/** Turn a model into its mirror image along an axis (0 for x, 2 for z), with the triangles turned round. */
export function mirror(g, axis) { for (const a of [g.attributes.position, g.attributes.normal]) for (let i = axis; i < a.array.length; i += 3) a.array[i] *= -1; const x = g.index.array; for (let i = 0; i < x.length; i += 3) [x[i], x[i + 1]] = [x[i + 1], x[i]]; return g; }
const LIGHT = Float32Array.from({ length: 32 }, (_, i) => { const c = i / 31; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; });
