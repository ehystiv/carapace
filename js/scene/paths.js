// Where keepers can stand and walk on the shell without going through anything.
import * as T from '../../vendor/three.min.js';
import { shellPoint, PEBBLES } from './tortoise.js';
import { hash } from './kit.js';
import { GARDEN, millBlades } from './models.js';

/** Room a keeper takes around itself, with tool and sway, and up to its hat. */
export const ROOM = .36, TALL = 1;
const N = 180, STEP = Math.PI * 2 / N;
/** Rings on each level, away from the walls of rock between them: top, step, rim. */
const RINGS = [[0, .06, .12, .17, .21, .25], [.41, .45, .49, .53, .57], [.725, .76, .79, .82, .85, .885]];
const FLOOR = RINGS.map(r => shellPoint(r[1], 0).y);
/** Level each job likes best: gardeners and guests (null) go anywhere. The pet too, but low and on the side we look at. */
const HOME = [null, 2, 0, null, null], WALKS = [4, 2.5, 1.5, .8, 0];

/** Outline (flat stones on the ground are left out: a keeper may step on them), seen from above, of the triangles that reach between two heights. */
function outline(tris, lo, hi) {
  const p = tris.filter(t => Math.max(t[0].y, t[1].y, t[2].y) > lo && Math.min(t[0].y, t[1].y, t[2].y) < hi).flat().map(v => [v.x, v.z]).sort((a, b) => a[0] - b[0] || a[1] - b[1]); if (!p.length) return null;
  const side = l => { const o = []; for (const q of l) { while (o.length > 1 && (o.at(-1)[0] - o.at(-2)[0]) * (q[1] - o.at(-2)[1]) - (o.at(-1)[1] - o.at(-2)[1]) * (q[0] - o.at(-2)[0]) <= 0) o.pop(); o.push(q); } o.pop(); return o; };
  const h = [...side(p), ...side([...p].reverse())], x = h.reduce((a, q) => a + q[0], 0) / h.length, z = h.reduce((a, q) => a + q[1], 0) / h.length;
  return { h, x, z, r: Math.max(...h.map(q => Math.hypot(q[0] - x, q[1] - z))) };
}
function near({ h, x, z, r }, px, pz) {
  if (Math.hypot(px - x, pz - z) > r + ROOM) return false; let inside = true;
  for (let i = 0; i < h.length; i++) { const [ax, az] = h[i], [bx, bz] = h[(i + 1) % h.length], dx = bx - ax, dz = bz - az, u = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz || 1)));
    if (Math.hypot(px - ax - dx * u, pz - az - dz * u) < ROOM) return true; if (dx * (pz - az) - dz * (px - ax) < 0) inside = false; }
  return inside;
}
const corners = (g, m) => { const p = g.attributes.position, ix = g.index, out = []; for (let i = 0, n = ix ? ix.count : p.count; i < n; i += 3) out.push([0, 1, 2].map(k => new T.Vector3().fromBufferAttribute(p, ix ? ix.getX(i + k) : i + k).applyMatrix4(m))); return out; };

/** Free points of every ring, given the things that grow on the shell. */
export function openGround(things) {
  const walls = [[], [], []], add = tris => FLOOR.forEach((y, l) => { const o = outline(tris, y + .02, y + TALL); if (o) walls[l].push(o); });
  for (const m of things) { const at = new T.Matrix4().compose(m.position, new T.Quaternion().setFromEuler(new T.Euler(0, m.rotation.y, 0)), new T.Vector3().setScalar(m.userData.k)); add(corners(GARDEN[m.userData.kind](true), at)); // full size, even while it still grows
    if (m.userData.kind === 5) for (const b of m.children) add([0, 1, 2, 3, 4, 5].flatMap(i => corners(millBlades(true), new T.Matrix4().makeRotationZ(i * Math.PI / 12).setPosition(b.position).premultiply(at)))); } // sails, all the way round
  for (const s of PEBBLES) { const p = shellPoint(s.r, s.a), h = Array.from({ length: 6 }, (_, i) => [p.x + Math.cos(i * Math.PI / 3) * s.size, p.z + Math.sin(i * Math.PI / 3) * s.size]); FLOOR.forEach((y, l) => { if (p.y + s.size > y && p.y - s.size < y + TALL) walls[l].push({ h, x: p.x, z: p.z, r: s.size }); }); }
  return RINGS.flatMap((rings, level) => rings.map(ring => { const at = Array.from({ length: N }, (_, i) => shellPoint(ring, i * STEP)); return { level, ring, at, free: at.map(p => !walls[level].some(w => near(w, p.x, p.z))) }; }));
}

/** A stretch of ring for each keeper (0 gardener, 1 guide, 2 teller, 3 guest, 4 pet), away from things and from each other: { ring, from, to }, or null when the shell is full. */
export function share(ground, roles) {
  let best = null;
  for (const most of WALKS) {
    const open = ground.map(g => ({ ...g, free: [...g.free] })), got = roles.map((role, n) => {
      const want = role === 2 ? 0 : most; let pick = null;
      open.forEach((g, gi) => { for (let i = 0; i < N; i++) { if (!g.free[i]) continue; let len = 0, j = i; while (len < want && j - i < N / 3 && g.free[(j + 1) % N]) { len += g.at[j % N].distanceTo(g.at[(j + 1) % N]); j++; }
        const score = len + (g.level === HOME[role] ? 9 : 0) + (role === 4 ? 2 * g.level + 4 * Math.max(0, Math.sin((i + j) / 2 * STEP)) : 0) + hash(i + n * 31, gi + 5) * .5; if (!pick || score > pick.score) pick = { score, g, i, j }; } });
      if (!pick) return null; const { g, i, j } = pick, taken = []; for (let k = i; k <= j; k++) taken.push(g.at[k % N]);
      for (const o of open) if (o.level === g.level) o.at.forEach((p, k) => { if (o.free[k] && taken.some(q => Math.hypot(p.x - q.x, p.z - q.z) < ROOM * 2)) o.free[k] = false; });
      return { ring: g.ring, from: i * STEP, to: j * STEP };
    });
    const n = got.filter(Boolean).length; if (!best || n > best.n) best = { n, got }; if (n === roles.length) break;
  }
  return best.got;
}
