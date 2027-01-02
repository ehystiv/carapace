import { test } from 'node:test';
import assert from 'node:assert/strict';
import { less, midway, setLang } from '../js/text.js';
import { BALANCE as B, LEGACY, REGIONS } from '../js/data.js';

globalThis.document ??= { documentElement: {} };

test('a discount never reads −100% while a cost is left', () => {
  const max = LEGACY.find(x => x.id === 'fodder').max;
  setLang(0); assert.equal(less(.4 ** max), '−99,6%');
  setLang(1); assert.equal(less(.4 ** max), '−99.6%');
  assert.deepEqual([1, 2, 3, 4, 5].map(n => less(.4 ** n)), ['−60%', '−84%', '−94%', '−97%', '−99%']);
  for (let n = 1; n <= 150; n++) assert.ok(!less(.92 ** n).startsWith('−100'), `level ${n}`);
  assert.equal(less(0), '−100%');
});

test('legacy texts quote the start value and the step that the engine uses', () => {
  const pc = x => `+${Math.round(x * 100)}%`, says = (id, ...words) => { for (const text of LEGACY.find(x => x.id === id).e) for (const w of words) assert.ok(text.replace(',', '.').includes(w), `${id}: ${w}`); };
  says('dawn', `${pc(B.daySpeed)}.`, `${pc(B.daySpeed * B.phaseStep)}`);
  says('dusk', `${pc(B.nightDew)}.`, `${pc(B.nightDew * B.phaseStep)}`);
  says('band', `${pc(B.bandDew)} `, `${pc(B.bandSpeed)} `, `${pc(B.bandStep)} `);
  says('door', ` ${B.petHours} `, ` ${B.doorStep} `);
  says('graft', `${B.milestoneMult}.`);
  says('sleep', ` ${B.offlineHours} `);
});

test('every place has its article, in capitals alone and small inside a sentence', () => {
  for (const r of REGIONS) { assert.match(r.n[0], /^(Il|La|I|Le) /); assert.match(r.n[1], /^The /); }
  assert.deepEqual(['Il Mare', 'I Campi di Vetro', 'The Sea', 'Mirror Lake'].map(midway), ['il Mare', 'i Campi di Vetro', 'the Sea', 'Mirror Lake']);
});
