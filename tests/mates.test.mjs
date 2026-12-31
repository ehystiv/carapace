import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three.min.js';
import { Mates, LANES, placeFor } from '../js/scene/mates.js';

const world = { landAt: () => 0, water: { visible: false }, level: 0 }, far = { position: new T.Vector3(10, 11, 29) };
const friend = (id, gap, more) => ({ id, gap, wear: { color: [.3] }, ...more }), run = (m, s, move = .1, cam = far) => { for (let i = 0; i < s * 10; i++) m.update(.1, i / 10, move, world, cam); };

test('mates: a friend ahead comes into view ahead, one behind stays behind', () => {
  const m = new Mates(new T.Scene(), 3); m.set([friend('a', .5), friend('b', -.5)]); run(m, .1);
  const [a, b] = m.all; assert.ok(a.x > placeFor(a.z, .5) + 20); assert.ok(b.x < placeFor(b.z, -.5) - 20); assert.notEqual(a.z, b.z);
  run(m, 90); assert.ok(Math.abs(a.x - placeFor(a.z, .5)) < .1); assert.ok(Math.abs(b.x - placeFor(b.z, -.5)) < .1);
});
test('mates: who is no longer near walks away and leaves nothing behind', () => {
  const scene = new T.Scene(), m = new Mates(scene, 3); m.set([friend('a', .5), friend('b', -.5)]); run(m, 90); m.set([]); run(m, 90);
  assert.equal(m.all.length, 0); assert.equal(scene.children.length, 0);
});
test('mates: never more than the limit, and at rest a friend is there at once', () => {
  const m = new Mates(new T.Scene(), LANES.length); m.set(Array.from({ length: 6 }, (_, i) => friend('f' + i, 0))); run(m, .1, 0);
  assert.equal(m.all.length, LANES.length); for (const x of m.all) assert.equal(x.x, placeFor(x.z, 0));
});
test('mates: a friend does not cover the view when the camera is next to her', () => {
  const m = new Mates(new T.Scene(), 1); m.set([friend('a', 0)]); run(m, .1, 0); assert.ok(m.all[0].pet.root.visible);
  run(m, .1, 0, { position: new T.Vector3(0, 11, -33) }); assert.ok(!m.all[0].pet.root.visible);
});
test('mates: a friend wears her decorations and her own garden, and changes them', () => {
  const m = new Mates(new T.Scene(), 1), look = copies => ({ beds: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], copies }), wear = { color: [.3], rim: 1, head: 1, neck: 1, lamp: '#6fd0ff' };
  m.set([friend('a', 0, { wear, look: look([1, 0, 0, 0, 0, 2, 0, 0, 1, 0]) })]); const a = m.all[0], mat = a.garden.material, size = g => g.geometry.attributes.position.count;
  assert.ok(a.pet.on_rim && a.pet.on_head && a.pet.on_neck); assert.equal(a.blades.length, 2); a.pet.root.traverse(o => { if (o.isMesh) assert.equal(o.material, mat); });
  const g = a.garden, n = size(g); m.set([friend('a', .1, { wear, look: look([1, 0, 0, 0, 0, 2, 0, 0, 1, 0]) })]); assert.equal(a.garden, g, 'nothing changed');
  m.set([friend('a', 0, { wear: { color: [.3] }, look: look([12, 0, 0, 0, 0, 0, 0, 0, 0, 0]) })]); assert.ok(!a.pet.on_head); assert.notEqual(size(a.garden), n); assert.equal(a.blades.length, 0);
  m.set([friend('a', 0, { look: look(Array(10).fill(0)) })]); assert.equal(a.garden, null, 'an empty garden stays empty');
});
