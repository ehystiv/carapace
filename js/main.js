// Wires rules, scene, sound, interface and storage together.
import { BALANCE as B, REGIONS, RELICS, ACHIEVEMENTS, SKIES, DECOR, PETS } from './data.js';
import * as E from './engine.js';
import * as store from './store.js';
import { t, sub, pick, fmt, dur, setLang, getLang, deep } from './text.js';
import { turning, turned, beginTurn, owed, pour, alive, LANDS, DEEP_BALANCE } from './deep.js';
import { UI, $, petName, fxText, skyText, phaseText, petText, traitHtml } from './ui.js';
import { NEWS, latest, unread } from './news.js';
import { Audio } from './audio.js';
import { Cloud } from './cloud.js';
import { Copies } from './copies.js';
import { Band, ACTIVE, cleanCode, weekOf, trip, nearby, placed } from './friends.js';
import { Commons } from './commons.js';
import { lookOf } from './look.js';
import { Caravan, tint, shellOf } from './caravan.js';

// The host ignores ?v=, so an old page kept by the browser can receive this newer code. Get the matching page and style.
const BUILD = 'dev', styled = () => getComputedStyle(document.documentElement).getPropertyValue('--build').includes(BUILD);
if (BUILD !== 'dev') {
  const link = document.querySelector('link[rel=stylesheet]'), old = !link.href.endsWith('?v=' + BUILD); let again = false;
  if (old) try { again = sessionStorage.getItem('carapace-build') !== BUILD; sessionStorage.setItem('carapace-build', BUILD); } catch { /* no storage: only the style is replaced */ }
  if (again) { location.reload(); await new Promise(() => {}); }
  if (old || !styled()) await new Promise(r => { const l = link.cloneNode(); l.href = `css/style.css?v=${BUILD}&r=${Date.now()}`; l.onload = () => { link.remove(); r(); }; l.onerror = r; link.after(l); });
}

const prefs = store.prefs(); setLang(prefs.lang);
const loaded = store.load(), found = loaded.fresh ? NaN : loaded.state.last;
const audio = new Audio(prefs);
const small = matchMedia('(max-width: 900px)');
let stage = null, PALETTE = null, frozen = false, started = false, fading = false, seaPending = false, homePending = 0, awake = false, queue = [];

const game = {
  state: loaded.state, prefs, icons: [], spiritHere: false,
  setPref(k, v) { prefs[k] = v; store.savePrefs(prefs); },
  muted: () => !prefs.music && !prefs.sfx,
  toggleMute() { if (this.muted()) { prefs.music = prefs.oldMusic ?? .5; prefs.sfx = prefs.oldSfx ?? .6; } else { prefs.oldMusic = prefs.music; prefs.oldSfx = prefs.sfx; prefs.music = prefs.sfx = 0; } store.savePrefs(prefs); audio.start(); audio.levels(); },
  act(f, b) { const vig = this.state.vigour, r = f(); if (r && this.state.vigour > vig) stage?.feed(); if (r && b) ui.flash(b); audio.play(r || 'no'); if (r) { cloud.touch(); dress(); } ui.refresh(); },
  tap(x, y) { cloud.touch(); const back = turning(this.state), v = back ? pour(this.state, undefined, on) : E.tap(this.state); if (back) this.state.stats.taps++; audio.play('tap'); if (back) stage?.rain(); if (x == null) { const p = stage?.tapAnywhere(); const r = $('.gather').getBoundingClientRect(); x = p?.x ?? r.left + r.width / 2; y = p?.y ?? r.top; } ui.float((back ? '−' : '+') + fmt(v), x, y); ui.refresh(); },
  catchSpirit(x, y) {
    if (!this.spiritHere) return; cloud.touch(); this.spiritHere = false; const back = turning(this.state), r = back ? { k: 'pour', v: pour(this.state, DEEP_BALANCE.spiritSeconds, on) } : E.catchSpirit(this.state, Math.random()); if (back) this.state.stats.spirits++; nextSpirit();
    if (stage && x == null) ({ x, y } = stage.project(stage.spirit.position)); stage?.hideSpirit(true); audio.play('spirit');
    const n = r.k === 'rain' || r.k === 'wind' ? dur(r.v) : fmt(r.v); const text = back ? deep(['gift'], n) : t({ dew: 'gDew', rain: E.snowing(this.state) ? 'gSnow' : 'gRain', wind: 'gWind', story: 'gStory' }[r.k], n); ui.toast(text, ''); ui.refresh();
  },
  /** Pictures of the pets, by id. Drawn the first time somebody looks at them. */
  petIcons() { if (!stage) return {}; if (!this.pets) { const l = stage.icons(PETS.map(x => x.id)); this.pets = Object.fromEntries(PETS.map((x, i) => [x.id, l[i]])); } return this.pets; },
  greet() { cloud.touch(); dress(); stage?.greet(); },
  settings, askHatch, seen: () => band.soon(), drop: (i, who) => stage?.drop(i, who),
};
const ui = new UI(game);
Object.defineProperty(window, 'carapace', { value: { game, engine: E, get stage() { return stage; } } }); // handy in the console

// ---- scene ---------------------------------------------------------------
async function openScene() {
  try {
    const [{ Stage }, w] = await Promise.all([import('./scene/stage.js'), import('./scene/world.js')]);
    PALETTE = w.PALETTE;
    const low = prefs.low ?? ((navigator.hardwareConcurrency || 8) <= 4 && small.matches);
    stage = new Stage($('#scene'), { low });
    game.icons = stage.icons();
    stage.onTap = (x, y) => game.tap(x, y); stage.onSpirit = (x, y) => game.catchSpirit(x, y);
    stage.onSpiritGone = () => { game.spiritHere = false; nextSpirit(); ui.refresh(); };
    stage.onMate = id => { const f = band.friends.find(x => x.id === id); if (f) ui.toast(f.name, t('bandAt', fmt(f.dist, true), ui.place(E.regionAt(f.dist)))); };
    stage.onStep = () => audio.play('step'); stage.onEgg = what => ({ knock: () => audio.play('crack'), burst: () => { audio.play('crack'); audio.play('hatch'); }, land: () => { audio.play('step'); audio.play('find'); } })[what]?.();
  } catch (err) { console.error(err); document.body.classList.add('noscene'); ui.toast('3D', t('noGL')); }
  look(true); dress(false); ui.refresh(true);
}
/** What she looks like: by birth each generation has its own shade. */
const outfit = s => { const o = Object.fromEntries(DECOR.map(k => [k.id, k.items[s.deco[k.id]] ?? k.items[0]])); return { color: o.shell.c ?? [E.birthHue(s.gen)], rim: s.deco.rim, head: s.deco.head, neck: s.deco.neck, lamp: o.lamp.c, mood: s.trait }; };
const ACCENT = { 6: '#bda9ff' }, SKY = { 5: '#24406e', 7: '#4a4a78', 8: '#1f5a78' };
function look(now = false) {
  const r = E.regionAt(game.state.dist); audio.region = r; tide(); stage?.world.setRegion(r, now);
  if (stage) { const s = game.state, T = s.turn, w = stage.world; stage.face(turning(s) ? -1 : 1, now); w.dir = stage.dir; stage.swim = turned(s) && s.sea && !s.own.some(Boolean); if (!stage.swim) stage.pod(false); else if (!homePending) stage.pod(true); w.planted = T ? [...T.land] : []; w.hurry = 1; tide(); }
  audio.back = turning(game.state);
  if (PALETTE) { const st = document.documentElement.style; st.setProperty('--sky', SKY[r] ?? PALETTE[r].top); st.setProperty('--accent', ACCENT[r] ?? PALETTE[r].low); }
}
function tide() { // what the land looks like, and how high the water stands
  if (!stage) return; const s = game.state, T = s.turn, w = stage.world;
  for (let i = 0; i < 8; i++) w.bloom[i] = !T ? 0 : T.done || i > T.r ? 1 : i === T.r ? T.p * .85 : 0;
  if (T && !T.done) w.planted[T.r] = T.here.map(n => +(n > 0));
  w.wantLevel = s.sea && !turned(s) ? -.5 - Math.min(1, s.shore / 1800) * 1.1 : -.5;
}
function dress(animate = true) { if (!stage) return; if (!fading) tide(); stage.wear(outfit(game.state), animate && started && !fading); stage.setGarden(game.state.own, animate, game.state.beds); stage.setKeepers(game.state.roles, turning(game.state) ? 0 : game.state.band.guests.length, game.state.pet); }
/** Friends close to us on the journey: their tortoises show in the distance. */
function mates() { const s = game.state; stage?.mates.set(turning(s) ? [] : nearby(placed(band.friends, s).filter(f => !f.home), s.dist).map(({ f, gap }) => ({ id: f.id, gap, look: f.look, wear: { color: shellOf(f), ...f.look, lamp: DECOR[4].items[f.look?.lamp ?? 0].c } }))); }
const nextSpirit = () => { game.state.spiritIn = (B.spiritMin + Math.random() * (B.spiritMax - B.spiritMin)) / E.derive(game.state).mult.spirit; };

const newPet = x => ui.toast(t('petCame', pick(x.n)), `${petText(game.state, x)}. ${t('petGo')}`);
// ---- what the rules report -----------------------------------------------
function on(k, v) {
  if (k === 'region') { look(); if (v < E.LAST_REGION) { ui.banner(ui.place(v), turned(game.state) ? deep(['places', v, 'd']) : pick(REGIONS[v].d)); ui.toast(t('keepers'), t('newKeeper')); } audio.play('find'); stage?.celebrate(); }
  if (k === 'relic') { ui.toast(`${t('foundRelic')}: ${pick(RELICS[v].n)}`, `${pick(RELICS[v].d)} ${fxText(RELICS[v].fx)}`); audio.play('find'); }
  if (k === 'ach') { const x = DECOR.flatMap(d => d.items.filter(i => i.a === v).map(i => `${pick(d.n)}, ${pick(i.n)}`))[0]; ui.toast(`${t('feat')}: ${pick(ACHIEVEMENTS[v].n)}`, ui.featText(ACHIEVEMENTS[v]) + (x ? `. ${t('decoNew', x)}` : '')); PETS.filter(p => p.a === v).forEach(newPet); }
  if (k === 'pet') newPet(PETS.find(p => p.id === v));
  if (k === 'healed' && v > 0) { look(); ui.banner(deep(['places', v, 'h']), deep(['healedD'])); audio.play('find'); stage?.celebrate(); }
  if (k === 'back') ui.toast(t('guestBack', v.name), gained(v));
  if (k === 'home') homePending = v;
  if (k === 'sea') { if (v) seaPending = true; else { look(); ui.banner(ui.place(8), pick(REGIONS[8].d)); }; }
}

/** Time away, with the amount given back when that applies. */
function catchUp(s, now) { const back = turning(s), a = back ? owed(s) : 0, sum = E.offline(s, now); if (sum && back) sum.back = a - owed(s); return sum; }
async function comeBack(sum) {
  look(true); dress(false); ui.refresh();
  if (!sum) return;
  if (sum.small) { for (const [k, v] of sum.events) on(k, v); return; }
  for (const [k, v] of sum.events) { if (k === 'sea' && v) seaPending = true; if (k === 'home') homePending = v; if (k === 'back') on(k, v); }
  // A message that goes away by itself: what she gained, how far she walked, what she found.
  if (sum.back != null) { const live = sum.events.filter(e => e[0] === 'healed').map(e => deep(['places', e[1], 'h'])); if (!homePending) ui.toast(t('away'), [deep(['away'], dur(sum.away)), deep(['back'], fmt(sum.back)), ...live].join(' ')); return; }
  const rel = sum.events.filter(e => e[0] === 'relic').map(e => pick(RELICS[e[1]].n)), reg = sum.events.filter(e => e[0] === 'region').map(e => pick(REGIONS[e[1]].n)), found = [...reg, ...rel];
  ui.toast(t('away'), [t('awayD', dur(sum.away)), sum.away > sum.used + 60 && t('awayCap', dur(sum.used)), `+${fmt(sum.dew)} ${t('dew')}.`, sum.stories >= .1 && `+${fmt(sum.stories)} ${t('stories')}.`, `${t('awayWalk', fmt(sum.dist))}.`, found.length && `${t('awayFound', found.join(', '))}.`].filter(Boolean).join(' '));
}

// ---- dialogs ---------------------------------------------------------------
async function intro() {
  document.body.classList.add('intro');
  if (stage) { Object.assign(stage.orbit, { a: 1.15, h: .5, d: 44 }); stage.shotK = .45; }
  // Someone who is not signed in may already have a game online: offer both ways in.
  const ask = cloud.on && !cloud.user && !cloud.meta.uid;
  const v = await ui.dialog(`<h1>Carapace</h1><p class="tag">${t('tagline')}</p><div class="tale">${t('intro').map(x => `<p>${x}</p>`).join('')}</div>${ask ? `<p class="note">${t('onFirst')}</p>` : ''}<div class="actions">${ask ? `<button class="buy second" data-v="in">${t('onIn')}</button>` : ''}<button class="buy" data-v="go">${t(ask ? 'onNew' : 'start')}</button></div>`, 'scene', { sticky: true });
  if (v === 'in') { if (!await signIn()) return intro(); for (let i = 0; i < 30 && !cloud.linked && cloud.status !== 'error'; i++) await wait(200); } // the online game, if any, takes over as soon as this scene ends
  document.body.classList.remove('intro'); audio.start(); if (stage) stage.shotK = 6;
}
async function ending() {
  const s = game.state; document.body.classList.add('intro'); look(true); audio.play('big'); stage?.celebrate();
  await ui.dialog(`<h2>${t('endT')}</h2><div class="tale">${t('end').map(x => `<p>${x}</p>`).join('')}</div><p>${t('endStats', dur((Date.now() - s.created) / 1000), s.gen, s.stats.spirits)}</p><p>${t('endMore')}</p><div class="actions"><button class="buy" data-v="go">${t('endGo')}</button></div>`, 'scene');
  document.body.classList.remove('intro');
}
async function askHatch() {
  const s = game.state, m = E.memoriesFor(s), advise = Math.ceil(Math.max(8, s.memTotal * .5));
  const v = await ui.dialog(`<h2>${t('egg')}</h2><p>${t('eggD')}</p><p class="big">${t('eggGain', fmt(m, true))}</p>${s.sea ? `<p>${t('eggPearl')}</p>` : m < advise ? `<p><b>${t('eggTip', fmt(advise, true))}</b></p>` : ''}<div class="actions"><button class="plain" data-v="">${t('cancel')}</button><button class="buy memory" data-v="yes">${t('eggDo')}</button></div>`);
  if (v !== 'yes' || fading || !E.canHatch(game.state)) return;
  fading = true; cloud.touch(); const old = petName(s.gen); audio.play('big');
  $('#veil').innerHTML = `<div><h2>${t('hatchT')}</h2>${t('hatch', old, petName(s.gen + 1)).map(x => `<p>${x}</p>`).join('')}</div>`; $('#veil').classList.add('on');
  if (s.sea && !s.turn) return tale(s, old);
  await wait(2600); E.hatch(s); save(); game.spiritHere = false; stage?.hideSpirit(false); nextSpirit(); stage?.pod(false); look(true); dress(false); ui.show('legacy'); ui.refresh(true); document.body.classList.add('intro');
  if (stage) { const born = stage.hatchEgg(); $('#veil').classList.remove('on'); await born; } else await wait(1500);
  document.body.classList.remove('intro'); $('#veil').classList.remove('on'); s.last = Date.now(); fading = false;
}
/** An heir shows her character: the player picks one of three. */
async function askTrait() {
  const s = game.state, v = await ui.dialog(`<h2>${t('traitT', petName(s.gen))}</h2><p class="note">${t('traitD')}</p><div class="traits">${E.traitsFor(s).map(x => `<button class="card" data-v="${x.id}">${traitHtml(s, x)}</button>`).join('')}</div>`, '', { sticky: true });
  if (game.state !== s || !E.chooseTrait(s, v)) return; cloud.touch(); audio.play('find'); dress(); if (stage) stage.pet.happy = 2; save(); ui.refresh(true);
}
/** One caption at a time, over the bare scene. */
function caption(html, button) { $('#caption')?.remove(); const c = document.createElement('div'); c.id = 'caption'; c.setAttribute('aria-live', 'polite'); c.innerHTML = `<p>${html}</p><button class="buy">${button}</button>`; document.body.append(c); return new Promise(r => { const b = c.querySelector('button'); b.onclick = () => { c.remove(); r(); }; b.focus({ preventScroll: true }); }); }
async function tale(s, name) {
  const veil = $('#veil'), line = async (x, ms) => { veil.innerHTML = `<div><p>${x}</p></div>`; await wait(ms); };
  audio.hushed = true; audio.levels(); await wait(5200); await line('', 1600); await line(deep(['wake'], name), 2800); await line(deep(['noEgg']), 2800);
  document.body.classList.add('intro'); const w = stage?.world, say = (i, ...a) => caption(deep(['scene', i], ...a), deep(['next']));
  if (w) { w.setRegion(8, true); w.level = w.wantLevel = -.6; } veil.classList.remove('on'); await wait(1600);
  if (w) w.wantLevel = -5.5; stage?.shot(-.25, .3, 34, .5); await say(0); stage?.shot(.55, .08, 24, .5); await say(1);
  veil.innerHTML = ''; veil.classList.add('on'); await wait(1500); audio.region = 0; if (w) { w.setRegion(0, true); const st = document.documentElement.style; st.setProperty('--sky', PALETTE[0].top); st.setProperty('--accent', PALETTE[0].low); } veil.classList.remove('on'); await wait(700);
  const views = { 2: [-.35, .16, 36], 3: [.2, .3, 31], 4: [.6, .12, 27], 5: [.1, .42, 20], 6: [-.75, .62, 25] };
  for (let i = 2; i < 7; i++) { stage?.shot(...views[i], .7); await say(i); }
  stage?.shot(.35, .1, 33, .7);
  await caption(`${deep(['scene', 7], s.gen)}<b>${fmt(s.stats.dew)}</b>${t('dew')}`, deep(['next']));
  awake = true; stage?.face(-1); if (w) w.dir = -1; await caption(deep(['scene', 8]), deep(['turn']));
  beginTurn(s, E.derive(s).keepers); awake = false; audio.hushed = false; audio.start(); audio.levels(); s.last = Date.now(); game.spiritHere = false; nextSpirit(); save();
  stage?.shot(); document.body.classList.remove('intro'); look(); dress(false); ui.show('garden'); ui.refresh(true); fading = false;
}
async function homecoming(total) {
  const s = game.state; document.body.classList.add('intro'); look(true); if (stage) { stage.world.level = -5; stage.dip = 0; stage.setGarden(s.own, false, s.beds); stage.setKeepers(s.roles); } audio.play('big');
  await ui.dialog(`<h2>${deep(['endT'])}</h2><div class="tale">${deep(['end']).map(x => `<p>${x}</p>`).join('')}</div><p>${deep(['endD'], fmt(total))}</p><div class="actions"><button class="buy" data-v="go">${deep(['endGo'])}</button></div>`, 'scene');
  stage?.pod(true); stage?.shot(-.35, .1, 34, .25); await wait(11000); stage?.shot(); document.body.classList.remove('intro'); ui.show('legacy'); ui.refresh(true);
}
/** The Ko-fi page of the author. Empty: the settings do not show it. */
const KOFI = 'https://ko-fi.com/ehystiv';
function settings() {
  const low = stage ? stage.low : !!prefs.low;
  ui.dialog(`${ui.top(t('settings'))}
    <section class="group">
      <div class="field"><span>${t('lang')}</span><div class="seg"><button data-l="0" aria-pressed="${!getLang()}">Italiano</button><button data-l="1" aria-pressed="${!!getLang()}">English</button></div></div>
      <label class="field">${t('music')}<input type="range" min="0" max="1" step=".05" value="${prefs.music}" data-p="music"></label>
      <label class="field">${t('sfx')}<input type="range" min="0" max="1" step=".05" value="${prefs.sfx}" data-p="sfx"></label>
      <div class="field"><span>${t('quality')}<small>${t('qNote')}</small></span><div class="seg"><button data-q="0" aria-pressed="${!low}">${t('qHigh')}</button><button data-q="1" aria-pressed="${low}">${t('qLow')}</button></div></div>
      <div class="field"><span>${t('news')}<small>${pick(NEWS[0].n)}</small></span><button class="buy second${unread(prefs.news) ? ' dot' : ''}" data-a="news">${t('newsRead')}</button></div>
    </section>
    <section class="group" id="online" hidden></section>
    <section class="group" id="copies" hidden></section>
    <section class="group" id="app-install" hidden></section>
    ${KOFI ? `<section class="group"><h3>${t('kofi')}</h3><p class="note">${t('kofiD')}</p><a class="buy second" href="${KOFI}" target="_blank" rel="noopener">${t('kofiDo')}</a></section>` : ''}
    <details class="group"><summary>${t('backup')}</summary><p class="note">${t('saveD')}</p><button class="buy second" data-a="export">${t('exportB')}</button>
      <textarea aria-label="${t('paste')}" placeholder="${t('paste')}" spellcheck="false"></textarea><button class="buy second" data-a="import">${t('importB')}</button><p class="status" role="status"></p></details>
    <details class="group"><summary>${t('wipe')}</summary><div class="field"><span>${t('reset')}<small>${t('resetD')}</small></span><button class="buy danger" data-a="reset">${t('wipeDo')}</button></div>
      <div class="field" id="erase" hidden><span>${t('onErase')}<small>${t('onEraseS')}</small></span><button class="buy danger" data-o="erase">${t('wipeDo')}</button></div></details>
    <p class="note foot">${t('credits')} ${link()}</p>`, 'menu');
  const d = $('#dialog'), box = d.querySelector('textarea'), say = x => { d.querySelector('.status').textContent = x; };
  d.querySelectorAll('[data-l]').forEach(b => { b.onclick = () => { game.setPref('lang', +b.dataset.l); setLang(prefs.lang); ui.build(); settings(); }; });
  d.querySelectorAll('[data-p]').forEach(i => { i.oninput = () => { game.setPref(i.dataset.p, +i.value); audio.start(); audio.levels(); ui.mute(); }; });
  d.querySelectorAll('[data-q]').forEach(b => { b.onclick = () => { game.setPref('low', b.dataset.q === '1'); save(); location.reload(); }; });
  online(); spare(); if (cloud.user) copies.sync(); offerApp();
  d.querySelector('[data-a=news]').onclick = news;
  d.querySelector('[data-a=export]').onclick = async () => { save(); const x = store.encode(game.state); box.value = x; try { await navigator.clipboard.writeText(x); say(t('copied')); } catch { box.select(); say(t('copyFail')); } };
  d.querySelector('[data-a=import]').onclick = () => { try { swap(store.decode(box.value)); cloud.touch(); say(t('imported')); } catch { say(t('importBad')); } };
  d.querySelector('[data-a=reset]').onclick = async () => { const v = await ui.dialog(`<h2>${t('reset')}</h2><p>${t('resetQ')}</p>${cloud.user ? `<p>${t('resetOnline')}</p>` : ''}<div class="actions"><button class="plain" data-v="">${t('cancel')}</button><button class="buy" data-v="yes">${t('resetYes')}</button></div>`); if (v === 'yes') { store.wipe(); swap(E.newGame()); cloud.touch(); await intro(); } };
}
/** What changed in the game. Opening it counts as reading it. */
const newsRead = () => { game.setPref('news', latest()); ui.newsDot(); };
function news() {
  const day = x => new Date(x).toLocaleDateString(getLang() ? 'en' : 'it', { dateStyle: 'long', timeZone: 'UTC' });
  newsRead(); return ui.dialog(`${ui.top(t('news'))}${NEWS.map(x => `<section class="group"><h3>${pick(x.n)}</h3><time datetime="${x.date}">${day(x.date)}</time>${x.d.map(p => `<p>${pick(p)}</p>`).join('')}</section>`).join('')}`, 'menu news');
}
function swap(s) { queue = []; homePending = 0; seaPending = false; game.state = s; game.spiritHere = false; stage?.hideSpirit(false); comeBack(catchUp(s, Date.now())); ui.tab = 'garden'; ui.show('garden'); ui.refresh(true); band.wake(); commons.wake(); save(); }

// ---- online save -----------------------------------------------------------
const cloud = new Cloud({
  save() { save(); return E.serialize(game.state); }, last: () => game.state.last,
  blank: () => game.state.gen === 1 && !game.state.turn && game.state.stats.dew < 100,
  check: x => { try { E.deserialize(x); return true; } catch { return false; } },
  /** Take the online game. If ours went on by itself, first keep it as a spare copy; if that fails, change nothing. */
  async pull(x, fork, still) {
    if ($(fork ? '#online, #band' : '#band')) $('#dialog').close(); await calm(); if (!still()) return false;
    const keep = (fork || cloud.touched) && !cloud.game.blank();
    if (keep && !copies.add(cloud.game.save(), cloud.owner ?? cloud.user.uid) && !await copies.sync()) return false;
    if (!still()) return false;
    ui.untoast(t('away')); swap(E.deserialize(x)); ui.toast(t('online'), t(keep ? 'onForked' : 'onTaken')); if (keep) copies.sync(); return true;
  },
  gone() { ui.toast(t('online'), t('onGone')); online(); }, changed() { online(); if (who !== cloud.user?.uid) { who = cloud.user?.uid; copies.reset(); band.reset(); commons.reset(); if (!who) company(0); } if (cloud.linked && band.status === 'wait' && !band.running && band.clock === Infinity) band.refresh(); caravan.changed(); },
  async leaving() { await commons.close(); await band.close(); await copies.erase(); },
});
const copies = new Copies(cloud, () => spare());
// ---- the caravan -------------------------------------------------------------
let who; // whose caravan is loaded
const company = n => { Object.assign(game.state.band, { n: Math.min(B.bandMost, n), at: Date.now() }); };
/** Friends count for three days after the last time we heard from them. */
function lonely() { const b = game.state.band, w = weekOf(band.now()); if (b.week !== w) { b.week = w; b.walk = 0; } if (b.n && Date.now() - b.at > ACTIVE) b.n = 0; }
const gained = r => t(r.k === 'story' ? 'gainStory' : 'bandThanksD', fmt(r.v));
/** Did we just walk past something a friend left? `d` is how far we had looked. */
function lookAround() {
  const s = game.state, b = s.band; if (turning(s)) { b.d = s.dist; return; } if (s.dist < b.d) b.d = 0; if (band.status !== 'ok') return;
  for (const f of band.friends) for (const x of f.traces ?? []) {
    const key = f.id + ':' + x.id; if (x.dist <= b.d || x.dist > s.dist || b.found.includes(key)) continue;
    b.found = [...b.found, key].slice(-90); const v = E.traceFound(s); ui.toast(t('traceMet', f.name), t('traceGain', sub('phrase', x.phrase), fmt(v))); audio.play('find'); stage?.sign(tint(f)); band.tell(f.id); caravan.marks();
  }
  b.d = s.dist;
}
const band = new Band(cloud, {
  found(names) { const s = game.state; for (const n of names) ui.toast(t('traceSeen', n), turning(s) ? deep(['gift'], fmt(pour(s, B.thanksTime, on))) : gained(E.tales(s, B.traceStories))); save(); },
  trip() { const s = game.state, j = trip(s.band.walk, band.friends, s.band.week, band.now(), B.tripStages); if (!band.old && j.on && j.sum >= j.goal) { const n = E.takePrize(s, s.band.week); if (n) { ui.toast(t('trip'), t('tripWon', fmt(n, true))); audio.play('big'); stage?.celebrate(); save(); } } },
  band: () => game.state.band, count: company, changed: () => { caravan.changed(); },
  place() { const s = game.state; return { dist: Math.floor(s.sea || turning(s) ? B.seaDistance : s.dist), gen: s.gen, week: s.band.week, walk: Math.min(1e4, Math.floor(s.band.walk * 10)), shell: s.deco.shell, look: lookOf(s) }; },
  thanks(names) { const s = game.state; for (const n of names) ui.toast(t('bandThanks', n), turning(s) ? deep(['gift'], fmt(pour(s, B.thanksTime, on))) : t('bandThanksD', fmt(E.giftThanks(s, 1)))); save(); },
  news(gifts, asks) { for (const x of asks) ui.toast(t('bandHello', x.name), t('bandGo')); for (const x of gifts) ui.toast(t(x.kind === 'helper' ? 'bandKeeper' : 'bandGift', x.name), t('bandGo')); if (gifts.length + asks.length) audio.play('find'); },
});
const caravan = new Caravan({
  cloud, band, ui, place: i => ui.place(i), invite: '',
  async signIn() { if (await signIn()) await settled(); caravan.open(); },
  gift(x) { cloud.touch(); const s = game.state; let text; if (x.kind === 'helper' && !turning(s)) { E.welcome(s, x.name); dress(); audio.play('find'); save(); return t('guestIn', x.name); } if (turning(s)) text = deep(['gift'], fmt(pour(s, DEEP_BALANCE.spiritSeconds, on))); else { const r = E.openGift(s, x.kind); text = t({ rain: E.snowing(s) ? 'gSnow' : 'gRain', wind: 'gWind', story: 'giftStory' }[r.k], r.k === 'story' ? fmt(r.v) : dur(r.v)); } audio.play('spirit'); save(); return text; },
});
if (cloud.on) game.caravan = caravan;
// ---- what all players do together (hidden part) ------------------------------
const commons = new Commons(band, { state: () => game.state, heard: worldNews, changed: () => ui.refresh() });
if (cloud.on) game.world = { commons, signIn, async pour(b) { const n = await commons.pour(); if (!n) { audio.play('no'); return; } if (b.isConnected) ui.flash(b); cloud.touch(); stage?.rain(); audio.play('song'); save(); cloud.push(); ui.refresh(); } };
/** Hear the newest count, and tell what it brought: lands, rewards, and the end of it all. */
function worldNews(change) {
  const s = game.state, open = () => DECOR.flatMap(k => k.items.filter(x => x.w != null && E.decorOpen(s, x))), had = open(), w = s.world; change(s);
  const now = alive(w.total), n = now - w.lands; w.lands = Math.max(w.lands, now);
  if (n === 1 && now < LANDS.length) { ui.banner(deep(['world', 'lands', now - 1, 'h']), deep(['world', 'lands', now - 1, 'd'])); audio.play('big'); stage?.celebrate(); }
  else if (n > 0 && now < LANDS.length) ui.toast(deep(['world', 'title']), deep(['world', 'many'], now));
  else if (n > 0) queue.push(rainfall);
  for (const x of open().filter(x => !had.includes(x))) ui.toast(t('deco'), t('decoNew', pick(x.n)));
  save();
}
async function rainfall() {
  const w = game.state.world; document.body.classList.add('intro'); look(true); audio.play('big'); stage?.celebrate(); const drops = setInterval(() => stage?.rain(), 700);
  await ui.dialog(`<h2>${deep(['world', 'endT'])}</h2><div class="tale">${deep(['world', 'end']).map(x => `<p>${x}</p>`).join('')}</div><p>${deep(['world', 'endD'], ...[w.total, w.given].map(x => x.toLocaleString(getLang() ? 'en' : 'it')))}</p><div class="actions"><button class="buy" data-v="go">${deep(['world', 'endGo'])}</button></div>`, 'scene');
  clearInterval(drops); document.body.classList.remove('intro');
}
/** Who came home before there was a world hears of it once. */
function worldHello() { const s = game.state; if (!turned(s) || s.seen.world || !game.world || homePending || document.body.classList.contains('intro')) return; s.seen.world = 1; ui.toast(deep(['world', 'title']), deep(['world', 'hello'])); }
/** Resolves when the online save is in step. */
async function settled() { while (!cloud.linked && !['error', 'newer', 'off'].includes(cloud.status) || cloud.busy) await wait(200); await calm(); }
/** An invitation link: remember the code, clean the address, and ask when the game is ready. */
async function invited() {
  const c = /[#&]c=/.test(location.hash) && cleanCode(location.hash); if (!c || !cloud.on) return; history.replaceState(null, '', location.pathname + location.search);
  caravan.app.invite = c; caravan.host = null; if (cloud.meta.uid) await settled(); await calm(); caravan.open(); caravan.marks();
}
addEventListener('hashchange', invited);
/** Resolves when no scene, dialog or change of tortoise is under way. */
async function calm() { while (!started || fading || frozen || homePending || seaPending || queue.length || $('#dialog').open || document.body.classList.contains('intro')) await wait(300); }
const card = (s, note) => `<div class="copy"><b>${petName(s.gen)}, ${t('onGen', s.gen)}</b><span>${t('onDew', fmt(s.stats.dew))}</span><span>${t('onLast', new Date(s.last).toLocaleString(getLang() ? 'en' : 'it', { dateStyle: 'medium', timeStyle: 'short' }))}</span><span>${note}</span><button class="buy second">${t('copyBack')}</button></div>`;
/** Fill the spare copies in the settings, if they are open and there are any. */
function spare() {
  const o = $('#copies'); if (!o) return; const list = copies.all().flatMap(x => { try { return [{ ...x, s: E.deserialize(x.save) }]; } catch { return []; } }); o.hidden = !list.length;
  o.innerHTML = `<h3>${t('copies')}</h3><p class="note">${t('copiesD')}</p><div class="copies">${list.map(x => card(x.s, t(x.up ? 'copyUp' : 'copyHere'))).join('')}</div>`;
  o.querySelectorAll('.copy button').forEach((b, i) => { b.onclick = () => restore(list[i]); });
}
/** Swap the game with a spare copy: the present game takes its place among the copies. */
async function restore(x) {
  const mine = cloud.game.blank() ? null : cloud.game.save();
  if (mine && !copies.add(mine, cloud.owner ?? cloud.user?.uid ?? '?') && !await copies.sync()) return ui.toast(t('copies'), t('onFail'));
  copies.remove(x.id); $('#dialog').close(); swap(E.deserialize(x.save)); cloud.touch(); ui.toast(t('copies'), t('copyDone')); cloud.push(); copies.sync();
}
const link = () => `<a href="privacy.html" target="_blank" rel="noopener">${t('onPrivacy')}</a>`;
/** Fill the online part of the settings, if they are open. */
function online() {
  const o = $('#online'); if (!o || !cloud.on) return; const u = cloud.user; o.hidden = false; $('#erase').hidden = !u;
  o.innerHTML = `<h3>${t('online')}</h3>` + (u ? `<p class="note"><b class="who"></b><br>${t('on_' + cloud.status, new Date(cloud.savedAt).toLocaleTimeString(getLang() ? 'en' : 'it', { timeStyle: 'short' }))}</p><div class="pair"><button class="buy second" data-o="now">${t('onNow')}</button><button class="buy second" data-o="out">${t('onOut')}</button></div>`
    : `<p class="note">${cloud.status === 'wait' ? t('on_wait') : t('onD')}</p><button class="buy" data-o="in">${t('onIn')}</button>`);
  if (u) o.querySelector('.who').textContent = u.email || u.displayName || '';
  const act = (k, f) => { const b = $(`#dialog [data-o=${k}]`); if (b) b.onclick = f; };
  act('in', signIn); act('now', () => cloud.push(true)); act('out', () => cloud.signOut().catch(() => online())); act('erase', eraseOnline);
}
/** Say what will be stored before contacting Google. Who comes back to an account has already read it. */
async function signIn() {
  if (cloud.meta.was && cloud.auth) try { await cloud.signIn(); if ($('#online, #band')) $('#dialog').close(); ui.toast(t('online'), t('onHello')); return true; } catch (e) { console.warn(e.code || e.message); if (/closed|cancelled/.test(e.code)) { ui.toast(t('online'), t('onClosed')); return false; } }
  let done = false; const closed = ui.dialog(`<h2>${t('onIn')}</h2><p>${t('onWhat')}</p><p>${link()}</p><p class="status" role="status"></p><div class="actions"><button class="plain" data-v="">${t('cancel')}</button><button class="buy go" disabled>${t('onGo')}</button></div>`);
  const d = $('#dialog'), b = d.querySelector('.go'), say = x => { const n = d.querySelector('.status'); if (n) n.textContent = x; };
  cloud.load().then(() => { b.disabled = false; }, () => say(t('on_error')));
  b.onclick = async () => { b.disabled = true; say(''); try { await cloud.signIn(); done = true; if (b.isConnected) d.close(); ui.toast(t('online'), t('onHello')); } catch (e) { console.warn(e.code || e.message); b.disabled = false; say(t(/blocked/.test(e.code) ? 'onPopup' : /closed|cancelled/.test(e.code) ? 'onClosed' : 'onFail')); } };
  return closed.then(() => done);
}
async function eraseOnline() {
  ui.dialog(`<h2>${t('onErase')}</h2><p>${t('onEraseD')}</p><p class="status" role="status"></p><div class="actions"><button class="plain" data-v="">${t('cancel')}</button><button class="buy go">${t('onEraseYes')}</button></div>`);
  const d = $('#dialog'), b = d.querySelector('.go');
  b.onclick = async () => { b.disabled = true; try { await cloud.erase(); if (b.isConnected) d.close(); ui.toast(t('online'), t('onErased')); } catch (e) { console.warn(e.code || e.message); b.disabled = false; const n = d.querySelector('.status'); if (n) n.textContent = t('onFail'); } };
}

// ---- time ------------------------------------------------------------------
const wait = ms => new Promise(r => setTimeout(r, ms));
let warned = false;
function save() { if (frozen) return; if (!store.save(game.state) && !warned) { warned = true; ui.toast(t('save'), t('noStore')); } }

let prev = performance.now(), uiClock = 0, saveClock = 0, dressClock = 0;
function loop(now) {
  requestAnimationFrame(loop);
  const ms = now - prev; prev = now; const dt = Math.min(.1, ms / 1000), s = game.state;
  if (frozen) return;
  if (started && !fading) {
    const wall = Date.now(), gone = (wall - s.last) / 1000;
    if (gone > 5) comeBack(catchUp(s, wall)); // the tab slept
    else if (gone < 0) s.last = wall;
    else { s.last = wall; const sky = E.skyOf(wall); if (sky !== s.sky) { s.sky = sky; if (!turning(s)) ui.toast(t('skyNew', pick(SKIES[sky].n)), `${pick(SKIES[sky].d)} ${skyText(s, sky)}.`); } const phase = E.phaseOf(wall); if (phase !== s.phase) { s.phase = phase; if (!turning(s)) ui.toast(t('phaseTo_' + phase), `${t('phaseD_' + phase)} ${phaseText(s, phase)}.`); } E.advance(s, gone, on); if (!game.spiritHere && !s.sea && (s.spiritIn -= gone) <= 0 && (s.own[0] >= 5 || turning(s))) { game.spiritHere = true; if (stage) stage.showSpirit(B.spiritLife); else setTimeout(() => { if (game.spiritHere) { game.spiritHere = false; nextSpirit(); } }, B.spiritLife * 1000); audio.play('find'); ui.refresh(); } }
    if (!$('#dialog').open) { if (queue.length) queue.shift()(); else if (homePending) { const v = homePending; homePending = 0; save(); homecoming(v); } else if (seaPending) { seaPending = false; save(); ending(); } else if (E.needsTrait(s)) askTrait(); }
  }
  const d = E.derive(s);
  stage?.frame(dt, { pace: Math.min(1, Math.log10(1 + d.speed * 3600 / 27) / 2) * (d.buffSpeed > 1 ? 1.3 : 1), resting: s.sea && !awake, rain: started && !fading && d.buffDew > 1, snow: E.snowing(s), wind: started && !fading && d.buffSpeed > 1, sky: turning(s) ? null : SKIES[s.sky]?.id, dark: E.darkness(Date.now()) }); if (document.visibilityState === 'visible' && ms < 500) stage?.adapt(ms);
  ui.count();
  if ((uiClock += dt) > .2) { uiClock = 0; ui.refresh(); }
  if ((dressClock += dt) > 1) { dressClock = 0; dress(); mates(); if (started && !fading) { lookAround(); worldHello(); } }
  if (started && (saveClock += dt) > 10) { saveClock = 0; lonely(); save(); }
  if (started && !fading) { cloud.tick(dt); copies.tick(dt); band.tick(dt); commons.tick(dt); }
}

// ---- the installed app -----------------------------------------------------
/** The installed iPhone app opens without the height of the status bar. The page asks for the whole screen (style.css) and iOS sends a resize; until then, mark it. */
function fill() {
  const up = innerHeight >= innerWidth, a = Math.min(screen.width, screen.height), b = Math.max(screen.width, screen.height), gap = (up ? b : a) - innerHeight;
  document.documentElement.classList.toggle('short', navigator.standalone === true && innerWidth === (up ? a : b) && gap > 0 && gap < 100);
}
fill(); addEventListener('resize', fill);
let renewed = false; // a newer version took over: use it the next time the game comes back into view
if (import.meta.url.includes('?v=') && 'serviceWorker' in navigator) {
  const sw = navigator.serviceWorker, had = !!sw.controller; sw.addEventListener('controllerchange', () => { renewed = had; });
  sw.register('./sw.js', { updateViaCache: 'none' }).then(r => document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') r.update().catch(() => {}); }), e => console.warn('offline copy:', e.message));
}
/** Settings: the way to install, when this browser has one. */
function offerApp() {
  const o = $('#app-install'); if (!o || matchMedia('(display-mode: standalone)').matches || navigator.standalone) return;
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1), ask = window.installer; if (!ios && !ask) return;
  o.hidden = false; o.innerHTML = `<h3>${t('app')}</h3><p class="note">${t('appD')}</p>` + (ask ? `<button class="buy">${t('appDo')}</button>` : ['appIos', 'appIos2', 'appIos3'].map(k => `<p>${t(k)}</p>`).join(''));
  if (ask) o.querySelector('button').onclick = async () => { save(); ask.prompt(); const r = await ask.userChoice; window.installer = null; if (r.outcome === 'accepted') o.hidden = true; else o.querySelector('button').disabled = true; };
}
document.addEventListener('visibilitychange', () => { const h = document.visibilityState === 'hidden'; if (!h && renewed && started && !frozen && !fading && !$('#dialog').open) { save(); return location.reload(); } if (h && started) { save(); if (!frozen) cloud.hide(); } else if (started && !frozen) { cloud.show(game.state.last); band.wake(); commons.wake(); } audio.sleep(h); });
// Another window may be the next place to play: let it find what was done here.
addEventListener('blur', () => { if (started && !frozen && cloud.touched) { save(); cloud.hide(); } });
addEventListener('pagehide', () => { if (started) save(); });
for (const e of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(e, () => audio.wake(), { capture: true, passive: true });
// A pinch by mistake must not zoom the page. If it is already zoomed, let the person zoom back out.
const zoomed = () => (window.visualViewport?.scale ?? 1) > 1.01;
addEventListener('wheel', e => { if (e.ctrlKey && !zoomed()) e.preventDefault(); }, { passive: false });
for (const k of ['gesturestart', 'gesturechange']) addEventListener(k, e => { if (!zoomed()) e.preventDefault(); }, { passive: false });
store.onOtherTab(async () => { save(); frozen = true; cloud.on = false; cloud.user = null; audio.sleep(true); await ui.dialog(`<h2>Carapace</h2><p>${t('otherTab')}</p><div class="actions"><button class="buy" data-v="ok">${t('here')}</button></div>`, '', { sticky: true }); location.reload(); });

ui.build();
await openScene();
requestAnimationFrame(loop);
if (loaded.damaged) ui.toast(t('save'), t('broken'));
if (loaded.fresh) { if (!prefs.news) newsRead(); /* nothing is new to a new player */ await intro(); game.state.last = Date.now(); game.state.created = Date.now(); E.setClock(game.state, Date.now()); } else comeBack(catchUp(game.state, Date.now()));
started = true; lonely();
cloud.start(found); invited();
