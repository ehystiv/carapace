import test from 'node:test';
import assert from 'node:assert/strict';
import { Cloud, decide, pack, unpack, mark } from '../js/cloud.js';
import { Copies, merge, MOST } from '../js/copies.js';
const meta = { dev: 'pc', uid: 'u', rev: 'r1', last: 10 }, uid = 'u', R = (by, seen = {}) => ({ by, seen });
test('online save: first upload', () => assert.equal(decide({ remote: null, meta: { dev: 'pc' }, uid, last: 5 }), 'push'));
test('online save: deleted elsewhere is not sent again', () => assert.equal(decide({ remote: null, meta, uid, last: 10 }), 'gone'));
test('online save: our own copy is replaced', () => { assert.equal(decide({ remote: R('r1'), meta, uid, last: 99 }), 'push'); assert.equal(decide({ remote: R('p'), meta: { ...meta, pending: 'p' }, uid, last: 99 }), 'push'); });
test('online save: another device went on from ours', () => {
  assert.equal(decide({ remote: R('x', { pc: 'r1', phone: 'x' }), meta, uid, last: 10 }), 'pull');
  assert.equal(decide({ remote: R('x', { pc: 'p', phone: 'x' }), meta: { ...meta, pending: 'p', pendingLast: 20 }, uid, last: 20 }), 'pull');
});
test('online save: both changed, so ours becomes a copy', () => {
  assert.equal(decide({ remote: R('x', { pc: 'r1' }), meta, uid, last: 11 }), 'fork');
  assert.equal(decide({ remote: R('x', { pc: 'r1' }), meta: { ...meta, pending: 'p', pendingLast: 20 }, uid, last: 20 }), 'fork'); // our last upload never arrived
  assert.equal(decide({ remote: R('x', { pc: 'r1' }), meta, uid, last: NaN }), 'fork');
});
test('online save: another account never overwrites in silence', () => assert.equal(decide({ remote: R('r1', { pc: 'r1' }), meta, uid: 'v', last: 10 }), 'fork'));
test('online save: an untouched new game gives way', () => assert.equal(decide({ remote: R('x'), meta: { dev: 'new' }, uid, last: NaN, blank: true }), 'pull'));
test('online save: document round trip', () => { const d = { save: '{"a":1}', by: 'r', seen: { pc: 'r' } }; assert.deepEqual(unpack({ ...pack(d), updateTime: 't' }), { ...d, version: 't' }); assert.deepEqual(unpack({ fields: {} }).seen, {}); });
test('online save: remembers at most 20 devices', () => { let s = {}; for (let i = 0; i < 30; i++) s = mark(s, 'd' + i, 'r'); assert.equal(Object.keys(s).length, 20); assert.equal(s.d29, 'r'); });

test('online save: who only watched gives way', () => { assert.equal(decide({ remote: R('x'), meta: { ...meta, guest: true }, uid, last: 10 }), 'pull'); assert.equal(decide({ remote: R('x'), meta: { ...meta, guest: true }, uid, last: 11 }), 'fork'); });
test('copies: newest five, without the ones taken back', () => { const x = (id, at) => ({ id, at, save: '' }); assert.deepEqual(merge([1, 2, 3, 4, 5].map(n => x('o' + n, n)), [x('m', 9)], ['o5']).map(c => c.id), ['m', 'o4', 'o3', 'o2', 'o1']); assert.equal(merge([1, 2, 3, 4, 5, 6].map(n => x('o' + n, n)), [], []).length, MOST); });

// ---- two browsers and one database, all pretend ----
const docs = {}; let count = 0, net = true, rules = true;
globalThis.fetch = async (url, o) => {
  if (!net) throw new Error('offline'); const send = (status, body) => ({ ok: status < 300, status, json: async () => body });
  const w = o.body && JSON.parse(o.body).writes[0], path = (w ? w.update.name : url).split('/documents/')[1]; if (!rules && path.startsWith('copies/')) return send(403);
  if (o.method === 'DELETE') { delete docs[path]; return send(200, {}); } if (!w) return docs[path] ? send(200, docs[path]) : send(404);
  const c = w.currentDocument; if (docs[path] ? c.updateTime !== docs[path].updateTime : c.exists !== false) return send(412);
  docs[path] = { fields: w.update.fields, updateTime: new Date(Date.now() - 1e3 + ++count).toISOString() }; return send(200, { writeResults: [{ updateTime: docs[path].updateTime }] });
};
function browser(text, disk = new Map()) {
  const use = () => { globalThis.localStorage = { getItem: k => disk.get(k) ?? null, setItem: (k, v) => disk.set(k, v), removeItem: k => disk.delete(k) }; };
  const g = { text, last: 1, pulls: 0 }; use();
  const cloud = new Cloud({ save: () => g.text, last: () => g.last, blank: () => g.text === 'new', check: () => true, changed() {}, gone() { g.gone = true; },
    async pull(x, fork) { if ((fork || cloud.touched) && g.text !== 'new') copies.add(g.text, cloud.owner ?? cloud.user.uid); g.text = x; g.pulls++; return true; } });
  const copies = new Copies(cloud), user = { uid: 'u', getIdToken: async () => 't' }; cloud.user = user; cloud.A = { signOut: async () => {} };
  const on = f => async (...a) => { use(); return f(...a); };
  return { g, cloud, copies, disk, sync: on(() => cloud.sync()), push: on(() => cloud.push()), out: on(() => cloud.signOut()), share: on(() => copies.sync()), hide: on(() => cloud.hide()),
    back: on(uid => { cloud.user = { ...user, uid: uid ?? 'u' }; cloud.resume(g.last); return cloud.sync(); }), play(x) { g.text = x; g.last += 100; cloud.touch(); }, wait(n = 1) { g.last += n; }, saves: () => copies.all().map(c => c.save) };
}
const start = () => { for (const k in docs) delete docs[k]; net = rules = true; }, online = () => docs['saves/u'].fields.save.stringValue;
test('two browsers: an empty one takes the online game', async () => { start(); const a = browser('A'), b = browser('new'); await a.sync(); await b.sync(); assert.equal(b.g.text, 'A'); assert.deepEqual(b.saves(), []); });
test('two browsers: a game already there becomes a copy, online too', async () => { start(); const a = browser('A'), b = browser('B'); await a.sync(); await b.sync(); assert.equal(b.g.text, 'A'); assert.equal(online(), 'A'); await b.share(); const c = browser('new'); await c.share(); assert.deepEqual(c.saves(), ['B']); });
test('offline in one browser only: progress goes online', async () => { start(); const a = browser('A'); await a.sync(); net = false; a.play('A2'); await a.push(); net = true; await a.push(); assert.equal(online(), 'A2'); assert.deepEqual(a.saves(), []); });
test('offline in one, online in the other: nothing is lost', async () => {
  start(); const a = browser('A'), b = browser('new'); await a.sync(); await b.sync(); net = false; a.play('A offline'); await a.push(); net = true; b.play('B2'); await b.push(); assert.equal(online(), 'B2');
  await a.push(); assert.equal(a.g.text, 'B2'); assert.deepEqual(a.saves(), ['A offline']); await a.share(); await b.share(); assert.deepEqual(b.saves(), ['A offline']);
});
test('the same after closing the offline browser', async () => {
  start(); const a = browser('A'), b = browser('new'); await a.sync(); await b.sync(); net = false; a.play('A offline'); await a.hide(); net = true; b.play('B2'); await b.push();
  const again = browser('A offline', a.disk); again.g.last = a.g.last; again.cloud.resume(again.g.last); await again.sync(); assert.equal(again.g.text, 'B2'); assert.deepEqual(again.saves(), ['A offline']);
});
test('signing out and in again makes no copy', async () => { start(); const a = browser('A'), b = browser('new'); await a.sync(); a.play('A2'); await a.out(); await b.sync(); b.play('B2'); await b.push(); await a.back(); assert.equal(a.g.text, 'B2'); assert.deepEqual(a.saves(), []); });
test('closed right after an upload: no copy', async () => { start(); const a = browser('A'), b = browser('new'); await a.sync(); a.wait(); await a.hide(); await b.sync(); b.play('B2'); await b.push(); await a.back(); assert.equal(a.g.text, 'B2'); assert.deepEqual(a.saves(), []); });
test('a browser left open never writes over the one in use', async () => {
  start(); const a = browser('A'), b = browser('new'); await a.sync(); await b.sync();
  for (let i = 0; i < 4; i++) { b.play('B' + i); await b.push(); a.wait(300); await a.push(); assert.equal(online(), 'B' + i); assert.equal(a.g.text, 'B' + i); }
  assert.deepEqual([...a.saves(), ...b.saves()], []); a.play('A9'); await a.push(); assert.equal(online(), 'A9');
});
test('rules not published: the copy stays in the browser', async () => { start(); rules = false; const a = browser('A'), b = browser('B'); await a.sync(); await b.sync(); assert.equal(await b.share(), false); assert.deepEqual(b.saves(), ['B']); assert.equal(b.copies.all()[0].up, false); });
test('another account never receives the copy', async () => { start(); docs['saves/v'] = { ...pack({ save: 'V', by: 'x', seen: {} }), updateTime: new Date().toISOString() }; const a = browser('A'); await a.sync(); await a.out(); await a.back('v'); assert.equal(a.g.text, 'V'); assert.deepEqual(a.saves(), ['A']); await a.share(); assert.equal(docs['copies/v'], undefined); });
test('a copy taken back leaves the online list', async () => { start(); const a = browser('A'), b = browser('B'); await a.sync(); await b.sync(); await b.share(); b.copies.remove(b.copies.all()[0].id); await b.share(); assert.equal(docs['copies/u'].fields.list.stringValue, '[]'); });
test('the single copy of earlier versions is still there', () => { const b = browser('B', new Map([['carapace.before', '{"last":5}']])); assert.deepEqual(b.saves(), ['{"last":5}']); assert.equal(b.disk.has('carapace.before'), false); });
test('deleting the online data keeps the copies of this browser, marked as such', async () => { start(); const a = browser('A'), b = browser('B'); await a.sync(); await b.sync(); await b.share(); await b.copies.erase(); assert.equal(docs['copies/u'], undefined); assert.deepEqual(b.copies.all().map(c => [c.save, c.up]), [['B', false]]); assert.equal(b.copies.waiting(), false); });
