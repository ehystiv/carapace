import test from 'node:test';
import assert from 'node:assert/strict';
import { unpack } from '../js/scene/mesh.js';
import { merge, part, ico, rng } from '../js/scene/kit.js';
import { GARDEN, millBlades, bellBody, keeper, body } from '../js/scene/models.js';
import * as T from '../vendor/three.min.js';
import { PROPS, COVER, growth, landmark, landGeometry, PALETTE, World } from '../js/scene/world.js';
import garden from '../js/scene/garden-mesh.js';
import lands from '../js/scene/lands-mesh.js';
import pieces from '../js/scene/body-mesh.js';
import gear from '../js/scene/gear-mesh.js';
import pets from '../js/scene/pets-mesh.js';
import extras from '../js/scene/extras-mesh.js';
import { Tortoise, shellPoint } from '../js/scene/tortoise.js';

const light = { ...garden, ...lands, ...pieces, ...gear }; // the others are alone in sight and need no light version
const triangles = g => g.index.count / 3;

test('models: every one is whole, and has a light version with fewer triangles', () => {
  for (const [name, m] of Object.entries({ ...light, ...pets, ...extras })) {
    const g = unpack(m), n = g.attributes.position.count; assert.ok(n > 0 && g.index.array.every(i => i < n), name);
    for (const [k, a] of Object.entries(g.attributes)) assert.ok(a.count === n && a.array.every(Number.isFinite), `${name}: ${k}`);
    const nor = g.attributes.normal.array; for (let i = 0; i < nor.length; i += 3) assert.ok(Math.abs(Math.hypot(nor[i], nor[i + 1], nor[i + 2]) - 1) < .01, `${name}: normals`);
    if (light[name] && !name.endsWith('~')) assert.ok(light[name + '~'].t <= m.t, `${name}: light version`);
  }
});

test('models: a full garden stays within what a phone can draw', () => {
  const copies = [12, 7, 4, 4, 4, 4, 4, 3, 4, 4], all = lite => GARDEN.reduce((a, g, i) => a + triangles(g(lite)) * copies[i], 4 * triangles(millBlades(lite)) + 4 * triangles(bellBody(lite)));
  assert.ok(all(false) < 260e3, `${all(false)}`); assert.ok(all(true) < 120e3, `${all(true)}`);
});

test('models: everything that stands on the land exists', () => {
  const R = rng(7);
  for (let b = 0; b < 9; b++) for (const light of [false, true]) { for (let i = 0; i < 60; i++) for (const g of [PROPS[b](R, 0, light), PROPS[b](R, -.7, light), COVER[b](R, light), growth(R, light)]) assert.ok(triangles(g) > 0); if (b < 8) assert.ok(landmark(b, light)); }
});

test('models: one geometry from parts with and without an index', () => {
  const a = part(ico(1), '#ffffff'), b = GARDEN[0](true), g = merge([a, b]), n = a.attributes.position.count;
  assert.equal(g.attributes.position.count, n + b.attributes.position.count); assert.equal(g.index.count, n + b.index.count);
  assert.equal(g.index.array[n], n + b.index.array[0]); assert.deepEqual([...g.attributes.color.array.slice(n * 3, n * 3 + 3)], [...b.attributes.color.array.slice(0, 3)]);
});

test('models: the tortoise and the keepers become lighter and keep their looks', () => {
  const pet = new Tortoise(), count = () => { let n = 0; pet.root.traverse(o => { if (o.isMesh) n += o.geometry.index ? triangles(o.geometry) : o.geometry.attributes.position.count / 3; }); return n; };
  const mean = () => { const a = pet.shell.geometry.attributes.color.array; let sum = 0; for (let i = 2; i < a.length; i += 3) sum += a[i]; return sum / a.length; }, before = mean();
  pet.wear({ color: [.55, .35, .5], rim: 1, head: 1, neck: 1 }); const blue = mean(), full = count(); assert.ok(blue > before * 1.1, 'the shell takes its colour');
  pet.lighten(); assert.ok(count() < full * .45, `${count()} of ${full}`); assert.ok(Math.abs(mean() / blue - 1) < .15, 'same colour when light');
  for (const lite of [false, true]) { const leg = body.leg(lite); leg.computeBoundingBox(); assert.ok(Math.abs(leg.boundingBox.min.y) < .02, 'the feet stand on the ground'); }
  for (let tool = 0; tool < 4; tool++) { assert.ok(triangles(keeper('#5f9f6a', tool, true)) < triangles(keeper('#5f9f6a', tool)) / 2); const g = keeper('#5f9f6a', tool); g.computeBoundingBox(); assert.ok(g.boundingBox.min.y > -.02 && g.boundingBox.max.y < .75); }
});

test('models: the legs of the tortoise stay under her shell and above the ground while she walks, climbs and swims', () => {
  const v = new T.Vector3(), back = new T.Matrix4(), lands = { flat: () => 0, hill: (x, z) => x * .09 + z * .05, water: () => 0 };
  for (const [name, land] of Object.entries(lands)) {
    const pet = new Tortoise(true); let t = 0;
    for (let i = 0; i < 400; i++) {
      pet.update(.02, t += .02, .35, 4.6 * .35 * .02, land, name === 'water' ? 1 : 0); if (i < 150 || i % 12) continue;
      pet.root.updateMatrixWorld(true); back.copy(pet.body.matrixWorld).invert();
      pet.root.children.filter(m => m.isSkinnedMesh).forEach((leg, k) => { leg.skeleton.update(); for (let j = 0; j < leg.geometry.attributes.position.count; j++) {
        leg.getVertexPosition(j, v); if (name === 'flat') assert.ok(v.y > -.09, `${name}, leg ${k}: ${v.y} into the ground`);
        v.applyMatrix4(back); if (v.y > 3.05) assert.ok((v.x / 6.75) ** 2 + (v.z / 5.35) ** 2 < 1, `${name}, leg ${k}: through the shell at ${v.toArray().map(n => n.toFixed(2))}`);
      } });
    }
  }
});

test('models: the ground on the shell never rises over the feet of what stands on it', () => {
  const pet = new Tortoise(), ray = new T.Raycaster(), down = new T.Vector3(0, -1, 0); let t = 0;
  for (const lite of [false, true]) for (let k = 0; k < 8; k++) { // one whole breath
    pet.update(.9, t += .9, 0); pet.body.position.set(0, 0, 0); pet.body.rotation.set(0, 0, 0); pet.root.updateMatrixWorld(true);
    const land = new T.Mesh(body.ground(lite), new T.MeshBasicMaterial({ side: T.DoubleSide })); land.matrixWorld.copy(pet.shell.matrixWorld);
    for (let i = 0; i < 60; i++) { const r = [[.02, .28], [.38, .6], [.7, .9]][i % 3], p = shellPoint(r[0] + (r[1] - r[0]) * (i * .618 % 1), i * 2.4), y = p.y; p.y = 12; ray.set(p, down); const hits = ray.intersectObject(land), ground = hits.find(h => h.face.normal.y > .8 || h.face.normal.y < -.8); assert.ok(Math.abs(ground.point.y - y) < .03, `${ground.point.y - y}`); }
  }
});

test('land: strips meet without a step, and feet find the height that is drawn', () => {
  const ray = new T.Raycaster(), down = new T.Vector3(0, -1, 0);
  for (const b of [0, 3, 8]) for (const light of [false, true]) {
    const [g, h] = [52, 78].map(x0 => landGeometry(b, x0, PALETTE[b], 0, light)), P = g.attributes.position, Q = h.attributes.position, N = g.attributes.normal, M = h.attributes.normal, nx = light ? 13 : 26;
    for (let a = nx, c = 0; a < P.count; a += nx + 1, c += nx + 1) { assert.ok(Math.abs(P.getY(a) - Q.getY(c)) < 1e-4 && P.getZ(a) === Q.getZ(c)); for (const k of ['getX', 'getY', 'getZ']) assert.ok(Math.abs(N[k](a) - M[k](c)) < .01, 'one slope on both sides'); }
    const land = new T.Mesh(g), strip = { position: new T.Vector3(2, 0, 0), children: [land], userData: { index: 2 } }; land.position.x = 2; land.updateMatrixWorld(); const world = { chunks: [strip], x: 50 };
    for (const [x, z] of [[3.3, 4.1], [9.71, -3.2], [15.2, -40.7], [27.9, 70.3], [20.05, 0]]) { ray.set(new T.Vector3(x, 90, z), down); const y = World.prototype.landAt.call(world, x, z); assert.ok(Math.abs(ray.intersectObject(land)[0].point.y - y) < 1e-3, `${x}, ${z}`); }
  }
});
