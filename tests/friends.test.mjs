import test from 'node:test';
import assert from 'node:assert/strict';
import { BALANCE as B } from '../js/data.js';
import * as E from '../js/engine.js';
import { cleanName, cleanCode, newCode, activeCount, toFields, fromDoc, DAY } from '../js/friends.js';

test('caravan: friends raise dew and pace, and the lists of bonuses agree', () => {
  const s = E.newGame(0); s.own[0] = 20; s.vigour = 3; const a = E.derive(s); s.band.n = 5; const b = E.derive(s);
  assert.ok(Math.abs(b.dps / a.dps - (1 + 5 * B.bandDew)) < 1e-9); assert.ok(Math.abs(b.speed / a.speed - (1 + 5 * B.bandSpeed)) < 1e-9);
  for (const f of [E.dewParts, E.speedParts]) assert.ok(f(s).some(([k, v]) => k === 'band' && Math.abs(v - 1.25) < 1e-9));
});
test('caravan: gifts add up, stories need tellers, thanks give dew', () => {
  const s = E.newGame(0); s.own[0] = 20; assert.equal(E.openGift(s, 'rain').k, 'rain'); E.openGift(s, 'rain'); assert.equal(s.buffs[0].t, 2 * B.giftTime);
  assert.equal(E.openGift(s, 'story').k, 'rain', 'no tellers yet: rain'); E.openGift(s, 'wind'); assert.equal(s.buffs.length, 2);
  const d = s.dew; assert.ok(E.giftThanks(s, 1) > 0 && s.dew > d); s.roles.teller = 1; const r = E.openGift(s, 'story'); assert.ok(r.k === 'story' ? s.stories > 0 : s.buffs.length);
});
test('caravan: saves keep it, old and broken saves are safe', () => {
  const s = E.newGame(0); s.band = { n: 3, at: 9, sent: { a: 5 }, got: { b: 4 }, no: ['c'] }; assert.deepEqual(E.deserialize(E.serialize(s)).band, s.band);
  const o = JSON.parse(E.serialize(s)); delete o.band; assert.equal(E.deserialize(JSON.stringify(o)).band.n, 0);
  o.band = { n: 999, sent: 'x', got: { a: 'z' }, no: [1] }; assert.deepEqual(E.deserialize(JSON.stringify(o)).band, { n: B.bandMost, at: 0, sent: {}, got: {}, no: [] });
});
test('caravan: names, codes, activity', () => {
  assert.equal(cleanName('  Ada \n\u202e  Bo  '), 'Ada Bo'); assert.equal([...cleanName('🐢'.repeat(40))].length, 16); assert.equal(cleanName(null), '');
  const c = newCode(); assert.match(c, /^[A-HJ-NP-Z2-9]{10}$/); assert.equal(cleanCode('https://x.y/#c=' + c), c); assert.equal(cleanCode(` ${c.toLowerCase()} `), c); assert.equal(cleanCode('hello'), '');
  assert.equal(activeCount([{ at: 1 }, { at: 9 * DAY }, { waiting: true }], 10 * DAY), 1);
  assert.deepEqual(fromDoc({ name: 'a/b/id', fields: toFields({ n: 3, l: ['x'], s: 'q' }), updateTime: '1970-01-01T00:00:01Z', createTime: '1970-01-01T00:00:01Z' }), { n: 3, l: ['x'], s: 'q', id: 'id', version: '1970-01-01T00:00:01Z', at: 1000, born: 1000 });
});
