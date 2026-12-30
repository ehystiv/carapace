// Plays the real engine with a simulated person, to check the pacing.
// Usage: npm run sim [-- profile] [--verbose] [--no-pets]
import { BALANCE as B, PRODUCERS, UPGRADES, REGIONS, SONGS, LEGACY, PETS } from '../js/data.js';
import * as E from '../js/engine.js';

const H = 3600;
export const PROFILES = {
  // [hour of day, minutes] visits; first = first session length in minutes
  regular: { first: 45, visits: [[8, 5], [13, 8], [18.5, 8], [22, 15]], tapRate: 1, catch: 0.6, ratio: 0.6 },
  casual:  { first: 25, visits: [[8, 4], [21, 10]], tapRate: 0.5, catch: 0.4, ratio: 0.6 },
  keen:    { first: 120, visits: [[8, 15], [11, 10], [13, 20], [16, 10], [18, 20], [20, 40], [23, 15]], tapRate: 2, catch: 0.85, ratio: 0.5 },
};

function rnd(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }

function spend(s) {
  // stories, routes, keepers
  for (let k = 0; k < 50; k++) {
    const next = SONGS.map(x => x.id).filter(id => id !== 'hands').sort((a, b) => E.songCost(s, a) - E.songCost(s, b))[0];
    if (!E.buySong(s, next)) break;
  }
  const region = E.regionAt(s.dist);
  if (REGIONS[region].routes && s.routes[region] == null) {
    const i = REGIONS[region].routes.findIndex(r => r.fx.speed > 1);
    E.chooseRoute(s, Math.max(0, i));
  }
  let free = E.freeKeepers(s);
  while (free-- > 0) {
    const r = s.roles, order = ['teller', 'guide', 'gardener'];
    E.assign(s, order.sort((a, b) => r[a] - r[b])[0], 1);
  }
  // fodder first when cheap, then best payback in the garden
  for (let k = 0; k < 400; k++) {
    if (E.feedCost(s) <= s.dew * 0.3 && E.feed(s)) continue;
    const d = E.derive(s);
    let best = null;
    for (const u of UPGRADES) if (E.upgradeVisible(s, u)) {
      const c = E.upgradeCost(s, u, d), g = d.raw[u.p] * (u.mult - 1);
      const pay = c / g; if (!best || pay < best.pay) best = { pay, c, go: () => E.buyUpgrade(s, u.id) };
    }
    PRODUCERS.forEach((p, i) => {
      if (!E.producerUnlocked(s, i)) return;
      const n = E.toNextMilestone(s, i) <= 5 ? E.toNextMilestone(s, i) : 1, c = E.producerCost(s, i, n, d);
      const t = structuredClone(s); t.own[i] += n;
      const pay = c / Math.max(1e-9, E.derive(t).baseDps - d.baseDps);
      if (!best || pay < best.pay) best = { pay, c, go: () => E.buyProducer(s, i, n) };
    });
    if (!best || best.c > s.dew || !best.go()) break;
  }
}

const PRIORITY = ['fire', 'roots', 'legs', 'voice', 'hands', 'feeder', 'trail', 'sleep', 'seeds', 'fodder', 'recall', 'prune', 'graft', 'kin', 'fork'];
// The simulated person never moves beds, has no weather, no character and no friends, so these would be memories wasted.
const UNUSED = ['hedge', 'skies', 'temper', 'mild', 'band', 'door'];
function spendMemories(s) {
  for (;;) {
    const open = LEGACY.filter(l => !UNUSED.includes(l.id) && E.legacyOpen(s, l.id) && s.legacy[l.id] < l.max)
      .sort((a, b) => E.legacyCost(s, a.id) - E.legacyCost(s, b.id) || PRIORITY.indexOf(a.id) - PRIORITY.indexOf(b.id));
    if (!open.length || !E.buyLegacy(s, open[0].id)) return;
  }
}

/** Once a day, the pet that helps most right now: the crab for the road, or the one that gives the most dew. */
function pickPet(s, ms) {
  if (E.petWait(s, ms) > 0) return; let best = null;
  for (const x of PETS) if (E.petOpen(s, x)) { const d = E.derive({ ...s, pet: x.id }), v = d.baseDps * d.speed ** 6; if (!best || v > best.v) best = { v, id: x.id }; } // a little pace is worth a lot of dew
  if (best) E.choosePet(s, best.id, ms);
}

export function play(profile, { pets = true, maxDays = 30, log = () => {}, stopAtSea = true, seed = 7 } = {}) {
  const p = PROFILES[profile], r = rnd(seed), s = E.newGame(0);
  const start = 20 * H, out = { hatches: [], regions: {}, end: null, firsts: {} };
  let now = 0;
  const on = (k, v) => {
    if (k === 'region' && out.regions[v] == null) { out.regions[v] = now / H; log(`${(now / H).toFixed(2)}h  region ${v} ${REGIONS[v].n[1]} (gen ${s.gen})`); }
    if (k === 'sea' && out.end == null) out.end = now / H;
  };
  const clock = () => { s.phase = E.phaseAt((start + now) / H % 24); }; // her days and nights follow the simulated clock
  const session = mins => {
    const end = now + mins * 60; let spirit = 60;
    while (now < end) {
      const d = E.derive(s);
      if (d.dps < 200) for (let k = 0; k < p.tapRate * 5; k++) E.tap(s);
      clock(); E.advance(s, 5, on); now += 5; spirit -= 5;
      if (spirit <= 0) { spirit = (B.spiritMin + r() * (B.spiritMax - B.spiritMin)) / E.derive(s).mult.spirit; if (r() < p.catch) E.catchSpirit(s, r()); }
      spend(s); if (pets) pickPet(s, now * 1000);
      PRODUCERS.forEach((_, i) => { if (s.own[i] && out.firsts[i] == null) out.firsts[i] = now / H; });
      const g = E.memoriesFor(s), d2 = E.derive(s);
      const toSea = (B.seaDistance - s.dist) / d2.speed;
      const wait = s.sea ? false : toSea < 20 * H || (s.time < 2 * H && s.gen > 1);
      if (g >= 5 && !wait && g >= s.memTotal * p.ratio) {
        out.hatches.push({ t: now / H, dist: s.dist, g, life: s.time / H });
        log(`${(now / H).toFixed(2)}h  HATCH gen ${s.gen} dist ${s.dist.toFixed(0)} +${g} mem (tot ${s.memTotal + g}) life ${(s.time / H).toFixed(1)}h dps ${d2.dps.toExponential(1)} vig ${s.vigour} songs ${Object.values(s.songs)}`);
        E.hatch(s); spendMemories(s);
      }
      if (s.sea && stopAtSea) return;
    }
  };
  session(p.first);
  while (now < maxDays * 24 * H && !(s.sea && stopAtSea)) {
    const hour = (start + now) / H % 24;
    const next = p.visits.find(v => v[0] > hour + 0.01) ?? [p.visits[0][0] + 24, p.visits[0][1]];
    const gap = (next[0] - hour) * H;
    s.last = now * 1000;
    const cap = E.derive(s).offlineCap; const wake = now + gap;
    for (let left = Math.min(gap, cap); left > 0; left -= 300) { clock(); E.advance(s, Math.min(left, 300), on, 10); now += 300; }
    now = wake; session(next[1]);
    const d = E.derive(s);
    log(`   ${(now / H).toFixed(1)}h dist ${s.dist.toFixed(0)} spd ${(d.speed * H).toFixed(0)}/h dps ${d.dps.toExponential(1)} own ${s.own} vig ${s.vigour} mem ${s.memTotal}`);
  }
  out.state = s;
  return out;
}

if (process.argv[1]?.endsWith('sim.mjs')) {
  const args = process.argv.slice(2), verbose = args.includes('--verbose'), pets = !args.includes('--no-pets');
  for (const name of args.filter(a => PROFILES[a]).length ? args.filter(a => PROFILES[a]) : Object.keys(PROFILES)) {
    console.log(`== ${name}`);
    const o = play(name, { pets, log: verbose ? console.log : () => {} });
    console.log('  first region at', o.regions[1]?.toFixed(2), 'h; first egg at', o.hatches[0]?.t.toFixed(1), 'h; eggs', o.hatches.length);
    console.log('  sea reached:', o.end ? (o.end / 24).toFixed(1) + ' days' : 'no, dist ' + o.state.dist.toFixed(0));
  }
}
