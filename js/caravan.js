// The caravan window: friends, requests and gifts. The data comes from friends.js.
import { BALANCE as B, REGIONS } from './data.js';
import { regionAt, LAST_REGION } from './engine.js';
import { t, sub, fmt, getLang } from './text.js';
import { $, el } from './ui.js';
import { MOST, KINDS, cleanName, cleanCode, activeCount, DAY } from './friends.js';
const PAL = '<svg viewBox="0 0 34 24"><path d="M5 16a10 9 0 0 1 20 0z"/><path d="M4 16h22l-1.500 2.500h-19z" fill="#6b5a4c"/><path d="M7 18h4v4.500H7zM19 18h4v4.500h-4zM24 15c1-5 7-5.500 7.500-2.500.300 2.500-3 3.500-6 4.500z" fill="#c9b98a"/></svg>';
const tint = id => [...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);
const spot = d => { const r = regionAt(d), a = REGIONS[r].at, b = REGIONS[r + 1]?.at; return (r + (b ? (d - a) / (b - a) : 0)) / LAST_REGION * 100; };

export class Caravan {
  /** app: { cloud, band, ui, signIn(), gift(x) -> text, invite, place(i), calm() } */
  constructor(app) { this.app = app; this.busy = false; this.note = ''; }
  get list() { return this.app.band.friends.filter(f => !f.waiting); }
  get news() { const b = this.app.band; return b.gifts.length + b.asks.length + (this.app.invite ? 1 : 0); }

  /** The friends' tortoises on the road, and the dot on the button. */
  marks() {
    const road = $('.road'); if (!road) return; $('.band')?.classList.toggle('dot', this.news > 0);
    const key = this.list.map(f => [f.id, f.name, f.dist]).join() + getLang(); if (road._k === key) return; road._k = key; road.querySelectorAll('.pal').forEach(x => x.remove());
    for (const f of this.list) { const p = el(`<span class="pal" style="left:${spot(f.dist).toFixed(1)}%;color:hsl(${tint(f.id)} 55% 68%)">${PAL}</span>`); p.title = `${f.name}, ${fmt(f.dist, true)} ${t('leagues')}`; road.prepend(p); }
  }
  changed() { this.marks(); this.fill(); }

  open() { this.note = ''; this.naming = this.adding = false; this.picked = null; this.key = null; const done = this.app.ui.dialog(`<h2>${t('band')}</h2><div id="band"></div><p class="status" role="status"></p><div class="actions"><button class="plain" data-v="ok">${t('close')}</button></div>`, 'caravan'); if (this.app.cloud.user && !this.app.band.running) this.app.band.refresh(); this.fill(); return done; }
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
    const key = JSON.stringify([!!cloud.user, cloud.linked, b.status, b.card?.name, b.friends, b.gifts, b.asks, b.today(), invite, this.naming, this.adding, this.picked, this.host, getLang()]);
    if (key === this.key || (this.key && o.contains(document.activeElement) && document.activeElement.value)) return; this.key = key;
    o.replaceChildren(); const add = html => { const n = el(html); o.append(n); return n; }, p = (x, c = '') => add(`<p class="${c}">${x}</p>`);
    const button = (box, text, f, c = 'buy') => { const n = el(`<button class="${c}">${text}</button>`); n.onclick = f; box.append(n); return n; };
    if (!cloud.user) {
      p(t(invite ? 'bandCalled' : 'bandWhat', B.bandDew * 100, B.bandMost)); p(t('bandNeed'), 'note');
      if (cloud.status !== 'wait') button(add('<div class="actions left"></div>'), t('onIn'), () => this.app.signIn()); return;
    }
    if (b.status === 'closed') return void p(t('bandClosed'));
    if (b.status === 'error') { p(t('bandFail')); button(add('<div class="actions left"></div>'), t('bandAgain'), () => this.run(() => b.again())); return; }
    if (b.status === 'wait') return void p(t('bandWait'), 'note');
    if (!b.card || this.naming) {
      if (!b.card) p(t(invite ? 'bandCalled' : 'bandWhat', B.bandDew * 100, B.bandMost));
      const f = add(`<form class="ask"><label>${t('bandName')}<input maxlength="16" autocomplete="off" spellcheck="false" required></label><button class="buy">${t(b.card ? 'bandKeep' : 'bandStart')}</button></form>`), i = f.querySelector('input'); i.value = b.card?.name ?? '';
      p(t('bandSee'), 'note'); f.onsubmit = e => { e.preventDefault(); const n = cleanName(i.value); if (!n) return; i.blur(); this.run(async () => { await b.open(n); this.naming = false; }); }; return;
    }
    if (invite) {
      if (!this.host) { p(t('bandWait'), 'note'); if (!this.asking) { this.asking = true; b.whose(invite).then(h => { this.host = h ?? { none: true }; }, () => { this.say(t('bandFail')); }).finally(() => { this.asking = false; this.fill(); }); } return; }
      const h = this.host, off = () => { this.app.invite = ''; this.host = null; }, why = h.none ? 'bandNone' : h.uid === b.me ? 'bandSelf' : b.card.friends.includes(h.uid) ? 'bandAlready' : '';
      const card = add('<div class="card"></div>'); card.append(el(`<p>${t(why || 'bandJoin', '<b class="n"></b>')}</p>`)); const n = card.querySelector('.n'); if (n) n.textContent = h.name;
      if (!why) card.append(el(`<p>${t('bandSee')}</p>`)); const a = el('<div class="actions left"></div>'); card.append(a);
      if (!why) button(a, t('bandJoinDo'), () => this.run(async () => { await b.join(h.uid); off(); }, t('bandAsked', h.name))); button(a, t(why ? 'ok' : 'bandNo'), () => { off(); this.changed(); }, why ? 'buy' : 'plain'); return;
    }
    const k = Math.min(B.bandMost, activeCount(b.friends, b.now())); add(`<p class="big">${t('bandNow', Math.round(k * B.bandDew * 100))}</p>`); p(t('bandRule', B.bandDew * 100, B.bandMost), 'note');
    for (const x of b.asks) { const r = this.row(o, x.name, t('bandWants')); button(r, t('bandYes'), () => this.run(() => b.accept(x))); button(r, t('bandNo'), () => this.run(() => b.refuse(x)), 'plain'); }
    if (b.gifts.length) add(`<h3>${t('gifts')}</h3>`);
    for (const x of b.gifts) button(this.row(o, x.name, t('giftFrom', sub('giftK', x.kind))), t('giftOpen'), () => this.run(async () => (await b.take(x) ? this.app.gift(x) : t('giftGone'))));
    add(`<h3>${t('bandFriends')} ${b.friends.length}/${MOST}</h3>`); if (!b.friends.length) p(t('bandEmpty'), 'note');
    for (const f of [...b.friends].sort((x, y) => (y.dist ?? -1) - (x.dist ?? -1))) {
      const r = this.row(o, f.waiting ? t('bandPending') : f.name, f.waiting ? t('bandPendingD') : `${t('bandAt', fmt(f.dist, true), this.app.place(regionAt(f.dist)))}. ${this.seen(f.at, b.now())}`, f.waiting ? null : tint(f.id));
      if (b.canSend(f)) button(r, t('giftSend'), () => { this.picked = this.picked === f.id ? null : f.id; this.fill(); }); else if (!f.waiting) r.append(el(`<span class="done">${t('giftSent')}</span>`));
      if (this.picked === f.id && b.canSend(f)) { const c = add('<div class="card pick"></div>'); for (const g of KINDS) button(c, `${sub('giftK', g)}<small>${sub('giftD', g, B.giftTime / 60)}</small>`, () => this.run(async () => { await b.send(f, g); this.picked = null; }, t('giftDone', f.name))); }
      button(r, '×', async () => { if (r.dataset.sure) return this.run(() => b.remove(f.id)); r.dataset.sure = 1; const x = r.querySelector('.away'); x.textContent = t('bandAway'); }, 'plain away').setAttribute('aria-label', t('bandAway'));
    }
    if (b.friends.some(f => !f.waiting)) p(t('giftRule', B.thanksTime / 60), 'note');
    add(`<h3>${t('bandInvite')}</h3>`); p(t('bandInviteD'), 'note'); const link = `${location.origin}${location.pathname}#c=${b.card.code}`, a = add('<div class="actions left"></div>');
    button(a, t(navigator.share ? 'bandShare' : 'bandCopy'), async () => { try { if (navigator.share) await navigator.share({ title: 'Carapace', text: t('bandText'), url: link }); else { await navigator.clipboard.writeText(link); this.say(t('bandCopied')); } } catch (e) { if (e.name !== 'AbortError') this.say(link); } });
    button(a, t('bandCode'), () => { this.adding = !this.adding; this.fill(); }, 'plain'); button(a, t('bandRename', ''), () => { this.naming = true; this.fill(); }, 'plain');
    p(t('bandMine', `<b>${b.card.code}</b>`), 'note');
    if (this.adding) { const f = add(`<form class="ask"><label>${t('bandCodeD')}<input autocomplete="off" autocapitalize="characters" spellcheck="false"></label><button class="buy">${t('bandFind')}</button></form>`), i = f.querySelector('input'); f.onsubmit = e => { e.preventDefault(); const c = cleanCode(i.value); if (!c) return this.say(t('bandNone')); i.blur(); i.value = ''; this.adding = false; this.host = null; this.app.invite = c; this.say(''); this.fill(); }; }
  }
  row(o, name, text, hue) { const r = el(`<div class="mate"><i${hue == null ? '' : ` style="color:hsl(${hue} 55% 68%)"`}>${hue == null ? '' : PAL}</i><div><b></b><p></p></div></div>`); r.querySelector('b').textContent = name; r.querySelector('p').textContent = text; o.append(r); return r; }
  seen(at, now) { const d = Math.floor((now - at) / DAY); return d < 1 ? t('seen0') : d < 2 ? t('seen1') : t('seenN', d); }
}
