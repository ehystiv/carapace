// SPOILERS. The online side of what all players do together (see deep.js for the rules of it).
// Two kinds of documents (firestore.rules): `world/total` holds the sum, `shares/{uid}` what one player gave.
// Both change in the same commit, so the sum cannot move without a share.
import { WORLD, dropsDay, turned } from './deep.js';
import { Band, dayOf, fromDoc } from './friends.js';
const EVERY = 1800, RETRY = 120;

export class Commons {
  /** Talks through `band` (friends.js), which knows the address, the token and the time of the server.
   *  game: { state(), heard(change) -> changes the game and tells the player, changed() } */
  constructor(band, game) { this.band = band; this.game = game; this.reset(); }
  /** status: wait, ok, closed (the rules do not know it yet), error */
  reset() { this.status = 'wait'; this.share = null; this.clock = Infinity; this.turn = (this.turn ?? 0) + 1; }
  get cloud() { return this.band.cloud; }
  get on() { return turned(this.game.state()) && !!this.cloud.user && this.cloud.linked; }
  /** Drops that can still go today. */
  room(s = this.game.state()) { const x = this.share, used = x && x.day >= this.band.today() ? x.d : 0; return Math.max(0, Math.min(WORLD.most, dropsDay(s)) - used); }
  /** Drops that would go now. */
  ready(s = this.game.state()) { return this.status === 'ok' && this.on ? Math.min(Math.floor(s.world.pool + 1e-9), this.room(s)) : 0; }

  tick(dt) { if (this.on && !this.busy && (this.clock += dt) > EVERY) this.refresh(); }
  wake() { this.clock = Math.max(this.clock, EVERY - 5); }
  say(x) { this.status = x; this.game.changed(); }
  async one(path) { const r = await this.band.call(path); return r.status === 404 ? null : fromDoc(await Band.need(r, path).json()); }
  async refresh() {
    if (!this.on || this.busy) return; this.busy = true; this.clock = 0; const turn = this.turn;
    try {
      const [sum, mine] = await Promise.all([this.one('/world/total'), this.one('/shares/' + this.band.me)]); if (turn !== this.turn) return;
      this.take(mine, sum?.n ?? 0); this.say('ok');
    } catch (e) { if (turn !== this.turn) return; if (e.status !== 403) console.warn('commons:', e.message); this.clock = EVERY - RETRY; this.say(e.status === 403 ? 'closed' : 'error'); } finally { this.busy = false; }
  }
  /** What the server says counts, but a total never goes back. */
  take(mine, total, gave = 0) {
    this.share = mine ?? { n: 0, day: 0, d: 0 };
    this.game.heard(s => { const w = s.world; w.pool = Math.max(0, w.pool - gave); w.given = Math.max(w.given, this.share.n); w.total = Math.max(w.total, total); });
  }
  /** Pour what is ready. Returns the number of drops, 0 when it did not work. */
  async pour() {
    const x = this.ready(); if (!x || this.busy) return 0; this.busy = true; this.game.changed(); const turn = this.turn, old = this.share, day = this.band.today(), now = { n: old.n + x, day, d: (old.day === day ? old.d : 0) + x };
    try {
      const sum = { transform: { document: `${this.band.docs}/world/total`, fieldTransforms: [{ fieldPath: 'n', increment: { integerValue: String(x) } }] } };
      const r = await this.band.commit(this.band.set('shares/' + this.band.me, now, { when: old.version ? { updateTime: old.version } : { exists: false } }), sum); if (turn !== this.turn) return 0;
      if (!r.ok) throw Object.assign(new Error('pour ' + r.status), { status: r.status });
      const l = (await r.json()).writeResults; if (turn !== this.turn) return 0;
      this.take({ ...now, version: l[0].updateTime }, +l[1].transformResults[0].integerValue, x); this.clock = 0; return x;
    } catch (e) { if (turn !== this.turn) return 0; console.warn('commons:', e.message); this.status = 'error'; this.clock = EVERY - 2; return 0; } // look again: another device may have poured
    finally { this.busy = false; this.game.changed(); }
  }
  /** Delete our share. The rules keep one that was used today, or the limit of the day would mean nothing. */
  async close() { if (this.cloud.user) await this.band.commit(this.band.drop('shares/' + this.band.me)).catch(() => {}); }
}
