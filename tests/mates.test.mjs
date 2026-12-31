import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three.min.js';
import { Mates, LANES, placeFor } from '../js/scene/mates.js';

const world = { landAt: () => 0, water: { visible: false }, level: 0 }, far = { position: new T.Vector3(10, 11, 29) };
const friend = (id, gap) => ({ id, gap, color: [.3] }), run = (m, s, move = .1, cam = far) => { for (let i = 0; i < s * 10; i++) m.update(.1, i / 10, move, world, cam); };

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
