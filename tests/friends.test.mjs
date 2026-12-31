import test from 'node:test';
import assert from 'node:assert/strict';
import { copiesFor, lookOf, readLook } from '../js/look.js';
import { BALANCE as B } from '../js/data.js';
import * as E from '../js/engine.js';
import { cleanName, cleanCode, newCode, activeCount, toFields, fromDoc, readTraces, trip, weekOf, nearby, Band, DAY } from '../js/friends.js';

test('caravan: friends raise dew and pace, and the lists of bonuses agree', () => {
  const s = E.newGame(0); s.own[0] = 20; s.vigour = 3; const a = E.derive(s); s.band.n = 5; const b = E.derive(s);
  assert.ok(Math.abs(b.dps / a.dps - (1 + 5 * B.bandDew)) < 1e-9); assert.ok(Math.abs(b.speed / a.speed - (1 + 5 * B.bandSpeed)) < 1e-9);
  for (const f of [E.dewParts, E.speedParts]) assert.ok(f(s).some(([k, v]) => k === 'band' && Math.abs(v - 1.25) < 1e-9));
});
test('caravan: gifts add up, stories come even without tellers, thanks give dew', () => {
  const s = E.newGame(0); s.own[0] = 20; assert.equal(E.openGift(s, 'rain').k, 'rain'); E.openGift(s, 'rain'); assert.equal(s.buffs[0].t, 2 * B.giftTime);
  assert.equal(E.openGift(s, 'story').k, 'story', 'no tellers yet: still stories'); E.openGift(s, 'wind'); assert.equal(s.buffs.length, 2);
  const d = s.dew; assert.ok(E.giftThanks(s, 1) > 0 && s.dew > d); assert.ok(s.stories > 0);
  s.band.lent = { name: 'x', t: 60, gen: s.gen }; assert.equal(E.openGift(s, 'story').k, 'rain', 'the only keeper is away: rain');
});
test('caravan: saves keep it, old and broken saves are safe', () => {
  const s = E.newGame(0); s.band = { n: 3, at: 9, sent: { a: 5 }, got: { b: 4 }, no: ['c'], d: 5, found: ['a:9_1_2'], laid: 3, guests: [{ name: 'x', t: 60 }], lent: { name: 'y', t: 9, gen: 1 }, week: 2, walk: 1.5, prize: 1 }; assert.deepEqual(E.deserialize(E.serialize(s)).band, s.band);
  const o = JSON.parse(E.serialize(s)); delete o.band; assert.equal(E.deserialize(JSON.stringify(o)).band.n, 0);
  o.band = { n: 999, sent: 'x', got: { a: 'z' }, no: [1] }; assert.deepEqual(E.deserialize(JSON.stringify(o)).band, { n: B.bandMost, at: 0, sent: {}, got: {}, no: [], d: 0, found: [], laid: 0, guests: [], lent: null, week: 0, walk: 0, prize: 0 });
});
test('caravan: names, codes, activity', () => {
  assert.equal(cleanName('  Ada \n\u202e  Bo  '), 'Ada Bo'); assert.equal([...cleanName('🐢'.repeat(40))].length, 16); assert.equal(cleanName(null), '');
  const c = newCode(); assert.match(c, /^[A-HJ-NP-Z2-9]{10}$/); assert.equal(cleanCode('https://x.y/#c=' + c), c); assert.equal(cleanCode(` ${c.toLowerCase()} `), c); assert.equal(cleanCode('hello'), '');
  assert.equal(activeCount([{ at: 1 }, { at: 9 * DAY }, { waiting: true }], 10 * DAY), 1);
  assert.deepEqual(fromDoc({ name: 'a/b/id', fields: toFields({ n: 3, l: ['x'], s: 'q' }), updateTime: '1970-01-01T00:00:01Z', createTime: '1970-01-01T00:00:01Z' }), { n: 3, l: ['x'], s: 'q', id: 'id', version: '1970-01-01T00:00:01Z', at: 1000, born: 1000 });
});
test('caravan: a visiting keeper does all three jobs, then leaves', () => {
  const s = E.newGame(0); s.own[0] = 20; const a = E.derive(s); assert.ok(E.welcome(s, 'Bo')); const b = E.derive(s); assert.ok(b.dps > a.dps && b.speed > a.speed && b.storyRate > 0); assert.equal(E.freeKeepers(s), E.freeKeepers({ ...s, band: { ...s.band, guests: [] } }));
  for (let i = 1; i < B.guestMost; i++) E.welcome(s, '2'); assert.equal(E.welcome(s, '4'), false); E.advance(s, B.guestTime + 1, () => {}, 600); assert.equal(s.band.guests.length, 0);
});
test('caravan: a lent keeper is away for 8 hours and brings stories', () => {
  const s = E.newGame(0); s.own[0] = 20; const n = E.freeKeepers(s); assert.ok(E.lend(s, 'Bo')); assert.equal(E.freeKeepers(s), n - 1); assert.equal(E.lend(s, 'Bo'), false);
  const seen = []; E.advance(s, B.guestTime + 1, (k, v) => k === 'back' && seen.push(v), 600); assert.equal(seen.length, 1); assert.equal(seen[0].name, 'Bo'); assert.ok(seen[0].v > 0); assert.ok(E.freeKeepers(s) >= n);
  E.lend(s, 'Bo'); s.gen++; assert.ok(E.freeKeepers(s) >= n, 'a new life has all its keepers');
});
test('caravan: traces are read with care', () => {
  assert.deepEqual(readTraces(['900_2_20451', '9_9_1', 'x', 4]), [{ id: '900_2_20451', dist: 900, phrase: 2, day: 20451 }]); assert.deepEqual(readTraces(null), []);
});
test('caravan: weekly journey', () => {
  assert.equal(weekOf(Date.UTC(2026, 11, 28)), weekOf(Date.UTC(2027, 0, 3, 23))); assert.equal(weekOf(Date.UTC(2027, 0, 4)), weekOf(Date.UTC(2026, 11, 28)) + 1);
  const now = 10 * DAY, j = trip(10, [{ at: now, week: 3, walk: 155, name: 'a' }, { at: now, week: 2, walk: 900 }, { at: 1, week: 3, walk: 20, name: 'b' }], 3, now, 25); assert.equal(j.goal, 75); assert.equal(j.sum, 27.5); assert.equal(trip(9, [], 3, now, 25).on, false);
  const s = E.newGame(0); s.own[0] = 10; E.tick(s, 5e4); assert.ok(Math.abs(s.band.walk - E.stagesAt(s.dist)) < 1e-6); assert.equal(E.takePrize(s, 3), B.tripMin); assert.equal(E.takePrize(s, 3), 0); assert.equal(s.memTotal, 3);
});

test('caravan: a friend is in sight within a quarter of a region, also across a border', () => {
  const at = (id, dist, more) => ({ id, dist, ...more }), ids = (l, d) => nearby(l, d).map(x => x.f.id); // the second region goes from 10 to 80
  assert.deepEqual(ids([at('far', 63), at('ahead', 62), at('close', 46), at('behind', 28), at('late', 27), at('asked', undefined, { waiting: true })], 45), ['close', 'ahead', 'behind']);
  assert.deepEqual(ids([at('next', 100)], 75), ['next']); assert.deepEqual(ids([at('sea', B.seaDistance)], B.seaDistance), ['sea']);
  const [a] = nearby([at('a', 62)], 45), [b] = nearby([at('b', 28)], 45); assert.ok(a.gap > .9 && a.gap <= 1); assert.ok(b.gap < -.9 && b.gap >= -1);
});

test('caravan: the look of a tortoise goes to a friend and back', () => {
  const s = E.newGame(); s.own = [400, 10, 1, 0, 30, 0, 0, 0, 0, 150]; Object.assign(s.deco, { rim: 2, head: 4, neck: 1, lamp: 3 }); E.swapBeds(s, 0, 9);
  const x = readLook(lookOf(s)); assert.deepEqual([x.rim, x.head, x.neck, x.lamp], [2, 4, 1, 3]); assert.deepEqual(x.beds, s.beds); assert.deepEqual(x.copies, s.own.map((n, i) => copiesFor(i, n)));
  for (const bad of [undefined, '', 5, '0000', '0000_0000000000_0000000000', '0000_012345678z_0000000000']) assert.equal(readLook(bad), null);
  const odd = readLook('z9z9_0123456789_zzzzzzzzzz'); assert.deepEqual([odd.rim, odd.head, odd.neck, odd.lamp], [0, 0, 0, 0]); assert.ok(odd.copies.every((n, i) => n === copiesFor(i, 1e9))); assert.ok(readLook('00005_0123456789_0000000000'), 'a later game may add to it');
});
test('caravan: older rules refuse the newest fields first, and are asked only once', async () => {
  const at = { dist: 5, gen: 1, week: 2, walk: 3, shell: 4, look: 'x' }, sent = [];
  for (const [knows, back] of [[['look', 'shell', 'week'], 0], [['shell', 'week'], 1], [['week'], 2], [[], 3]]) {
    const b = new Band({ user: { uid: 'me' } }, {}); b.commit = async w => { sent.push(w.updateMask.fieldPaths); return { status: w.updateMask.fieldPaths.every(k => ['dist', 'gen', 'walk', ...knows].includes(k)) ? 200 : 403 }; };
    assert.equal((await b.show(at)).status, 200); assert.equal(b.back, back); assert.equal(b.plain, back > 1); assert.equal(b.old, back > 2); const n = sent.length; await b.show(at); assert.equal(sent.length, n + 1);
  }
});
