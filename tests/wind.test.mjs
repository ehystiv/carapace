import test from 'node:test';
import assert from 'node:assert/strict';
import { GARDEN } from '../js/scene/models.js';
import { Tortoise } from '../js/scene/tortoise.js';
import { lamp } from '../js/scene/gear.js';
import { DECOR } from '../js/data.js';

/** Every vertex as [height, how much it gives way to the wind]. */
const leaves = g => Array.from(g.attributes.leaf.array, (l, i) => [g.attributes.position.getY(i), l]);
const LOW = { moss: 0, plot: 3, hive: 4 };

for (const [name, i] of Object.entries(LOW)) test(`wind: ${name} leans slowly and holds on to its base`, () => {
  const all = leaves(GARDEN[i]());
  assert.ok(all.some(([, l]) => l > 0), 'it moves'); assert.ok(all.every(([, l]) => l < .99), 'never like a tree top');
  assert.ok(all.every(([y, l]) => y > .02 || l < .05), 'the base stays where it is');
});

test('wind: the lights of the moss stay on their stalks', () => {
  const by = new Map(); for (const [y, l] of leaves(GARDEN[0]())) { const k = y.toFixed(3); assert.ok(Math.abs((by.get(k) ?? l) - l) < .01); by.set(k, l); }
});

test('wind: a tree still moves in full', () => assert.ok(leaves(GARDEN[7]()).some(([, l]) => l === 1)));

test('wind: shell, head and lantern keep their shape in every colour', () => {
  const pet = new Tortoise(), items = id => DECOR.find(k => k.id === id).items.map(x => x.c).filter(Boolean);
  for (const color of [[.08], ...items('shell')]) {
    pet.wear({ color }); const all = leaves(pet.shell.geometry);
    assert.ok(all.some(([, l]) => l > 0), 'the ivy moves'); assert.ok(all.every(([, l]) => l < .99), `shell ${color}`);
    assert.ok(all.filter(([, l]) => l > 0).length < all.length / 2 + 1, 'only the ivy moves');
  }
  for (const c of items('lamp')) assert.ok(leaves(lamp(c)).every(([, l]) => l === 0), `lantern ${c}`);
  pet.head.children.forEach(m => { if (m.geometry) assert.ok(leaves(m.geometry).every(([, l]) => l < .5)); });
});
