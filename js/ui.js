// The interface. Pages are built once, then `refresh` only touches what changed.
import { BALANCE as B, PRODUCERS, UPGRADES, REGIONS, RELICS, SONGS, LEGACY, BRANCHES, ROLES, ACHIEVEMENTS, TORTOISES, SKIES, TRAITS, PAIRS, DECOR, PETS } from './data.js';
import * as E from './engine.js';
import { t, sub, getLang, pick, midway, fmt, dur, mult, less, deep, DEEP } from './text.js';
import { unread } from './news.js';
import { turning, turned, owed, owedRate, flow, full, boost, saves, share as portion, plant, settle, LOVES, DEEP_BALANCE, WORLD, LANDS, alive, inLand, dropsDay, dropsEach, dropsMost, landPrice } from './deep.js';

export const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export function el(html) { const x = document.createElement('template'); x.innerHTML = html.trim(); return x.content.firstElementChild; }
const put = (n, s) => { if (n && n._t !== s) { n._t = s; n.textContent = s; } };
const wide = (n, p) => { const v = p.toFixed(1) + '%'; if (n._w !== v) { n._w = v; n.style.width = v; } };
export const petName = gen => pick(TORTOISES[(gen - 1) % TORTOISES.length]);
export const fxText = fx => Object.entries(fx).map(([k, v]) => `${sub('fx', k)} ${mult(v)}`).join(', ');
/** Effects as percentages: Dew +5%, Pace −3%. */
const pct = ([k, v]) => `${sub('fx', k)} ${v < 1 ? '−' : '+'}${fmt(Math.round(Math.abs(v - 1) * 1000) / 10)}%`;
export const traitHtml = (s, x) => { const [a, b] = Object.entries(E.traitFx(s, x)); return `<h4>${esc(pick(x.n))}</h4><p>${esc(pick(x.d))}</p><p class="effect">${pct(a)}</p><p class="price">${pct(b)}</p>`; };
/** Time before another pet, in whole minutes: 23 h 59 min just after a change. */
const left = (s, w) => dur(w > 60 ? Math.min(Math.ceil(w / 60) * 60, E.petHours(s) * 3600 - 60) : w);
/** A small effect in words. */
export const skyText = (s, i) => Object.entries(E.skyFx(s, i)).map(pct).join(', ');
export const phaseText = (s, p) => Object.entries(E.phaseFx(s, p)).map(pct).join(', ');
const share = x => fmt(Math.round(x * B.unitDew * 1e5) / 1000).replace(/([.,]\d*?)0+$/, '$1').replace(/[.,]$/, '');
/** What a pet does, with the legacy that makes it stronger. */
export const petText = (s, x) => { if (x.k != null) return t('petKind', pick(PRODUCERS[x.k].n), fmt(Math.round((E.petKind(s) - 1) * 1000) / 10), share(E.petUnit(s)), share(1)); const fx = Object.entries(E.petPlain(s, x)).map(pct).join(', '); return x.night ? t('petNight', fx) : fx; };
const plus = x => `+${fmt(x * 100, true)}%`;
/** Total effect of `n` levels, in words. `hands` is the song: the legacy with that id has one level and shows no total. */
const TOTAL = {
  roots: n => mult(1.6 ** n), seeds: n => t(n > 1 ? 'nowSeeds' : 'nowSeed', n), graft: n => mult(B.milestoneMult + .1 * n), prune: n => less(.8 ** n), legs: n => plus(.14 * n), fodder: n => less(.4 ** n), trail: n => plus(.75 * n),
  fire: n => `+${n}`, voice: n => mult(1.5 ** n), sleep: n => t('nowHours', B.offlineHours + 4 * n), kin: n => plus(.25 * n), recall: n => plus(.1 * n),
  hedge: n => plus(B.hedgeStep * n), skies: n => plus(B.skiesStep * n), temper: n => plus(B.temperStep * n), mild: n => less(1 - B.mildStep * n), band: n => t('nowBand', Math.round((B.bandDew + B.bandStep * n) * 100)),
  flask: n => String(WORLD.day + WORLD.flask * n), brook: n => String(1 + n), cistern: n => String(1 + n),
  tame: n => plus(B.tameStep * n), herd: n => t('nowHerd', B.herdStep * 100 * n), door: n => t('nowHours', B.petHours - B.doorStep * n),
  dawn: n => plus(B.daySpeed * (1 + B.phaseStep * n)), dusk: n => plus(B.nightDew * (1 + B.phaseStep * n)), lamps: n => `${B.crossStep * n * 100}%`, shade: n => `${B.crossStep * n * 100}%`,
  rain: n => mult(1.35 ** n), pace: n => plus(.07 * n), work: n => plus(.12 * n), hands: n => t('nowHands', n, 20 * n), build: n => less(.92 ** n),
};
/** ×1,35 for small numbers, ×12,3 K for large ones. */
const times = x => x < 1000 ? mult(x) : '×' + fmt(x);
const memBonus = n => plus(B.memoryPassive * n);
const ICON = {
  fold: '<svg viewBox="0 0 24 24"><path d="M5 9l7 7 7-7"/></svg>',
  x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  band: '<svg viewBox="0 0 24 24"><path d="M2.500 17a5.500 5 0 0 1 11 0zM13.500 17c0-2 2.500-2.500 3 0M12 11.500a4.500 4.300 0 0 1 7.500 3.500h-3M20 14c.500-1.600 2.300-1.300 2 .400"/></svg>',
  gear: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.200"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.100 2.100M16.300 16.300l2.100 2.100M5.600 18.400l2.100-2.100M16.300 7.700l2.100-2.100"/></svg>',
  on: '<svg viewBox="0 0 24 24"><path d="M4 9.500v5h3.500L12 19V5L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/></svg>',
  off: '<svg viewBox="0 0 24 24"><path d="M4 9.500v5h3.500L12 19V5L7.500 9.500zM16 10l5 5M21 10l-5 5"/></svg>',
  pet: '<svg viewBox="0 0 34 24"><path d="M5 16a10 9 0 0 1 20 0z" fill="#8fae63"/><path d="M4 16h22l-1.500 2.500h-19z" fill="#6b5a4c"/><path d="M7 18h4v4.500H7zM19 18h4v4.500h-4zM24 15c1-5 7-5.500 7.500-2.500.300 2.500-3 3.500-6 4.500z" fill="#c9b98a"/><circle cx="28.800" cy="12.600" r=".9" fill="#1a1622"/></svg>',
};

const SKY_ICON = Object.fromEntries(Object.entries({
  clear: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600 7 7M17 17l1.400 1.400M18.400 5.600 17 7M7 17l-1.400 1.400"/>', mist: '<path d="M4 8h12M8 12h12M4 16h13"/>',
  breeze: '<path d="M3 9h11a2.500 2.500 0 1 0-2.500-2.500M3 13h15a2.500 2.500 0 1 1-2.500 2.500M3 17h7"/>', stars: '<path d="M12 3.500l1.800 5.700 5.700 1.800-5.700 1.800L12 18.500l-1.800-5.700L4.500 11l5.700-1.800zM19 17v4M17 19h4"/>', seeds: '<path d="M12 21v-9M12 12 7 6M12 12l5-6M12 12V4M12 12 5.500 10M12 12l6.500-2"/>',
  day: '<path d="M3 18h18M7 18a5 5 0 0 1 10 0M12 6v3M4.500 11l1.800 1.200M19.500 11l-1.800 1.200"/>', night: '<path d="M19 14.500A8 8 0 0 1 9.500 5a8 8 0 1 0 9.500 9.500z"/>',
  rain: '<path d="M12 3.500c3.500 4.300 5.500 7.200 5.500 10a5.500 5.500 0 0 1-11 0c0-2.800 2-5.700 5.500-10z"/>', snow: '<path d="M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9"/>',
}).map(([k, v]) => [k, `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2">${v}</svg>`]));

/** Where the panel can be closed: phones and small tablets. The same words are in style.css. */
const FOLDS = matchMedia('(max-width: 900px) and (orientation: portrait), (max-height: 560px) and (orientation: landscape)');

export class UI {
  constructor(game) { this.g = game; this.tab = 'garden'; this.pages = {}; this.build(); FOLDS.addEventListener('change', () => this.refresh(true)); }
  /** The panel is closed: only the hint and the tabs show. */
  get folded() { return !!this.g.prefs.fold && FOLDS.matches; }
  fold(on) { this.g.setPref('fold', on); this.folding(); this.refresh(true); }
  folding() { const on = !!this.g.prefs.fold, b = $('#fold'), n = t(on ? 'unfold' : 'fold'); document.body.classList.toggle('folded', on); b.setAttribute('aria-expanded', !on); b.setAttribute('aria-label', n); b.title = n; }
  get s() { return this.g.state; }
  place(i) { return turned(this.s) && DEEP.places[i] ? deep(['places', i, 'n']) : pick(REGIONS[i].n); }

  build() {
    const g = this.g; this.wasBack = undefined;
    this.big = null; $('#purse').innerHTML = `<div class="dew"><b></b><span></span></div><div class="coins"><div class="coin st" hidden><b></b> <span></span></div><div class="coin me" hidden><b></b> <span></span></div></div><div class="sky" hidden></div><div class="sky phase" hidden></div><div id="boons"></div>`;
    $('#tools').innerHTML = `<button class="round band" aria-label="${t('band')}" title="${t('band')}"${g.caravan ? '' : ' hidden'}>${ICON.band}</button><button class="round mute"></button><button class="round set" aria-label="${t('settings')}">${ICON.gear}</button>`;
    $('.band').onclick = () => g.caravan.open(); $('.set').onclick = () => g.settings(); $('.mute').onclick = () => { g.toggleMute(); this.mute(); }; this.mute(); this.newsDot();
    $('#tapzone').innerHTML = `<button class="gather">${t('collect')}<span></span></button><button class="spirit" hidden>${t('spirit')}</button>`;
    $('.gather').onclick = e => g.tap(null, null, e); $('.spirit').onclick = () => g.catchSpirit();
    $('#route').innerHTML = `<div class="where"><b></b><span></span></div><div class="road"><i></i>${REGIONS.map((r, i) => `<u style="left:${i / E.LAST_REGION * 100}%" title="${esc(this.place(i))}"></u>`).join('')}<em>${ICON.pet}</em></div>`;
    this.dots = [...document.querySelectorAll('.road u')]; this.fillBar = $('.road i'); this.pet = $('.road svg');
    $('#tabs').innerHTML = ['garden', 'path', 'songs', 'legacy', 'diary'].map(k => `<button role="tab" id="tab-${k}" data-k="${k}">${t(k)}</button>`).join('');
    $('#tabs').onclick = e => { const k = e.target.dataset.k; if (!k) return; this.show(k); if (this.folded) this.fold(false); };
    $('#tabs').onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; const l = [...$('#tabs').children].filter(b => !b.hidden), n = l[(l.findIndex(b => b.dataset.k === this.tab) + d + l.length) % l.length]; this.show(n.dataset.k); n.focus(); };
    $('#body').innerHTML = ''; $('#fold').innerHTML = ICON.fold; $('#fold').onclick = () => this.fold(!this.g.prefs.fold); this.folding();
    for (const k of ['garden', 'path', 'songs', 'legacy', 'diary']) { const p = el(`<section class="page" role="tabpanel" aria-labelledby="tab-${k}"></section>`); $('#body').append(p); this.pages[k] = { root: p, sig: null }; }
    this.show(this.tab); this.refresh(true); g.caravan?.marks();
  }
  mute() { const m = this.g.muted(), b = $('.mute'); b.innerHTML = m ? ICON.off : ICON.on; b.setAttribute('aria-label', `${t('music')}, ${t('sfx')}`); b.setAttribute('aria-pressed', !m); }
  /** A dot on the gear while there is news to read. */
  newsDot() { const b = $('.set'), on = unread(this.g.prefs.news) > 0; b.classList.toggle('dot', on); b.setAttribute('aria-label', t(on ? 'newsDot' : 'settings')); }
  show(k) { this.tab = k; for (const b of $('#tabs').children) { const on = b.dataset.k === k; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; } for (const n in this.pages) { const p = this.pages[n].root, hide = n !== k; if (p.hidden && !hide) { p.classList.remove('enter'); void p.offsetWidth; p.classList.add('enter'); } p.hidden = hide; } if (this.dots) this.refresh(); }

  tabsOpen(d) { const s = this.s, again = s.gen > 1; if (turning(s)) return { garden: true, diary: true }; return { garden: true, path: again || turned(s) || s.own[0] >= 5 || s.vigour > 0, songs: again || d.region >= 1, legacy: again || s.record >= REGIONS[2].at * .5, diary: again || s.relics.length > 0 }; }

  refresh(force) {
    const s = this.s, d = E.derive(s), back = turning(s);
    put($('.dew b'), fmt(s.dew, s.dew >= 100)); put($('.dew span'), `${t('dew')}, ${fmt(d.dps)}${t('perSec')}`);
    const st = $('.st'), me = $('.me'); st.hidden = !(s.stories > 0 || d.storyRate > 0); put(st.children[0], fmt(s.stories)); put(st.children[1], t('stories')); me.hidden = !s.memTotal; put(me.children[0], fmt(s.memories, true)); put(me.children[1], t('memories'));
    put($('.gather span'), `+${fmt(d.tap)}`);
    const sky = $('.sky'), k = back || !SKIES[s.sky] ? -1 : s.sky, key = k + '.' + s.legacy.skies; if (sky._k !== key) { sky._k = key; sky.hidden = k < 0; if (k >= 0) { sky.innerHTML = `${SKY_ICON[SKIES[k].id]}<b>${esc(pick(SKIES[k].n))}</b> <span>${skyText(s, k)}</span>`; } }
    const ph = $('.phase'), pk = back || !s.phase ? '' : `<b>${t('phase_' + s.phase)}</b> <span>${phaseText(s, s.phase)}</span>`; if (ph._k !== pk) { ph._k = pk; ph.hidden = !pk; ph.innerHTML = pk && SKY_ICON[s.phase] + pk; }
    if (this.wasBack !== back) { this.wasBack = back; $('.gather').firstChild.textContent = back ? deep(['pour']) : t('collect'); $('#tab-garden').textContent = back ? deep(['tab']) : t('garden'); $('.road').classList.toggle('back', back); force = true; }
    // road: equal steps between regions, because distances grow quickly
    const r = d.region, last = E.LAST_REGION, a = REGIONS[r].at, b = REGIONS[r + 1]?.at, p = (r + (b ? (s.dist - a) / (b - a) : 0)) / last * 100;
    this.dots.forEach((u, i) => u.classList.toggle('on', i <= r)); wide(this.fillBar, p); const px = p.toFixed(1) + '%'; if (this.pet._l !== px) this.pet.style.left = this.pet._l = px;
    put($('.where b'), this.place(r)); put($('.where span'), s.sea ? t('arrived') : t('toNext', this.place(r + 1), dur((b - s.dist) / d.speed)));
    if (back) {
      put($('.dew b'), fmt(owed(s))); put($('.dew span'), `${deep(['owed'])}, −${fmt(owedRate(s))}${t('perSec')}`); put($('.gather span'), `−${fmt(owedRate(s) * DEEP_BALANCE.tapSeconds)}`); st.hidden = me.hidden = true;
      const T = s.turn, q = ((T.r + 1 - T.p) / last * 100).toFixed(1) + '%'; if (this.pet._l !== q) { this.pet.style.left = this.pet._l = q; this.fillBar.style.left = q; } this.dots.forEach((u, i) => u.classList.toggle('on', i > T.r));
      put($('.where span'), deep(['until'], dur((1 - T.p) / flow(s))));
    } else if (this.fillBar.style.left) { this.fillBar.style.left = ''; this.fillBar._w = null; }
    // the same bonuses twice: labels over the button, and on phones (style.css) lines under the counters, where there is room
    const bf = s.buffs.map(x => [x.k !== 'dew' ? 'bSpeed' : E.snowing(s) ? 'bSnow' : 'bDew', x.t > 120 ? dur(Math.ceil(x.t / 60) * 60) : Math.ceil(x.t) + ' s']), bk = bf.join('|');
    if (this.bf !== bk) { this.bf = bk; $('#buffs').innerHTML = bf.map(([k, v]) => `<span class="buff">${t(k)}  ${v}</span>`).join(''); $('#boons').innerHTML = bf.map(([k, v]) => `<div class="sky">${SKY_ICON[{ bSpeed: 'breeze', bSnow: 'snow', bDew: 'rain' }[k]]}<b>${t(k)}</b> <span>${v}</span></div>`).join(''); }
    $('.spirit').hidden = !this.g.spiritHere;

    const open = this.tabsOpen(d), free = E.freeKeepers(s, d), routes = REGIONS[r].routes;
    const dot = { path: open.path && (free > 0 || this.g.world?.commons.ready(s) > 0 || (routes && s.routes[r] == null && !s.legacy.fork)), songs: SONGS.some(x => E.songCost(s, x.id) <= s.stories), legacy: LEGACY.some(l => E.legacyOpen(s, l.id) && s.legacy[l.id] < l.max && E.legacyCost(s, l.id) <= s.memories),
      garden: UPGRADES.some(u => E.upgradeVisible(s, u) && E.upgradeCost(s, u, d) <= s.dew), diary: s.relics.some(i => !s.seen[(s.turn ? 'q' : 'r') + i]) || PETS.some(x => E.petOpen(s, x) && !s.seen['p' + x.id]) };
    if (back) dot.garden = !s.turn.here.some(Boolean);
    // full mark: a choice waits for the player; faint mark: something to buy or to read
    const waits = back ? 'garden' : 'path';
    for (const x of $('#tabs').children) { const k = x.dataset.k, on = !!dot[k] && (k !== this.tab || this.folded); x.hidden = !open[k]; x.classList.toggle('dot', on); x.classList.toggle('faint', on && k !== waits); }
    if (!open[this.tab]) return this.show('garden');
    put($('#hint'), this.hint(d, dot, free, open));

    if (this.folded) return; // nobody sees the page, and finds in the diary must stay new
    const page = this.pages[this.tab], sig = this['sig_' + this.tab](d);
    if (force || page.sig !== sig) { page.sig = sig; const y = page.root.scrollTop, key = page.root.contains(document.activeElement) ? document.activeElement.dataset.f : null; page.live = []; page.root.innerHTML = ''; this['page_' + this.tab](page, d); page.root.scrollTop = y; if (key) page.root.querySelector(`[data-f="${key}"]`)?.focus({ preventScroll: true }); }
    for (const f of page.live) f(s, d);
  }

  hint(d, dot, free, open) {
    const s = this.s;
    if (turning(s)) { const T = s.turn; return deep(['hints', !T.here.some(Boolean) ? (T.r === 7 ? 0 : 2) : T.crew && T.stay < DEEP_BALANCE.perRegion ? 3 : 1]); }
    if (this.g.world && turned(s) && s.world.pool >= dropsMost(s) && this.g.world.commons.ready(s)) return deep(['world', 'hint']);
    if (s.sea) return turned(s) && !s.own[0] ? deep(['after']) : t('arrived');
    if (!s.turn && s.gen > 3 && d.region >= 3 && s.stats.time % 700 < 14) return deep(['whispers', Math.floor(s.stats.time / 700) % 5]);
    if (s.gen === 1 && !s.own[0]) return s.dew < 10 ? t('h0') : t('h1');
    if (s.gen === 1 && s.own[0] < 5) return t('h2');
    if (s.gen === 1 && !s.vigour) return t('h3');
    if (dot.legacy) return t('h9');
    if (open.path && REGIONS[d.region].routes && s.routes[d.region] == null && !s.legacy.fork) return t('h6');
    if (d.region > 0 || s.gen > 1) { if (free > 0) return t('h5'); if (dot.songs) return t('h7'); }
    if (dot.garden) return t('h11');
    if (E.canHatch(s) && E.memoriesFor(s, s.dist, d) >= Math.max(8, s.memTotal * .6)) return t('h8');
    if (s.gen === 1 && d.region === 0) return t('h4');
    return t('h10', midway(this.place(d.region + 1)), fmt(REGIONS[d.region + 1].at - s.dist));
  }

  // helper: a purchase button that never moves and says why it waits
  btn(kind, key, act) { const b = el(`<button class="buy ${kind}" data-f="${key}"><span></span><small></small></button>`); b.onclick = () => this.g.act(act, b); return b; }
  setBtn(b, main, small, ok) { put(b.children[0], main); put(b.children[1], small); if (b._ok !== ok) { b._ok = ok; b.classList.toggle('wait', !ok); b.setAttribute('aria-disabled', !ok); } }

  // ---- garden ----
  sig_garden(d) { const s = this.s; if (turning(s)) return 'back' + s.turn.r; return [s.gen, d.region, PRODUCERS.map((_, i) => +this.visible(i)), UPGRADES.filter(u => E.upgradeVisible(s, u)).map(u => u.id), this.g.prefs.buy, s.legacy.hands, s.own[0] >= 10, this.canCompose(), this.compose, this.held, s.beds, s.legacy.hedge, s.own.map(n => +(n > 0))].join(); }
  canCompose() { const s = this.s; return s.gen > 1 || s.own.filter(Boolean).length > 2; }
  visible(i) { const s = this.s; return i === 0 || s.own[i] > 0 || s.own[i - 1] > 0 || s.record >= REGIONS[PRODUCERS[i].region].at && s.gen > 1 && E.producerUnlocked(s, i); }
  page_garden(pg, d) {
    const s = this.s, root = pg.root;
    if (turning(s)) return this.page_land(pg);
    if (this.compose && this.canCompose()) return this.page_beds(pg);
    const ups = UPGRADES.filter(u => E.upgradeVisible(s, u)).sort((a, b) => a.cost - b.cost);
    const seg = el(`<div class="head stick"><h3>${t('garden')}</h3><div class="seg" role="group" aria-label="${t('buyAmount')}">${[['1', '×1'], ['10', '×10'], ['next', t('next')], ['max', t('max')]].map(([k, n]) => `<button data-b="${k}" data-f="amt${k}" aria-pressed="${this.g.prefs.buy === k}">${n}</button>`).join('')}</div></div>`);
    seg.onclick = e => { const k = e.target.dataset.b; if (k) { this.g.setPref('buy', k); this.refresh(true); } }; root.append(seg, el(`<p class="note">${t('gardenD')}</p>`));
    if (this.canCompose()) { const c = el(`<div class="row text"><div><h4>${t('beds')}</h4><p>${t('bedsOn', E.helping(s).length, PAIRS.length)}</p></div><button class="buy second" data-f="compose">${t('bedsDo')}</button></div>`); c.lastChild.onclick = () => { this.compose = true; this.held = null; pg.root.scrollTop = 0; this.refresh(true); }; root.append(c); }
    PRODUCERS.forEach((p, i) => {
      if (!this.visible(i)) return;
      if (!E.producerUnlocked(s, i)) { if (i && !E.producerUnlocked(s, i - 1)) return; root.append(el(`<div class="row locked"><img alt="" src="${this.g.icons[i] ?? ''}"><div><h4>${esc(pick(p.n))}</h4><p>${t('unlockAt', this.place(p.region))}</p></div></div>`)); return; }
      const row = el(`<div class="row"><img alt="" src="${this.g.icons[i] ?? ''}"><div><h4>${esc(pick(p.n))}<em></em></h4><p></p><div class="meter"><i></i></div></div></div>`);
      const b = this.btn('', 'p' + i, () => { const n = this.amount(i); return n > 0 && E.buyProducer(this.s, i, n) && 'buy'; }); row.append(b); root.append(row);
      if (!this.g.icons[i]) row.querySelector('img').style.visibility = 'hidden';
      const em = row.querySelector('em'), info = row.querySelector('p'), bar = row.querySelector('.meter i');
      pg.live.push((s, d) => {
        const own = s.own[i], n = this.amount(i, d), c = E.producerCost(s, i, Math.max(1, n), d); put(em, String(own));
        put(info, own ? `${fmt(d.rates[i] * d.buffDew)}${t('perSec')}, ${Math.round(d.rates[i] / d.baseDps * 100)}% ${t('share')}` : pick(p.d));
        const at = B.milestones.find(m => m > own), prev = [...B.milestones].reverse().find(m => m <= own) ?? 0; wide(bar, at ? (own - prev) / (at - prev) * 100 : 100);
        row.title = `${pick(p.d)} ${at ? t('milestoneX', at, fmt(B.milestoneMult + .1 * s.legacy.graft)) : ''}`;
        this.setBtn(b, fmt(c, true), `+${Math.max(1, n)}`, c <= s.dew && n > 0);
      });
    });
    if (s.own[0] >= 10 || ups.length) root.append(el(`<h3>${t('improvements')}</h3>`));
    if (!ups.length && s.own[0] >= 10) root.append(el(`<p class="note">${t('noImprove')}</p>`));
    for (const u of ups) { const row = el(`<div class="row"><img alt="" src="${this.g.icons[u.p] ?? ''}"><div><h4>${esc(pick(u.n))}</h4><p>${esc(t('improvesBy', pick(PRODUCERS[u.p].n), u.mult))}</p></div></div>`), b = this.btn('', 'u' + u.id, () => E.buyUpgrade(this.s, u.id) && 'buy'); row.append(b); root.append(row);
      pg.live.push((s, d) => { const c = E.upgradeCost(s, u, d); this.setBtn(b, fmt(c, true), t('dew'), c <= s.dew); }); }
    if (s.legacy.hands) this.autoBox(root, ['garden', 'autoGarden'], ['upgrades', 'autoUpgrades']);
    this.sums(pg, 'bonusDew', E.dewParts);
  }
  /** Plan of the shell seen from above: touch two beds to swap them. Her head is on the right, as in the scene. */
  page_beds(pg) {
    const s = this.s, root = pg.root, on = E.helping(s), known = i => this.visible(i), name = i => (known(i) ? pick(PRODUCERS[i].n) : t('bedsWho')), held = this.held, none = i => known(i) && !s.own[i], need = list => (list.some(none) ? t('bedsNeed', list.filter(none).map(name).join(', ')) : '');
    const head = el(`<div class="head"><h3>${t('beds')}</h3><button class="buy" data-f="done">${t('bedsOk')}</button></div>`); head.lastChild.onclick = () => { this.compose = false; this.held = null; this.refresh(true); }; root.append(head, el('<p class="note" role="status"></p>')); const say = root.lastChild;
    const at = b => { const a = (b < 6 ? 90 + b * 60 : 120 + (b - 6) * 120) * Math.PI / 180, r = b < 6 ? .82 : b < 9 ? .455 : 0; return [165 + Math.cos(a) * r * 150, 150 + Math.sin(a) * r * 138]; }, bed = k => s.beds.indexOf(k);
    const friends = held == null ? [] : PAIRS.filter(p => p.k.includes(s.beds[held]) && p.k.every(known)).map(p => p.k.find(k => k !== s.beds[held]));
    const map = el(`<div class="beds"><svg viewBox="0 0 350 300" aria-hidden="true"><path d="M308 134c18-16 38-12 40 6 1 14-20 22-40 24z"/><ellipse cx="165" cy="150" rx="156" ry="146"/><ellipse cx="165" cy="150" rx="98" ry="92"/><ellipse cx="165" cy="150" rx="40" ry="38"/>${on.map(p => { const [a, b] = p.k.map(k => at(bed(k))); return `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"/>`; }).join('')}</svg></div>`); root.append(map);
    s.beds.forEach((k, b) => { const [x, y] = at(b), n = el(`<button data-f="bed${b}" class="${known(k) ? none(k) ? 'none' : '' : 'dim'} ${friends.includes(k) ? 'friend' : ''}" aria-pressed="${held === b}" aria-label="${esc(name(k) + (none(k) ? `. ${need([k])}` : ''))}" title="${esc(name(k))}" style="left:${x / 3.5}%;top:${y / 3}%">${this.g.icons[k] ? `<img alt="" src="${this.g.icons[k]}">` : esc(name(k).slice(0, 3))}</button>`);
      n.onclick = () => { if (held == null || held === b) { this.held = held === b ? null : b; return this.refresh(true); } const had = E.helping(s).length; this.held = null; this.g.act(() => E.swapBeds(this.s, held, b) && (E.helping(s).length > had ? 'find' : 'tap')); }; map.append(n); });
    say.textContent = held == null ? t('bedsD') : friends.length ? t('bedsLikes', name(s.beds[held]), friends.map(name).join(', ')) : name(s.beds[held]);
    if (held != null && none(s.beds[held])) say.textContent += `${friends.length ? '' : '.'} ${need([s.beds[held]])}`;
    const sum = {}; for (const p of on) for (const [k, v] of Object.entries(E.pairFx(s, p))) sum[k] = (sum[k] ?? 1) * v;
    root.append(el(`<div class="card"><h4>${t('bedsOn', on.length, PAIRS.length)}</h4><p class="effect">${Object.entries(sum).map(pct).join(', ') || t('bedsNone')}</p></div>`));
    const list = PAIRS.filter(p => p.k.every(known)); root.append(el(`<h3>${t('bedsPairs')}</h3>`)); if (list.length < PAIRS.length) root.append(el(`<p class="note">${t('bedsMore', PAIRS.length - list.length)}</p>`));
    root.append(el(`<div class="card list">${list.map(p => `<div class="item ${on.includes(p) ? '' : 'off'}"><span>${on.includes(p) ? '✓ ' : ''}${Object.entries(E.pairFx(s, p)).map(pct).join(', ')}</span><b>${esc(p.k.map(name).join(' + '))}</b><p>${esc(pick(p.d))}</p>${p.k.some(none) ? `<p class="need">${esc(need(p.k))}</p>` : ''}</div>`).join('')}</div>`));
  }
  page_land(pg) {
    const root = pg.root, r = this.s.turn.r, top = el(`<div class="card"><h4>${deep(['was'])}</h4><p class="tale">${esc(deep(['places', r, 'w']))}</p><div class="meter"><i></i></div></div>`); root.append(el(`<h3>${esc(this.place(r))}</h3>`), top); pg.live.push(s => wide(top.querySelector('i'), s.turn.p * 100));
    root.append(el(`<p class="note">${deep(['note'])}</p>`));
    const how = el(`<div class="card how"><h4>${deep(['how'])}</h4><div class="counts">${['speed', 'shell', 'lands'].map(k => `<div><b></b><span>${deep([k])}</span></div>`).join('')}</div><p class="share"></p><details${r === REGIONS.length - 2 ? ' open' : ''}><summary data-f="rules">${deep(['rulesT'])}</summary><ul>${deep(['rules']).map(x => `<li>${esc(x.replace('{0}', DEEP_BALANCE.tapSeconds).replace('{1}', DEEP_BALANCE.spiritSeconds / 60))}</li>`).join('')}</ul></details></div>`), nums = how.querySelectorAll('.counts b'), sum = a => a.reduce((x, y) => x + y, 0); root.append(how);
    pg.live.push(s => { const T = s.turn; put(nums[0], mult(boost(s))); put(nums[1], String(sum(T.lots))); put(nums[2], String(T.r + 1)); put(how.querySelector('.share'), deep(['share'], portion(s), sum(T.here), DEEP_BALANCE.perLand)); });
    const cut = (s, i) => { const x = saves(s, i); return `−${dur(x < 60 ? x : Math.round(x / 60) * 60)}`; };
    for (const i of PRODUCERS.map((_, k) => k).sort((a, b) => LOVES[r].includes(b) - LOVES[r].includes(a) || a - b)) {
      const row = el(`<div class="row"><img alt="" src="${this.g.icons[i] ?? ''}"><div><h4>${esc(pick(PRODUCERS[i].n))}</h4><p class="effect">${LOVES[r].includes(i) ? deep(['loves'], DEEP_BALANCE.love) : ''}</p><p></p></div></div>`), b = this.btn('', 'g' + i, () => plant(this.s, i) && (this.g.drop(i), 'song')); row.append(b); root.append(row);
      pg.live.push(s => { const T = s.turn, n = T.lots[i]; put(row.querySelector('p:last-child'), (n ? deep(['left'], n) : deep(['none'])) + (T.here[i] ? `. ${deep(['here'], T.here[i])}` : '')); this.setBtn(b, deep(['plant']), !n ? deep(['one']) : full(s) ? deep(['full']) : cut(s, i), n > 0 && !full(s)); });
    }
    const k = el(`<div class="row text"><div><h4>${deep(['settle'])}</h4><p></p></div></div>`), b = this.btn('story', 'settle', () => settle(this.s) && (this.g.drop(0, 1 + this.s.turn.crew % 3), 'find')); k.append(b); root.append(k);
    pg.live.push(s => { const T = s.turn, most = DEEP_BALANCE.perRegion, ok = T.crew > 0 && T.stay < most; put(k.querySelector('p'), deep(['settleD'], T.crew, T.stay, most)); this.setBtn(b, deep(['stay']), ok ? cut(s) : `${T.stay}/${most}`, ok); });
  }
  /** A card that lists every factor above 1, and their product. */
  sums(pg, title, parts) {
    const card = el(`<div class="card sums"><h4>${t(title)}</h4>${parts(this.s).map(([k]) => `<p><span>${sub('parts', k)}</span><b></b></p>`).join('')}<p class="total"><span>${t('bonusAll')}</span><b></b></p></div>`), lines = card.querySelectorAll('p'); pg.root.append(card);
    pg.live.push(s => { let all = 1; parts(s).forEach(([, x], i) => { all *= x; lines[i].hidden = Math.abs(x - 1) < 1e-4; put(lines[i].lastChild, times(x)); }); put(lines[lines.length - 1].lastChild, times(all)); card.hidden = Math.abs(all - 1) < 1e-4; });
  }
  amount(i, d = E.derive(this.s)) { const s = this.s, b = this.g.prefs.buy; return b === 'max' ? E.maxAffordable(s, i, d) : b === 'next' ? E.toNextMilestone(s, i) : +b; }
  autoBox(root, ...rows) { const c = el(`<div class="card"><h4>${t('auto')}</h4>${rows[0][0] === 'garden' ? `<p>${t('autoD')}</p>` : ''}</div>`); for (const [k, n] of rows) { const l = el(`<label class="check"><input type="checkbox" data-f="auto${k}" ${this.s.auto[k] ? 'checked' : ''}> ${t(n)}</label>`); l.firstChild.onchange = e => { this.s.auto[k] = e.target.checked; }; c.append(l); } root.append(c); }

  // ---- path ----
  sig_path(d) { const s = this.s; return [s.gen, d.region, s.routes[d.region], s.legacy.fork, s.legacy.feeder, s.sea, d.keepers, s.sky, s.phase, s.trait, s.legacy.dawn, s.legacy.dusk, s.legacy.lamps, s.legacy.shade, s.legacy.skies, s.legacy.temper, s.legacy.mild, this.worldSig()].join(); }
  worldSig() { const s = this.s, w = this.g.world; return w && turned(s) ? [alive(s.world.total), s.world.given >= landPrice(LANDS.length - 1) ? 'all' : s.world.given, w.commons.status, !!w.commons.cloud.user].join() : ''; }
  /** The land that everybody waters, for who has come home. */
  page_world(pg) {
    const s = this.s, root = pg.root, C = this.g.world.commons, w = s.world, now = alive(w.total), i = Math.min(now, LANDS.length - 1), T = (k, ...a) => deep(['world', ...[k].flat()], ...a), gift = k => DECOR.flatMap(x => x.items).find(x => x.w === k).n, n = x => Math.floor(x).toLocaleString(getLang() ? 'en' : 'it');
    root.append(el(`<h3>${T('title')}</h3>`), el(`<p class="note">${esc(T(now < LANDS.length ? 'intro' : 'after'))}</p>`));
    const prize = k => (w.given >= landPrice(k) ? T('prize', pick(gift(k))) : T('price', pick(gift(k)), landPrice(k), n(w.given)));
    const card = el(`<div class="card world"><h4>${esc(T(['lands', i, 'n']))}</h4><b class="count">${now}/${LANDS.length}</b><p class="tale">${esc(T(['lands', i, now > i ? 'd' : 'w']))}</p><div class="meter"><i></i></div><p class="bar"></p><p class="effect">${esc(prize(i))}</p><p class="flasks"></p><p class="each"></p><p class="left"></p><p class="mine"></p></div>`), q = x => card.querySelector(x); root.append(card);
    pg.live.push(s => { const w = s.world; wide(q('.meter i'), now > i ? 100 : inLand(w.total) / LANDS[i] * 100); put(q('.bar'), T('bar', n(now > i ? LANDS[i] : inLand(w.total)), n(LANDS[i]))); for (const k of ['.meter', '.bar', '.mine']) q(k).hidden = !w.total && C.status !== 'ok'; put(q('.flasks'), `${T('flasks', n(w.pool + 1e-9), dropsMost(s))}.`); put(q('.each'), `${T('each', dropsEach(s))}.`); q('.left').hidden = C.status !== 'ok' || !C.on; put(q('.left'), `${T('left', C.room(s))}.`); put(q('.mine'), T('mine', n(w.given), n(w.total))); });
    if (!C.cloud.user) { const b = el(`<button class="buy" data-f="worldin">${t('onIn')}</button>`); b.onclick = () => this.g.world.signIn(); card.append(el(`<p>${esc(T('sign'))}</p>`), b); }
    else {
      if (C.status === 'closed' || C.status === 'error') card.append(el(`<p>${esc(T(C.status))}</p>`));
      const b = el('<button class="buy" data-f="pour"><span></span><small></small></button>'); b.onclick = () => this.g.world.pour(b); card.append(b);
      pg.live.push(s => { const x = C.ready(s); this.setBtn(b, T('pour'), C.busy ? T('wait') : x ? T('drops', x) : C.status === 'ok' && !C.room(s) ? T('tomorrow') : C.status === 'ok' ? T('walk') : '…', x > 0 && !C.busy); });
    }
    const list = el(`<details class="card deco" ${this.worldOpen ? 'open' : ''}><summary><h4>${T('list')}</h4><b>${now}/${LANDS.length}</b></summary>${LANDS.map((x, k) => `<div class="item ${k < now ? '' : 'off'}"><b>${esc(k <= now ? T(['lands', k, 'n']) : T('far'))}</b>${k < now ? `<p>${esc(T(['lands', k, 'd']))}</p><p class="need">${esc(prize(k))}</p>` : `<p class="need">${esc(T('need', k))}</p>`}</div>`).slice(0, Math.min(LANDS.length, now + 3)).join('')}</details>`); list.ontoggle = () => { this.worldOpen = list.open; }; root.append(list);
  }
  page_path(pg, d) {
    const s = this.s, root = pg.root, routes = REGIONS[d.region].routes;
    const top = el(`<div class="card"><h4>${esc(t('gen', petName(s.gen), s.gen))}</h4><div class="big"></div><div class="counts">${['walked', 'record', 'toSea'].map(k => `<div><b></b><span>${t(k)}</span></div>`).join('')}</div></div>`), way = top.querySelectorAll('.counts b'), who = TRAITS.find(x => x.id === s.trait), choose = routes && !s.legacy.fork && s.routes[d.region] == null;
    const fork = () => {
      root.append(el(`<h3>${t('fork')}</h3>`), el(`<p class="note">${s.legacy.fork ? t('bothRoads') : s.routes[d.region] != null ? t('chosen') : t('forkD')}</p>`)); const two = el('<div class="two"></div>'); root.append(two);
      routes.forEach((r, i) => { const on = s.legacy.fork || s.routes[d.region] === i, c = el(`<div class="card ${on ? 'picked' : ''}"><h4>${esc(pick(r.n))}</h4><p>${esc(pick(r.d))}</p><p class="effect">${fxText(E.routeFx(s, d.region)[i])}</p></div>`);
        if (choose) { const b = this.btn('', 'r' + i, () => E.chooseRoute(this.s, i) && 'song'); this.setBtn(b, t('choose'), '', true); c.append(b); } else if (!on) c.classList.add('locked'); two.append(c); });
    };
    if (choose) fork(); // a choice that waits comes first
    root.append(top); if (who) top.append(el(`<p class="trait"><b>${esc(pick(who.n))}</b> ${Object.entries(E.traitFx(s, who)).map(pct).join(', ')}</p>`));
    pg.live.push(s => { const n = x => Math.floor(x).toLocaleString(getLang() ? 'en' : 'it'); put(way[0], n(s.dist)); put(way[1], n(Math.max(s.record, s.dist))); put(way[2], n(Math.ceil(B.seaDistance - s.dist))); });
    pg.live.push((s, d) => put(top.children[1], s.sea ? t('resting') : `${fmt(d.speed * 3600)} ${t('perHour')}`));
    if (SKIES[s.sky]) { const n = E.skyOf(Date.now() + 864e5), now = new Date(); now.setUTCHours(24, 0, 0, 0); root.append(el(`<div class="card today"><h4>${t('sky')}: ${esc(pick(SKIES[s.sky].n))}</h4><p>${esc(pick(SKIES[s.sky].d))}</p><p class="effect">${skyText(s, s.sky)}</p><p>${t('skyNext', now.toLocaleTimeString(getLang() ? 'en' : 'it', { timeStyle: 'short' }), `${esc(pick(SKIES[n].n))}, ${skyText(s, n)}`)}</p></div>`)); }
    if (s.phase) { const n = s.phase === 'day' ? 'night' : 'day', at = new Date(E.phaseEnd(Date.now())).toLocaleTimeString(getLang() ? 'en' : 'it', { timeStyle: 'short' }); root.append(el(`<div class="card today"><h4>${t('phase_' + s.phase)}</h4><p>${t('phaseD_' + s.phase)}</p><p class="effect">${phaseText(s, s.phase)}</p><p>${t('phaseNext', at, `${t('phase_' + n)}, ${phaseText(s, n)}`)}</p></div>`)); }
    if (routes && !choose) fork();
    if (this.g.world && turned(s)) this.page_world(pg);
    if (!s.sea) { root.append(el(`<h3>${t('feed')}</h3>`)); const row = el(`<div class="row text"><div><h4></h4><p>${t('feedD')}</p></div></div>`), b = this.btn('', 'feed', () => E.feed(this.s) && 'buy'); row.append(b); root.append(row); const h = row.querySelector('h4');
      pg.live.push(s => { const c = E.feedCost(s); put(h, t('vigour', s.vigour)); this.setBtn(b, fmt(c, true), t('dew'), c <= s.dew); }); if (s.legacy.feeder) this.autoBox(root, ['feed', 'autoFeed']); }
    if (d.region > 0 || s.gen > 1 || s.time > 240) {
      const hd = el(`<div class="head"><h3>${t('keepers')}</h3><b></b></div>`); root.append(hd, el(`<p class="note">${t('keepersD')}</p>`)); pg.live.push((s, d) => put(hd.lastChild, t('freeK', Math.max(0, E.freeKeepers(s, d)))));
      const away = el('<p class="note"></p>'); root.append(away); pg.live.push(s => { const g = s.band, x = [g.lent && t('guestAway', g.lent.name, dur(Math.ceil(g.lent.t / 60) * 60)), g.guests.length && t('guestHere', g.guests.map(k => k.name).join(', '))].filter(Boolean).join(' '); away.hidden = !x; put(away, x); });
      ROLES.forEach((r, i) => { const row = el(`<div class="row"><img alt="" src="${this.g.icons[10 + i] ?? ''}"><div><h4>${pick(r.n)}</h4><p></p></div><div class="stepper"><button data-f="m${i}" aria-label="${t('remove', pick(r.n))}">−</button><b></b><button data-f="a${i}" aria-label="${t('add', pick(r.n))}">+</button></div></div>`), [m, n, a] = row.lastChild.children;
        m.onclick = () => this.g.act(() => E.assign(this.s, r.id, -1) && 'tap', m); a.onclick = () => this.g.act(() => E.assign(this.s, r.id, 1) && 'tap', a); root.append(row);
        pg.live.push((s, d) => { put(n, String(s.roles[r.id])); m.disabled = !s.roles[r.id]; a.disabled = E.freeKeepers(s, d) <= 0; const w = 1 + .12 * s.songs.work;
          put(row.querySelector('p'), i === 2 ? `${pick(r.e)} ${fmt(d.storyRate * 60)}/min` : `${pick(r.e)} +${Math.round((i ? B.guide : B.gardener) * w * E.crew(s, r.id) * 100)}%`); }); });
    }
    if (!s.sea) this.sums(pg, 'bonusPace', E.speedParts);
  }
  // ---- songs ----
  sig_songs(d) { return [this.s.gen, d.storyRate > 0].join(); }
  page_songs(pg, d) {
    pg.root.append(el(`<h3>${t('songs')}</h3>`), el(`<p class="note">${d.storyRate > 0 ? t('songsD') : t('noTeller')}</p>`));
    for (const x of SONGS) { const row = el(`<div class="row text"><div><h4>${esc(pick(x.n))}<em></em></h4><p>${esc(pick(x.e))}</p><p class="effect"></p><p class="refrain"></p></div></div>`), b = this.btn('story', 's' + x.id, () => { if (!E.buySong(this.s, x.id)) return false; if (this.s.songs[x.id] % B.refrainEvery === 0) this.toast(t('refrainNew', pick(x.n)), t('refrain', B.refrainEvery, pick(x.r))); return 'song'; }), em = row.querySelector('em'), sum = row.querySelector('.effect'), ref = row.querySelector('.refrain'); row.append(b); pg.root.append(row);
      pg.live.push((s, d) => { const c = E.songCost(s, x.id), left = c - s.stories; const lv = s.songs[x.id]; put(em, String(lv)); sum.hidden = !lv; put(sum, lv ? t('now', TOTAL[x.id](lv)) : ''); const n = E.refrains(s, x.id); put(ref, `${t('refrain', B.refrainEvery, pick(x.r))} ${t('refrainAt', n, (n + 1) * B.refrainEvery)}`); this.setBtn(b, fmt(c), left > 0 && d.storyRate > 0 ? dur(left / d.storyRate) : t('stories'), left <= 0); }); }
  }
  // ---- legacy ----
  sig_legacy(d) { const s = this.s; return [s.gen, turned(s) && alive(s.world.total), E.canHatch(s), s.sea, Object.values(s.legacy)].join(); }
  page_legacy(pg) {
    const s = this.s, root = pg.root, can = E.canHatch(s), egg = el(`<div class="card eggcard"><h4>${t('egg')}</h4><div class="big"></div><p></p></div>`), [, big, note] = egg.children; root.append(egg);
    if (can) { const gain = el('<p></p>'); egg.append(gain); const b = this.btn('memory', 'egg', () => { this.g.askHatch(); return 'tap'; }); this.setBtn(b, t('eggDo'), '', true); egg.append(b); pg.live.push((s, d) => { put(big, t('eggGain', fmt(E.memoriesFor(s, s.dist, d), true))); put(note, s.sea ? t('eggPearl') : t('eggNext', fmt(E.nextMemoryAt(s, d), true))); put(gain, t('memAfter', memBonus(s.memTotal), memBonus(s.memTotal + E.memoriesFor(s, s.dist, d)))); }); }
    else { big.remove(); put(note, t('eggLocked', B.hatchDistance)); }
    if (s.memTotal) { const c = el(`<div class="card"><h4>${t('memories')}</h4><div class="counts">${['memEarned', 'memSpent', 'memFree'].map(k => `<div><b></b><span>${t(k)}</span></div>`).join('')}</div><p class="effect"></p><p class="pearls"></p></div>`), n = c.querySelectorAll('.counts b'), [bonus, pearls] = c.querySelectorAll('p'); root.append(c);
      pg.live.push(s => { put(n[0], fmt(s.memTotal, true)); put(n[1], fmt(s.memTotal - s.memories, true)); put(n[2], fmt(s.memories, true)); put(bonus, t('memBonus', memBonus(s.memTotal))); pearls.hidden = !s.pearls; put(pearls, t('pearlsNow', s.pearls, times(B.pearlDew ** s.pearls), times(B.pearlSpeed ** s.pearls))); }); }
    root.append(el(`<p class="note">${t('eggPassive')}</p>`));
    BRANCHES.forEach((br, k) => { if (k > 2 && !turned(s)) return; root.append(el(`<h3>${pick(br)}</h3>`)); for (const l of LEGACY.filter(x => x.b === k)) { const lv = s.legacy[l.id], open = E.legacyOpen(s, l.id);
      const row = el(`<div class="row text ${open ? '' : 'locked'}"><div><h4>${esc(pick(l.n))}<em>${l.max > 1 ? `${lv}/${l.max}` : ''}</em></h4><p>${esc(pick(l.e))}</p>${lv && l.max > 1 && TOTAL[l.id] ? `<p class="effect">${t('now', TOTAL[l.id](lv))}</p>` : ''}</div></div>`); root.append(row);
      if (!open && l.lands) { row.firstChild.append(el(`<p>${esc(deep(['world', 'need'], E.landsFor(s, l.id)))}</p>`)); continue; }
      if (!open) { row.firstChild.append(el(`<p>${esc(t('needs', pick(LEGACY.find(x => x.id === l.req[0]).n), l.req[1]))}</p>`)); continue; }
      if (lv >= l.max) { row.append(el(`<span class="done">${t('maxed')}</span>`)); continue; }
      const b = this.btn('memory', 'l' + l.id, () => E.buyLegacy(this.s, l.id) && 'find'); row.append(b); pg.live.push(s => { const c = E.legacyCost(s, l.id); this.setBtn(b, fmt(c, true), t('memories'), c <= s.memories); }); } });
  }
  // ---- diary ----
  sig_diary() { const s = this.s; return [s.gen, s.relics.length, s.ach.length, E.regionAt(s.record), !!s.turn, turned(s), Object.values(s.deco), DECOR.flatMap(k => k.items).filter(x => x.w != null && E.decorOpen(s, x)).length, s.pet, s.pets.length, s.legacy.tame].join(); }
  page_diary(pg) {
    const s = this.s, root = pg.root, seen = E.regionAt(s.record); s.relics.forEach(i => { s.seen[(s.turn ? 'q' : 'r') + i] = 1; });
    this.kennel(pg); this.wardrobe(root);
    const list = (title, n, note, items) => { root.append(el(`<div class="head"><h3>${title}</h3><b>${n}</b></div>`)); if (note) root.append(el(`<p class="note">${note}</p>`)); root.append(el(`<div class="card list">${items.join('')}</div>`)); };
    const item = (on, n, d, x = '') => `<div class="item ${on ? '' : 'off'}">${x ? `<span>${x}</span>` : ''}<b>${esc(n)}</b><p>${esc(d)}</p></div>`;
    list(t('relics'), `${s.relics.length}/${RELICS.length}`, '', RELICS.map((r, i) => s.relics.includes(i) ? item(1, pick(r.n), s.turn ? deep(['relics', i]) : pick(r.d), fxText(r.fx)) : '').filter(Boolean).concat(s.relics.length < RELICS.length ? [item(0, '…', t('unknown'))] : []));
    list(t('places'), `${seen + 1}/${REGIONS.length}`, '', REGIONS.map((r, i) => i <= seen ? item(1, this.place(i), !s.turn || i === 8 ? pick(r.d) : deep(['places', i, turned(s) || i > s.turn.r ? 'd' : 'w'])) : '').filter(Boolean));
    list(t('feats'), `${s.ach.length}/${ACHIEVEMENTS.length}`, `${t('featsD')} ${t('now', plus(B.achievementDew * s.ach.length))}.`, ACHIEVEMENTS.map((a, i) => item(s.ach.includes(i), pick(a.n), this.featText(a))));
    list(t('ancestors'), s.gen - 1, t('allDew', fmt(s.stats.dew)), s.ancestors.length ? [...s.ancestors].reverse().map(a => item(1, petName(a.gen), t('ancRow', fmt(a.dist, true), dur(a.time), fmt(a.mem, true)) + (a.trait ? `. ${pick(TRAITS.find(x => x.id === a.trait).n)}` : '') + (a.sea ? `. ${t('sawSea')}` : ''))) : [item(1, petName(1), t('ancNone'))]);
  }
  /** Pets: general ones, then one for each kind in the garden. A closed one says what brings it. */
  kennel(pg) {
    const s = this.s, open = PETS.filter(x => E.petOpen(s, x)), now = PETS.find(x => x.id === s.pet), fresh = open.some(x => !s.seen['p' + x.id]); open.forEach(x => { s.seen['p' + x.id] = 1; });
    this.petsOpen ??= fresh || (open.length > 0 && !now); const box = el(`<details class="card deco pets" ${this.petsOpen ? 'open' : ''}><summary><h4>${t('pets')}${now ? `<em>${esc(pick(now.n))}</em>` : ''}</h4><b>${open.length}/${PETS.length}</b></summary><p>${t('petsD')} <span></span></p></details>`), rule = box.querySelector('p span'), pics = () => this.g.petIcons();
    const draw = () => { if (box.open) box.querySelectorAll('img').forEach(i => { const src = pics()[i.dataset.pet]; if (src) i.src = src; else i.style.visibility = 'hidden'; }); };
    box.ontoggle = () => { this.petsOpen = box.open; draw(); }; pg.root.append(box); pg.live.push(s => { const w = E.petWait(s); put(rule, w > 0 ? t('petNext', left(s, w)) : t('petRule', E.petHours(s))); });
    for (const [title, list] of [['petAll', PETS.filter(x => x.k == null)], ['petKinds', PETS.filter(x => x.k != null)]]) {
      box.append(el(`<h5>${t(title)}</h5>`)); if (title === 'petKinds') box.append(el(`<p>${t('petKindsD', share(1))}</p>`));
      for (const x of list) { const on = open.includes(x), mine = s.pet === x.id, need = x.k != null ? sub('feats_t', 'own', B.petOwn, this.visible(x.k) ? pick(PRODUCERS[x.k].n) : t('bedsWho')) : this.featText(ACHIEVEMENTS[x.a]);
        const row = el(`<div class="row ${on ? '' : 'locked'} ${mine ? 'mine' : ''}"><img alt="" data-pet="${x.id}"><div><h4>${esc(pick(x.n))}</h4>${x.k != null && !this.visible(x.k) ? '' : `<p class="effect">${esc(petText(s, x))}</p>`}<p>${esc(on ? pick(x.d) : need)}</p></div></div>`); box.append(row);
        if (mine) row.append(el(`<span class="done">${t('petOn')}</span>`)); else if (on) { const b = this.btn('', 'pet' + x.id, () => E.choosePet(this.s, x.id) && (this.g.greet(), 'find')); row.append(b); pg.live.push(s => { const w = E.petWait(s); this.setBtn(b, t('choose'), w > 0 ? t('petIn', left(s, w)) : '', !w); }); } }
    }
    draw();
  }
  /** Decorations, by place on her body. A closed one says which feat brings it. */
  wardrobe(root) {
    const s = this.s, here = x => x.w == null || turned(s), need = x => (x.w == null ? this.featText(ACHIEVEMENTS[x.a]) : (x.w <= alive(s.world.total) ? deep(['world', 'lands', x.w, 'n']) : deep(['world', 'far']))), all = DECOR.flatMap(k => k.items.filter(x => (x.a ?? x.w) != null && here(x))), box = el(`<details class="card deco" ${this.decoOpen ? 'open' : ''}><summary><h4>${t('deco')}</h4><b>${all.filter(x => E.decorOpen(s, x)).length}/${all.length}</b></summary><p>${t('decoD')}</p></details>`);
    box.ontoggle = () => { this.decoOpen = box.open; }; root.append(box);
    for (const k of DECOR) { const g = el('<div class="chips" role="group"></div>'); g.setAttribute('aria-label', pick(k.n)); box.append(el(`<h5>${esc(pick(k.n))}</h5>`), g);
      k.items.forEach((x, i) => { if (!here(x)) return; const open = E.decorOpen(s, x), c = Array.isArray(x.c) ? `hsl(${x.c[0] * 360} ${x.c[1] * 100 + 8}% ${Math.min(.8, x.c[2] + .12) * 100}%)` : x.c, b = el(`<button data-f="d${k.id}${i}" aria-pressed="${s.deco[k.id] === i}" ${open ? '' : 'disabled'}>${c ? `<i style="background:${c}"></i>` : ''}<span>${esc(pick(x.n))}${open ? '' : `<small>${esc(need(x))}</small>`}</span></button>`);
        b.onclick = () => this.g.act(() => { const ok = E.decorate(this.s, k.id, i); if (ok) this.g.seen(); return ok && 'tap'; }); g.append(b); }); }
  }
  featText(a) { const x = a.t === 'own' ? pick(PRODUCERS[a.p].n) : a.t === 'region' ? this.place(a.v) : ''; return sub('feats_t', a.t, a.v, x); }

  /** Every frame: the main counter runs smoothly between refreshes. */
  count() { const s = this.s, back = turning(s); put(this.big ??= $('.dew b'), back ? fmt(owed(s)) : fmt(s.dew, s.dew >= 100)); }
  flash(b) { const r = b.closest('.row, .card') ?? b; r.classList.remove('flash'); void r.offsetWidth; r.classList.add('flash'); }

  // ---- messages ----
  banner(h, p) { $('#banner').replaceChildren(el(`<div><h2>${esc(h)}</h2><p>${esc(p)}</p></div>`)); clearTimeout(this.bt); this.bt = setTimeout(() => $('#banner').replaceChildren(), 9000); }
  /** Messages wait their turn: one at a time on phones, two on wide screens. */
  toast(h, p) { (this.waiting ??= []).push([h, p]); if (this.waiting.length > 8) this.waiting.splice(1, 1); this.nextToast(); }
  /** Take back the messages with this title. */
  untoast(h) { this.waiting = (this.waiting ?? []).filter(x => x[0] !== h); for (const x of [...$('#toasts').children]) if (x.firstChild.textContent === h) x.remove(); }
  nextToast() {
    const box = $('#toasts'), room = innerWidth > 900 ? 2 : 1; if (box.children.length >= room || !this.waiting.length) return;
    const [h, p] = this.waiting.shift(), x = el(`<div class="toast"><b>${esc(h)}</b><small>${esc(p)}</small></div>`); box.append(x);
    setTimeout(() => { x.remove(); this.nextToast(); }, this.waiting.length > 2 ? 3000 : 6000); this.nextToast();
  }
  float(text, x, y) { const f = $('#floats'); if (f.children.length > 24) return; const b = el(`<b style="left:${x + Math.random() * 24 - 12}px;top:${y - 14}px">${esc(text)}</b>`); f.append(b); setTimeout(() => b.remove(), 1100); }
  /** Title and close button of the long menus: both stay in view. */
  top(title) { return `<header><h2>${title}</h2><button class="round" data-v="ok" aria-label="${t('close')}">${ICON.x}</button></header>`; }
  /** The browser reports a closed dialog a little later, and a new one may open before that: then `settle` gives the old answer, so it is not lost. */
  dialog(html, cls = '', { sticky = false } = {}) {
    const d = $('#dialog'); if (d.open) d.close(); else this.settle?.(); d.className = cls; d.innerHTML = html; d.oncancel = e => { if (sticky) e.preventDefault(); }; d.onclick = e => { if (e.target === d && !sticky) d.close(); }; d.showModal();
    return new Promise(done => { this.settle = () => done(d.returnValue); d.onclose = () => { if (!d.open) done(d.returnValue); }; /* the event of a dialog just replaced arrives late: skip it */ d.returnValue = ''; d.querySelectorAll('[data-v]').forEach(b => { b.onclick = () => { d.close(b.dataset.v); done(b.dataset.v); }; }); });
  }
}
