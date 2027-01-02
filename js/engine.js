// Pure game rules: no DOM, no 3D. Used by the browser, the tests and the simulator.
import { BALANCE as B, PRODUCERS, UPGRADES, REGIONS, RELICS, SONGS, LEGACY, ACHIEVEMENTS, SKIES, TRAITS, BEDS, FIRST_BEDS, PAIRS, DECOR, PETS } from './data.js';
import { turning, turned, turnTick, readTurn, readWorld, gather, alive, landPrize, DEEP_BALANCE } from './deep.js';

export const SAVE_VERSION = 5;
/** Legacy by the first save version that knows it. An older game would drop the levels and keep the memories spent. */
const SINCE = { 5: ['flask', 'brook', 'cistern'], 4: ['tame', 'herd', 'door'], 3: ['dawn', 'dusk', 'lamps', 'shade'], 2: ['hedge', 'skies', 'temper', 'mild', 'band'] };
const SONG = Object.fromEntries(SONGS.map(s => [s.id, s]));
const NODE = Object.fromEntries(LEGACY.map(s => [s.id, s]));
/** Weather for a moment in time (UTC days). Every five days all five come up once, never the same twice in a row. */
export function skyOf(ms) {
  const day = Math.floor(ms / 864e5), n = SKIES.length, at = ((day % n) + n) % n, order = k => { const a = SKIES.map((_, i) => i); let x = (k * 2654435761 >>> 0) || 1; for (let i = n - 1; i > 0; i--) { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; const j = x % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const block = Math.floor(day / n), now = order(block); if (now[0] === order(block - 1)[n - 1]) [now[0], now[1]] = [now[1], now[0]]; return now[at];
}
/** Day or night at an hour of the day, and at a moment in time by the clock and time zone of this device. */
export const phaseAt = hour => (hour >= B.dayHour && hour < B.nightHour ? 'day' : 'night');
export const phaseOf = ms => phaseAt(new Date(ms).getHours());
/** When the present phase ends. */
export function phaseEnd(ms) {
  const x = new Date(ms), h = x.getHours();
  if (h >= B.nightHour) x.setDate(x.getDate() + 1);
  x.setHours(h >= B.dayHour && h < B.nightHour ? B.nightHour : B.dayHour, 0, 0, 0); return x.getTime();
}
/** How dark the scene is, from 0 to 1. Dawn and dusk take one hour, half before and half after the phase changes. */
export function darkness(ms) {
  const x = new Date(ms), h = x.getHours() + x.getMinutes() / 60 + x.getSeconds() / 3600, up = at => { const k = Math.min(1, Math.max(0, h - at + .5)); return k * k * (3 - 2 * k); };
  return 1 - up(B.dayHour) + up(B.nightHour);
}
const NEAR = PRODUCERS.map(() => []); for (const [a, b] of BEDS) { NEAR[a][b] = true; NEAR[b][a] = true; }
const PET = Object.fromEntries(PETS.map(x => [x.id, x]));
const TRAIT = Object.fromEntries(TRAITS.map(x => [x.id, x]));
export const LAST_REGION = REGIONS.length - 1;

const freshLife = () => ({
  dew: 0, lifeDew: 0, dist: 0, time: 0, stories: 0, vigour: 0,
  own: PRODUCERS.map(() => 0), upg: {}, songs: Object.fromEntries(SONGS.map(s => [s.id, 0])),
  roles: { gardener: 0, guide: 0, teller: 0 }, routes: {}, buffs: [], sea: false,
});

export function newGame(now = Date.now()) {
  return {
    v: SAVE_VERSION, created: now, last: now, ...freshLife(),
    gen: 1, memories: 0, memTotal: 0, legacy: Object.fromEntries(LEGACY.map(l => [l.id, 0])),
    relics: [], ach: [], record: 0, pearls: 0, ended: false, ancestors: [],
    stats: { taps: 0, spirits: 0, dew: 0, time: 0 },
    auto: { garden: true, upgrades: true, feed: true }, spiritIn: 60, autoT: 0,
    seen: {}, turn: null, shore: 0, sky: -1, phase: null, // weather of the day, and day or night: set from the clock
    pet: null, petAt: 0, pets: [], // the pet on the shell, when it was chosen, and which animals of the garden have come
    world: { pool: 0, given: 0, total: 0, lands: 0 }, // see deep.js: drops to give, drops given, all drops as last heard, lands already told
    trait: null, beds: [...FIRST_BEDS], deco: Object.fromEntries(DECOR.map(x => [x.id, 0])),
    band: { n: 0, at: 0, sent: {}, got: {}, no: [], d: 0, found: [], laid: 0, guests: [], lent: null, week: 0, walk: 0, prize: 0 }, // caravan: active friends and when we knew, last gift sent to and opened from each, refused requests
  };
}

export const regionAt = dist => {
  let r = 0;
  while (r < LAST_REGION && dist >= REGIONS[r + 1].at) r++;
  return r;
};

/** Rain falls as snow here. Only the look and the words change: the bonus is the same. Where the land is green again, it rains. */
export const snowing = s => REGIONS[regionAt(s.dist)].id === 'snow' && !s.turn;

/** Position on the road in stages: one stage from each place to the next. */
export const stagesAt = dist => { const r = regionAt(dist), a = REGIONS[r].at, b = REGIONS[r + 1]?.at; return r + (b ? (dist - a) / (b - a) : 0); };
/** Keepers at work in a role. A guest sent by a friend helps in all three. */
export const crew = (s, role) => s.roles[role] + s.band.guests.length;
/** How much each thing of a kind counts for the whole garden: more with the pet that looks after it. */
const petPower = s => 1 + B.tameStep * s.legacy.tame;
export const petUnit = s => 1 + B.petUnit * petPower(s);
export const petKind = s => 1 + (B.petKind - 1) * petPower(s);
const unitWeight = (s, i) => (PET[s.pet]?.k === i ? petUnit(s) : 1);
const kindBonus = (s, i) => (PET[s.pet]?.k === i ? petKind(s) : 1);
export const shellBonus = s => 1 + B.unitDew * s.own.reduce((a, n, i) => a + n * unitWeight(s, i), 0);
/** Which pairs of kinds stand side by side, with something growing in both beds. */
export const helping = s => PAIRS.filter(p => s.own[p.k[0]] > 0 && s.own[p.k[1]] > 0 && NEAR[s.beds.indexOf(p.k[0])][s.beds.indexOf(p.k[1])]);
/** Effects with the distance from 1 made larger or smaller: `up` for the good ones, `down` for the bad ones. */
const scaled = (fx, up, down = 1) => Object.fromEntries(Object.entries(fx).map(([k, v]) => [k, 1 + (v - 1) * (v > 1 ? up : down)]));
/** Effects of a pair of beds, of a weather and of a character, with the legacy that changes them. */
export const pairFx = (s, p) => scaled(p.fx, 1 + B.hedgeStep * s.legacy.hedge);
export const skyFx = (s, i = s.sky) => scaled(SKIES[i]?.fx ?? {}, 1 + B.skiesStep * s.legacy.skies);
/** Day helps the pace and night helps the dew. With legacy, part of each also counts in the other. */
export function phaseFx(s, phase = s.phase) {
  if (!phase) return {};
  const L = s.legacy, day = phase === 'day', speed = B.daySpeed * (1 + B.phaseStep * L.dawn) * (day ? 1 : B.crossStep * L.lamps), dew = B.nightDew * (1 + B.phaseStep * L.dusk) * (day ? B.crossStep * L.shade : 1);
  return { ...(speed && { speed: 1 + speed }), ...(dew && { dew: 1 + dew }) };
}
export const traitFx = (s, x = TRAIT[s.trait]) => scaled(x?.fx ?? {}, 1 + B.temperStep * s.legacy.temper, 1 - B.mildStep * s.legacy.mild);
// ---- pets: one at a time, kept from life to life ----
export const petOpen = (s, x) => (x.a != null ? s.ach.includes(x.a) : s.pets.includes(x.id));
/** General effects of the pet. One that looks after a kind works through `kindBonus` and `unitWeight` instead. */
export const petFx = s => { const x = PET[s.pet]; return !x?.fx || (x.night && s.phase !== 'night') ? {} : petPlain(s, x); };
/** The same for any general pet, at any hour. Lower costs are a good side too, so both directions grow. */
export const petPlain = (s, x) => scaled(x.fx, petPower(s), petPower(s));
/** Dew from all the pets that have come, with legacy. */
export const herdDew = s => (s.legacy.herd ? 1 + B.herdStep * s.legacy.herd * PETS.filter(x => petOpen(s, x)).length : 1);
/** Hours between two changes. */
export const petHours = s => B.petHours - B.doorStep * s.legacy.door;
/** Seconds before the pet can change. The first choice is free. */
export const petWait = (s, now = Date.now()) => (s.pet ? Math.max(0, Math.min(petHours(s) * 3600, s.petAt / 1000 + petHours(s) * 3600 - now / 1000)) : 0);
export function choosePet(s, id, now = Date.now()) {
  if (!PET[id] || s.pet === id || !petOpen(s, PET[id]) || petWait(s, now) > 0) return false;
  s.pet = id; s.petAt = now; return true;
}
/** Bonus of each active friend in the caravan. */
export const bandDew = s => B.bandDew + B.bandStep * s.legacy.band;
export const bandSpeed = s => B.bandSpeed + B.bandStep * s.legacy.band;
export function swapBeds(s, a, b) { if (a === b || !(a in s.beds) || !(b in s.beds)) return false; [s.beds[a], s.beds[b]] = [s.beds[b], s.beds[a]]; return true; }
/** An heir without a character picks one of these three. The same three come back until she has chosen. */
export const needsTrait = s => s.gen > 1 && !s.trait && !s.sea && !turning(s);
export function traitsFor(s) {
  let x = ((s.created / 1000 | 0) * 31 + s.gen * 2654435761) >>> 0 || 1; const roll = n => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x % n; }, left = [...TRAITS], out = [], last = s.ancestors.at(-1)?.trait;
  for (let i = 0; i < 6; i++) roll(7);
  while (out.length < 3) { const kinds = [...new Set(left.map(good))], k = kinds[roll(kinds.length)], of = left.filter(t => good(t) === k), t = of.find(t => of.length > 1 && t.id !== last && roll(2)) ?? of[roll(of.length)]; out.push(t); left.splice(0, left.length, ...left.filter(t => good(t) !== k)); } // three different good sides
  return out;
}
const good = t => Object.keys(t.fx)[0];
export function chooseTrait(s, id) { if (!needsTrait(s) || !traitsFor(s).some(t => t.id === id)) return false; s.trait = id; return true; }
/** Shade of the shell by birth: each generation has its own. */
export const birthHue = gen => (.08 + (gen - 1) * .137) % 1;
export const decorOpen = (s, x) => (x.w != null ? landPrize(s, x.w) : x.a == null || s.ach.includes(x.a));
export function decorate(s, id, i) { const k = DECOR.find(x => x.id === id); if (!k?.items[i] || !decorOpen(s, k.items[i])) return false; s.deco[id] = i; return true; }
/** Refrains reached by a song in this life. They follow from its level, so the save does not hold them. */
export const refrains = (s, id) => Math.floor(s.songs[id] / B.refrainEvery);
/** The walking song: its levels, times its refrains. */
const paceSong = s => (1 + SONG.pace.step * s.songs.pace) * (1 + B.refrainPace * refrains(s, 'pace'));
/** Bonuses of each route in a region. With "Two paths" both count, but without what they take away: the upgrade must never do worse than one route. */
export const routeFx = (s, region) => (REGIONS[region].routes ?? []).map(r => (s.legacy.fork ? Object.fromEntries(Object.entries(r.fx).filter(([, v]) => v >= 1)) : r.fx));
/** The ones that count now. */
const activeRoutes = (s, region) => routeFx(s, region).filter((_, i) => s.legacy.fork || s.routes[region] === i);
/** All multipliers that follow from the current state. */
export function derive(s) {
  const L = s.legacy, region = regionAt(s.dist);
  const m = { dew: 1, speed: 1, story: 1, spirit: 1, memory: 1, tap: 1, cost: 1 };
  const apply = fx => { for (const k in fx) m[k] *= fx[k]; };
  for (const i of s.relics) apply(RELICS[i].fx);
  apply(skyFx(s)); apply(phaseFx(s)); apply(traitFx(s)); apply(petFx(s));
  for (const p of helping(s)) apply(pairFx(s, p));
  activeRoutes(s, region).forEach(apply);
  const work = 1 + SONG.work.step * s.songs.work;
  const gardeners = 1 + B.gardener * crew(s, 'gardener') * work;
  const guides = 1 + B.guide * crew(s, 'guide') * work;

  const shell = shellBonus(s); // every thing on the shell helps all the others
  m.dew *= shell * Math.pow(SONG.rain.step, s.songs.rain) * Math.pow(1.6, L.roots) * gardeners
    * (1 + B.memoryPassive * s.memTotal) * (1 + B.achievementDew * s.ach.length) * Math.pow(B.pearlDew, s.pearls) * herdDew(s);
  m.dew *= 1 + bandDew(s) * s.band.n; m.speed *= 1 + bandSpeed(s) * s.band.n;
  m.speed *= paceSong(s) * (1 + 0.14 * L.legs) * guides * Math.pow(B.pearlSpeed, s.pearls);
  if (L.trail && s.dist < s.record / 2) m.speed *= 1 + 0.75 * L.trail;
  m.story *= Math.pow(1.5, L.voice) * Math.pow(B.refrainStory, refrains(s, 'work'));
  m.memory *= 1 + 0.1 * L.recall;
  m.spirit *= (1 + 0.25 * L.kin) * (1 + B.refrainSpirit * refrains(s, 'hands'));
  let buffDew = 1, buffSpeed = 1;
  for (const b of s.buffs) { if (b.k === 'dew') buffDew *= b.m; else buffSpeed *= b.m; }

  const mile = B.milestoneMult + 0.1 * L.graft;
  const raw = PRODUCERS.map((p, i) => {
    let r = p.rate * s.own[i] * m.dew * kindBonus(s, i);
    for (const at of B.milestones) { if (s.own[i] >= at) r *= mile; else break; }
    for (let k = i * 3; k < i * 3 + 3; k++) if (s.upg[UPGRADES[k].id]) r *= UPGRADES[k].mult;
    return r;
  });
  const base = raw.reduce((a, b) => a + b, 0);
  const rates = raw.map((r, i) => r / shell + base / shell * B.unitDew * s.own[i] * unitWeight(s, i)); // a kind also gets credit for the bonus its things give
  const dps = base * buffDew;
  const handLvl = s.songs.hands;
  return {
    region, mult: m, raw, rates, shell, dps, baseDps: base, buffDew, buffSpeed,
    speed: s.sea ? 0 : B.speedBase * (1 + B.vigourStep * s.vigour) * m.speed * buffSpeed,
    storyRate: crew(s, 'teller') * B.storyRate * m.story * work,
    tap: (B.tapBase + dps * (B.tapShare + 0.01 * handLvl)) * m.tap,
    gift: (1 + 0.2 * handLvl) * m.spirit,
    costMult: Math.pow(SONG.build.step, s.songs.build) * Math.pow(0.8, L.prune) * m.cost,
    keepers: 1 + region + L.fire + B.refrainKeepers * refrains(s, 'build'),
    offlineCap: (turning(s) ? DEEP_BALANCE.awayHours : B.offlineHours + 4 * L.sleep) * 3600,
  };
}

const dayParts = (s, key) => [['trait', traitFx(s)[key] ?? 1], ['beds', helping(s).reduce((a, p) => a * (pairFx(s, p)[key] ?? 1), 1)], ['sky', skyFx(s)[key] ?? 1], ['phase', phaseFx(s)[key] ?? 1], ['pet', petFx(s)[key] ?? 1]];
function foundParts(s, key) {
  const of = list => list.reduce((a, fx) => a * (fx[key] ?? 1), 1);
  return [['relics', of(s.relics.map(i => RELICS[i].fx))], ['road', of(activeRoutes(s, regionAt(s.dist)))]];
}
/** The same for the pace, vigour and wind included. Times `speedBase`, their product is `derive(s).speed`. */
export function speedParts(s) {
  const L = s.legacy;
  return [
    ['vigour', 1 + B.vigourStep * s.vigour], ['pearls', Math.pow(B.pearlSpeed, s.pearls)], ['legs', 1 + 0.14 * L.legs], ['trail', L.trail && s.dist < s.record / 2 ? 1 + 0.75 * L.trail : 1],
    ...foundParts(s, 'speed'), ['guides', 1 + B.guide * crew(s, 'guide') * (1 + SONG.work.step * s.songs.work)], ['pace', paceSong(s)],
    ...dayParts(s, 'speed'), ['band', 1 + bandSpeed(s) * s.band.n], ['wind', s.buffs.reduce((a, b) => a * (b.k === 'speed' ? b.m : 1), 1)],
  ];
}
/** What the permanent dew multiplier is made of: [name, factor]. Their product is `derive(s).mult.dew`. */
export function dewParts(s) {
  const L = s.legacy, found = foundParts(s, 'dew');
  return [
    ['memories', 1 + B.memoryPassive * s.memTotal], ['pearls', Math.pow(B.pearlDew, s.pearls)], ['roots', Math.pow(1.6, L.roots)],
    ['herd', herdDew(s)], ['feats', 1 + B.achievementDew * s.ach.length], ['shell', shellBonus(s)], ...dayParts(s, 'dew'), ['band', 1 + bandDew(s) * s.band.n], ...found,
    ['gardeners', 1 + B.gardener * crew(s, 'gardener') * (1 + SONG.work.step * s.songs.work)], ['rain', Math.pow(SONG.rain.step, s.songs.rain)],
  ];
}

// ---- costs -------------------------------------------------------------
export function producerCost(s, i, n = 1, d = derive(s)) {
  const g = B.growth;
  return PRODUCERS[i].cost * d.costMult * Math.pow(g, s.own[i]) * (Math.pow(g, n) - 1) / (g - 1);
}
export function maxAffordable(s, i, d = derive(s), budget = s.dew) {
  const g = B.growth, first = PRODUCERS[i].cost * d.costMult * Math.pow(g, s.own[i]);
  let n = Math.max(0, Math.floor(Math.log(budget * (g - 1) / first + 1) / Math.log(g)));
  while (n > 0 && producerCost(s, i, n, d) > budget) n--; // guard against rounding
  return n;
}
/** Units missing to the next milestone or improvement. */
export function toNextMilestone(s, i) {
  const next = B.milestones.find(m => m > s.own[i]);
  return next ? next - s.own[i] : 1;
}
export const upgradeCost = (s, u, d = derive(s)) => u.cost * d.costMult;
export const feedCost = s => B.feedBase * Math.pow(B.feedGrowth, s.vigour) * Math.pow(0.4, s.legacy.fodder) * Math.pow(B.refrainFodder, refrains(s, 'rain'));
export const songCost = (s, id) => SONG[id].cost * Math.pow(SONG[id].growth, s.songs[id]);
export const legacyCost = (s, id) => Math.ceil(NODE[id].cost * Math.pow(NODE[id].growth, s.legacy[id]));

// ---- availability ------------------------------------------------------
export const producerUnlocked = (s, i, region = regionAt(s.dist)) => region >= PRODUCERS[i].region;
export const upgradeVisible = (s, u) => !s.upg[u.id] && s.own[u.p] >= u.owned;
export const legacyOpen = (s, id) => { const r = NODE[id].req; return (!r || s.legacy[r[0]] >= r[1]) && (!NODE[id].lands || turned(s) && alive(s.world.total) >= landsFor(s, id)); };
/** Lands that must be alive for the next level. */
export const landsFor = (s, id) => NODE[id].lands?.[s.legacy[id]] ?? 0;
export const freeKeepers = (s, d = derive(s)) => d.keepers - s.roles.gardener - s.roles.guide - s.roles.teller - (s.band.lent?.gen === s.gen ? 1 : 0);
export const canHatch = s => s.dist >= B.hatchDistance && !turning(s);
export function memoriesFor(s, dist = s.dist, d = derive(s)) {
  if (dist < B.hatchDistance) return 0;
  return Math.floor(Math.pow(dist / B.memoryDiv, B.memoryPow) * d.mult.memory + 1e-9);
}
/** Distance at which the next memory is earned. */
export function nextMemoryAt(s, d = derive(s)) {
  return Math.pow((memoriesFor(s, s.dist, d) + 1) / d.mult.memory, 1 / B.memoryPow) * B.memoryDiv;
}

// ---- actions: each returns false when not allowed ----------------------
export function buyProducer(s, i, n = 1) {
  if (!(n >= 1) || !producerUnlocked(s, i)) return false;
  const c = producerCost(s, i, n);
  if (c > s.dew) return false;
  s.dew -= c; s.own[i] += n;
  return true;
}
export function buyUpgrade(s, id) {
  const u = UPGRADES.find(x => x.id === id);
  if (!u || !upgradeVisible(s, u)) return false;
  const c = upgradeCost(s, u);
  if (c > s.dew) return false;
  s.dew -= c; s.upg[id] = 1;
  return true;
}
export function feed(s) {
  const c = feedCost(s);
  if (s.sea || c > s.dew) return false;
  s.dew -= c; s.vigour++;
  return true;
}
export function buySong(s, id) {
  const c = songCost(s, id);
  if (c > s.stories) return false;
  s.stories -= c; s.songs[id]++;
  return true;
}
export function assign(s, role, delta) {
  if (delta > 0 ? freeKeepers(s) < delta : s.roles[role] + delta < 0) return false;
  s.roles[role] += delta;
  return true;
}
export function chooseRoute(s, r) {
  const region = regionAt(s.dist);
  if (!REGIONS[region].routes?.[r] || s.routes[region] != null || s.legacy.fork) return false;
  s.routes[region] = r;
  return true;
}
export function buyLegacy(s, id) {
  const node = NODE[id], c = legacyCost(s, id);
  if (!legacyOpen(s, id) || s.legacy[id] >= node.max || c > s.memories) return false;
  s.memories -= c; s.legacy[id]++;
  return true;
}
const gain = (s, dew) => { s.dew += dew; s.lifeDew += dew; s.stats.dew += dew; };
export function tap(s) {
  const v = derive(s).tap;
  gain(s, v); s.stats.taps++;
  return v;
}

/** What gifts are measured on: every keeper at work, split evenly over the three tasks. So moving keepers just before a gift gains nothing. */
export function evenly(s) {
  const n = (derive(s).keepers - (s.band.lent?.gen === s.gen ? 1 : 0)) / 3;
  return derive({ ...s, roles: { gardener: n, guide: n, teller: n } });
}
/** A spirit was caught. `roll` in [0,1) picks the gift. */
export function catchSpirit(s, roll) {
  const d = evenly(s);
  s.stats.spirits++;
  const tellers = d.storyRate > 0;
  if (roll < 0.4) {
    const v = Math.max(20, d.baseDps * 480 * d.gift);
    gain(s, v); return { k: 'dew', v };
  }
  if (roll < 0.65 || (roll >= 0.82 && !tellers)) {
    addBuff(s, 'dew', 3, 60 * d.gift); return { k: 'rain', v: 60 * d.gift };
  }
  if (roll < 0.82) { addBuff(s, 'speed', 3, 90 * d.gift); return { k: 'wind', v: 90 * d.gift }; }
  const v = d.storyRate * 420 * d.gift;
  s.stories += v; return { k: 'story', v };
}
function addBuff(s, k, m, t) {
  const b = s.buffs.find(x => x.k === k);
  if (b) b.t = Math.max(b.t, t); else s.buffs.push({ k, m, t });
}

/** A gift from a friend. Time adds up when more gifts are opened together. */
export function openGift(s, kind) {
  const d = evenly(s);
  if (kind === 'story' && d.storyRate > 0) { const v = d.storyRate * B.giftStories; s.stories += v; return { k: 'story', v }; }
  const k = kind === 'wind' ? 'speed' : 'dew', b = s.buffs.find(x => x.k === k);
  if (b) b.t += B.giftTime; else s.buffs.push({ k, m: 3, t: B.giftTime });
  return { k: kind === 'wind' ? 'wind' : 'rain', v: B.giftTime };
}
/** Friends opened `n` of our gifts. */
export function giftThanks(s, n) { const v = Math.max(50, evenly(s).baseDps * B.thanksTime) * n; gain(s, v); return v; }

/** Stories for some seconds of telling, or dew when there is no keeper at all. */
export function tales(s, sec) { const d = evenly(s); if (d.storyRate > 0) { const v = d.storyRate * sec; s.stories += v; return { k: 'story', v }; } const v = Math.max(50, d.baseDps * B.traceDew); gain(s, v); return { k: 'dew', v }; }
/** A friend's trace was found on the road. */
export function traceFound(s) { const v = Math.max(20, evenly(s).baseDps * B.traceDew); gain(s, v); return v; }
export function welcome(s, name) { if (s.band.guests.length >= B.guestMost) return false; s.band.guests.push({ name, t: B.guestTime }); return true; }
export const canLend = s => !turning(s) && !s.band.lent && freeKeepers(s) > 0;
export function lend(s, name) { if (!canLend(s)) return false; s.band.lent = { name, t: B.guestTime, gen: s.gen }; return true; }
/** Prize of the weekly journey, in memories. */
export const tripPrize = s => Math.max(B.tripMin, Math.ceil(s.memTotal * B.tripMemory));
export function takePrize(s, week) { if (s.band.prize >= week) return 0; const n = tripPrize(s); s.band.prize = week; s.memories += n; s.memTotal += n; return n; }

/** Lay the egg: the life resets, memories and legacy stay. */
export function hatch(s) {
  if (!canHatch(s)) return false;
  const m = memoriesFor(s);
  s.ancestors.push({ gen: s.gen, dist: s.dist, time: s.time, mem: m, sea: s.sea, trait: s.trait });
  if (s.ancestors.length > 60) s.ancestors.shift();
  if (s.sea) s.pearls++;
  s.shore = 0; s.trait = null;
  s.memories += m; s.memTotal += m; s.gen++;
  Object.assign(s, freshLife());
  for (let i = 0; i < s.legacy.seeds; i++) s.own[i] = 10;
  s.roles.gardener = 0;
  return m;
}

function achieved(s, a, d) {
  switch (a.t) {
    case 'tap': return s.stats.taps >= a.v;
    case 'own': return s.own[a.p] >= a.v;
    case 'total': return s.own.reduce((x, y) => x + y, 0) >= a.v;
    case 'vigour': return s.vigour >= a.v;
    case 'spirit': return s.stats.spirits >= a.v;
    case 'song': return Object.values(s.songs).reduce((x, y) => x + y, 0) >= a.v;
    case 'region': return d.region >= a.v;
    case 'gen': return s.gen >= a.v;
    case 'relic': return s.relics.length >= a.v;
    case 'pearl': return s.pearls >= a.v;
  }
}

/**
 * The purchase that pays back first, counting the time to save for it: { cost, buy, time }.
 * Looks at one unit, at the whole step to the next milestone, and at improvements.
 */
export function bestBuy(s, garden = true, upgrades = true, d = derive(s)) {
  const g = B.growth, mile = B.milestoneMult + 0.1 * s.legacy.graft; let best = null;
  const offer = (cost, gain, buy) => { if (!(gain > 0)) return; const time = cost / gain + Math.max(0, cost - s.dew) / Math.max(d.dps, 1e-9); if (!best || time < best.time) best = { cost, buy, time }; };
  const gain = (more, n, i) => { const k = B.unitDew * n * unitWeight(s, i) / d.shell; return more * (1 + k) + d.baseDps * k; };
  if (garden) PRODUCERS.forEach((p, i) => {
    if (d.region < p.region) return;
    const own = s.own[i], first = p.cost * d.costMult * Math.pow(g, own), next = B.milestones.find(m => m > own);
    let each = d.raw[i] / own; if (!own) { each = p.rate * d.mult.dew * kindBonus(s, i); for (let k = i * 3; k < i * 3 + 3; k++) if (s.upg[UPGRADES[k].id]) each *= UPGRADES[k].mult; }
    if (next !== own + 1) offer(first, gain(each, 1, i), () => buyProducer(s, i, 1));
    if (next) { const n = next - own; offer(first * (Math.pow(g, n) - 1) / (g - 1), gain(each * (next * mile - own), n, i), () => buyProducer(s, i, n)); }
  });
  if (upgrades) for (const u of UPGRADES) if (upgradeVisible(s, u)) offer(upgradeCost(s, u, d), d.raw[u.p] * (u.mult - 1), () => buyUpgrade(s, u.id));
  return best;
}
function automate(s) {
  if (s.legacy.hands && (s.auto.garden || s.auto.upgrades)) for (let k = 0; k < 40; k++) {
    const x = bestBuy(s, s.auto.garden, s.auto.upgrades); if (!x || x.cost > s.dew * B.autoShare || !x.buy()) break;
  }
  if (s.legacy.feeder && s.auto.feed) while (!s.sea && feedCost(s) <= s.dew * B.autoFeedShare) feed(s);
}

/**
 * Advance time by dt seconds. Reports what happened through `on(type, value)`.
 * Region borders, relics, buffs ending and the sea are hit exactly by cutting the step.
 */
export function tick(s, dt, on = () => {}) {
  const T = s.turn;
  if (turning(s)) { const q = T.p - T.r; turnTick(s, dt, on); s.band.walk += Math.max(0, T.p - T.r - q); return; }
  if (s.sea) s.shore += dt;
  let guard = 0;
  while (dt > 1e-9 && guard++ < 1000) {
    const d = derive(s);
    let step = dt;
    for (const b of s.buffs) step = Math.min(step, b.t);
    for (const g of s.band.guests) step = Math.min(step, g.t);
    if (d.speed > 0) {
      const border = d.region < LAST_REGION ? REGIONS[d.region + 1].at : Infinity;
      step = Math.min(step, (border - s.dist) / d.speed);
      const find = RELICS.findIndex((x, i) => x.at > s.dist && !s.relics.includes(i));
      if (find >= 0) step = Math.min(step, (RELICS[find].at - s.dist) / d.speed);
      if (s.legacy.trail && s.dist < s.record / 2) step = Math.min(step, (s.record / 2 - s.dist) / d.speed);
    }
    step = Math.max(step, 1e-6);
    gain(s, d.dps * step);
    s.stories += d.storyRate * step;
    const from = stagesAt(s.dist); s.dist += d.speed * step; const gone = stagesAt(s.dist) - from; s.band.walk += gone; gather(s, gone);
    s.time += step; s.stats.time += step;
    for (const b of s.buffs) b.t -= step;
    s.buffs = s.buffs.filter(b => b.t > 1e-6);
    if (s.band.guests.length) { for (const g of s.band.guests) g.t -= step; s.band.guests = s.band.guests.filter(g => g.t > 1e-6); }
    const L = s.band.lent; if (L && (L.t -= step) <= 1e-6) { s.band.lent = null; on('back', { name: L.name, ...tales(s, B.lentStories) }); }
    dt -= step;

    // floating point can leave us a hair before a border
    if (d.region < LAST_REGION && REGIONS[d.region + 1].at - s.dist < 1e-6) s.dist = Math.max(s.dist, REGIONS[d.region + 1].at);
    const r = regionAt(s.dist);
    if (r > d.region) on('region', r);
    if (r === LAST_REGION && !s.sea) { s.sea = true; s.dist = B.seaDistance; on('sea', !s.ended); s.ended = true; }
    s.record = Math.max(s.record, s.dist);
    RELICS.forEach((x, i) => { if (s.dist >= x.at && !s.relics.includes(i)) { s.relics.push(i); on('relic', i); } });
  }
  const d = derive(s);
  ACHIEVEMENTS.forEach((a, i) => { if (!s.ach.includes(i) && achieved(s, a, d)) { s.ach.push(i); on('ach', i); } });
  for (const x of PETS) if (x.k != null && s.own[x.k] >= B.petOwn && !s.pets.includes(x.id)) { s.pets.push(x.id); on('pet', x.id); }
}

/** One play step with automation, in slices of at most one second. */
export function advance(s, dt, on, slice = 1) {
  while (dt > 1e-9) {
    const step = Math.min(dt, slice);
    tick(s, step, on);
    s.autoT += step;
    if (s.autoT >= 1) { s.autoT = 0; if (!turning(s)) automate(s); }
    dt -= step;
  }
}

/** Weather, and day or night, for a moment in time. */
export function setClock(s, ms) { s.sky = skyOf(ms); s.phase = phaseOf(ms); }
/** Time away. Returns a summary, or null when it was too short to matter. */
export function offline(s, now) {
  const away = Math.max(0, (now - s.last) / 1000);
  let clock = s.last; s.last = now;
  if (away < 1) { setClock(s, now); return null; }
  const used = Math.min(away, derive(s).offlineCap);
  const before = { dew: s.lifeDew, stories: s.stories, dist: s.dist }, events = [];
  for (let left = used; left > 1e-9;) { // each day away has its own weather, and its own day and night
    setClock(s, clock); const step = Math.min(left, (Math.min((Math.floor(clock / 864e5) + 1) * 864e5, phaseEnd(clock)) - clock) / 1000);
    advance(s, step, (k, v) => events.push([k, v]), Math.max(1, used / 6000)); clock += step * 1000; left -= step;
  }
  setClock(s, now);
  if (away < 60) return events.length ? { away, used, dew: 0, small: true, events } : null;
  return { away, used, dew: s.lifeDew - before.dew, stories: s.stories - before.stories, dist: s.dist - before.dist, events };
}

// ---- saves -------------------------------------------------------------
/** Marked with the oldest version that knows all it holds, so older games refuse it instead of damaging it. */
export const serialize = s => JSON.stringify({ ...s, v: [5, 4, 3, 2].find(v => SINCE[v].some(id => s.legacy[id] > 0)) ?? 1 });
const num = (v, d) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : d);
/** Parse a save. Unknown or broken fields fall back to defaults; throws if it is not a save. */
export function deserialize(text, now = Date.now()) {
  const raw = JSON.parse(text);
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.own) || typeof raw.v !== 'number') throw new Error('not a save');
  if (raw.v > SAVE_VERSION) throw new Error('newer save');
  const s = newGame(now);
  for (const k of ['created', 'last', 'dew', 'lifeDew', 'dist', 'time', 'stories', 'vigour', 'gen', 'memories', 'memTotal', 'record', 'pearls', 'spiritIn', 'shore'])
    s[k] = num(raw[k], s[k]);
  s.last = Math.min(s.last, now);
  s.gen = Math.max(1, Math.floor(s.gen));
  s.dist = Math.min(s.dist, B.seaDistance);
  s.own = s.own.map((_, i) => Math.floor(num(raw.own[i], 0)));
  const maps = { songs: 1e4, roles: 1e4, legacy: 0, stats: Infinity };
  for (const m in maps) for (const k in s[m]) s[m][k] = num(raw[m]?.[k], 0);
  for (const n of LEGACY) s.legacy[n.id] = Math.min(n.max, Math.floor(s.legacy[n.id]));
  for (const u of UPGRADES) if (raw.upg?.[u.id]) s.upg[u.id] = 1;
  REGIONS.forEach((r, i) => { const c = raw.routes?.[i]; if (r.routes && (c === 0 || c === 1)) s.routes[i] = c; });
  const idx = (a, n) => Array.isArray(a) ? [...new Set(a)].filter(i => Number.isInteger(i) && i >= 0 && i < n) : [];
  s.relics = idx(raw.relics, RELICS.length);
  s.ach = idx(raw.ach, ACHIEVEMENTS.length);
  s.buffs = Array.isArray(raw.buffs) ? raw.buffs.filter(b => b && (b.k === 'dew' || b.k === 'speed') && num(b.t, 0) > 0).map(b => ({ k: b.k, m: 3, t: b.t })) : [];
  s.ancestors = Array.isArray(raw.ancestors) ? raw.ancestors.filter(a => a && typeof a === 'object').slice(-60)
    .map(a => ({ gen: num(a.gen, 1), dist: num(a.dist, 0), time: num(a.time, 0), mem: num(a.mem, 0), sea: !!a.sea, trait: TRAIT[a.trait] ? a.trait : null })) : [];
  s.trait = TRAIT[raw.trait] ? raw.trait : null;
  s.pets = PETS.filter(x => x.k != null && Array.isArray(raw.pets) && raw.pets.includes(x.id)).map(x => x.id);
  if (Object.hasOwn(PET, raw.pet) && petOpen(s, PET[raw.pet])) { s.pet = raw.pet; s.petAt = Math.min(now, num(raw.petAt, 0)); }
  if (Array.isArray(raw.beds) && raw.beds.length === s.beds.length && idx(raw.beds, s.beds.length).length === s.beds.length) s.beds = [...raw.beds];
  for (const k in s.auto) if (typeof raw.auto?.[k] === 'boolean') s.auto[k] = raw.auto[k];
  if (raw.seen && typeof raw.seen === 'object') for (const k in raw.seen) s.seen[k] = 1;
  const g = raw.band ?? {}, days = o => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(([, v]) => Number.isInteger(v) && v > 0).slice(-40));
  s.band = { n: Math.min(B.bandMost, Math.floor(num(g.n, 0))), at: num(g.at, 0), sent: days(g.sent), got: days(g.got), no: Array.isArray(g.no) ? g.no.filter(x => typeof x === 'string').slice(-30) : [],
    d: num(g.d, s.dist), found: Array.isArray(g.found) ? g.found.filter(x => typeof x === 'string').slice(-90) : [], laid: num(g.laid, 0), week: num(g.week, 0), walk: num(g.walk, 0), prize: num(g.prize, 0),
    guests: Array.isArray(g.guests) ? g.guests.filter(x => x && num(x.t, 0) > 0).slice(0, B.guestMost).map(x => ({ name: String(x.name).slice(0, 32), t: Math.min(B.guestTime, x.t) })) : [],
    lent: g.lent && num(g.lent.t, 0) > 0 ? { name: String(g.lent.name).slice(0, 32), t: Math.min(B.guestTime, g.lent.t), gen: num(g.lent.gen, 0) } : null };
  s.sea = s.dist >= B.seaDistance; s.ended = !!raw.ended || s.sea;
  readTurn(raw.turn, s); readWorld(raw.world, s);
  for (const x of DECOR) { const i = raw.deco?.[x.id]; if (x.items[i] && decorOpen(s, x.items[i])) s.deco[x.id] = i; }
  if (!turning(s) && freeKeepers(s) < 0) s.roles = { gardener: 0, guide: 0, teller: 0 };
  return s;
}
