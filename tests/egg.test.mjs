import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three.min.js';
import { Egg, shards, KNOCKS, LAND, DONE } from '../js/scene/egg.js';
import { extra } from '../js/scene/models.js';
import { Tortoise } from '../js/scene/tortoise.js';

test('egg: the pieces together are the whole egg, and the bowl is the lowest', () => {
  const l = shards(), n = l.reduce((a, p) => a + p.geo.index.count, 0); assert.ok(l.length > 8); assert.equal(n, extra.egg().index.count);
  for (const { geo } of l) { assert.ok(geo.index.count > 60); assert.ok(geo.attributes.leaf.array.every(x => x === 0), 'no wind'); }
  const [bowl, ...rest] = l.map(({ geo, c }) => geo.boundingBox.clone().translate(c)); assert.ok(rest.every(b => b.max.y > bowl.max.y)); assert.ok(bowl.max.y < 1.2);
});

for (const [dir, dt] of [[1, 1 / 60], [-1, 1 / 9]]) test(`egg: hatches in order, twice, and gives her back as she was (direction ${dir})`, () => {
  const egg = new Egg(new T.Scene()), pet = new Tortoise(true);
  for (let again = 0; again < 2; again++) {
    const seen = []; let x = 0, size, last; egg.start(.1); assert.ok(egg.held);
    while (egg.held) { egg.update(dt, dir, () => .1, k => seen.push(k)); x += egg.step; egg.root.position.x -= egg.step * dir; if (!egg.held) break; pet.update(dt, egg.t, 0); pet.root.position.set(0, 0, 0); size = egg.pose(pet, dir, 0); assert.ok(size > .05 && size < .17); last = egg.t; }
    assert.deepEqual(seen, [...KNOCKS.map(() => 'knock'), 'burst', 'leap', 'land', 'done']); assert.ok(last > LAND && last < DONE); assert.ok(Math.abs(x - 2.9) < 1e-6, `${x}`);
    for (const p of egg.parts.slice(1)) { assert.ok(p.down); assert.ok(Math.abs(p.m.position.y - p.low) < .05, 'on the ground'); assert.ok(Math.hypot(p.m.position.x, p.m.position.z) > 1.2, 'outside the nest'); }
    egg.release(pet); assert.deepEqual([pet.root.rotation.x, pet.root.rotation.z, pet.body.scale.y, pet.head.scale.x, pet.neck[0].position.x], [0, 0, 1, 1, 5.6]); assert.ok(Math.abs(pet.root.position.y) < .06);
  }
});
