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

const ORDERS = [[0, 6, 2, 4, 8, 1, 5, 9, 3, 7], [3, 7, 1, 5, 9, 0, 2, 4, 6, 8], [6, 3, 8, 0, 1, 2, 7, 5, 9, 4], [9, 1, 7, 2, 5, 8, 4, 0, 6, 3]];
const JOBS = [['three keepers and a pet', { gardener: 1, guide: 1, teller: 1 }, 0, 'wolf'], ['a full crew, a guest and a pet', { gardener: 7, guide: 7, teller: 7 }, 1, 'bat']];
for (const [name, roles, guests, pet] of JOBS) for (const much of [30, 1e4]) test(`keepers walk around things and each other (${name}, ${much} of each kind)`, () => {
  const bad = new Set(), P = Stage.prototype;
  for (const beds of ORDERS) {
    const g = { items: BEDS.map(() => []), blades: [], bells: [], pops: [], keepers: [], garden: new T.Group(), uproot: P.uproot, animal: P.animal, roam: P.roam };
    P.setGarden.call(g, BEDS.map(() => much), false, beds); P.setKeepers.call(g, roles, guests, pet); assert.equal(g.keepers.length, roles.gardener * 3 + guests + 1);
    assert.ok(g.keepers.every(k => k.way), 'everyone has a place'); g.garden.updateMatrixWorld(true); const things = g.items.map(l => l.map(solid)); let still = 0;
    for (let f = 0, t = 0; f < 24; f++) {
      const was = g.keepers.map(k => k.a); for (let n = 0; n < 70; n++, t += .05) P.walk.call(g, .05, t); g.keepers.forEach((k, i) => { if (k.a === was[i]) still++; });
      g.blades.forEach(b => { b.rotation.z = t; }); g.garden.updateMatrixWorld(true); if (g.blades.length) things[5] = g.items[5].map(solid);
      g.keepers.forEach(k => { k.m.position.y += .03; k.m.updateMatrixWorld(true); }); // standing on a flat stone is fine
      const all = g.keepers.map(k => ({ ...solid(k.m), up: [k.m.position.clone().setY(k.m.position.y - .1), k.m.position.clone().setY(k.m.position.y + .9)] }));
      all.forEach((k, i) => { things.forEach((l, kind) => { for (const x of l) if (touch(k, x) || (k.b.intersectsBox(x.b) && x.tris.some(y => cuts([...k.up, k.up[1]], y.t)))) bad.add(`beds ${beds}: keeper ${i}, kind ${kind}`); });
        for (let j = 0; j < i; j++) if (touch(k, all[j])) bad.add(`beds ${beds}: keepers ${i} and ${j}`); });
    }
    if (much === 30) assert.ok(still < g.keepers.length * 24 * .8, 'some of them walk');
  }
  assert.deepEqual([...bad], []);
});
