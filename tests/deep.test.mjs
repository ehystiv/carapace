// SPOILERS below: tests for the hidden part of the game.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../js/engine.js';
import * as D from '../js/deep.js';
import { DEEP } from '../js/deep-text.js';
import { REGIONS, RELICS } from '../js/data.js';
import { lookOf, readLook } from '../js/look.js';
import { placed } from '../js/friends.js';

const ready = () => { const s = E.newGame(0); s.dist = 80000; s.record = 80000; E.tick(s, 1); s.own = [210, 180, 160, 140, 120, 90, 60, 45, 20, 6]; s.stats.dew = 4e19; return s; };
const H = 3600;
/** style: how many handfuls per region, how many keepers, hours between visits. */
function walk(s, { lots, keepers, visits }) {
  let h = 0, i = 0, r = -1, used = 0; D.beginTurn(s, 13);
  while (D.turning(s) && h < 24 * 30) {
    if (s.turn.r !== r) { r = s.turn.r; used = 0; }
    const order = [...Array(10).keys()].sort((a, b) => D.LOVES[r].includes(b) - D.LOVES[r].includes(a) || s.turn.here[a] - s.turn.here[b]);
    while (used < lots) { const k = order.filter(x => s.turn.lots[x] > 0).sort((a, b) => D.LOVES[r].includes(b) - D.LOVES[r].includes(a) || s.turn.here[a] - s.turn.here[b])[0]; if (k == null) break; D.plant(s, k); used++; }
    for (let k = 0; k < keepers; k++) D.settle(s);
    const gap = visits[i++ % visits.length]; E.advance(s, gap * H, () => {}, 60); h += gap;
  }
  return h / 24;
}

test('hidden part: text is complete and bilingual', () => {
  const check = v => { if (Array.isArray(v) && v.length === 2 && (typeof v[0] === 'string' || typeof v[0]?.[0] === 'string' && Array.isArray(v[0]) && v[0].length > 2)) assert.equal(v.length, 2); else Object.values(v).forEach(check); };
  check(DEEP); assert.equal(DEEP.places.length, REGIONS.length - 1); assert.equal(DEEP.relics.length, RELICS.length); assert.equal(D.LOVES.length, REGIONS.length - 1);
});
test('hidden part: starts only when it should, and once', () => {
  const s = E.newGame(0); assert.equal(D.beginTurn(s, 3), false); const q = ready(); assert.ok(D.beginTurn(q, 13)); assert.equal(D.beginTurn(q, 13), false);
  assert.equal(E.canHatch(q), false); assert.equal(E.regionAt(q.dist), 7); assert.ok(Math.abs(D.owed(q) / 4e19 - 1) < 1e-9);
});
test('hidden part: the amount only goes down, and long steps equal short ones', () => {
  const a = ready(), b = ready(); for (const s of [a, b]) { D.beginTurn(s, 13); for (let i = 0; i < 4; i++) D.plant(s, 5); D.settle(s); }
  let last = Infinity; for (let i = 0; i < 500; i++) { E.tick(a, 600); assert.ok(D.owed(a) <= last); last = D.owed(a); } E.tick(b, 300000);
  assert.equal(a.turn.r, b.turn.r); assert.ok(Math.abs(a.turn.p - b.turn.p) < 1e-6);
});
test('hidden part: limits', () => {
  const s = ready(); D.beginTurn(s, 13); for (let i = 0; i < 10; i++) assert.ok(D.plant(s, 0)); assert.equal(D.plant(s, 0), false); assert.equal(s.own[0], 0);
  for (let i = 0; i < 5; i++) assert.ok(D.plant(s, 1)); assert.ok(D.full(s)); assert.equal(D.plant(s, 1), false); assert.equal(s.turn.lots[1], 5);
  assert.ok(D.settle(s) && D.settle(s)); assert.equal(D.settle(s), false);
  const t = JSON.stringify(s), c = E.deserialize(t, 1e9); assert.deepEqual(c.turn, s.turn); assert.deepEqual(c.own, s.own); assert.deepEqual(c.roles, s.roles); assert.equal(c.sea, false);
});
test('hidden part: pacing, and no dead end', () => {
  const day = [10, 5, 5.5, 3.5];
  const good = walk(ready(), { lots: 12, keepers: 2, visits: day }), lazy = walk(ready(), { lots: 12, keepers: 1, visits: [12, 12] }), waste = walk(ready(), { lots: 100, keepers: 0, visits: day }), none = walk(ready(), { lots: 0, keepers: 0, visits: [12] });
  console.log({ good, lazy, waste, none });
  assert.ok(good >= 1.5 && good <= 3.5, 'good'); assert.ok(lazy <= 5, 'lazy'); assert.ok(waste > good * 1.3 && waste <= 9, 'waste'); assert.ok(none < 14, 'none');
});
test('hidden part: ends clean, then life goes on', () => {
  const s = ready(), log = []; D.beginTurn(s, 13); E.tick(s, 1e7, (k, v) => log.push(k)); assert.equal(log.filter(k => k === 'healed').length, 8); assert.equal(log.at(-1), 'home');
  assert.equal(D.owed(s), 0); assert.ok(s.sea && D.turned(s)); assert.ok(s.own.every(n => n === 0));
  const c = E.deserialize(JSON.stringify(s), 1e12); assert.ok(D.turned(c) && c.sea);
  assert.ok(E.hatch(s) > 0); assert.equal(s.pearls, 1); assert.ok(D.turned(s)); E.tap(s); E.tick(s, 100); assert.ok(s.dist > 0 && !s.sea);
});
test('hidden part: the numbers shown to the player are true', () => {
  const s = ready(); D.beginTurn(s, 13); assert.equal(D.boost(s), 1); assert.equal(D.share(s), 12);
  const wait = q => (1 - q.turn.p) / D.flow(q);
  for (const act of [[D.plant, 2], [D.plant, 0], [D.settle]]) { const [f, i] = act, told = D.saves(s, i), before = wait(s), q = D.flow(s), b = D.boost(s); assert.ok(f(s, i)); assert.ok(Math.abs(before - wait(s) - told) < 1e-6 && told > 0); assert.ok(Math.abs(D.boost(s) / b - D.flow(s) / q) < 1e-9); }
  assert.equal(D.share(s), 12); E.tick(s, wait(s) + 1); assert.equal(s.turn.r, 6); assert.equal(D.boost(s), 1); assert.equal(D.share(s), 14);
  s.turn.lots = s.turn.lots.map(() => 0); assert.equal(D.share(s), 0);
});
test('hidden part: the sentence for each place agrees with its article', () => {
  const end = { Il: 'è tornato vivo', La: 'è tornata viva', I: 'sono tornati vivi', Le: 'sono tornate vive' };
  for (const p of DEEP.places) { assert.equal(p.h[0], `${p.n[0]} ${end[p.n[0].split(' ')[0]]}`); assert.match(p.h[1], /Meadows|Fields|Lagoons/.test(p.n[1]) ? / are alive again$/ : / is alive again$/); assert.ok(p.h[1].startsWith(p.n[1])); }
});
test('hidden part: saves from before the limit get back what went over it', () => {
  const sum = a => a.reduce((x, y) => x + y, 0), load = s => E.deserialize(E.serialize(s));
  const s = ready(); D.beginTurn(s, 13); s.turn.r = 5; s.turn.lots = s.turn.lots.map(() => 0); const a = load(s);
  assert.equal(sum(a.turn.lots), 70); assert.ok(a.turn.lots.every(n => n === 7)); assert.ok(a.own.every(n => n > 0)); assert.deepEqual(load(a).turn, a.turn);
  const h = ready(); D.beginTurn(h, 13); h.turn.here = h.turn.here.map((_, i) => (i < 4 ? 10 : 0)); h.turn.lots = h.turn.lots.map((_, i) => (i < 4 ? 0 : 10)); assert.deepEqual(load(h).turn, h.turn); // the region at hand keeps all it has
  const few = ready(); few.own = few.own.map((n, i) => (i < 6 ? n : 0)); D.beginTurn(few, 13); few.turn.r = 5; few.turn.lots = few.turn.lots.map(() => 0); const f = load(few); assert.equal(sum(f.turn.lots), 30); assert.ok(f.turn.lots.slice(6).every(n => n === 0));
  const fair = ready(); D.beginTurn(fair, 13); while (fair.turn.r > 4) { for (let i = 0; i < 10; i++) while (D.plant(fair, i)); E.tick(fair, (1 - fair.turn.p) / D.flow(fair) + 1); } assert.deepEqual(load(fair).turn.lots, fair.turn.lots);
});
test('hidden part: friends on the way back show only to who knows it', () => {
  const s = ready(), before = lookOf(s), rule = /^[0-9a-z]{4,8}_[0-9a-z]{10,16}_[0-9a-z]{10,16}$/; // the form in firestore.rules
  D.beginTurn(s, 13); D.plant(s, 0); E.advance(s, 30 * H, () => {}, 60);
  const text = lookOf(s), look = readLook(text), was = readLook(before); assert.match(text, rule); assert.equal(look.way, Math.floor(s.dist)); assert.deepEqual({ ...look, way: null }, was, 'nothing else gives it away');
  const f = { id: 'a', dist: 80000, look }, other = { id: 'b', dist: 50, look: was }, wait = { id: 'c', waiting: true }, list = [f, other, wait];
  assert.deepEqual(placed(list, E.newGame(0)), list); assert.deepEqual(placed(list, s), [{ ...f, dist: look.way, home: true }, other, wait]);
  s.turn.r = 0; s.turn.p = .9999; E.advance(s, 1, () => {}, 60); if (D.turning(s)) assert.match(lookOf(s), rule); E.advance(s, 30 * H, () => {}, 60); assert.ok(D.turned(s)); assert.equal(readLook(lookOf(s)).way, null); assert.equal(placed([f], s)[0].home, true);
});
