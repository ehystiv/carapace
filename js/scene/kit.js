// Small modelling kit: every asset in the game is built from code with these helpers.
// Parts are merged into one vertex-coloured geometry, so each model costs one draw call.
import * as T from '../../vendor/three.min.js';

export const hash = (a, b = 0) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
export function rng(seed) { let s = (seed * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

/** Place a geometry: position, rotation, scale, colour. `glow` marks emissive parts. `jit` roughens vertices. */
export function part(geo, color, { p = [0, 0, 0], r = [0, 0, 0], s = 1, glow = 0, jit = 0, shade = 0.12, top = null, seed = 1 } = {}) {
  let g = geo.index ? geo.toNonIndexed() : geo.clone();
  const pos = g.attributes.position;
  if (jit) for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const h = k => (hash(Math.round(x * 97) + k * 13 + seed * 7, Math.round(y * 89) + Math.round(z * 83) * 3) - 0.5) * 2 * jit;
    pos.setXYZ(i, x + h(1), y + h(2), z + h(3));
  }
  const sc = Array.isArray(s) ? s : [s, s, s];
  g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(...p), new T.Quaternion().setFromEuler(new T.Euler(...r)), new T.Vector3(...sc)));
  g.computeVertexNormals();
  const c = new T.Color(color), c2 = top ? new T.Color(top) : null, col = new Float32Array(pos.count * 3), gl = new Float32Array(pos.count);
  const n = g.attributes.normal, t = new T.Color();
  for (let i = 0; i < pos.count; i += 3) {
    const k = 1 + (hash(i + seed * 31, 5) - 0.5) * 2 * shade;
    t.copy(c); if (c2) t.lerp(c2, T.MathUtils.clamp(n.getY(i) * 1.4 - 0.2, 0, 1));
    for (let j = i; j < i + 3; j++) { col[j * 3] = t.r * k; col[j * 3 + 1] = t.g * k; col[j * 3 + 2] = t.b * k; gl[j] = glow; }
  }
  g.setAttribute('color', new T.BufferAttribute(col, 3));
  const leafy = c.g > c.r * 1.12 && c.g > c.b * 1.35 ? 1 : 0; // foliage colours sway in the wind
  g.setAttribute('glow', new T.BufferAttribute(gl, 1));
  g.setAttribute('leaf', new T.BufferAttribute(new Float32Array(pos.count).fill(leafy), 1));
  g.deleteAttribute('uv');
  return g;
}

/** How much parts give way to the wind, vertex by vertex: 0 stays still, 1 is a tree top. Less than 1 is low growth: it holds on to its base and leans slowly. */
export const sway = (parts, by) => { for (const g of parts) { const p = g.attributes.position, l = g.attributes.leaf; for (let i = 0; i < p.count; i++) l.setX(i, typeof by === 'number' ? by : by(p.getY(i))); } return parts; };

/** One geometry from many. Parts made here have three points of their own for each triangle; models from Blender share points through an index. */
export function merge(parts, more = []) {
  const out = new T.BufferGeometry(), count = g => g.attributes.position.count, total = parts.reduce((a, g) => a + count(g), 0);
  for (const [name, size] of [['position', 3], ['normal', 3], ['color', 3], ['glow', 1], ['leaf', 1], ...more]) {
    const arr = new Float32Array(total * size);
    let o = 0; for (const g of parts) { if (g.attributes[name]) arr.set(g.attributes[name].array, o); o += count(g) * size; }
    out.setAttribute(name, new T.BufferAttribute(arr, size));
  }
  if (parts.some(g => g.index)) {
    const ix = new (total > 65535 ? Uint32Array : Uint16Array)(parts.reduce((a, g) => a + (g.index ? g.index.count : count(g)), 0));
    let o = 0, from = 0; for (const g of parts) { const n = g.index ? g.index.count : count(g); for (let i = 0; i < n; i++) ix[o++] = from + (g.index ? g.index.array[i] : i); from += count(g); }
    out.setIndex(new T.BufferAttribute(ix, 1));
  }
  out.computeBoundingSphere();
  return out;
}

// primitives, short names because models use dozens of them
export const box = (x = 1, y = 1, z = 1) => new T.BoxGeometry(x, y, z);
export const cyl = (a, b, h, n = 7) => new T.CylinderGeometry(a, b, h, n);
export const cone = (r, h, n = 7) => new T.ConeGeometry(r, h, n);
export const ico = (r, d = 0) => new T.IcosahedronGeometry(r, d);
export const ball = (r, w = 8, h = 6) => new T.SphereGeometry(r, w, h);
export const dome = (r, w = 8, h = 4) => new T.SphereGeometry(r, w, h, 0, Math.PI * 2, 0, Math.PI / 2);
export const torus = (r, t, n = 5, m = 12) => new T.TorusGeometry(r, t, n, m);
export const oct = r => new T.OctahedronGeometry(r);

/** Shared lit material. Vertices with glow > 0 shine at night (uGlow), those below 0 have the gloss of metal, glass or ice. Flat faces come from the normals: `part` gives each face its own. */
export const glowUniform = { value: 1 }, windUniform = { value: 0 }, gustUniform = { value: 0 };
/** Wind for low growth: its own slower clock, and the push along the world's x, with a sign. */
export const lowUniform = { value: new T.Vector2() };
export function toon(opts = {}) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0, ...opts });
  m.onBeforeCompile = sh => {
    sh.uniforms.uGlow = glowUniform; sh.uniforms.uWind = windUniform; sh.uniforms.uGust = gustUniform; sh.uniforms.uLow = lowUniform;
    sh.vertexShader = 'attribute float glow; attribute float leaf; uniform float uWind, uGust; uniform vec2 uLow; varying float vGlow;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vGlow = glow;\n if (leaf > .99) { float w = uWind * 1.7 + position.x * .55 + position.z * .4; transformed.x += (sin(w) + sin(w * 2.3 + position.y * 2.) * .45) * .055 * (1. + uGust * 1.7) + uGust * .07; transformed.y += sin(w * 1.6 + position.x) * .02; transformed.z += cos(w * 1.2 + position.y) * .035; }\n else if (leaf > 0.) { float w = uLow.x * 1.7 + position.x * .55 + position.z * .4; vec3 lean = normalize(vec3(1., 0., 0.) * mat3(modelMatrix)); transformed += (lean * (sin(w) * .055 * (1. + uGust * .8) + uLow.y * .16) + vec3(0., 0., cos(w * .8) * .03)) * leaf; }');
    sh.fragmentShader = 'uniform float uGlow; varying float vGlow;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n totalEmissiveRadiance += vColor.rgb * max(vGlow, 0.) * uGlow;').replace('#include <roughnessmap_fragment>',
      '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, .28, clamp(-vGlow, 0., 1.));');
  };
  return m;
}
export const MAT = toon();

/**
 * Things standing on the land. A tall one that comes between the camera and the tortoise turns to glass, all of it at once.
 * `spot`: x, top, z and radius of the thing (radius < 0: too low to hide anything). `uSee`: her centre as the camera sees it, and her size; `uWide`: how wide she looks.
 */
export const seeUniform = { value: new T.Vector4(0, 0, -30, 1) }, wideUniform = { value: 8 };
/** Friends' tortoises far off: x, z, and 1 when there is one. Tall things step aside for them, more so in front. */
export const palsUniform = { value: [0, 1, 2].map(() => new T.Vector3()) };
export const PROP = toon({ transparent: true }); {
  const base = PROP.onBeforeCompile;
  PROP.onBeforeCompile = sh => {
    base(sh); sh.uniforms.uSee = seeUniform; sh.uniforms.uWide = wideUniform; sh.uniforms.uPals = palsUniform;
    sh.vertexShader = 'attribute vec4 spot; uniform vec4 uSee; uniform float uWide; uniform vec3 uPals[3]; varying float vClear;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vClear = 1.; if (spot.w > 0.) { vec3 o = (modelViewMatrix * vec4(spot.xyz, 1.)).xyz; float far = -uSee.z, z = max(-o.z, .5), k = far / z;
        float x = abs(o.x * k - uSee.x) - spot.w * k - uWide * uSee.w, y = o.y * k - uSee.y + 5. * uSee.w;
        vClear = 1. - .8 * smoothstep(3., 0., x) * smoothstep(0., 2., y) * smoothstep(1., 5., far - z - uSee.w * 3.);
        vec2 at = (modelMatrix * vec4(spot.xyz, 1.)).xz; for (int i = 0; i < 3; i++) { vec2 d = at - uPals[i].xy; d.y *= d.y > 0. ? .5 : 1.; vClear *= 1. - uPals[i].z * smoothstep(12., 9., length(d) - min(spot.w, 3.)); } }`);
    sh.fragmentShader = 'varying float vClear;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', '#include <opaque_fragment>\n if (vClear < .02) discard; gl_FragColor.a *= vClear;');
  };
  PROP.customProgramCacheKey = () => 'prop';
}
