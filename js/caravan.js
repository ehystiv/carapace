// The caravan window: friends, requests and gifts. The data comes from friends.js.
import { BALANCE as B, REGIONS, DECOR } from './data.js';
import { regionAt, snowing, stagesAt, LAST_REGION, bandDew, canLend, lend, tripPrize, birthHue } from './engine.js';
import { turning } from './deep.js';
import { t, deep, sub, fmt, dur, getLang } from './text.js';
import { $, el } from './ui.js';
import { placed, MOST, KINDS, cleanName, cleanCode, activeCount, trip, PHRASES, DAY } from './friends.js';
const PAL = '<svg viewBox="0 0 34 24"><path d="M5 16a10 9 0 0 1 20 0z"/><path d="M4 16h22l-1.500 2.500h-19z" fill="#6b5a4c"/><path d="M7 18h4v4.500H7zM19 18h4v4.500h-4zM24 15c1-5 7-5.500 7.500-2.500.300 2.500-3 3.500-6 4.500z" fill="#c9b98a"/></svg>';
/** The shell of a friend, as [hue, saturation, light]. */
export const shellOf = f => DECOR[0].items[f.shell]?.c ?? [birthHue(f.gen)];
/** The colour of a friend: her shell, a little brighter to stand out. Until her game sends it, a colour made from the id. */
export function tint(f) {
  if (f.shell == null) return `hsl(${[...f.id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7)}, 55%, 68%)`;
  const [h, s = .3, l = .36] = shellOf(f); return `hsl(${Math.round(h * 360)}, ${Math.round(s * 100 + 15)}%, ${Math.round(Math.min(.86, Math.max(.56, l + .2)) * 100)}%)`;
}
const spot = d => stagesAt(d) / LAST_REGION * 100;

export class Caravan {
  /** app: { cloud, band, ui, signIn(), gift(x) -> text, invite, place(i), calm() } */
  constructor(app) { this.app = app; this.busy = false; this.note = ''; }
  get list() { return placed(this.app.band.friends, this.app.ui.s).filter(f => !f.waiting); }
  get news() { const b = this.app.band; return b.gifts.length + b.asks.length + (this.app.invite ? 1 : 0); }

  get band() { return this.app.ui.s.band; }
  found(f, x) { return this.band.found.includes(f.id + ':' + x.id); }
  /** The friends' tortoises on the road, and the dot on the button. */
  marks() {
    const road = $('.road'); if (!road) return; $('.band')?.classList.toggle('dot', this.news > 0);
    const key = this.list.map(f => [f.id, f.name, f.dist, f.home, tint(f), f.traces.filter(x => !this.found(f, x)).map(x => x.id)]).join() + getLang(); if (road._k === key) return; road._k = key; road.querySelectorAll('.pal, .sign').forEach(x => x.remove());
    for (const f of this.list) { const p = el(`<span class="pal${f.home ? ' home' : ''}" style="left:${spot(f.dist).toFixed(1)}%;color:${tint(f)}">${PAL}</span>`); for (const x of f.traces) if (!this.found(f, x)) road.prepend(el(`<span class="sign" style="left:${spot(x.dist).toFixed(1)}%;color:${tint(f)}"></span>`)); p.title = `${f.name}, ${fmt(f.dist, true)} ${t('leagues')}${f.home ? `, ${deep(['homeward'])}` : ''}`; road.prepend(p); }
  }
  changed() { this.marks(); this.fill(); }

  open() { this.note = ''; this.naming = this.adding = this.laying = false; this.picked = null; this.key = null; const done = this.app.ui.dialog(`${this.app.ui.top(t('band'))}<div id="band"></div><p class="status" role="status"></p>`, 'menu caravan'); if (this.app.cloud.user && !this.app.band.running) this.app.band.refresh(); this.fill(); return done; }
  say(x) { this.note = x; const n = $('dialog.caravan .status'); if (n) n.textContent = x; }
  /** Run an online action once, and say if it failed. */
  async run(f, ok = '') {
    if (this.busy) return; this.busy = true; this.say(''); this.lock();
    try { const m = await f(); this.say(typeof m === 'string' ? m : ok); } catch (e) { console.warn('caravan:', e.message); this.say(e.message === 'full' ? t('bandFull', MOST) : t('bandFail')); }
    this.busy = false; this.key = null; this.changed(); this.app.ui.refresh();
  }
  lock() { document.querySelectorAll('#band button').forEach(b => { b.disabled = this.busy; }); }

  /** Write the window again when something changed, but never under the fingers of someone who is typing. */
  fill() {
    const o = $('#band'); if (!o || this.busy) return; const { cloud, band, invite } = this.app, b = band;
    const s = this.app.ui.s, g = s.band;
    const key = JSON.stringify([!!cloud.user, cloud.linked, b.status, b.card?.name, b.friends, b.gifts, b.asks, b.today(), invite, this.naming, this.adding, this.picked, this.host, getLang(), this.laying, b.old, b.traces, g.guests.map(x => [x.name, Math.ceil(x.t / 60)]), g.lent && Math.ceil(g.lent.t / 60), g.week, Math.floor(g.walk), g.prize, g.laid, canLend(s), snowing(s), s.sea, !!s.turn, s.gen, s.legacy.band]);
    if (key === this.key || (this.key && o.contains(document.activeElement) && document.activeElement.value)) return; this.key = key;
    o.replaceChildren(); let box; const group = title => { box = el(`<section class="group">${title ? `<h3>${title}</h3>` : ''}</section>`); o.append(box); }; group();
    const add = html => { const n = el(html); box.append(n); return n; }, p = (x, c = '') => add(`<p class="${c}">${x}</p>`);
    const button = (box, text, f, c = 'buy') => { const n = el(`<button class="${c}">${text}</button>`); n.onclick = f; box.append(n); return n; };
    if (!cloud.user) {
      p(t(invite ? 'bandCalled' : 'bandWhat', Math.round(bandDew(s) * 100), B.bandMost)); p(t('bandNeed'), 'note');
      if (cloud.status !== 'wait') button(box, t('onIn'), () => this.app.signIn()); return;
    }
    if (b.status === 'closed') return void p(t('bandClosed'));
    if (b.status === 'error') { p(t('bandFail')); button(box, t('bandAgain'), () => this.run(() => b.again())); return; }
    if (b.status === 'wait') return void p(t('bandWait'), 'note');
    if (!b.card || this.naming) {
      if (!b.card) p(t(invite ? 'bandCalled' : 'bandWhat', Math.round(bandDew(s) * 100), B.bandMost));
      const f = add(`<form class="ask"><label>${t('bandName')}<input maxlength="16" autocomplete="off" spellcheck="false" required></label><button class="buy">${t(b.card ? 'bandKeep' : 'bandStart')}</button></form>`), i = f.querySelector('input'); i.value = b.card?.name ?? '';
      p(t('bandSee'), 'note'); f.onsubmit = e => { e.preventDefault(); const n = cleanName(i.value); if (!n) return; i.blur(); this.run(async () => { await b.open(n); this.naming = false; }); }; return;
    }
    if (invite) {
      if (!this.host) { p(t('bandWait'), 'note'); if (!this.asking) { this.asking = true; b.whose(invite).then(h => { this.host = h ?? { none: true }; }, () => { this.say(t('bandFail')); }).finally(() => { this.asking = false; this.fill(); }); } return; }
      const h = this.host, off = () => { this.app.invite = ''; this.host = null; }, why = h.none ? 'bandNone' : h.uid === b.me ? 'bandSelf' : b.card.friends.includes(h.uid) ? 'bandAlready' : '';
      const card = box; card.append(el(`<p>${t(why || 'bandJoin', '<b class="n"></b>')}</p>`)); const n = card.querySelector('.n'); if (n) n.textContent = h.name;
      if (!why) card.append(el(`<p>${t('bandSee')}</p>`)); const a = add('<div class="pair"></div>');
      if (!why) button(a, t('bandJoinDo'), () => this.run(async () => { await b.join(h.uid); off(); }, t('bandAsked', h.name))); button(a, t(why ? 'ok' : 'bandNo'), () => { off(); this.changed(); }, why ? 'buy' : 'buy second'); return;
    }
    const k = Math.min(B.bandMost, activeCount(b.friends, b.now())); add(`<p class="big">${t('bandNow', Math.round(k * bandDew(s) * 100))}</p>`); p(t('bandRule', Math.round(bandDew(s) * 100), B.bandMost), 'note');
    if (g.guests.length) p(t('guestHere', g.guests.map(x => `<b class="n"></b> (${dur(Math.ceil(x.t / 60) * 60)})`).join(', '))).querySelectorAll('.n').forEach((n, i) => { n.textContent = g.guests[i].name; });
    if (g.lent) p(t('guestAway', '<b class="n"></b>', dur(Math.ceil(g.lent.t / 60) * 60))).querySelector('.n').textContent = g.lent.name;
    if (b.old) p(t('bandLater'), 'note');
    if (b.asks.length) group(t('bandAsks'));
    for (const x of b.asks) { const r = this.row(box, x.name, t('bandWants')); button(r, t('bandYes'), () => this.run(() => b.accept(x))); button(r, t('bandNo'), () => this.run(() => b.refuse(x)), 'plain'); }
    if (b.gifts.length) group(t('gifts'));
    for (const x of b.gifts) button(this.row(box, x.name, x.kind === 'helper' ? t('guestD', B.guestTime / 3600) : t('giftFrom', sub('giftK', x.kind === 'rain' && snowing(s) ? 'snow' : x.kind))), t('giftOpen'), () => this.run(async () => (x.kind === 'helper' && !turning(s) && g.guests.length >= B.guestMost ? t('guestFull') : await b.take(x) ? this.app.gift(x) : t('giftGone'))));
    if (!b.old && b.friends.length) {
      const j = trip(g.walk, this.list, g.week, b.now(), B.tripStages), done = g.prize >= g.week; group(t('trip'));
      if (!j.on && !done) p(t('tripAlone'), 'note'); else { add(`<p><b>${t('tripNow', fmt(j.sum, true), j.goal)}</b></p>`); add(`<div class="meter"><i style="width:${done ? 100 : Math.min(100, j.sum / j.goal * 100)}%"></i></div>`); const who = p('', 'note'); who.textContent = [[t('tripYou'), g.walk], ...j.parts.map(x => [x.name, x.n])].map(([n, v]) => `${n} ${fmt(v, true)}`).join(', '); }
      p(done ? t('tripDone') : t('tripPrize', fmt(tripPrize(s), true))); if (!done) p(t('tripD', B.tripStages), 'note');
    }
    group(`${t('bandFriends')} ${b.friends.length}/${MOST}`); if (!b.friends.length) p(t('bandEmpty'), 'note');
    for (const f of placed(b.friends, s).sort((x, y) => (y.dist ?? -1) - (x.dist ?? -1))) {
      const r = this.row(box, f.waiting ? t('bandPending') : f.name, f.waiting ? t('bandPendingD') : `${t('bandAt', fmt(f.dist, true), this.app.place(regionAt(f.dist)))}${f.home ? `, ${deep(['homeward'])}` : ''}. ${this.seen(f.at, b.now())}`, f.waiting ? null : tint(f));
      const can = b.canSend(f), help = !b.old && !f.waiting && canLend(s);
      if (can || help) button(r, t('giftSend'), () => { this.picked = this.picked === f.id ? null : f.id; this.fill(); }); else if (!f.waiting) r.append(el(`<span class="done">${t('giftSent')}</span>`));
      if (this.picked === f.id && (can || help)) { const c = add('<div class="pick"></div>'); if (can) for (const k of KINDS) button(c, `${sub('giftK', k)}<small>${sub('giftD', k, B.giftTime / 60)}</small>`, () => this.run(async () => { await b.send(f, k); this.picked = null; }, t('giftDone', f.name)));
        if (help) button(c, `${t('guestSend', B.guestTime / 3600)}<small>${t('guestSendD', B.lentStories / 3600)}</small>`, () => this.run(async () => { await b.lend(f); lend(s, f.name); this.picked = null; }, t('guestGone', f.name)), 'buy second wide'); else if (!b.old && !g.lent && !turning(s)) c.append(el(`<p class="note wide">${t('guestNone')}</p>`)); }
      button(r, '×', async () => { if (r.dataset.sure) return this.run(() => b.remove(f.id)); r.dataset.sure = 1; const x = r.querySelector('.away'); x.textContent = t('bandAway'); }, 'plain away').setAttribute('aria-label', t('bandAway'));
    }
    if (b.friends.some(f => !f.waiting)) p(t('giftRule', B.thanksTime / 60), 'note');
    if (!b.old && b.friends.length) {
      group(t('trace')); p(t('traceD', B.traceDew / 60, B.traceStories / 60), 'note'); const old = b.traces; if (old.length) p(t('traceYours', old.map(x => t('traceAt', fmt(x.dist, true))).join(', ')));
      if (g.laid >= b.today()) p(t('traceToday')); else if (turning(s) || s.sea || s.dist < 1) p(t('traceRest'));
      else if (!this.laying) button(box, t('traceDo'), () => { this.laying = true; this.fill(); }, 'buy second');
      else for (let i = 0; i < PHRASES; i++) button(box, sub('phrase', i), () => this.run(async () => { await b.lay(Math.floor(s.dist), i, B.traceMost); this.laying = false; }, t('traceDone')), 'buy second');
    }
    group(t('bandInvite')); p(t('bandInviteD'), 'note'); const link = `${location.origin}${location.pathname}#c=${b.card.code}`;
    button(box, t(navigator.share ? 'bandShare' : 'bandCopy'), async () => { try { if (navigator.share) await navigator.share({ title: 'Carapace', text: t('bandText'), url: link }); else { await navigator.clipboard.writeText(link); this.say(t('bandCopied')); } } catch (e) { if (e.name !== 'AbortError') this.say(link); } });
    p(t('bandMine', `<b>${b.card.code}</b>`), 'note');
    group(); const line = (html, text, f) => { const n = add(`<div class="field"><span>${html}</span></div>`); button(n, text, f, 'buy second'); return n; };
    line(t('bandYou', '<b class="n"></b>'), t('bandChange'), () => { this.naming = true; this.fill(); }).querySelector('.n').textContent = b.card.name;
    line(t('bandCode'), t(this.adding ? 'cancel' : 'bandType'), () => { this.adding = !this.adding; this.fill(); });
    if (this.adding) { const f = add(`<form class="ask"><label>${t('bandCodeD')}<input autocomplete="off" autocapitalize="characters" spellcheck="false"></label><button class="buy">${t('bandFind')}</button></form>`), i = f.querySelector('input'); f.onsubmit = e => { e.preventDefault(); const c = cleanCode(i.value); if (!c) return this.say(t('bandNone')); i.blur(); i.value = ''; this.adding = false; this.host = null; this.app.invite = c; this.say(''); this.fill(); }; }
  }
  row(o, name, text, color) { const r = el(`<div class="mate"><i${color == null ? '' : ` style="color:${color}"`}>${color == null ? '' : PAL}</i><div><b></b><p></p></div></div>`); r.querySelector('b').textContent = name; r.querySelector('p').textContent = text; o.append(r); return r; }
  seen(at, now) { const d = Math.floor((now - at) / DAY); return d < 1 ? t('seen0') : d < 2 ? t('seen1') : t('seenN', d); }
}
