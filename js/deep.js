// SPOILERS. This file holds the hidden part of the game. Play first, read later.
//
//
//
//
//
//
//
// The way back: the garden stops growing and is planted, handful by handful, in the regions it drained.
// Progress is a fraction per region, so the length does not depend on how big the numbers got.
import { REGIONS, PRODUCERS } from './data.js';

export const LOTS = 10;
export const DEEP_BALANCE = { hours: 42, lot: .17, love: 3, pow: .85, healed: .15, keeper: .35, perRegion: 2, perLand: 15, tapSeconds: 3, spiritSeconds: 1800, awayHours: 96 };
const D = DEEP_BALANCE, START = REGIONS.length - 2;
/** Kinds that take root well, by region. */
export const LOVES = [[2, 8, 9], [3, 5, 8], [1, 4, 7], [0, 1, 2], [3, 4, 7], [0, 6, 7], [1, 6, 9], [2, 5, 8]];

export const turning = s => !!s.turn && !s.turn.done;
export const turned = s => !!s.turn?.done;

export function beginTurn(s, keepers) {
  if (s.turn || !s.sea) return false;
  s.turn = { done: false, r: START, p: 0, debt: Math.max(1, s.stats.dew), own: [...s.own], lots: s.own.map(n => (n > 0 ? LOTS : 0)), here: PRODUCERS.map(() => 0), land: [], crew: Math.min(14, keepers), stay: 0 };
  s.sea = false; s.dew = 0; s.stories = 0; s.buffs = []; s.vigour = 0; place(s); return true;
}
function place(s) { // keeps the ordinary state in step, so scene, sound and map need no special case
  const T = s.turn, a = REGIONS[T.r].at, b = REGIONS[T.r + 1].at;
  s.dist = a + (b - a) * (1 - T.p) * .999; s.own = T.own.map((n, i) => Math.ceil(n * T.lots[i] / LOTS));
  s.roles = { gardener: Math.ceil(T.crew / 3), guide: Math.floor(T.crew / 3), teller: T.crew - Math.ceil(T.crew / 3) - Math.floor(T.crew / 3) };
}
/** Fraction of the current region that comes back each second. */
export function flow(s, T = s.turn) {
  let e = 0;
  T.here.forEach((n, i) => { if (n) e += Math.pow(n, D.pow) * (LOVES[T.r].includes(i) ? D.love : 1); });
  return (1 + e * D.lot) * (1 + D.healed * (START - T.r)) * (1 + D.keeper * T.stay) / (D.hours * 3600);
}
/** How many times faster this region is, thanks to what was left here. */
export const boost = s => flow(s) / flow(s, { ...s.turn, here: [], stay: 0 });
/** Seconds of waiting that one more handful of kind `i` takes off this region; without `i`, one more keeper. */
export function saves(s, i) {
  const T = s.turn, more = i == null ? { ...T, stay: T.stay + 1 } : { ...T, here: T.here.map((n, k) => n + (k === i)) };
  return (1 - T.p) * (1 / flow(s) - 1 / flow(s, more));
}
/** Handfuls for this region if all that are left, with those already here, were split evenly over the road. */
export const share = s => { const T = s.turn, n = [...T.lots, ...T.here].reduce((a, b) => a + b, 0); return n && Math.min(D.perLand, Math.max(1, Math.floor(n / (T.r + 1)))); };
const each = s => s.turn.debt / (START + 1);
export const owed = s => (s.turn.done ? 0 : each(s) * (s.turn.r + 1 - s.turn.p));
export const owedRate = s => each(s) * flow(s);
/** No room for more handfuls in this region: the rest stays for the next ones. */
export const full = s => s.turn.here.reduce((a, b) => a + b, 0) >= D.perLand;
export function plant(s, i) { const T = s.turn; if (!turning(s) || !(T.lots[i] > 0) || full(s)) return false; T.lots[i]--; T.here[i]++; place(s); return true; }
export function settle(s) { const T = s.turn; if (!turning(s) || T.crew <= 0 || T.stay >= D.perRegion) return false; T.crew--; T.stay++; place(s); return true; }

export function turnTick(s, dt, on = () => {}) {
  const T = s.turn; s.time += dt; s.stats.time += dt;
  while (dt > 1e-9 && !T.done) {
    const f = flow(s), step = Math.min(dt, (1 - T.p) / f); T.p += f * step; dt -= step;
    if (T.p >= 1 - 1e-9) {
      on('healed', T.r); T.land[T.r] = T.here.map(n => +(n > 0)); T.here = T.here.map(() => 0); T.stay = 0; T.p = 0;
      if (T.r === 0) return finish(s, on); T.r--;
    }
  }
  place(s);
}
function finish(s, on) {
  const T = s.turn; T.done = true; T.lots = T.lots.map(() => 0); T.crew = 0;
  s.dist = REGIONS.at(-1).at; s.sea = true; s.own = s.own.map(() => 0); s.dew = 0; s.stats.dew = 0; s.roles = { gardener: 0, guide: 0, teller: 0 };
  s.world.pool = Math.max(s.world.pool, WORLD.gift); on('home', T.debt);
}
/** Pour by hand, or with a spirit. Returns the amount shown. */
export function pour(s, seconds = D.tapSeconds, on) { const before = owed(s); const t = s.time, u = s.stats.time; turnTick(s, seconds, on); s.time = t; s.stats.time = u; return before - owed(s); }

/**
 * Saves from before the limit `perLand`: what went over it in the healed regions comes back to the shell, one kind at a time.
 * With the limit nothing can go over, so this does nothing when it runs again.
 */
function refund(T) {
  const room = i => (T.own[i] > 0 ? LOTS - T.lots[i] - T.here[i] : 0), kinds = PRODUCERS.map((_, i) => i);
  let n = kinds.reduce((a, i) => a + Math.max(0, room(i)), 0) - D.perLand * (START - T.r);
  for (; n > 0; n--) T.lots[kinds.reduce((a, i) => (room(i) > 0 && (room(a) <= 0 || T.lots[i] < T.lots[a]) ? i : a))]++;
}
// ---- the world: after her own road, every player waters the rest of the land together ----
// Counted in drops, one for each region walked, and at most some a day: lives after the return grow so fast that their dew would say nothing.
/** `gift`: drops of the return itself. `day`: most drops a day, `flask` more for each level. `most`: the limit in firestore.rules. `each`: own drops asked for the reward of each land. */
export const WORLD = { gift: 8, day: 8, flask: 2, most: 16, first: 240, grow: 1.6, each: 8 };
/** Drops that each land asks for. The last one is the end of it all. Only ever add to this: the online total counts from zero. */
export const LANDS = Array.from({ length: 11 }, (_, i) => Math.round(WORLD.first * WORLD.grow ** i));
/** Lands alive with this total. */
export const alive = total => { let n = 0; while (n < LANDS.length && total >= LANDS[n]) total -= LANDS[n++]; return n; };
/** Drops in the land at hand. */
export const inLand = total => LANDS.slice(0, alive(total)).reduce((a, x) => a - x, total);
export const dropsDay = s => WORLD.day + WORLD.flask * s.legacy.flask;
export const dropsEach = s => 1 + s.legacy.brook;
/** Room in the flasks. */
export const dropsMost = s => dropsDay(s) * (1 + s.legacy.cistern);
/** She walked this many regions. */
export function gather(s, regions) { if (turned(s)) s.world.pool = Math.max(s.world.pool, Math.min(dropsMost(s), s.world.pool + regions * dropsEach(s))); }
/** Own drops asked for the reward of land `i`. */
export const landPrice = i => WORLD.each * (i + 1);
export const landPrize = (s, i) => turned(s) && alive(s.world.total) > i && s.world.given >= landPrice(i);
export function readWorld(raw, s) {
  const n = k => (Number.isFinite(raw?.[k]) && raw[k] >= 0 ? raw[k] : 0), w = s.world; if (!turned(s)) return;
  if (!raw) { w.pool = WORLD.gift; return; } // back home before there was a world
  w.pool = Math.min(dropsMost(s), n('pool')); w.given = Math.floor(n('given')); w.total = Math.floor(n('total')); w.lands = Math.min(LANDS.length, Math.floor(n('lands')));
}

const n01 = v => (typeof v === 'number' && v >= 0 && v < 1 ? v : 0), int = (v, m) => (Number.isInteger(v) && v >= 0 && v <= m ? v : 0);
export function readTurn(raw, s) {
  if (!raw || typeof raw !== 'object') return;
  const arr = (a, m) => PRODUCERS.map((_, i) => int(a?.[i], m));
  s.turn = { done: !!raw.done, r: int(raw.r, START), p: n01(raw.p), debt: Number.isFinite(raw.debt) && raw.debt > 0 ? raw.debt : 1, own: arr(raw.own, 1e6), lots: arr(raw.lots, LOTS), here: arr(raw.here, LOTS), land: Array.isArray(raw.land) ? raw.land.slice(0, START + 1).map(x => arr(x, 1)) : [], crew: int(raw.crew, 14), stay: int(raw.stay, D.perRegion) };
  if (!s.turn.done) { refund(s.turn); s.sea = false; place(s); }
}
