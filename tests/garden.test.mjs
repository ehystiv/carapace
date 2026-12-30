import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three.min.js';
import { Stage } from '../js/scene/stage.js';

const KINDS = [2, 3, 4, 5, 6, 7, 8, 9], BEDS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]; // moss (0) and mushrooms (1) fill gaps: they may touch
const box = l => new T.Box3().setFromPoints(l);
/** Every triangle of a thing on the shell, with its box; sails are turned by `turn`. */
function solid(m) {
  const out = [];
  m.traverse(o => { if (!o.geometry) return; const p = o.geometry.attributes.position, ix = o.geometry.index, n = ix ? ix.count : p.count;
    for (let i = 0; i < n; i += 3) { const t = [0, 1, 2].map(k => new T.Vector3().fromBufferAttribute(p, ix ? ix.getX(i + k) : i + k).applyMatrix4(o.matrixWorld)); out.push({ t, b: box(t) }); } });
  return { tris: out, b: out.reduce((a, x) => a.union(x.b), new T.Box3()) };
}
const ray = new T.Ray(), hit = new T.Vector3();
const cuts = (a, b) => a.some((p, i) => { const d = a[(i + 1) % 3].clone().sub(p), l = d.length(); if (l < 1e-9) return false; ray.set(p, d.divideScalar(l)); return !!ray.intersectTriangle(...b, false, hit) && hit.distanceTo(p) <= l; });
function touch(A, B) {
  if (!A.b.intersectsBox(B.b)) return false; const near = B.tris.filter(x => x.b.intersectsBox(A.b));
  return A.tris.some(x => x.b.intersectsBox(B.b) && near.some(y => x.b.intersectsBox(y.b) && (cuts(x.t, y.t) || cuts(y.t, x.t))));
}
/** The copies of one kind in one bed, placed by the game itself. */
function grow(kind, bed, turn) {
  const beds = BEDS.filter(k => k !== kind), own = BEDS.map(k => (k === kind ? 1e4 : 0)); beds.splice(bed, 0, kind);
  const g = { items: BEDS.map(() => []), blades: [], bells: [], pops: [], garden: new T.Group(), uproot: Stage.prototype.uproot };
  Stage.prototype.setGarden.call(g, own, false, beds); g.blades.forEach(b => { b.rotation.z = turn; }); g.garden.updateMatrixWorld(true); return g.items[kind].map(solid);
}

for (const turn of [0, .4, .8, 1.2]) test(`big things never touch, whatever the beds (sails at ${turn})`, () => {
  const all = KINDS.flatMap(kind => BEDS.map(bed => ({ kind, bed, list: grow(kind, bed, turn) }))), bad = [];
  all.forEach((x, i) => { assert.ok(x.list.length >= 3);
    for (let j = 0; j <= i; j++) { const y = all[j]; if (j < i && (x.kind === y.kind || x.bed === y.bed)) continue;
      if (x.list.some((a, n) => (j === i ? x.list.slice(0, n) : y.list).some(b => touch(a, b)))) bad.push(`kind ${x.kind} in bed ${x.bed}, kind ${y.kind} in bed ${y.bed}`); } });
  assert.deepEqual(bad, []);
});
