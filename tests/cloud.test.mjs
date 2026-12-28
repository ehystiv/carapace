import test from 'node:test';
import assert from 'node:assert/strict';
import { decide, pack, unpack, mark } from '../js/cloud.js';
const meta = { dev: 'pc', uid: 'u', rev: 'r1', last: 10 }, uid = 'u', R = (by, seen = {}) => ({ by, seen });
test('online save: first upload', () => assert.equal(decide({ remote: null, meta: { dev: 'pc' }, uid, last: 5 }), 'push'));
test('online save: deleted elsewhere is not sent again', () => assert.equal(decide({ remote: null, meta, uid, last: 10 }), 'gone'));
test('online save: our own copy is replaced', () => { assert.equal(decide({ remote: R('r1'), meta, uid, last: 99 }), 'push'); assert.equal(decide({ remote: R('p'), meta: { ...meta, pending: 'p' }, uid, last: 99 }), 'push'); });
test('online save: another device went on from ours', () => {
  assert.equal(decide({ remote: R('x', { pc: 'r1', phone: 'x' }), meta, uid, last: 10 }), 'pull');
  assert.equal(decide({ remote: R('x', { pc: 'p', phone: 'x' }), meta: { ...meta, pending: 'p', pendingLast: 20 }, uid, last: 20 }), 'pull');
});
test('online save: both changed, so the player chooses', () => {
  assert.equal(decide({ remote: R('x', { pc: 'r1' }), meta, uid, last: 11 }), 'ask');
  assert.equal(decide({ remote: R('x', { pc: 'r1' }), meta: { ...meta, pending: 'p', pendingLast: 20 }, uid, last: 20 }), 'ask'); // our last upload never arrived
  assert.equal(decide({ remote: R('x', { pc: 'r1' }), meta, uid, last: NaN }), 'ask');
});
test('online save: another account never overwrites in silence', () => assert.equal(decide({ remote: R('r1', { pc: 'r1' }), meta, uid: 'v', last: 10 }), 'ask'));
test('online save: an untouched new game gives way', () => assert.equal(decide({ remote: R('x'), meta: { dev: 'new' }, uid, last: NaN, blank: true }), 'pull'));
test('online save: document round trip', () => { const d = { save: '{"a":1}', by: 'r', seen: { pc: 'r' } }; assert.deepEqual(unpack({ ...pack(d), updateTime: 't' }), { ...d, version: 't' }); assert.deepEqual(unpack({ fields: {} }).seen, {}); });
test('online save: remembers at most 20 devices', () => { let s = {}; for (let i = 0; i < 30; i++) s = mark(s, 'd' + i, 'r'); assert.equal(Object.keys(s).length, 20); assert.equal(s.d29, 'r'); });
