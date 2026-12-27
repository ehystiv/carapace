// Wires rules, scene, sound, interface and storage together.
import { BALANCE as B, REGIONS, RELICS, ACHIEVEMENTS } from './data.js';
import * as E from './engine.js';
import * as store from './store.js';
import { t, pick, fmt, dur, setLang, getLang } from './text.js';
import { UI, $, petName, fxText } from './ui.js';
import { Audio } from './audio.js';

const prefs = store.prefs(); setLang(prefs.lang);
const loaded = store.load();
const audio = new Audio(prefs);
const small = matchMedia('(max-width: 900px)');
let stage = null, PALETTE = null, frozen = false, started = false, fading = false, seaPending = false, queue = [];

const game = {
  state: loaded.state, prefs, icons: [], spiritHere: false,
  setPref(k, v) { prefs[k] = v; store.savePrefs(prefs); },
  muted: () => !prefs.music && !prefs.sfx,
  toggleMute() { if (this.muted()) { prefs.music = prefs.oldMusic ?? .5; prefs.sfx = prefs.oldSfx ?? .6; } else { prefs.oldMusic = prefs.music; prefs.oldSfx = prefs.sfx; prefs.music = prefs.sfx = 0; } store.savePrefs(prefs); audio.start(); audio.levels(); },
  act(f) { const r = f(); audio.play(r || 'no'); if (r) dress(); ui.refresh(); },
  tap(x, y) { const v = E.tap(this.state); audio.play('tap'); if (x == null) { const p = stage?.tapAnywhere(); const r = $('.gather').getBoundingClientRect(); x = p?.x ?? r.left + r.width / 2; y = p?.y ?? r.top; } ui.float('+' + fmt(v), x, y); ui.refresh(); },
  catchSpirit(x, y) {
    if (!this.spiritHere) return; this.spiritHere = false; const r = E.catchSpirit(this.state, Math.random()); nextSpirit();
    if (stage && x == null) ({ x, y } = stage.project(stage.spirit.position)); stage?.hideSpirit(true); audio.play('spirit');
    const n = r.k === 'rain' || r.k === 'wind' ? dur(r.v) : fmt(r.v); const text = t({ dew: 'gDew', rain: 'gRain', wind: 'gWind', story: 'gStory' }[r.k], n); ui.toast(text, ''); ui.refresh();
  },
  settings, askHatch,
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
    stage.onStep = () => audio.play('step');
    stage.pet.setHue(hue());
  } catch (err) { console.error(err); document.body.classList.add('noscene'); ui.toast('3D', t('noGL')); }
  look(true); dress(false); ui.refresh(true);
}
const hue = () => (.08 + (game.state.gen - 1) * .137) % 1;
const ACCENT = { 6: '#bda9ff' }, SKY = { 5: '#24406e', 7: '#4a4a78', 8: '#1f5a78' };
function look(now = false) {
  const r = E.regionAt(game.state.dist); audio.region = r; stage?.world.setRegion(r, now);
  if (PALETTE) { const st = document.documentElement.style; st.setProperty('--sky', SKY[r] ?? PALETTE[r].top); st.setProperty('--accent', ACCENT[r] ?? PALETTE[r].low); }
}
function dress(animate = true) { if (!stage) return; stage.setGarden(game.state.own, animate); stage.setKeepers(game.state.roles); }
const nextSpirit = () => { game.state.spiritIn = (B.spiritMin + Math.random() * (B.spiritMax - B.spiritMin)) / E.derive(game.state).mult.spirit; };

// ---- what the rules report -----------------------------------------------
function on(k, v) {
  if (k === 'region') { look(); if (v < E.LAST_REGION) { ui.banner(pick(REGIONS[v].n), pick(REGIONS[v].d)); ui.toast(t('keepers'), t('newKeeper')); } audio.play('find'); stage?.celebrate(); }
  if (k === 'relic') { ui.toast(`${t('foundRelic')}: ${pick(RELICS[v].n)}`, `${pick(RELICS[v].d)} ${fxText(RELICS[v].fx)}`); audio.play('find'); }
  if (k === 'ach') ui.toast(`${t('feat')}: ${pick(ACHIEVEMENTS[v].n)}`, ui.featText(ACHIEVEMENTS[v]));
  if (k === 'sea') { if (v) seaPending = true; else { look(); ui.banner(pick(REGIONS[8].n), pick(REGIONS[8].d)); }; }
}

async function comeBack(sum) {
  look(true); dress(false); ui.refresh();
  if (!sum) return;
  if (sum.small) { for (const [k, v] of sum.events) on(k, v); return; }
  for (const [k, v] of sum.events) if (k === 'sea' && v) seaPending = true;
  const rel = sum.events.filter(e => e[0] === 'relic').map(e => pick(RELICS[e[1]].n)), reg = sum.events.filter(e => e[0] === 'region').map(e => pick(REGIONS[e[1]].n)), found = [...reg, ...rel];
  queue.push(() => ui.dialog(`<h2>${t('away')}</h2><p>${t('awayD', dur(sum.away))}</p>${sum.away > sum.used + 60 ? `<p class="note">${t('awayCap', dur(sum.used))}</p>` : ''}
    <p class="big">+${fmt(sum.dew)} ${t('dew')}</p>${sum.stories >= .1 ? `<p><b>+${fmt(sum.stories)} ${t('stories')}</b></p>` : ''}<p><b>${t('awayWalk', fmt(sum.dist))}</b></p>${found.length ? `<p>${t('awayFound', found.join(', '))}</p>` : ''}<div class="actions"><button class="buy" data-v="ok">${t('ok')}</button></div>`));
}

// ---- dialogs ---------------------------------------------------------------
async function intro() {
  document.body.classList.add('intro');
  await ui.dialog(`<h1>Carapace</h1><p class="tag">${t('tagline')}</p><div class="tale">${t('intro').map(x => `<p>${x}</p>`).join('')}</div><div class="actions"><button class="buy" data-v="go">${t('start')}</button></div>`, 'scene', { sticky: true });
  document.body.classList.remove('intro'); audio.start();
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
  fading = true; const old = petName(s.gen); audio.play('big');
  $('#veil').innerHTML = `<div><h2>${t('hatchT')}</h2>${t('hatch', old, petName(s.gen + 1)).map(x => `<p>${x}</p>`).join('')}</div>`; $('#veil').classList.add('on');
  await wait(1500); E.hatch(s); save(); game.spiritHere = false; stage?.hideSpirit(false); nextSpirit(); if (stage) { stage.pet.setHue(hue()); stage.grow(); } look(true); dress(false); ui.show('legacy'); ui.refresh(true);
  await wait(3200); $('#veil').classList.remove('on'); s.last = Date.now(); fading = false;
}
function settings() {
  const low = stage ? stage.low : !!prefs.low;
  ui.dialog(`<h2>${t('settings')}</h2>
    <div class="field"><span>${t('lang')}</span><div class="seg"><button data-l="0" aria-pressed="${!getLang()}">Italiano</button><button data-l="1" aria-pressed="${!!getLang()}">English</button></div></div>
    <label class="field">${t('music')}<input type="range" min="0" max="1" step=".05" value="${prefs.music}" data-p="music"></label>
    <label class="field">${t('sfx')}<input type="range" min="0" max="1" step=".05" value="${prefs.sfx}" data-p="sfx"></label>
    <div class="field"><span>${t('quality')}<br><small class="note">${t('qNote')}</small></span><div class="seg"><button data-q="0" aria-pressed="${!low}">${t('qHigh')}</button><button data-q="1" aria-pressed="${low}">${t('qLow')}</button></div></div>
    <h3>${t('save')}</h3><p class="note">${t('saveD')}</p><textarea aria-label="${t('paste')}" placeholder="${t('paste')}" spellcheck="false"></textarea><p class="status" role="status"></p>
    <div class="actions" style="justify-content:flex-start;margin-top:4px"><button class="buy" data-a="export">${t('exportB')}</button><button class="buy" data-a="import">${t('importB')}</button><button class="plain" data-a="reset">${t('reset')}</button></div>
    <p class="note" style="margin-top:18px">${t('credits')}</p><div class="actions"><button class="buy" data-v="ok">${t('close')}</button></div>`);
  const d = $('#dialog'), box = d.querySelector('textarea'), say = x => { d.querySelector('.status').textContent = x; };
  d.querySelectorAll('[data-l]').forEach(b => { b.onclick = () => { game.setPref('lang', +b.dataset.l); setLang(prefs.lang); ui.build(); settings(); }; });
  d.querySelectorAll('[data-p]').forEach(i => { i.oninput = () => { game.setPref(i.dataset.p, +i.value); audio.start(); audio.levels(); ui.mute(); }; });
  d.querySelectorAll('[data-q]').forEach(b => { b.onclick = () => { game.setPref('low', b.dataset.q === '1'); save(); location.reload(); }; });
  d.querySelector('[data-a=export]').onclick = async () => { save(); const x = store.encode(game.state); box.value = x; try { await navigator.clipboard.writeText(x); say(t('copied')); } catch { box.select(); say(t('copyFail')); } };
  d.querySelector('[data-a=import]').onclick = () => { try { swap(store.decode(box.value)); say(t('imported')); } catch { say(t('importBad')); } };
  d.querySelector('[data-a=reset]').onclick = async () => { const v = await ui.dialog(`<h2>${t('reset')}</h2><p>${t('resetQ')}</p><div class="actions"><button class="plain" data-v="">${t('cancel')}</button><button class="buy" data-v="yes">${t('resetYes')}</button></div>`); if (v === 'yes') { store.wipe(); swap(E.newGame()); await intro(); } };
}
function swap(s) { game.state = s; game.spiritHere = false; stage?.hideSpirit(false); stage?.pet.setHue(hue()); comeBack(E.offline(s, Date.now())); ui.tab = 'garden'; ui.show('garden'); ui.refresh(true); save(); }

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
    if (gone > 5) comeBack(E.offline(s, wall)); // the tab slept
    else if (gone < 0) s.last = wall;
    else { s.last = wall; E.advance(s, gone, on); if (!game.spiritHere && !s.sea && (s.spiritIn -= gone) <= 0 && s.own[0] >= 5) { game.spiritHere = true; if (stage) stage.showSpirit(B.spiritLife); else setTimeout(() => { if (game.spiritHere) { game.spiritHere = false; nextSpirit(); } }, B.spiritLife * 1000); audio.play('find'); ui.refresh(); } }
    if (!$('#dialog').open) { if (queue.length) queue.shift()(); else if (seaPending) { seaPending = false; save(); ending(); } }
  }
  const d = E.derive(s);
  stage?.frame(dt, { pace: Math.min(1, Math.log10(1 + d.speed * 3600 / 27) / 2) * (d.buffSpeed > 1 ? 1.3 : 1), resting: s.sea }); if (document.visibilityState === 'visible' && ms < 500) stage?.adapt(ms);
  if ((uiClock += dt) > .2) { uiClock = 0; ui.refresh(); }
  if ((dressClock += dt) > 1) { dressClock = 0; dress(); }
  if (started && (saveClock += dt) > 10) { saveClock = 0; save(); }
}

document.addEventListener('visibilitychange', () => { const h = document.visibilityState === 'hidden'; if (h && started) save(); audio.sleep(h); });
addEventListener('pagehide', () => { if (started) save(); });
addEventListener('pointerdown', () => audio.start(), { once: true });
store.onOtherTab(async () => { save(); frozen = true; audio.sleep(true); await ui.dialog(`<h2>Carapace</h2><p>${t('otherTab')}</p><div class="actions"><button class="buy" data-v="ok">${t('here')}</button></div>`, '', { sticky: true }); location.reload(); });

await openScene();
requestAnimationFrame(loop);
if (loaded.damaged) ui.toast(t('save'), t('broken'));
if (loaded.fresh) { await intro(); game.state.last = Date.now(); game.state.created = Date.now(); } else comeBack(E.offline(game.state, Date.now()));
started = true;
