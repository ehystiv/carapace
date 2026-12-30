import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three.min.js';
import * as E from '../js/engine.js';
import { BALANCE as B, PETS, ACHIEVEMENTS, PRODUCERS, LEGACY } from '../js/data.js';
import { petBody, petWings, gait } from '../js/scene/pets.js';
import { ROOM, TALL } from '../js/scene/paths.js';

const near = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} ≉ ${b}`);
const DAY = B.petHours * 36e5, NOW = 1e12, prod = l => l.reduce((a, [, x]) => a * x, 1);
/** A late game with every pet at hand. */
function late(pet = null) { const s = E.newGame(NOW); s.own = PRODUCERS.map((_, i) => 300 - i * 15); s.dist = 20000; s.ach = ACHIEVEMENTS.map((_, i) => i); s.pets = PETS.filter(x => x.k != null).map(x => x.id); s.roles = { gardener: 2, guide: 2, teller: 2 }; s.phase = 'night'; s.pet = pet; s.dew = 1e20; return s; }

test('pets: each has a name, a way to come and one effect; one looks after each kind', () => {
  assert.equal(new Set(PETS.map(x => x.id)).size, PETS.length);
  for (const x of PETS) { for (const v of [x.n, x.d]) assert.ok(v.length === 2 && v.every(Boolean)); assert.ok(x.k != null ? x.a == null && !x.fx : ACHIEVEMENTS[x.a] && Object.keys(x.fx).length === 1, x.id); }
  assert.deepEqual(PETS.filter(x => x.k != null).map(x => x.k), PRODUCERS.map((_, i) => i));
});
test('pets: feats and gardens bring them, and animals of the garden stay after the egg', () => {
  const s = E.newGame(NOW), snail = PETS[0], grub = PETS.find(x => x.k === 0); assert.ok(!E.choosePet(s, 'snail', NOW)); s.ach.push(snail.a); assert.ok(E.petOpen(s, snail));
  const got = []; s.own[0] = B.petOwn - 1; E.tick(s, 1, (k, v) => k === 'pet' && got.push(v)); assert.deepEqual(got, []); s.own[0]++; E.tick(s, 1, (k, v) => k === 'pet' && got.push(v)); E.tick(s, 1, (k, v) => k === 'pet' && got.push(v)); assert.deepEqual(got, ['grub']);
  assert.ok(E.choosePet(s, 'grub', NOW)); s.dist = 200; E.hatch(s); assert.equal(s.pet, 'grub'); assert.ok(E.petOpen(s, grub)); assert.ok(!E.choosePet(s, 'dragon', NOW + DAY));
});
test('pets: the first choice is free, then one change a day, whatever the clock does', () => {
  const s = late(); assert.equal(E.petWait(s, NOW), 0); assert.ok(E.choosePet(s, 'crab', NOW)); assert.ok(!E.choosePet(s, 'crow', NOW + DAY - 1000)); assert.equal(s.pet, 'crab'); near(E.petWait(s, NOW + DAY / 2), B.petHours * 1800);
  assert.ok(E.petWait(s, NOW - 9 * DAY) <= B.petHours * 3600); assert.ok(E.choosePet(s, 'crow', NOW + DAY)); assert.ok(!E.choosePet(s, 'crow', NOW + 9 * DAY), 'already here');
});
test('pets: stated effects, and the lists of bonuses stay exact', () => {
  const a = E.derive(late()), of = { dew: 'dew', speed: 'speed', story: 'story', spirit: 'spirit', tap: 'tap', memory: 'memory' };
  for (const x of PETS) {
    const s = late(x.id), d = E.derive(s); near(prod(E.dewParts(s)), d.mult.dew); near(prod(E.speedParts(s)) * B.speedBase, d.speed); near(d.rates.reduce((p, q) => p + q, 0), d.baseDps);
    if (x.k == null) { const [k, v] = Object.entries(x.fx)[0]; if (k === 'cost') near(E.producerCost(s, 3, 1, d), E.producerCost(s, 3, 1, a) * v); else near(d.mult[of[k]] / a.mult[k], v); }
    else { const up = d.shell / a.shell; near(d.shell - a.shell, B.unitDew * B.petUnit * s.own[x.k]); d.raw.forEach((r, i) => near(r / a.raw[i], up * (i === x.k ? B.petKind : 1))); }
  }
  const s = late('owl'); s.phase = 'day'; near(E.derive(s).mult.dew / (() => { const q = late(); q.phase = 'day'; return E.derive(q).mult.dew; })(), 1);
});
test('pets of the garden: small, and worth having for every kind', () => {
  const base = E.derive(late()).baseDps; for (const x of PETS) if (x.k != null) { const g = E.derive(late(x.id)).baseDps / base - 1; assert.ok(g > .025 && g < .1, `${x.id}: ${g}`); }
});
test('pets: the gain that automatic buying expects is the real one', () => {
  for (const x of PETS) if (x.k != null) for (const own of [0, 60]) { const s = late(x.id); s.own = s.own.map((_, i) => (i === x.k ? own : 0)); s.own[(x.k + 1) % 10] = 1; s.dew = 1e40; const d = E.derive(s), b = E.bestBuy(s, true, false); b.buy(); near(b.cost / (E.derive(s).baseDps - d.baseDps), b.time, 1e-6); }
});
test('pets: saves keep them, broken ones fall back, and older games can still read them', () => {
  const s = late(); E.choosePet(s, 'moth', NOW); const r = E.deserialize(E.serialize(s), NOW); assert.equal(r.pet, 'moth'); assert.equal(r.petAt, NOW); assert.deepEqual(r.pets, s.pets); assert.equal(JSON.parse(E.serialize(s)).v, 1, 'nothing is lost in an older game but the pets');
  const bad = o => E.deserialize(JSON.stringify({ ...JSON.parse(E.serialize(s)), ...o }), NOW);
  assert.equal(bad({ pet: 'constructor' }).pet, null); assert.equal(bad({ pets: 7 }).pet, null); assert.deepEqual(bad({ pets: ['x', 'moth', 'snail'] }).pets, ['moth']); assert.equal(bad({ ach: [], pet: 'crab' }).pet, null); assert.equal(bad({ petAt: NOW * 5 }).petAt, NOW); assert.equal(bad({ pet: undefined, pets: undefined }).pet, null);
  assert.ok(LEGACY.length);
});
test('pets: every animal has a model that fits in the room kept free for it', () => {
  for (const { id } of PETS) {
    const v = new T.Vector3(), g = petBody(id); let r = 0, top = 0, low = 9; const see = (x, y, z) => { r = Math.max(r, Math.hypot(x, z)); top = Math.max(top, y); low = Math.min(low, y); };
    for (let i = 0; i < g.attributes.position.count; i++) { v.fromBufferAttribute(g.attributes.position, i); see(v.x, v.y, v.z); }
    for (const w of petWings(id)) for (let i = 0; i < w.geo.attributes.position.count; i++) { v.fromBufferAttribute(w.geo.attributes.position, i); see(v.x + w.at[0], v.y + w.at[1], v.z + w.at[2]); }
    assert.ok(r <= ROOM && top <= TALL && low > -.05, `${id}: ${r.toFixed(3)} wide, ${low.toFixed(3)} to ${top.toFixed(3)} high`); assert.ok(gait(id).rate);
  }
});

const LEG = ['tame', 'herd', 'door'], top = s => { for (const id of LEG) s.legacy[id] = LEGACY.find(x => x.id === id).max; return s; };
test('legacy for pets: stated effects and price, lists of bonuses stay exact', () => {
  const s = late(); s.memories = 1000; E.buyLegacy(s, 'fire'); const had = s.memories; for (const id of LEG) while (E.buyLegacy(s, id)); assert.equal(had - s.memories, 98); assert.equal(E.petHours(s), 6); near(E.herdDew(s), 1 + .03 * PETS.length);
  const plain = E.derive(top(late())); for (const x of PETS) {
    const q = top(late(x.id)), d = E.derive(q); near(prod(E.dewParts(q)), d.mult.dew); near(prod(E.speedParts(q)) * B.speedBase, d.speed); near(d.rates.reduce((a, b) => a + b, 0), d.baseDps);
    if (x.k == null) near(Object.values(E.petFx(q))[0] - 1, (Object.values(x.fx)[0] - 1) * 2.5); else { near(d.shell - plain.shell, B.unitDew * 1.25 * q.own[x.k]); near(d.raw[x.k] / plain.raw[x.k], d.shell / plain.shell * 1.125); }
  }
  const few = late(); few.legacy.herd = 1; few.ach = []; few.pets = ['moth']; near(E.herdDew(few), 1.01);
});
test('legacy for pets: an open door shortens the wait, also one that has begun', () => {
  const s = late(); E.choosePet(s, 'crab', NOW); assert.ok(!E.choosePet(s, 'crow', NOW + 7 * 36e5)); s.legacy.door = 3; assert.ok(E.choosePet(s, 'crow', NOW + 7 * 36e5)); assert.ok(!E.choosePet(s, 'crab', NOW + 12 * 36e5));
});
test('legacy for pets: a save that uses it is closed to older versions', () => {
  const old = JSON.parse(E.serialize(E.newGame(NOW))); assert.equal(old.v, 1); for (const id of LEG) delete old.legacy[id]; const c = E.deserialize(JSON.stringify(old), NOW); for (const id of LEG) assert.equal(c.legacy[id], 0);
  for (const id of LEG) { const x = E.newGame(NOW); x.legacy[id] = 1; x.legacy.dawn = 1; assert.equal(JSON.parse(E.serialize(x)).v, 4); assert.deepEqual(E.deserialize(E.serialize(x), NOW), x); }
});
