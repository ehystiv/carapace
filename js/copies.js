// Spare copies: a game that had to give way to another one is never thrown away.
// Kept in this browser first, then online (copies/{uid}), so they also survive a cleared browser.
import config from './cloud-config.js';
const KEY = 'carapace.copies', BEFORE = 'carapace.before', RETRY = 60;
export const MOST = 5;
const newest = list => [...list].sort((a, b) => b.at - a.at).slice(0, MOST);
const valid = x => x && typeof x.id === 'string' && Number.isFinite(x.at) && typeof x.save === 'string';
/** The online list after our changes: theirs, without what we took back, with what is still only here. */
export const merge = (online, mine, drop) => newest([...online.filter(x => !drop.includes(x.id) && !mine.some(m => m.id === x.id)), ...mine]);

export class Copies {
  constructor(cloud, changed = () => {}) {
    this.cloud = cloud; this.changed = changed; this.online = []; this.closed = false; this.clock = 0; this.list = []; this.drop = [];
    try { const d = JSON.parse(localStorage.getItem(KEY) || '{}'); this.list = (d.list ?? []).filter(valid); this.drop = (d.drop ?? []).filter(x => typeof x === 'string'); } catch { /* start empty */ }
    // Earlier versions kept a single copy, with no way to get it back. Its owner is unknown, so it stays in this browser.
    try { const old = localStorage.getItem(BEFORE); if (old && this.add(old, '?', JSON.parse(old).last)) localStorage.removeItem(BEFORE); } catch { /* not readable: leave it */ }
  }
  store() { try { localStorage.setItem(KEY, JSON.stringify({ list: this.list, drop: this.drop })); return true; } catch { return false; } }
  /** `owner`: the account this game belongs to. Only that account receives it. Returns whether this browser stored it. */
  add(save, owner, at = Date.now()) { this.list = newest([...this.list, { id: Math.random().toString(36).slice(2, 12), at: Number.isFinite(at) ? at : Date.now(), uid: owner, up: false, save }]); this.changed(); return this.store(); }
  remove(id) { this.list = this.list.filter(x => x.id !== id); if (this.online.some(x => x.id === id)) { this.online = this.online.filter(x => x.id !== id); this.drop.push(id); } this.store(); this.changed(); }
  all() { const here = new Set(this.list.map(x => x.id)), up = new Set(this.online.map(x => x.id)); return [...this.list, ...this.online.filter(x => !here.has(x.id))].map(x => ({ ...x, up: x.up || up.has(x.id) })).sort((a, b) => b.at - a.at); }
  waiting() { const me = this.cloud.user?.uid; return !!me && !this.closed && (this.drop.length > 0 || this.list.some(x => !x.up && x.uid === me)); }
  tick(dt) { if ((this.clock += dt) > RETRY) { this.clock = 0; if (this.waiting()) this.sync(); } }
  reset() { this.online = []; this.closed = false; this.changed(); }

  async call(method, body) {
    const token = await this.cloud.token(), docs = `projects/${config.projectId}/databases/(default)/documents`, path = `${docs}/copies/${this.cloud.user.uid}`;
    return { path, r: await fetch(`${config.emulator?.firestore ?? 'https://firestore.googleapis.com'}/v1/${body ? docs + ':commit' : path}`, { method, cache: 'no-store', body: body && JSON.stringify(body(path)), headers: { authorization: 'Bearer ' + token, ...(body && { 'content-type': 'application/json' }) } }) };
  }
  /** Read the online copies and send ours. Resolves to true when nothing of ours is missing online. */
  sync() { return this.running ??= this.exchange().catch(e => { console.warn('copies:', e.message); return false; }).finally(() => { this.running = null; this.changed(); }); }
  async exchange() {
    const me = this.cloud.user?.uid; if (!me || this.closed) return false;
    for (let i = 0; i < 3; i++) {
      const { r } = await this.call('GET'); if (this.cloud.user?.uid !== me) return false;
      if (r.status === 403) { this.closed = true; return false; } // the rules for the copies are not published yet
      if (!r.ok && r.status !== 404) throw new Error('get ' + r.status);
      const doc = r.ok ? await r.json() : null; let theirs = []; try { theirs = JSON.parse(doc?.fields?.list?.stringValue ?? '[]').filter(valid); } catch { /* start again */ }
      const mine = this.list.filter(x => !x.up && x.uid === me), drop = [...this.drop], next = merge(theirs, mine.map(({ id, at, save }) => ({ id, at, save })), drop);
      if (mine.length || theirs.some(x => drop.includes(x.id))) {
        if (this.cloud.user?.uid !== me) return false;
        const w = (await this.call('POST', name => ({ writes: [{ update: { name, fields: { list: { stringValue: JSON.stringify(next) } } }, currentDocument: doc ? { updateTime: doc.updateTime } : { exists: false } }] }))).r;
        if ([400, 404, 409, 412].includes(w.status)) continue; // another device wrote first
        if (w.status === 403) { this.closed = true; return false; }
        if (!w.ok) throw new Error('write ' + w.status);
      }
      if (this.cloud.user?.uid !== me) return false;
      const sent = new Set(mine.map(x => x.id)); this.online = next; this.list = this.list.map(x => (sent.has(x.id) ? { ...x, up: true } : x)); this.drop = this.drop.filter(x => !drop.includes(x)); this.store();
      return true;
    }
    return false;
  }
  /** Part of deleting the online data. The copies in this browser stay. */
  async erase() { const { r } = await this.call('DELETE'); if (!r.ok && ![403, 404].includes(r.status)) throw new Error('delete copies ' + r.status); this.online = []; this.drop = []; this.list = this.list.map(x => ({ ...x, up: false, uid: '?' })); this.store(); }
}
