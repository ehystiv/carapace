import test from 'node:test';
import assert from 'node:assert/strict';
import { NEWS, latest, unread } from '../js/news.js';

test('news: entries are complete, bilingual, and the newest comes first', () => {
  const both = v => assert.ok(Array.isArray(v) && v.length === 2 && v.every(x => typeof x === 'string' && x.trim()), JSON.stringify(v));
  assert.ok(NEWS.length);
  for (const x of NEWS) { both(x.n); assert.ok(x.d.length, x.id); x.d.forEach(both); assert.match(x.id, /^[a-z0-9-]+$/); assert.equal(new Date(x.date + 'T00:00:00Z').toISOString().slice(0, 10), x.date); }
  assert.equal(new Set(NEWS.map(x => x.id)).size, NEWS.length, 'no id twice');
  for (let i = 1; i < NEWS.length; i++) assert.ok(NEWS[i].date <= NEWS[i - 1].date, `${NEWS[i - 1].id} is above a newer entry`);
});

test('news: only what came after the last entry read is unread', () => {
  const list = [{ id: 'c' }, { id: 'b' }, { id: 'a' }];
  assert.equal(latest(list), 'c');
  assert.deepEqual(['c', 'b', 'a', undefined, 'gone'].map(x => unread(x, list)), [0, 1, 2, 3, 3]);
  assert.equal(unread(latest()), 0);
});
