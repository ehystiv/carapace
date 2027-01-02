// SPOILERS below: tests for what players do together after the hidden part.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../js/engine.js';
import * as D from '../js/deep.js';
import { DEEP } from '../js/deep-text.js';
import { DECOR, LEGACY, BRANCHES } from '../js/data.js';
import { Commons } from '../js/commons.js';

const NEW = ['flask', 'brook', 'cistern'], DAY = 20000;
const home = () => { const s = E.newGame(0); s.dist = 80000; s.record = 80000; E.tick(s, 1); s.own = s.own.map(() => 20); s.stats.dew = 1e15; D.beginTurn(s, 13); E.tick(s, 1e7); assert.ok(D.turned(s)); return s; };
const upTo = n => D.LANDS.slice(0, n).reduce((a, b) => a + b, 0);

test('world: lands come alive one after the other', () => {
  assert.equal(D.alive(0), 0); D.LANDS.forEach((x, i) => { assert.equal(D.alive(upTo(i + 1) - 1), i); assert.equal(D.alive(upTo(i + 1)), i + 1); assert.equal(D.inLand(upTo(i) + 5), 5); });
  assert.equal(D.alive(1e12), D.LANDS.length); assert.equal(DEEP.world.lands.length, D.LANDS.length);
  const end = { Il: 'è tornato vivo', La: 'è tornata viva', I: 'sono tornati vivi', Le: 'sono tornate vive' };
  for (const x of DEEP.world.lands.slice(0, -1)) { assert.equal(x.h[0], `${x.n[0]} ${end[x.n[0].split(' ')[0]]}`); assert.ok(x.h[1].startsWith(x.n[1])); }
});
test('world: the return gives the first drops, then each region walked, up to the flasks', () => {
  const young = E.newGame(0); young.dist = 100; E.tick(young, 1e5); assert.equal(young.world.pool, 0);
  const s = home(); assert.equal(s.world.pool, D.WORLD.gift); s.world.pool = 0; E.hatch(s); s.dist = 1; s.own[0] = 50;
  const a = E.deserialize(E.serialize(s), 0), from = E.stagesAt(a.dist); E.tick(a, 2000); const gone = E.stagesAt(a.dist) - from; assert.ok(gone > 0); assert.ok(Math.abs(a.world.pool - gone) < 1e-9);
  const b = E.deserialize(E.serialize(s), 0); b.legacy.brook = 2; for (let i = 0; i < 200; i++) E.tick(b, 10); assert.ok(Math.abs(b.world.pool - gone * 3) < 1e-6);
  D.gather(a, 100); assert.equal(a.world.pool, 8); a.legacy.flask = 4; a.legacy.cistern = 3; D.gather(a, 100); assert.equal(a.world.pool, 64); assert.equal(D.dropsDay(a), D.WORLD.most);
});
test('world: the upgrades wait for the lands, and only for who has come home', () => {
  const s = home(), y = E.newGame(0); for (const x of [s, y]) x.memories = 1e9; y.world.total = 1e9;
  for (const id of NEW) { const l = LEGACY.find(x => x.id === id); assert.equal(l.lands.length, l.max); assert.ok(BRANCHES[l.b]); assert.equal(E.buyLegacy(y, id), false);
    l.lands.forEach((n, i) => { s.world.total = upTo(n) - 1; assert.equal(E.buyLegacy(s, id), false); s.world.total = upTo(n); assert.ok(E.buyLegacy(s, id)); assert.equal(s.legacy[id], i + 1); }); assert.equal(E.buyLegacy(s, id), false); }
  for (const text of DEEP.world.legacy.flask.e) assert.ok(text.includes(` ${D.WORLD.day} `) && text.endsWith(` ${D.WORLD.flask}`));
});
test('world: one reward for each land, for who gave enough', () => {
  const gifts = DECOR.flatMap(k => k.items.map((x, i) => ({ id: k.id, i, w: x.w }))).filter(x => x.w != null).sort((a, b) => a.w - b.w); assert.deepEqual(gifts.map(x => x.w), D.LANDS.map((_, i) => i));
  const s = home(); for (const g of gifts) { s.world.total = upTo(g.w + 1); s.world.given = D.landPrice(g.w) - 1; assert.equal(E.decorate(s, g.id, g.i), false); s.world.given++; assert.ok(E.decorate(s, g.id, g.i)); s.world.total--; assert.equal(E.decorate(s, g.id, g.i), false); }
  s.world.total = upTo(11); assert.deepEqual(E.deserialize(E.serialize(s), 0).deco, s.deco);
});
test('world: saves', () => {
  const s = home(); Object.assign(s.world, { pool: 3.5, given: 20, total: 700, lands: 2 }); assert.deepEqual(E.deserialize(E.serialize(s), 1e12).world, s.world);
  const old = JSON.parse(E.serialize(s)); delete old.world; assert.equal(E.deserialize(JSON.stringify(old), 1e12).world.pool, D.WORLD.gift, 'who came home before gets the same drops');
  const y = JSON.parse(E.serialize(E.newGame(0))); y.world = { pool: 5, given: 9 }; assert.deepEqual(E.deserialize(JSON.stringify(y), 0).world, E.newGame(0).world);
  for (const id of NEW) { const x = home(); x.legacy[id] = 1; x.legacy.tame = 1; assert.equal(JSON.parse(E.serialize(x)).v, 5); assert.equal(E.deserialize(E.serialize(x), 1e12).legacy[id], 1); }
  s.world = { pool: 'x', given: -4, total: null, lands: 99 }; assert.deepEqual(E.deserialize(E.serialize(s), 0).world, { pool: 0, given: 0, total: 0, lands: 11 });
});
/** A small server that holds the two documents and can refuse. */
function online(s, db = { total: 0, share: null }) {
  const answer = (status, body) => ({ status, ok: status < 300, json: async () => body }), doc = (name, o) => ({ name, updateTime: 'v' + db.total, createTime: '', fields: Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { integerValue: String(v) }])) });
  const band = { me: 'u', docs: 'x', cloud: { user: { uid: 'u' }, linked: true }, today: () => db.day ?? DAY, set: (path, data, o) => ({ data, ...o }), drop: () => ({}),
    async call(path) { if (db.refuse) return answer(db.refuse, {}); return path === '/world/total' ? (db.total ? answer(200, doc('a/total', { n: db.total })) : answer(404)) : db.share ? answer(200, doc('a/u', db.share)) : answer(404); },
    async commit(a, b) { if (db.refuse) return answer(db.refuse, {}); db.total += +b.transform.fieldTransforms[0].increment.integerValue; db.share = a.data; return answer(200, { writeResults: [{ updateTime: 'v' + db.total }, { transformResults: [{ integerValue: String(db.total) }] }] }); } };
  return { db, band, c: new Commons(band, { state: () => s, heard: f => f(s), changed() {} }) };
}
test('world: pouring, and the limit of the day', async () => {
  const s = home(), { c, db } = online(s, { total: 236, share: null }); assert.equal(c.ready(), 0, 'nothing before we have heard'); await c.refresh(); assert.equal(c.status, 'ok'); assert.equal(c.ready(), 8);
  s.world.pool = 3.7; assert.equal(await c.pour(), 3); assert.ok(Math.abs(s.world.pool - .7) < 1e-9); assert.equal(s.world.total, 239); s.world.pool = 8; assert.equal(await c.pour(), 5); assert.equal(s.world.given, 8); assert.equal(D.alive(s.world.total), 1); assert.deepEqual(db.share, { n: 8, day: DAY, d: 8 });
  assert.equal(c.room(), 0); assert.equal(await c.pour(), 0); db.day = DAY + 1; s.world.pool = 8; assert.equal(await c.pour(), 8); assert.deepEqual(db.share, { n: 16, day: DAY + 1, d: 8 });
});
test('world: nothing is lost without a network, with older rules, or before the return', async t => {
  t.mock.method(console, 'warn', () => {});
  const s = home(), { c, db, band } = online(s); await c.refresh(); db.refuse = 503; assert.equal(await c.pour(), 0); assert.equal(s.world.pool, 8); assert.equal(c.status, 'error');
  db.refuse = 403; await c.refresh(); assert.equal(c.status, 'closed'); assert.equal(c.ready(), 0); db.refuse = 0; await c.refresh(); assert.equal(await c.pour(), 8);
  const y = online(E.newGame(0)); y.band.call = () => assert.fail('asked'); y.c.tick(1e5); await y.c.refresh(); assert.equal(y.c.ready(), 0);
  c.reset(); band.cloud.user = null; assert.equal(c.ready(), 0);
});
