import { test } from 'node:test';
import assert from 'node:assert/strict';
import { less, setLang } from '../js/text.js';
import { LEGACY } from '../js/data.js';

globalThis.document ??= { documentElement: {} };

test('a discount never reads −100% while a cost is left', () => {
  const max = LEGACY.find(x => x.id === 'fodder').max;
  setLang(0); assert.equal(less(.4 ** max), '−99,6%');
  setLang(1); assert.equal(less(.4 ** max), '−99.6%');
  assert.deepEqual([1, 2, 3, 4, 5].map(n => less(.4 ** n)), ['−60%', '−84%', '−94%', '−97%', '−99%']);
  for (let n = 1; n <= 150; n++) assert.ok(!less(.92 ** n).startsWith('−100'), `level ${n}`);
  assert.equal(less(0), '−100%');
});
