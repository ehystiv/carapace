// Optional online save: Google sign-in (Firebase Auth) and one Firestore document per player.
// The game never waits for it. localStorage stays the first copy; this one follows.
import config from './cloud-config.js';
const META = 'carapace.cloud', EVERY = 300, RETRY = 60, CLEAN = 30000, STEP = 600000, BUSY = 720000;
const rand = () => Math.random().toString(36).slice(2, 12);

/**
 * What to do with the online copy.
 * `seen` in the document maps each device to its last save that went into it. So if our last save is in there
 * and nothing changed here since, the online copy continues ours and can replace it.
 * `guest` marks a device that took the online game and only watched it go on: it has nothing of its own to lose.
 * 'fork' means that both games went on: the online one wins and ours becomes a spare copy.
 */
export function decide({ remote, meta, uid, last, blank }) {
  const mine = meta.uid === uid;
  if (!remote) return mine && meta.rev ? 'gone' : 'push';
  if (mine && remote.by && (remote.by === meta.rev || remote.by === meta.pending)) return 'push';
  if (blank) return 'pull';
  const seen = mine && remote.seen[meta.dev];
  if (seen && ((seen === meta.rev && last === meta.last) || (seen === meta.pending && last === meta.pendingLast))) return 'pull';
  if (mine && meta.guest && last === meta.last) return 'pull';
  return 'fork';
}
export const pack = d => ({ fields: { save: { stringValue: d.save }, by: { stringValue: d.by }, seen: { stringValue: JSON.stringify(d.seen) } } });
export function unpack(doc) {
  const f = doc.fields ?? {}, d = { save: f.save?.stringValue ?? '', by: f.by?.stringValue ?? '', seen: {}, version: doc.updateTime };
  try { const m = JSON.parse(f.seen?.stringValue ?? '{}'); if (m && typeof m === 'object') d.seen = m; } catch { /* keep it empty */ }
  return d;
}
/** Remember this device's save, and at most 20 devices. */
export function mark(seen, dev, rev) { const rest = Object.entries(seen).filter(([k]) => k !== dev).slice(-19); return Object.fromEntries([...rest, [dev, rev]]); }

export class Cloud {
  /** game: { save() -> text, last() -> ms, blank(), pull(text, fork, still) -> false if it could not be done safely, check(text), gone(), changed() } */
  constructor(game) {
    this.game = game; this.on = !!config; this.user = null; this.status = 'off'; this.busy = false; this.clock = 0; this.wait = EVERY; this.savedAt = 0; this.version = null; this.seen = {}; this.linked = false; this.touched = false; this.stepAt = 0;
    try { this.meta = JSON.parse(localStorage.getItem(META) || '{}') ?? {}; } catch { this.meta = {}; }
    this.meta.dev ??= rand();
  }
  keep(o) { this.meta = { ...this.meta, ...o }; try { localStorage.setItem(META, JSON.stringify(this.meta)); } catch { /* storage blocked */ } }
  /** Unlink this device. Unless `all`, remember what it had in common with the account, for the next sign-in. */
  forget(all = false) { const { dev, was, ...m } = this.meta, old = m.uid ? m : was; this.meta = { dev, ...(!all && old && { was: old }) }; this.keep({}); this.linked = false; this.version = null; this.seen = {}; }
  say(x) { this.status = x; this.game.changed(); }

  /** The account the game on this device belongs to, if any. */
  get owner() { return this.meta.uid ?? this.meta.was?.uid ?? null; }
  /** The player did something: from now on this device has progress of its own. */
  touch() { this.touched = true; }
  /** We only watch a game that another device is probably playing right now: do not write over it. */
  quiet() { return !!this.meta.guest && !this.touched && Date.now() - Date.parse(this.version) < BUSY; }

  /** Call once, with the time stamp of the save found on this device. Nothing is loaded unless someone signed in before. */
  start(last) { this.resume(last); if (this.on && this.meta.uid) { this.say('wait'); this.load().catch(() => this.say('error')); } else if (this.on && this.meta.was) this.load().catch(() => {}); } // ready for a sign-in with one touch
  /** This device has just woken up holding the save of time `last`. */
  resume(last) { this.woke = { last, at: Date.now() }; }

  load() {
    this.ready ??= (async () => {
      const [{ initializeApp }, A] = await Promise.all([import('../vendor/firebase/firebase-app.js'), import('../vendor/firebase/firebase-auth.js')]);
      this.A = A; this.auth = A.initializeAuth(initializeApp(config), { persistence: [A.indexedDBLocalPersistence, A.browserLocalPersistence], popupRedirectResolver: A.browserPopupRedirectResolver });
      if (config.emulator) A.connectAuthEmulator(this.auth, config.emulator.auth, { disableWarnings: true });
      await this.auth.authStateReady();
      A.onAuthStateChanged(this.auth, u => { const was = this.user?.uid; this.user = u; if (u && u.uid !== was) this.sync(); else if (!u) { const lost = !!this.meta.uid; if (lost) this.forget(); this.linked = false; this.say('off'); if (lost) this.game.gone(); } });
    })().catch(e => { this.ready = null; throw e; });
    return this.ready;
  }
  provider() { const p = new this.A.GoogleAuthProvider(); if (!this.meta.was) p.setCustomParameters({ prompt: 'select_account' }); return p; }
  async signIn() { // `load` must have finished, or browsers block the window
    const e = config.emulator; if (e) return this.A.signInWithCredential(this.auth, this.A.GoogleAuthProvider.credential(e.token));
    return this.A.signInWithPopup(this.auth, this.provider());
  }
  async signOut() { await this.push(true); this.forget(); await this.A.signOut(this.auth); this.say('off'); }
  /** Delete the online save and the account. The save on this device stays. */
  async erase() {
    const u = this.user; if (!u) return;
    if (!config.emulator && Date.now() - Date.parse(u.metadata.lastSignInTime) > 240000) await this.A.reauthenticateWithPopup(u, this.provider());
    await this.game.leaving?.();
    this.linked = false; const r = await this.call('DELETE'); if (!r.ok && r.status !== 404) { this.linked = true; throw new Error('delete ' + r.status); }
    this.forget(true); await this.A.deleteUser(u); this.say('off');
  }

  fresh() { return this.pass?.uid === this.user.uid && Date.now() - this.pass.at < 600000; }
  async token() { const u = this.user; if (!this.fresh()) this.pass = { uid: u.uid, at: Date.now(), token: await u.getIdToken() }; return this.pass.token; }

  /** GET, DELETE, or a write that only succeeds if nobody else wrote since `version`. */
  async call(method, data) {
    // While the page closes nothing can be awaited before the request leaves, so a recent token is reused.
    const uid = this.user.uid, token = this.fresh() ? this.pass.token : await this.token(), docs = `projects/${config.projectId}/databases/(default)/documents`, path = `${docs}/saves/${uid}`;
    const text = data && JSON.stringify({ writes: [{ update: { name: path, ...pack(data) }, currentDocument: this.version ? { updateTime: this.version } : { exists: false } }] });
    return fetch(`${config.emulator?.firestore ?? 'https://firestore.googleapis.com'}/v1/${data ? docs + ':commit' : path}`, {
      method, body: text, cache: 'no-store', keepalive: !!text && text.length < 50000, headers: { authorization: 'Bearer ' + token, ...(text && { 'content-type': 'application/json' }) } });
  }

  /** Compare the two copies, then send or take. `force`: send even if we are only watching. */
  async sync(force = false) {
    if (!this.user || this.busy) return; this.busy = true; let next = '';
    try {
      const uid = this.user.uid, r = await this.call('GET'); if (!r.ok && r.status !== 404) throw new Error('get ' + r.status);
      const remote = r.ok ? unpack(await r.json()) : null; if (this.user?.uid !== uid) return;
      const woke = this.woke && Date.now() - this.woke.at < CLEAN ? this.woke.last : NaN;
      // Back in the same account: go on from what we had in common, unless the online data was deleted meanwhile.
      const back = this.meta.uid !== uid && this.meta.was?.uid === uid && remote ? this.meta.was : null;
      let what = decide({ remote, meta: { ...this.meta, ...back }, uid, last: woke, blank: this.game.blank() });
      if (what === 'fork' && this.meta.uid === uid && !this.touched && Date.now() - this.stepAt < STEP) what = 'pull'; // open in view, but nobody played here
      if (what === 'gone') { this.forget(true); await this.A.signOut(this.auth); this.game.gone(); return; }
      if (what !== 'push' && !this.game.check(remote.save)) { this.linked = false; this.say('newer'); return; }
      this.version = remote?.version ?? null; this.seen = remote?.seen ?? {}; this.linked = true;
      const link = o => { if (this.meta.uid !== uid) this.meta = { dev: this.meta.dev, ...back }; this.keep({ uid, ...o }); };
      if (what !== 'push') {
        const took = await this.game.pull(remote.save, what === 'fork', () => this.user?.uid === uid); if (this.user?.uid !== uid) return;
        if (!took) { this.linked = false; throw new Error('our game could not be kept'); }
        this.touched = false; link({ rev: remote.by, last: this.game.last(), pending: null, guest: true }); this.done(Date.parse(remote.version));
      } else { link(); if (!force && this.quiet()) this.done(Date.parse(remote.version)); else next = 'push'; }
    } catch (e) { this.fail(e); } finally { this.busy = false; }
    if (next) await this.push(true);
  }
  done(at) { this.savedAt = at; this.stepAt = Date.now(); this.clock = 0; this.wait = EVERY; this.say('ok'); }
  fail(e) { console.warn('online save:', e.message); this.clock = 0; this.wait = RETRY; this.say('error'); }

  async push(force = false) {
    if (!this.user || this.busy) return; if (!this.linked || (!force && this.quiet())) return this.sync(force);
    this.busy = true; let again = false; const mine = this.touched, back = () => { this.touched ||= mine; }; this.touched = false;
    try {
      const rev = rand(), save = this.game.save(), last = this.game.last(), seen = mark(this.seen, this.meta.dev, rev);
      this.keep({ pending: rev, pendingLast: last });
      const r = await this.call('POST', { save, by: rev, seen });
      if (r.ok) { this.version = (await r.json()).writeResults[0].updateTime; this.seen = seen; this.keep({ rev, last: this.meta.pendingLast, pending: null, guest: false }); this.done(Date.now()); }
      else if ([400, 404, 409, 412].includes(r.status)) { back(); this.linked = false; again = !this.retried; this.retried = true; if (!again) throw new Error('write ' + r.status); } // someone else wrote first
      else throw new Error('write ' + r.status);
    } catch (e) { back(); this.fail(e); } finally { this.busy = false; }
    if (again) await this.sync(); this.retried = false;
    if (this.more) { this.more = false; if (this.linked && this.touched) await this.push(); }
  }
  tick(dt) { if (this.user && !this.busy && (this.clock += dt) > this.wait) { this.clock = 0; this.push(); } }
  /** The page is going away: send what we have. If nobody played since the last exchange, a note that we are still in step is enough. */
  hide() {
    if (!this.linked || !this.user) return; const since = Date.now() - this.stepAt, last = this.game.last();
    if (!this.touched && since < STEP && (this.busy || since < 3000 || this.quiet())) this.keep(this.meta.pending ? { pendingLast: last } : { last });
    else if (this.busy) this.more = true; else this.push();
  }
  show(last) { this.resume(last); if (this.user) this.sync(); }
}
