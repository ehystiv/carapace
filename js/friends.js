// The caravan: friends who walk together, and the gifts they send. Needs the Google sign-in of cloud.js.
// Online there are three kinds of documents (see firestore.rules):
//   cards/{uid}            nickname, distance, generation, invitation code and list of friends. Only those friends can read it.
//   codes/{code}           whose invitation it is.
//   inbox/{uid}/items/...  requests, gifts and thanks waiting for a player.
import config from './cloud-config.js';
export const DAY = 864e5, ACTIVE = 3 * DAY, MOST = 10, KINDS = ['rain', 'wind', 'story'];
const EVERY = 600, RETRY = 90, KEEP = 14 * DAY, ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/** A nickname: no control or direction characters, one line, 16 characters. */
export const cleanName = x => [...String(x ?? '').normalize('NFC').replace(/[\p{C}\p{Zl}\p{Zp}]/gu, '').replace(/\s+/g, ' ').trim()].slice(0, 16).join('').trim();
export const cleanCode = x => { const m = String(x ?? '').trim().match(/(?:[?&#]c=)?([A-Za-z2-9]{10})$/); return m ? m[1].toUpperCase() : ''; };
export const newCode = () => [...crypto.getRandomValues(new Uint8Array(10))].map(n => ABC[n % ABC.length]).join('');
export const dayOf = ms => Math.floor(ms / DAY);
/** Friends who opened the game in the last three days. */
export const activeCount = (list, now) => list.filter(f => f.at && now - f.at < ACTIVE).length;

const enc = v => (typeof v === 'number' ? { integerValue: String(Math.floor(v)) } : Array.isArray(v) ? { arrayValue: { values: v.map(enc) } } : { stringValue: v });
const dec = v => (v.integerValue != null ? +v.integerValue : v.doubleValue != null ? v.doubleValue : v.arrayValue ? (v.arrayValue.values ?? []).map(dec) : v.stringValue ?? '');
export const toFields = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, enc(v)]));
export const fromDoc = d => ({ ...Object.fromEntries(Object.entries(d.fields ?? {}).map(([k, v]) => [k, dec(v)])), id: d.name.split('/').pop(), version: d.updateTime, at: Date.parse(d.updateTime), born: Date.parse(d.createTime) });

export class Band {
  /** game: { band() -> save part, place() -> { dist, gen }, count(n), thanks(names), news(gifts, requests), changed() } */
  constructor(cloud, game) { this.cloud = cloud; this.game = game; this.reset(); }
  reset() { this.status = 'wait'; this.card = null; this.friends = []; this.gifts = []; this.asks = []; this.clock = Infinity; this.skew = 0; this.turn = (this.turn ?? 0) + 1; }
  get me() { return this.cloud.user?.uid; }
  now() { return Date.now() + this.skew; }
  today() { return dayOf(this.now()); }

  // ---- talking to the database ----
  async call(path, body) {
    const root = config.emulator?.firestore ?? 'https://firestore.googleapis.com', token = await this.cloud.token();
    return fetch(`${root}/v1/${this.docs}${path}`, { method: body ? 'POST' : 'GET', body: body && JSON.stringify(body), cache: 'no-store', headers: { authorization: 'Bearer ' + token, ...(body && { 'content-type': 'application/json' }) } });
  }
  get docs() { return `projects/${config.projectId}/databases/(default)/documents`; }
  async commit(...writes) { const r = await this.call(':commit', { writes }); if (r.ok) { const t = Date.parse((await r.json()).commitTime); if (t) this.skew = t - Date.now(); } return r; }
  set(path, data, { mask, when } = {}) { return { update: { name: `${this.docs}/${path}`, fields: toFields(data) }, ...(mask && { updateMask: { fieldPaths: mask } }), ...(when && { currentDocument: when }) }; }
  drop(path, when) { return { delete: `${this.docs}/${path}`, ...(when && { currentDocument: when }) }; }
  static need(r, what) { if (!r.ok) throw Object.assign(new Error(`${what} ${r.status}`), { status: r.status }); return r; }

  // ---- reading ----
  tick(dt) { if (this.cloud.user && this.cloud.linked && !this.running && (this.clock += dt) > EVERY) this.refresh(); }
  wake() { this.clock = Infinity; }
  refresh() { return this.running ??= this.read().finally(() => { this.running = null; this.game.changed(); }); }
  async read() {
    const turn = this.turn, me = this.me, gone = () => turn !== this.turn || me !== this.me; if (!me) return; this.clock = 0;
    try {
      const r = await this.call('/cards/' + me); if (gone()) return;
      if (r.status === 404) { this.card = null; this.friends = []; this.gifts = []; this.asks = []; this.status = 'none'; this.game.count(0); return; }
      if (r.status === 403) { this.status = 'closed'; return; } // the rules of the caravan are not published yet
      const card = this.card = fromDoc(await Band.need(r, 'card').json()), at = this.game.place();
      const stale = Math.abs(Date.now() - card.at) > 12e5 || card.dist !== at.dist && Date.now() - card.at > 3e5;
      const [list, box] = await Promise.all([Promise.all(card.friends.map(id => this.friend(id))), this.call(`/inbox/${me}/items?pageSize=100`).then(x => Band.need(x, 'inbox').json()), stale && this.commit(this.set('cards/' + me, at, { mask: ['dist', 'gen'], when: { exists: true } }))]);
      if (gone()) return;
      this.friends = list; await this.sort((box.documents ?? []).map(fromDoc)); if (gone()) return;
      this.status = 'ok'; this.game.count(activeCount(list, this.now()));
    } catch (e) { console.warn('caravan:', e.message); this.clock = EVERY - RETRY; if (!gone() && this.status !== 'ok') this.status = 'error'; }
  }
  /** A friend who has not accepted yet cannot be read. */
  async friend(id) {
    const r = await this.call('/cards/' + id); if (r.status === 403 || r.status === 404) return { id, waiting: true };
    const c = fromDoc(await Band.need(r, 'friend').json()); return { id, name: cleanName(c.name) || '?', dist: c.dist, gen: c.gen, at: c.at };
  }
  /** What arrived: thanks are used at once, old or repeated things are thrown away, the rest waits for the player. */
  async sort(items) {
    const mine = new Set(this.card.friends), band = this.game.band(), gifts = [], asks = [], thanks = [], bin = [];
    for (const x of items) {
      x.name = cleanName(x.name) || '?'; const day = +x.id.split('_').pop();
      if (this.now() - x.born > KEEP) bin.push(x);
      else if (x.kind === 'hello') (mine.has(x.from) || band.no.includes(x.from) ? bin : asks).push(x);
      else if (!mine.has(x.from)) bin.push(x);
      else if (x.kind === 'thanks') thanks.push(x);
      else if (!KINDS.includes(x.kind) || !(day > (band.got[x.from] ?? 0))) bin.push(x);
      else gifts.push({ ...x, day });
    }
    if (bin.length) await this.commit(...bin.map(x => this.drop(`inbox/${this.me}/items/${x.id}`)));
    const used = []; for (const x of thanks) if ((await this.commit(this.drop(`inbox/${this.me}/items/${x.id}`, { exists: true }))).ok) used.push(x.name); // only one device gets them
    if (used.length) this.game.thanks(used);
    const old = new Set([...this.gifts, ...this.asks].map(x => x.id)), fresh = l => l.filter(x => !old.has(x.id));
    this.gifts = gifts.sort((a, b) => a.day - b.day); this.asks = asks; this.game.news(fresh(gifts), fresh(asks));
  }

  // ---- doing: each throws when it fails ----
  /** Start a caravan, or change the nickname. */
  async open(name) {
    name = cleanName(name); if (!name) throw new Error('name');
    if (this.card) Band.need(await this.commit(this.set('cards/' + this.me, { name }, { mask: ['name'], when: { exists: true } }), this.set('codes/' + this.card.code, { uid: this.me, name })), 'rename');
    else { const code = newCode(); Band.need(await this.commit(this.set('cards/' + this.me, { name, code, friends: [], ...this.game.place() }, { when: { exists: false } }), this.set('codes/' + code, { uid: this.me, name }, { when: { exists: false } })), 'open'); }
    await this.again();
  }
  async again() { await this.running; await this.refresh(); }
  /** Whose code is this? { uid, name }, or null. */
  async whose(code) { const r = await this.call('/codes/' + code); if (r.status === 404) return null; const d = fromDoc(await Band.need(r, 'code').json()); return { uid: d.uid, name: cleanName(d.name) || '?' }; }
  /** Change the list of friends. If another device changed it meanwhile, read again and repeat once. */
  async list(change, ...more) {
    for (let k = 0; ; k++) {
      const friends = change(this.card.friends); if (friends.length > MOST) throw new Error('full');
      const r = await this.commit(this.set('cards/' + this.me, { friends }, { mask: ['friends'], when: { updateTime: this.card.version } }), ...more);
      if (r.ok) break; if (k || ![400, 409, 412].includes(r.status)) Band.need(r, 'list');
      this.card = fromDoc(await Band.need(await this.call('/cards/' + this.me), 'card').json());
    }
    await this.again();
  }
  /** Ask to join someone's caravan. */
  join(uid) { const band = this.game.band(); band.no = band.no.filter(x => x !== uid); return this.list(l => [...new Set([...l, uid])], this.set(`inbox/${uid}/items/hello_${this.me}`, { from: this.me, name: this.card.name, kind: 'hello' })); }
  accept(ask) { return this.list(l => [...new Set([...l, ask.from])], this.drop(`inbox/${this.me}/items/${ask.id}`)); }
  async refuse(ask) { const band = this.game.band(); band.no = [...band.no.filter(x => x !== ask.from), ask.from].slice(-30); Band.need(await this.commit(this.drop(`inbox/${this.me}/items/${ask.id}`)), 'refuse'); await this.again(); }
  async remove(uid) { await this.list(l => l.filter(x => x !== uid)); this.commit(this.drop(`inbox/${uid}/items/hello_${this.me}`)).catch(() => {}); }

  canSend(f) { return !f.waiting && this.game.band().sent[f.id] !== this.today(); }
  async send(f, kind) {
    const day = this.today(); Band.need(await this.commit(this.set(`inbox/${f.id}/items/gift_${this.me}_${day}`, { from: this.me, name: this.card.name, kind })), 'gift');
    this.game.band().sent[f.id] = day;
  }
  /** Open a gift: true when it is ours to use. The sender gets a thank you. */
  async take(gift) {
    const mine = this.drop(`inbox/${this.me}/items/${gift.id}`, { exists: true }), thanks = this.set(`inbox/${gift.from}/items/thanks_${this.me}_${this.today()}`, { from: this.me, name: this.card.name, kind: 'thanks' });
    let r = await this.commit(mine, thanks); if (r.status === 403) r = await this.commit(mine); // they left the caravan
    if (!r.ok && ![400, 404, 409, 412].includes(r.status)) Band.need(r, 'take');
    this.gifts = this.gifts.filter(x => x !== gift); if (r.ok) this.game.band().got[gift.from] = gift.day; return r.ok;
  }
  /** Delete everything the caravan keeps online about this player. */
  async close() {
    const me = this.me, r = await this.call('/cards/' + me); if (r.status === 404 || r.status === 403) return;
    const card = fromDoc(await Band.need(r, 'card').json()), box = await Band.need(await this.call(`/inbox/${me}/items?pageSize=300`), 'inbox').json(), day = this.today();
    // what still waits in the inbox of friends, one by one because most of it is not there
    await Promise.all(card.friends.flatMap(id => [`hello_${me}`, ...Array.from({ length: 15 }, (_, k) => [`gift_${me}_${day - k}`, `thanks_${me}_${day - k}`]).flat()].map(x => this.commit(this.drop(`inbox/${id}/items/${x}`)).catch(() => {}))));
    Band.need(await this.commit(...(box.documents ?? []).map(d => ({ delete: d.name })), this.drop('codes/' + card.code), this.drop('cards/' + me)), 'close');
    this.reset(); this.status = 'none'; this.game.count(0); this.game.changed();
  }
}
