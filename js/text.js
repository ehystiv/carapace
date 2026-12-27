// Interface texts [italian, english]. Content names live in data.js.
export const TEXT = {
  start: ['Comincia il cammino', 'Begin the walk'], tagline: ['Un viaggio lento verso il mare', 'A slow journey to the sea'],
  intro: [['Il sole si è fermato sull\'orizzonte.', 'La terra ha dimenticato la pioggia.', 'L\'ultima gigante si alza e comincia a camminare.', 'Sul suo guscio c\'è ancora un po\' di muschio.'],
    ['The sun has stopped on the horizon.', 'The land has forgotten the rain.', 'The last giant stands up and starts to walk.', 'There is still a little moss on her shell.']],
  dew: ['Rugiada', 'Dew'], stories: ['Storie', 'Stories'], memories: ['Ricordi', 'Memories'], perSec: ['/s', '/s'], perHour: ['leghe/ora', 'leagues/h'], leagues: ['leghe', 'leagues'],
  collect: ['Raccogli rugiada', 'Gather dew'], garden: ['Giardino', 'Garden'], path: ['Cammino', 'Path'], songs: ['Canti', 'Songs'], legacy: ['Eredità', 'Legacy'], diary: ['Diario', 'Diary'], settings: ['Impostazioni', 'Settings'],
  max: ['Max', 'Max'], next: ['Traguardo', 'Milestone'], buyAmount: ['Quantità per acquisto', 'Amount per purchase'],
  each: ['ciascuno', 'each'], share: ['del totale', 'of total'], milestoneAt: ['Raddoppia a {0}', 'Doubles at {0}'], milestoneX: ['×{1} a {0}', '×{1} at {0}'],
  unlockAt: ['Si trova in: {0}', 'Found in: {0}'], improvements: ['Migliorie', 'Improvements'], improvesBy: ['{0} ×{1}', '{0} ×{1}'], noImprove: ['La prossima miglioria arriva con 10, 40 e 90 unità dello stesso tipo.', 'The next improvement comes at 10, 40 and 90 units of one kind.'],
  feed: ['Foraggio', 'Fodder'], feedDo: ['Dai da mangiare', 'Feed her'], vigour: ['Vigore {0}', 'Vigour {0}'], feedD: ['Più vigore, passo più veloce.', 'More vigour, faster pace.'], pace: ['Passo', 'Pace'], resting: ['Riposa in riva al mare', 'Resting by the sea'],
  fork: ['Bivio', 'Fork'], forkD: ['Scegli una strada. Vale fino alla prossima regione.', 'Choose a route. It lasts until the next region.'], chosen: ['Strada scelta', 'Chosen route'], bothRoads: ['Valgono entrambe le strade', 'Both routes count'], choose: ['Scegli', 'Choose'],
  keepers: ['Custodi', 'Keepers'], keepersD: ['Si spostano quando vuoi, senza costo. Ne arriva uno a ogni nuova regione.', 'Move them whenever you like, for free. One joins at every new region.'], freeK: ['Liberi: {0}', 'Free: {0}'], add: ['Aggiungi: {0}', 'Add: {0}'], remove: ['Togli: {0}', 'Remove: {0}'],
  songsD: ['I narratori raccolgono storie. Le storie diventano canti, che durano una vita.', 'Storytellers gather stories. Stories become songs, which last one life.'], noTeller: ['Nessun narratore al lavoro. Assegnane uno nel Cammino.', 'No storyteller at work. Assign one under Path.'], level: ['Livello {0}', 'Level {0}'], learn: ['Impara', 'Learn'],
  egg: ['L\'uovo', 'The egg'], eggLocked: ['Potrà deporre un uovo dopo {0} leghe.', 'She can lay an egg after {0} leagues.'], eggD: ['Deponi un uovo: ricomincia una nuova vita dalla Piana di Cenere. Perdi giardino, canti, vigore e strada. Restano ricordi, eredità, reperti e diario.', 'Lay an egg: a new life starts from the Ash Plain. You lose garden, songs, vigour and distance. Memories, legacy, relics and diary stay.'],
  eggGain: ['Lasci {0} ricordi', 'You leave {0} memories'], eggNext: ['Prossimo ricordo a {0} leghe', 'Next memory at {0} leagues'], eggDo: ['Deponi l\'uovo', 'Lay the egg'], cancel: ['Non ancora', 'Not yet'], eggPassive: ['Ogni ricordo ottenuto dà +3% di rugiada, anche dopo che lo spendi.', 'Every memory earned gives +3% dew, even after you spend it.'], eggPearl: ['Lascerai anche una perla: rugiada ×3 e passo ×1,15, per sempre.', 'You will also leave a pearl: dew ×3 and pace ×1.15, forever.'],
  eggTip: ['Consiglio: aspetta di guadagnare almeno {0} ricordi.', 'Tip: wait until you gain at least {0} memories.'],
  maxed: ['Completo', 'Complete'], needs: ['Serve {0}, livello {1}', 'Needs {0}, level {1}'],
  auto: ['Automatismi', 'Automation'], autoGarden: ['Compra il giardino', 'Buy garden'], autoUpgrades: ['Compra le migliorie', 'Buy improvements'], autoFeed: ['Compra il foraggio', 'Buy fodder'],
  relics: ['Reperti', 'Relics'], places: ['Luoghi', 'Places'], feats: ['Imprese', 'Feats'], ancestors: ['Antenate', 'Ancestors'], unknown: ['Non ancora trovato', 'Not found yet'], unseen: ['Non ancora vista', 'Not seen yet'], featsD: ['Ogni impresa dà +2% di rugiada.', 'Each feat gives +2% dew.'], ancRow: ['{0} leghe, {1}, {2} ricordi', '{0} leagues, {1}, {2} memories'], ancNone: ['È la prima.', 'She is the first.'], sawSea: ['Ha visto il mare', 'She saw the sea'],
  allDew: ['Rugiada raccolta in tutte le vite: {0}', 'Dew gathered over all lives: {0}'],
  gen: ['{0}, generazione {1}', '{0}, generation {1}'], toNext: ['{0} tra {1}', '{0} in {1}'], arrived: ['Il cammino è finito. Può riposare.', 'The walk is over. She can rest.'],
  spirit: ['Uno spirito passa. Toccalo!', 'A spirit drifts by. Tap it!'], gDew: ['Lo spirito lascia {0} di rugiada', 'The spirit leaves {0} dew'], gRain: ['Pioggia! Rugiada ×3 per {0}', 'Rain! Dew ×3 for {0}'], gWind: ['Vento a favore! Passo ×3 per {0}', 'Tailwind! Pace ×3 for {0}'], gStory: ['Lo spirito racconta: {0} storie', 'The spirit tells {0} stories'], bDew: ['Pioggia ×3', 'Rain ×3'], bSpeed: ['Vento ×3', 'Wind ×3'],
  foundRelic: ['Reperto trovato', 'Relic found'], feat: ['Impresa', 'Feat'], newKeeper: ['Un custode si unisce al viaggio.', 'A keeper joins the journey.'],
  away: ['Di nuovo sul guscio', 'Welcome back to the shell'], awayD: ['Assenza: {0}. Lei ha continuato a camminare.', 'You were away for {0}. She kept walking.'], awayCap: ['Contano solo le prime {0}. Aumenta il limite con Sonno vigile.', 'Only the first {0} count. Raise the limit with Light sleep.'], awayWalk: ['{0} leghe percorse', '{0} leagues walked'], awayFound: ['Nuovo nel diario: {0}', 'New in the diary: {0}'], ok: ['Continua', 'Continue'],
  endT: ['Il mare', 'The sea'], end: [['Si ferma dove la sabbia diventa scura.', 'L\'acqua le tocca le zampe, poi torna indietro, poi le tocca di nuovo.', '«Eccolo», dice qualcuno sul guscio. Nessun altro parla.', 'Il sole, dopo tutto questo tempo, comincia a tramontare.'],
    ['She stops where the sand turns dark.', 'The water touches her feet, draws back, then touches them again.', '"There it is," says someone on the shell. Nobody else speaks.', 'The sun, after all this time, begins to set.']],
  endStats: ['Durata del viaggio: {0}. Generazioni: {1}. Spiriti incontrati: {2}.', 'Length of the journey: {0}. Generations: {1}. Spirits met: {2}.'], endGo: ['Resta a guardare', 'Stay and watch'], endMore: ['Puoi riposare qui, o deporre un uovo in riva al mare. La prossima vita avrà una perla.', 'You can rest here, or lay an egg by the shore. The next life will carry a pearl.'],
  hatchT: ['Un guscio si incrina', 'A shell cracks'], hatch: [['{0} chiude gli occhi. Il muschio la copre piano.', '{1} apre i suoi.'], ['{0} closes her eyes. The moss covers her slowly.', '{1} opens hers.']],
  lang: ['Lingua', 'Language'], music: ['Musica', 'Music'], sfx: ['Suoni', 'Sounds'], quality: ['Grafica', 'Graphics'], qHigh: ['Completa', 'Full'], qLow: ['Leggera', 'Light'], qNote: ['Il cambio ricarica la pagina.', 'Changing this reloads the page.'], motion: ['Testo dei numeri', 'Number style'],
  save: ['Salvataggio', 'Save data'], saveD: ['Il gioco salva da solo in questo browser. Se cancelli i dati del sito, perdi la partita: tieni una copia.', 'The game saves itself in this browser. If you clear site data you lose your progress: keep a copy.'], exportB: ['Copia il salvataggio', 'Copy save'], importB: ['Carica un salvataggio', 'Load a save'], paste: ['Incolla qui il salvataggio', 'Paste a save here'], reset: ['Cancella tutto', 'Erase everything'], resetQ: ['Cancellare la partita? Non si può annullare.', 'Erase your progress? This cannot be undone.'], resetYes: ['Sì, cancella', 'Yes, erase'],
  copied: ['Salvataggio copiato.', 'Save copied.'], copyFail: ['Copia non riuscita. Il testo è nel riquadro: copialo a mano.', 'Copy failed. The text is in the box: copy it by hand.'], imported: ['Salvataggio caricato.', 'Save loaded.'], importBad: ['Questo testo non è un salvataggio di Carapace.', 'This text is not a Carapace save.'], noStore: ['Il browser blocca i salvataggi. I progressi andranno persi alla chiusura.', 'The browser blocks saving. Progress will be lost when you close.'], broken: ['Il salvataggio era danneggiato. Ne è rimasta una copia nel browser.', 'The save was damaged. A copy was kept in the browser.'],
  otherTab: ['Il gioco è aperto in un\'altra scheda.', 'The game is open in another tab.'], here: ['Gioca qui', 'Play here'], close: ['Chiudi', 'Close'], noGL: ['Questo browser non mostra la grafica 3D (WebGL 2). Il gioco funziona lo stesso, senza scena.', 'This browser cannot show 3D graphics (WebGL 2). The game still works, without the scene.'],
  credits: ['Grafica 3D con three.js (licenza MIT). Caratteri Alegreya e Alegreya Sans (licenza OFL). Modelli, musica e suoni nascono dal codice.', '3D graphics with three.js (MIT licence). Typefaces Alegreya and Alegreya Sans (OFL licence). Models, music and sounds come from code.'],
  // guidance line
  h0: ['Tocca la tartaruga, o il pulsante, per raccogliere rugiada.', 'Tap the tortoise, or the button, to gather dew.'], h1: ['Compra il primo Muschio nel Giardino.', 'Buy your first Moss in the Garden.'], h2: ['Continua con il Muschio: produce anche quando non ci sei.', 'Keep adding Moss: it works even when you are away.'], h3: ['Dalle del foraggio nel Cammino: camminerà più veloce.', 'Give her fodder under Path: she will walk faster.'], h4: ['Le Dune di Rame nascondono nuovi semi. Falla camminare.', 'The Copper Dunes hide new seeds. Keep her walking.'], h5: ['C\'è un custode libero. Dagli un lavoro nel Cammino.', 'A keeper is free. Give them a job under Path.'], h6: ['Un bivio! Scegli la strada nel Cammino.', 'A fork! Choose a route under Path.'], h7: ['Hai abbastanza storie per un canto.', 'You have enough stories for a song.'], h8: ['È pronta per un uovo. Guarda in Eredità.', 'She is ready to lay an egg. See Legacy.'], h9: ['Hai ricordi da spendere in Eredità.', 'You have memories to spend under Legacy.'], h10: ['Verso {0}: mancano {1} leghe.', 'Towards {0}: {1} leagues to go.'], h11: ['Una miglioria è alla tua portata.', 'An improvement is within reach.'],
  fx: { dew: ['Rugiada', 'Dew'], speed: ['Passo', 'Pace'], story: ['Storie', 'Stories'], spirit: ['Spiriti', 'Spirits'], tap: ['Tocco', 'Tap'], memory: ['Ricordi', 'Memories'] },
  feats_t: { tap: ['Raccogli {0} volte', 'Gather {0} times'], own: ['{1}: {0}', '{1}: {0}'], total: ['{0} cose sul guscio', '{0} things on the shell'], vigour: ['Vigore {0}', 'Vigour {0}'], spirit: ['Incontra {0} spiriti', 'Meet {0} spirits'], song: ['{0} livelli di canti in una vita', '{0} song levels in one life'], region: ['Raggiungi: {1}', 'Reach: {1}'], gen: ['Generazione {0}', 'Generation {0}'], relic: ['Trova {0} reperti', 'Find {0} relics'], pearl: ['Lascia {0} perle', 'Leave {0} pearls'] },
};

import { DEEP } from './deep-text.js';
let lang = 0;
export const setLang = l => { lang = l; document.documentElement.lang = l ? 'en' : 'it'; };
export const getLang = () => lang;
export const pick = pair => pair[lang];
const fill = (s, a) => s.replace(/\{(\d)\}/g, (_, i) => a[i]);
export const t = (key, ...a) => { const v = TEXT[key][lang]; return Array.isArray(v) ? v.map(x => fill(x, a)) : fill(v, a); };
export const sub = (group, key, ...a) => fill(TEXT[group][key][lang], a);

/** Texts of the hidden part: a path such as ['scene', 0]. */
export const deep = (path, ...a) => { const v = path.reduce((o, k) => o[k], DEEP)[lang]; return Array.isArray(v) ? v : fill(v, a); };
export { DEEP };

const UNITS = ['', ' K', ' M', ' B', ' T', ' Qa', ' Qi', ' Sx', ' Sp', ' Oc', ' No', ' Dc'];
const sep = s => (lang === 0 ? s.replace('.', ',') : s);
/** Short numbers: 12, 3,4, 56,7 K, 1,20e40. `whole` hides decimals below 1000. */
export function fmt(n, whole = false) {
  if (!(n > 0)) return '0';
  if (n < 1000) { const x = whole || n >= 100 ? Math.floor(n + 1e-9) : Math.floor(n * 10 + 1e-9) / 10; return n < 1 && !whole ? sep(n.toFixed(2)) : sep(String(x)); }
  let e = Math.floor(Math.log10(n) / 3 + 1e-12), m = n / Math.pow(1000, e);
  if (m >= 999.995) { m /= 1000; e++; }
  if (e >= UNITS.length) { const x = Math.floor(Math.log10(n)); return sep((n / Math.pow(10, x)).toFixed(2)) + 'e' + x; }
  return sep(m.toFixed(m < 10 ? 2 : m < 100 ? 1 : 0)) + UNITS[e];
}
export function dur(sec) {
  if (!isFinite(sec)) return '∞';
  sec = Math.max(0, Math.round(sec)); const d = Math.floor(sec / 86400), h = Math.floor(sec % 86400 / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60, g = lang ? 'd' : 'g';
  return d ? `${d} ${g} ${h} h` : h ? `${h} h${m ? ` ${m} min` : ''}` : m ? `${m} min${m < 10 && s ? ` ${s} s` : ''}` : `${s} s`;
}
export const mult = x => '×' + sep(String(Math.round(x * 100) / 100));
