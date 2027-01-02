import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../js/engine.js';
import { BALANCE as B, REGIONS, RELICS, PRODUCERS, UPGRADES, LEGACY, SONGS, ACHIEVEMENTS, SKIES, TRAITS, PAIRS, BEDS, DECOR, ACHIEVEMENTS as FEATS } from '../js/data.js';
import { TEXT } from '../js/text.js';
import { play } from '../tools/sim.mjs';

const near = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} ≉ ${b}`);

test('content is consistent and bilingual', () => {
  const both = v => assert.ok(Array.isArray(v) && v.length === 2 && v.every(x => x && x.length), JSON.stringify(v));
  for (const x of [...PRODUCERS, ...UPGRADES, ...REGIONS, ...RELICS, ...SONGS, ...LEGACY, ...ACHIEVEMENTS]) both(x.n);
  for (const r of REGIONS) { both(r.d); r.routes?.forEach(q => { both(q.n); both(q.d); }); }
  for (const k in TEXT) if (Array.isArray(TEXT[k])) both(TEXT[k]); else Object.values(TEXT[k]).forEach(both);
  assert.equal(REGIONS.at(-1).at, B.seaDistance);
  assert.equal(REGIONS[2].at, B.hatchDistance);
  for (const l of LEGACY) if (l.req) assert.ok(LEGACY.some(x => x.id === l.req[0] && x.max >= l.req[1]));
  for (let i = 1; i < RELICS.length; i++) assert.ok(RELICS[i].at > RELICS[i - 1].at);
});

test('texts quote the real numbers', () => {
  assert.match(TEXT.eggPassive[0], new RegExp(`\\+${B.memoryPassive * 100}%`));
  assert.match(TEXT.giftD.story[1], new RegExp(`${B.giftStories / 3600} hour`));
  assert.equal(B.bandDew, B.bandSpeed, 'one number in the texts');
  assert.match(TEXT.gardenD[1], new RegExp(`\\+${B.unitDew * 100}%`));
  assert.match(TEXT.featsD[0], new RegExp(`\\+${B.achievementDew * 100}%`));
  assert.match(TEXT.eggPearl[1], new RegExp(`×${B.pearlDew} .*×${B.pearlSpeed}`));
});

test('buying: cost, limits, max', () => {
  const s = E.newGame(0); assert.equal(E.buyProducer(s, 0), false);
  s.dew = 1000; const n = E.maxAffordable(s, 0); assert.ok(E.producerCost(s, 0, n) <= 1000 && E.producerCost(s, 0, n + 1) > 1000);
  assert.ok(E.buyProducer(s, 0, n)); assert.equal(s.own[0], n); assert.ok(s.dew >= 0);
  s.dew = 1e30; assert.equal(E.buyProducer(s, 5), false, 'locked by region'); assert.equal(E.buyProducer(s, 0, 0), false); assert.equal(E.buyProducer(s, 0, -3), false);
});

test('one long tick equals many short ones, across borders and buffs', () => {
  const mk = () => { const s = E.newGame(0); s.own[0] = 30; s.own[2] = 12; s.dist = 9.9; s.roles.teller = 1; s.buffs = [{ k: 'dew', m: 3, t: 40 }, { k: 'speed', m: 3, t: 25 }]; return s; };
  const a = mk(), b = mk(); a.ach = b.ach = Array.from(ACHIEVEMENTS.keys()); // feats are only checked between ticks
  E.tick(a, 600); for (let i = 0; i < 6000; i++) E.tick(b, .1);
  near(a.dist, b.dist, 1e-3); near(a.stories, b.stories, 1e-3); near(a.dew, b.dew, 1e-2); assert.equal(a.buffs.length, 0);
});

test('regions and relics are reported once, the sea stops her', () => {
  const s = E.newGame(0), log = []; s.dist = 9.99; s.vigour = 1e6; E.tick(s, 1e5, (k, v) => log.push(k + v));
  assert.equal(s.dist, B.seaDistance); assert.ok(s.sea);
  for (let r = 1; r <= E.LAST_REGION; r++) assert.equal(log.filter(x => x === 'region' + r).length, 1);
  assert.equal(log.filter(x => x.startsWith('relic')).length, RELICS.length); assert.ok(log.includes('seatrue'));
  E.tick(s, 1e4, k => assert.ok(k === 'ach')); assert.equal(E.derive(s).speed, 0); assert.equal(E.feed(s), false);
});

test('laying an egg keeps what it promises', () => {
  const s = E.newGame(0); assert.equal(E.hatch(s), false);
  E.tick(s, 1); s.dist = 1300; E.tick(s, 1); s.dew = 1e9; s.own[0] = 50; s.legacy.seeds = 2; s.songs.rain = 3; s.roles.guide = 1; s.routes[1] = 0;
  const relics = s.relics.length, m = E.memoriesFor(s); assert.ok(m > 0);
  assert.equal(E.hatch(s), m); assert.equal(s.memories, m); assert.equal(s.gen, 2); assert.equal(s.dist, 0); assert.equal(s.dew, 0); assert.equal(s.songs.rain, 0);
  assert.deepEqual(s.own.slice(0, 3), [10, 10, 0]); assert.equal(s.relics.length, relics); assert.equal(E.freeKeepers(s), 1); assert.equal(s.pearls, 0);
  s.dist = B.seaDistance; E.tick(s, 1); E.hatch(s); assert.equal(s.pearls, 1);
});

test('next memory estimate matches the real gain', () => {
  const s = E.newGame(0); for (const d of [80, 333, 5000, 60000]) { s.dist = d; const at = E.nextMemoryAt(s); assert.equal(E.memoriesFor(s, at + 1e-6 * at), E.memoriesFor(s) + 1); }
});

test('keepers and forks', () => {
  const s = E.newGame(0); assert.ok(E.assign(s, 'guide', 1)); assert.equal(E.assign(s, 'teller', 1), false); assert.equal(E.assign(s, 'teller', -1), false);
  assert.equal(E.chooseRoute(s, 0), false); s.dist = 12; const v = E.derive(s).speed; assert.ok(E.chooseRoute(s, 0)); near(E.derive(s).speed, v * 1.35); assert.equal(E.chooseRoute(s, 1), false);
});

test('two paths: both routes together are never worse than one alone', () => {
  const at = (r, fork, c) => { const s = E.newGame(0); s.dist = r.at; s.legacy.fork = fork; if (c != null) s.routes[REGIONS.indexOf(r)] = c; return E.derive(s).mult; };
  for (const r of REGIONS.filter(r => r.routes)) for (const c of [0, 1]) for (const k of ['dew', 'speed', 'story', 'spirit']) assert.ok(at(r, 1)[k] >= at(r, 0, c)[k], `${r.id} ${k}`);
  const marsh = REGIONS.find(r => r.id === 'marsh'); near(at(marsh, 1).speed, 1.4); near(at(marsh, 1).dew, 3); near(at(marsh, 0, 0).speed, .9);
});

test('time away: capped, and safe when the clock goes back', () => {
  const s = E.newGame(0); s.own[0] = 10; const r = E.offline(s, 48 * 3600e3); assert.equal(r.used, B.offlineHours * 3600); near(s.time, r.used); assert.equal(s.last, 48 * 3600e3);
  const dew = s.dew; assert.equal(E.offline(s, 1000), null); assert.equal(s.dew, dew);
});

test('saves: round trip, damage, future versions', () => {
  const s = E.newGame(0); s.own[3] = 7; s.dist = 90; s.dew = 1e25; s.legacy.fire = 2; s.routes[2] = 1; E.tick(s, 5);
  const c = E.deserialize(E.serialize(s), 1e6); assert.deepEqual(c, s);
  const bad = JSON.parse(E.serialize(s)); Object.assign(bad, { dew: null, own: ['x', -4, 3], legacy: { fire: 999 }, relics: [1, 1, 'a', 99], buffs: [{ k: 'dew', m: 1e9, t: 5 }, null], roles: { guide: 500 }, dist: 1e99 });
  const f = E.deserialize(JSON.stringify(bad), 1e6); assert.equal(f.dew, 0); assert.deepEqual(f.own.slice(0, 3), [0, 0, 3]); assert.equal(f.legacy.fire, 5); assert.deepEqual(f.relics, [1]); assert.equal(f.buffs[0].m, 3); assert.equal(f.roles.guide, 0); assert.equal(f.dist, B.seaDistance);
  for (const x of ['', '{}', '[]', 'null', '{"v":99,"own":[]}']) assert.throws(() => E.deserialize(x));
});

test('automation buys only once it is learned', () => {
  const s = E.newGame(0); s.dew = 1e4; E.advance(s, 3); assert.equal(s.own[0], 0); s.legacy.hands = 1; E.advance(s, 3); assert.ok(s.own[0] > 0); assert.ok(s.dew >= 0);
});

for (const [name, lo, hi] of [['regular', 5.5, 9], ['casual', 6, 12], ['keen', 4.5, 8]]) test(`pacing: ${name} player reaches the sea in ${lo} to ${hi} days`, () => {
  const o = play(name); assert.ok(o.end, 'never arrived'); const d = o.end / 24; assert.ok(d >= lo && d <= hi, `${d.toFixed(1)} days`); assert.ok(o.hatches[0].t <= 24, 'first egg within a day'); assert.ok(o.regions[1] < .5, 'first region within half an hour');
});

test('the dew bonus list adds up to the real multiplier', () => {
  const s = E.newGame(0); assert.equal(E.dewParts(s).reduce((a, x) => a * x[1], 1), E.derive(s).mult.dew);
  Object.assign(s, { memTotal: 40, memories: 3, pearls: 2, relics: RELICS.map((_, i) => i), ach: [0, 1, 2] }); s.legacy.roots = 4; s.songs.rain = 5; s.songs.work = 2; s.roles.gardener = 3;
  for (const fork of [0, 1]) for (const r of REGIONS) for (const c of [undefined, 0, 1]) { s.legacy.fork = fork; s.dist = r.at; const i = REGIONS.indexOf(r); if (r.routes && c != null) s.routes[i] = c; else delete s.routes[i]; const a = E.dewParts(s).reduce((x, y) => x * y[1], 1), b = E.derive(s).mult.dew; assert.ok(Math.abs(a / b - 1) < 1e-9, `${r.n[0]} ${a} ${b}`); }
});

test('the pace bonus list adds up to the real pace', () => {
  const s = E.newGame(0); near(B.speedBase * E.speedParts(s).reduce((a, x) => a * x[1], 1), E.derive(s).speed);
  Object.assign(s, { vigour: 12, pearls: 2, record: 5000, relics: RELICS.map((_, i) => i), buffs: [{ k: 'speed', m: 3, t: 9 }, { k: 'dew', m: 3, t: 9 }] }); s.legacy.legs = 4; s.legacy.trail = 2; s.songs.pace = 5; s.songs.work = 2; s.roles.guide = 3;
  for (const fork of [0, 1]) REGIONS.forEach((r, i) => { for (const c of [undefined, 0, 1]) { s.legacy.fork = fork; s.dist = r.at; if (r.routes && c != null) s.routes[i] = c; else delete s.routes[i]; near(B.speedBase * E.speedParts(s).reduce((a, x) => a * x[1], 1), E.derive(s).speed); } });
});

test('refrains: every five levels a song gives its extra bonus, and the texts quote the real numbers', () => {
  const at = (id, n) => { const s = E.newGame(0); s.vigour = 5; s.roles.teller = 1; s.songs[id] = n; return { s, d: E.derive(s) }; }, plain = E.derive(E.newGame(0));
  for (const x of SONGS) { assert.deepEqual([0, 4, 5, 9, 10].map(n => E.refrains(at(x.id, n).s, x.id)), [0, 0, 1, 1, 2]); assert.ok(x.r.length === 2 && x.r.every(Boolean), x.id); }
  assert.equal(E.feedCost(at('rain', 4).s), E.feedCost(at('rain', 0).s)); near(E.feedCost(at('rain', 10).s) / E.feedCost(at('rain', 0).s), B.refrainFodder ** 2);
  near(at('pace', 10).d.mult.speed / plain.mult.speed, 1.7 * (1 + 2 * B.refrainPace)); near(at('work', 5).d.mult.story / plain.mult.story, B.refrainStory);
  near(at('hands', 5).d.mult.spirit / plain.mult.spirit, 1 + B.refrainSpirit); assert.equal(at('build', 4).d.keepers, plain.keepers); assert.equal(at('build', 10).d.keepers, plain.keepers + 2 * B.refrainKeepers);
  const r = Object.fromEntries(SONGS.map(x => [x.id, x.r[1]]));
  assert.match(r.rain, new RegExp(`−${Math.round((1 - B.refrainFodder) * 100)}%`)); assert.match(r.pace, new RegExp(`\\+${B.refrainPace * 100}%`)); assert.match(r.work, new RegExp(`×${B.refrainStory}`)); assert.match(r.hands, new RegExp(`\\+${B.refrainSpirit * 100}%`)); assert.match(r.build, new RegExp(`\\+${B.refrainKeepers} `));
  const s = at('build', 5).s; s.roles.guide = 1; assert.equal(E.freeKeepers(E.deserialize(E.serialize(s))), 0); assert.equal(JSON.parse(E.serialize(s)).v, 1); // the extra keeper survives a reload, and the save stays readable by older games
});

test('automatic buying helps: it never falls behind a careful hourly visit', () => {
  assert.equal(B.autoShare, .5); // quoted in autoD
  const run = (dist, roots, auto) => {
    const s = E.newGame(0); Object.assign(s, { gen: 3, dist, record: dist, memTotal: 30, dew: 500 }); s.legacy.roots = roots; s.legacy.hands = 1; s.own[0] = 10; s.auto = { garden: auto, upgrades: auto, feed: false };
    for (let t = 0; t < 8 * 3600; t += 60) { s.dist = dist; E.advance(s, 60); if (!auto && t % 3600 === 0) for (let k = 0; k < 400; k++) { const x = E.bestBuy(s); if (!x || x.cost > s.dew || !x.buy()) break; } }
    return s.lifeDew;
  };
  for (const [dist, roots] of [[90, 2], [2500, 4], [15000, 6]]) { const a = run(dist, roots, true), b = run(dist, roots, false); assert.ok(a > b, `${dist}: ${a} < ${b}`); }
});
test('the gain that automatic buying expects is the real one', () => {
  const s = E.newGame(0); Object.assign(s, { gen: 3, dist: 2500, record: 2500, dew: 1e9, own: [24, 30, 49, 12, 0, 0, 0, 0, 0, 0] }); s.legacy.graft = 2;
  for (let k = 0; k < 60; k++) { const d = E.derive(s), dew = s.dew, x = E.bestBuy(s); if (x.cost > s.dew) break; assert.ok(x.buy()); near(dew - s.dew, x.cost, 1e-6); near(x.time, x.cost / (E.derive(s).baseDps - d.baseDps), 1e-6); }
});

test('every kind keeps its worth: shares add up, and the first kinds still matter late', () => {
  const s = E.newGame(0); Object.assign(s, { dist: 2500, record: 2500, own: [170, 150, 130, 120, 96, 81, 60, 30, 0, 0] }); const d = E.derive(s);
  near(d.rates.reduce((a, b) => a + b, 0), d.baseDps, 1e-9);
  d.rates.slice(0, 8).forEach((r, i) => assert.ok(r / d.baseDps > .05, `${i}: ${r / d.baseDps}`));
});

test('gifts do not depend on where the keepers are', () => {
  const at = (gardener, guide, teller) => { const s = E.newGame(0); s.own[0] = 200; s.dist = REGIONS[5].at; s.songs.work = 3; s.roles = { gardener, guide, teller }; return s; };
  const gifts = { dew: s => E.catchSpirit(s, 0).v, story: s => E.catchSpirit(s, .9).v, friend: s => E.openGift(s, 'story').v, thanks: s => E.giftThanks(s, 1), trace: E.traceFound, tales: s => E.tales(s, 60).v };
  for (const [k, give] of Object.entries(gifts)) for (const r of [[6, 0, 0], [0, 6, 0], [0, 0, 6], [0, 0, 0]]) near(give(at(...r)), give(at(2, 2, 2)));
  const s = at(2, 2, 2), d = E.derive(s); assert.equal(d.keepers, 6); near(gifts.dew(s), d.baseDps * 480 * d.gift); near(gifts.story(s), d.storyRate * 420 * d.gift); assert.deepEqual(s.roles, { gardener: 2, guide: 2, teller: 2 });
});

test('rain is snow in the Snow Pass only, with the same bonus', () => {
  const i = REGIONS.findIndex(x => x.id === 'snow'), at = dist => { const s = E.newGame(0); s.own[0] = 20; s.dist = dist; return s; };
  assert.deepEqual(REGIONS.map((x, k) => E.snowing(at(x.at)) ? k : -1).filter(k => k >= 0), [i]);
  assert.ok(!E.snowing(at(REGIONS[i].at - .01))); assert.ok(E.snowing(at(REGIONS[i + 1].at - .01)));
  const s = at(REGIONS[i].at); assert.equal(E.catchSpirit(s, .5).k, 'rain'); assert.equal(E.derive(s).buffDew, 3);
});

test('weather: same for a whole UTC day, all kinds in five days, never twice in a row', () => {
  const D = 864e5; assert.equal(E.skyOf(100 * D), E.skyOf(101 * D - 1));
  for (let k = 4000; k < 4040; k++) assert.equal(new Set([0, 1, 2, 3, 4].map(i => E.skyOf((k * 5 + i) * D))).size, SKIES.length);
  for (let d = 20000; d < 20400; d++) assert.notEqual(E.skyOf(d * D), E.skyOf((d + 1) * D));
});
test('weather: small effects, shown in the lists of bonuses', () => {
  for (const x of SKIES) for (const v of Object.values(x.fx)) assert.ok(v > 1 && v <= 1.1);
  const s = E.newGame(0); s.own[0] = 20; for (let i = 0; i < SKIES.length; i++) { s.sky = i; const d = E.derive(s), p = l => l.reduce((a, [, v]) => a * v, 1); assert.ok(Math.abs(p(E.dewParts(s)) - d.mult.dew) < 1e-9); assert.ok(Math.abs(p(E.speedParts(s)) * B.speedBase - d.speed) < 1e-9); }
});
test('weather: each day away has its own', () => {
  const D = 864e5, mist = SKIES.findIndex(x => x.id === 'mist'); let d = 20000; while (E.skyOf(d * D) !== mist) d++;
  const run = from => { const s = E.newGame(from); s.own[0] = 10; E.offline(s, from + 4 * 36e5); return s; }, wet = run(d * D + 36e5), half = run(d * D - 2 * 36e5), dry = run((d - 1) * D + 36e5);
  assert.ok(wet.stats.dew > half.stats.dew && half.stats.dew > dry.stats.dew); assert.equal(half.sky, mist);
});

const product = l => l.reduce((a, [, v]) => a * v, 1);
test('character: an heir picks one of three different ones, once, and loses it with the next egg', () => {
  const s = E.newGame(1e12); assert.ok(!E.needsTrait(s)); s.dist = 200; E.hatch(s); assert.ok(E.needsTrait(s));
  const l = E.traitsFor(s); assert.equal(new Set(l.map(x => Object.keys(x.fx)[0])).size, 3); assert.deepEqual(E.traitsFor(E.deserialize(E.serialize(s), 2e12)).map(x => x.id), l.map(x => x.id));
  assert.ok(!E.chooseTrait(s, TRAITS.find(x => !l.includes(x)).id)); assert.ok(E.chooseTrait(s, l[1].id)); assert.ok(!E.chooseTrait(s, l[0].id)); assert.equal(E.deserialize(E.serialize(s)).trait, l[1].id);
  s.dist = 200; E.hatch(s); assert.equal(s.trait, null); assert.equal(s.ancestors.at(-1).trait, l[1].id);
  const met = new Set(); for (let g = 2; g < 200; g++) { s.gen = g; for (const x of E.traitsFor(s)) met.add(x.id); } assert.equal(met.size, TRAITS.length);
});
test('character: one good side, one price, and the lists of bonuses stay exact', () => {
  const s = E.newGame(0); s.own = s.own.map(() => 20);
  for (const x of TRAITS) { const [a, b, ...more] = Object.values(x.fx); assert.ok(a > 1 && b < 1 && !more.length); s.trait = x.id; const d = E.derive(s); assert.ok(Math.abs(product(E.dewParts(s)) / d.mult.dew - 1) < 1e-9); assert.ok(Math.abs(product(E.speedParts(s)) * B.speedBase / d.speed - 1) < 1e-9); }
});
test('beds: pairs help only side by side and with something growing, all twelve fit', () => {
  const s = E.newGame(0); s.beds = [0, 7, 1, 9, 5, 2, 4, 8, 6, 3]; assert.equal(E.helping(s).length, 0); s.own = s.own.map(() => 1); assert.equal(E.helping(s).length, PAIRS.length);
  assert.ok(Object.values(PAIRS.reduce((a, p) => { for (const k in p.fx) a[k] = (a[k] ?? 1) * p.fx[k]; return a; }, {})).every(v => v < 1.2));
  assert.ok(E.swapBeds(s, 0, 9)); assert.ok(E.helping(s).length < PAIRS.length); assert.ok(!E.swapBeds(s, 3, 3) && !E.swapBeds(s, 0, 10)); assert.deepEqual([...s.beds].sort(), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  assert.equal(new Set(BEDS.flat()).size, 10); const kept = [...s.beds]; s.dist = 200; E.hatch(s); assert.deepEqual(s.beds, kept);
});
test('decorations: feats open them, they give nothing, a broken save falls back', () => {
  const s = E.newGame(0); s.own[0] = 5; const d = E.derive(s).dps, hat = DECOR.find(x => x.id === 'head').items[1]; assert.ok(!E.decorate(s, 'head', 1)); s.ach = [hat.a]; const with1 = E.derive(s).dps; assert.ok(E.decorate(s, 'head', 1)); assert.equal(E.derive(s).dps, with1); assert.ok(with1 > d);
  for (const k of DECOR) k.items.forEach((x, i) => assert.ok(!i ? x.a == null : x.w != null ? x.a == null : FEATS[x.a]));
  const r = JSON.parse(E.serialize(s)); assert.equal(E.deserialize(JSON.stringify(r)).deco.head, 1); r.deco = { head: 'x', neck: 2, rim: -1 }; r.beds = [1, 1, 2]; r.trait = 'nope'; const b = E.deserialize(JSON.stringify(r)); assert.deepEqual(Object.values(b.deco), [0, 0, 0, 0, 0]); assert.equal(b.trait, null); assert.equal(new Set(b.beds).size, 10);
});

const NEW = ['hedge', 'skies', 'temper', 'mild', 'band'], LAID = [0, 7, 1, 9, 5, 2, 4, 8, 6, 3];
test('legacy for pairs, weather, character and caravan: stated size at the top, lists of bonuses stay exact', () => {
  const s = E.newGame(0); s.own = s.own.map(() => 20); s.beds = [...LAID]; s.band.n = 5; const none = { ...s.legacy };
  for (const id of NEW) s.legacy[id] = LEGACY.find(x => x.id === id).max;
  near(E.pairFx(s, PAIRS[0]).dew, 1.09); near(E.skyFx(s, SKIES.findIndex(x => x.id === 'mist')).dew, 1.2); near(E.bandDew(s) * 5, .4); near(E.bandSpeed(s) * 5, .4);
  const of = id => E.traitFx(s, TRAITS.find(x => x.id === id)); near(of('wise').memory, 1.21); near(of('wise').speed, .98); near(of('stubborn').dew, .75);
  for (let i = 0; i < SKIES.length; i++) for (const x of TRAITS) { s.sky = i; s.trait = x.id; const d = E.derive(s); near(product(E.dewParts(s)) / d.mult.dew, 1, 1e-9); near(product(E.speedParts(s)) * B.speedBase / d.speed, 1, 1e-9); }
  s.legacy = none; for (const x of TRAITS) near(Object.values(E.traitFx(s, x))[0], Object.values(x.fx)[0]); near(E.bandDew(s), B.bandDew);
});
test('save: old games load with the new legacy at 0, and only a save that uses it is closed to older versions', () => {
  const s = E.newGame(0), old = JSON.parse(E.serialize(s)); assert.equal(old.v, 1); for (const id of NEW) delete old.legacy[id];
  const c = E.deserialize(JSON.stringify(old)); for (const id of NEW) assert.equal(c.legacy[id], 0);
  for (const id of NEW) { const x = E.newGame(0); x.legacy[id] = 1; assert.equal(JSON.parse(E.serialize(x)).v, 2); assert.deepEqual(E.deserialize(E.serialize(x), 0), x); }
});

const SUN = ['dawn', 'dusk', 'lamps', 'shade'];
/** A local hour on a winter day, whatever the time zone of this machine. */
const at = (h, m = 0) => new Date(2026, 0, 15, h, m).getTime();
test('day and night: by the local clock, day from 7 to 19', () => {
  assert.deepEqual([6, 7, 18, 19, 0].map(h => E.phaseOf(at(h, 59))), ['night', 'day', 'day', 'night', 'night']); assert.equal(E.phaseOf(at(7)), 'day');
  assert.equal(E.phaseEnd(at(3)), at(7)); assert.equal(E.phaseEnd(at(7)), at(19)); assert.equal(E.phaseEnd(at(19)), at(31)); assert.equal(E.phaseEnd(at(23, 59)), at(31));
  near(E.darkness(at(13)), 0); near(E.darkness(at(0)), 1); near(E.darkness(at(7)), .5); near(E.darkness(at(19)), .5); near(E.darkness(at(6, 30)), 1); near(E.darkness(at(19, 30)), 1);
  for (let t = at(0); t < at(24 * 365); t += 7 * 36e5) { const e = E.phaseEnd(t); assert.ok(e > t && e - t <= 13 * 36e5); assert.notEqual(E.phaseOf(e), E.phaseOf(t)); assert.equal(E.phaseOf(e - 1), E.phaseOf(t)); }
});
test('day and night: stated effects with and without legacy, lists of bonuses stay exact', () => {
  const s = E.newGame(0); s.own = s.own.map(() => 20); assert.deepEqual(E.phaseFx(s), {});
  assert.deepEqual(E.phaseFx(s, 'day'), { speed: 1.04 }); assert.deepEqual(E.phaseFx(s, 'night'), { dew: 1.2 });
  const exact = () => { for (const p of ['day', 'night']) { s.phase = p; const d = E.derive(s); near(product(E.dewParts(s)) / d.mult.dew, 1, 1e-9); near(product(E.speedParts(s)) * B.speedBase / d.speed, 1, 1e-9); } }; exact();
  let spent = 0; s.memories = 1000; for (const x of ['roots', 'legs']) E.buyLegacy(s, x); const had = s.memories; for (const id of SUN) while (E.buyLegacy(s, id)); spent = had - s.memories; assert.equal(spent, 116);
  const day = E.phaseFx(s, 'day'), night = E.phaseFx(s, 'night'); near(day.speed, 1.16); near(day.dew, 1.4); near(night.speed, 1.08); near(night.dew, 1.8); exact();
});
test('day and night: time away is split at 7 and at 19', () => {
  let d = 0; while ([0, 1, 2].some(k => SKIES[E.skyOf(at(24 * (d + k)))].fx.speed)) d++; // days without a breeze, which would change the pace too
  const run = (hour, hours) => { const from = at(24 * d + hour), s = E.newGame(from); s.own[0] = 10; E.offline(s, from + hours * 36e5); return s; };
  const day = run(8, 4), night = run(20, 4), both = run(17, 4);
  assert.ok(day.dist > both.dist && both.dist > night.dist); assert.equal(day.phase, 'day'); assert.equal(both.phase, 'night'); near(night.dist / day.dist, 1 / 1.04, .01); near(both.dist, (day.dist + night.dist) / 2, .01);
});
test('day and night: a save with the new legacy is closed to older versions', () => {
  const s = E.newGame(0), old = JSON.parse(E.serialize(s)); assert.equal(old.v, 1); for (const id of SUN) delete old.legacy[id]; delete old.phase;
  const c = E.deserialize(JSON.stringify(old)); assert.equal(c.phase, null); for (const id of SUN) assert.equal(c.legacy[id], 0);
  for (const id of SUN) { const x = E.newGame(0); x.legacy[id] = 1; x.legacy.hedge = 1; assert.equal(JSON.parse(E.serialize(x)).v, 3); assert.deepEqual(E.deserialize(E.serialize(x), 0), x); }
});
