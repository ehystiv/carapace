import test from 'node:test';
import assert from 'node:assert/strict';
import { unpack } from '../js/scene/mesh.js';
import { merge, part, ico, rng } from '../js/scene/kit.js';
import { GARDEN, millBlades, bellBody, keeper, body } from '../js/scene/models.js';
import { PROPS, COVER, growth, landmark } from '../js/scene/world.js';
import garden from '../js/scene/garden-mesh.js';
import lands from '../js/scene/lands-mesh.js';
import pieces from '../js/scene/body-mesh.js';
import { Tortoise } from '../js/scene/tortoise.js';

const triangles = g => g.index.count / 3;

test('models: every one is whole, and has a light version with fewer triangles', () => {
  for (const [name, m] of Object.entries({ ...garden, ...lands, ...pieces })) {
    const g = unpack(m), n = g.attributes.position.count; assert.ok(n > 0 && g.index.array.every(i => i < n), name);
    for (const [k, a] of Object.entries(g.attributes)) assert.ok(a.count === n && a.array.every(Number.isFinite), `${name}: ${k}`);
    const nor = g.attributes.normal.array; for (let i = 0; i < nor.length; i += 3) assert.ok(Math.abs(Math.hypot(nor[i], nor[i + 1], nor[i + 2]) - 1) < .01, `${name}: normals`);
    if (!name.endsWith('~')) assert.ok((garden[name + '~'] ?? lands[name + '~'] ?? pieces[name + '~']).t < m.t, `${name}: light version`);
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
  for (const lite of [false, true]) { const sole = body.shin(lite); sole.computeBoundingBox(); assert.ok(Math.abs(sole.boundingBox.min.y + 1.585) < .02, 'the feet stand on the ground'); }
  for (let tool = 0; tool < 4; tool++) { assert.ok(triangles(keeper('#5f9f6a', tool, true)) < triangles(keeper('#5f9f6a', tool)) / 2); const g = keeper('#5f9f6a', tool); g.computeBoundingBox(); assert.ok(g.boundingBox.min.y > -.02 && g.boundingBox.max.y < .75); }
});
