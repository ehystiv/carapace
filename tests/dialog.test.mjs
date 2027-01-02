import { test } from 'node:test';
import assert from 'node:assert/strict';

// A dialog like the one of the browser: it closes at once and reports it later.
const buttons = [{ dataset: { v: 'wise' } }], late = [];
const box = { open: false, returnValue: '', showModal() { this.open = true; }, close(v) { if (!this.open) return; this.open = false; if (v !== undefined) this.returnValue = v; late.push(() => this.onclose()); }, querySelectorAll: () => buttons };
globalThis.document = { documentElement: {}, querySelector: () => box };
globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {} });
const { UI } = await import('../js/ui.js');
const turn = () => new Promise(r => setImmediate(r)), report = () => { while (late.length) late.shift()(); };
const ask = ui => { const x = { got: null }; ui.dialog('').then(v => { x.got = v; }); return x; };

test('a choice counts at once, before the browser reports the closed dialog', async () => {
  const x = ask(Object.create(UI.prototype)); buttons[0].onclick(); await turn();
  assert.equal(x.got, 'wise'); report();
});

test('a dialog that opens right after another one does not swallow its answer', async () => {
  const ui = Object.create(UI.prototype), a = ask(ui); box.close('');
  const b = ask(ui); report(); await turn();
  assert.equal(a.got, ''); assert.equal(b.got, null, 'the late report belongs to the first dialog');
  buttons[0].onclick(); await turn(); assert.equal(b.got, 'wise'); report();
});
