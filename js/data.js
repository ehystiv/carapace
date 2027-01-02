// Game content and every balance number. Texts are [italian, english].
// Tune numbers here, then run `npm run sim` to check the pacing.
import { DEEP } from './deep-text.js';
export const BALANCE = {
  tapBase: 1,            // dew per tap
  tapShare: 0.02,        // plus this share of one second of production
  milestones: [25, 50, 100, 150, 200, 250, 300, 400, 500, 600, 700, 800, 900, 1000],
  milestoneMult: 2,
  unitDew: 0.005,        // dew bonus for the whole garden, per thing on the shell of any kind
  growth: 1.15,          // garden cost growth per unit
  speedBase: 0.0075,      // leagues per second at vigour 0
  vigourStep: 0.09,      // additive speed per vigour level
  feedBase: 60,
  feedGrowth: 2.6,
  gardener: 0.3,         // dew bonus per gardener
  guide: 0.1,            // speed bonus per guide
  storyRate: 0.03,       // stories per second per storyteller
  memoryPassive: 0.03,   // dew bonus per memory ever earned
  achievementDew: 0.02,
  hatchDistance: 80,     // leagues before an egg can be laid
  memoryDiv: 8,
  memoryPow: 0.7,
  seaDistance: 80000,
  pearlDew: 3,
  pearlSpeed: 1.15,
  offlineHours: 10,
  spiritMin: 100, spiritMax: 220, spiritLife: 22,
  bandDew: 0.05, bandSpeed: 0.05, bandMost: 5, // bonus per active friend in the caravan
  giftTime: 600, giftStories: 3600, thanksTime: 900, // seconds of rain or wind, of stories, and of dew for the sender
  traceDew: 600, traceStories: 1800, traceMost: 3, // seconds of dew for who finds a trace, of stories for who left it, traces per player
  guestTime: 28800, guestMost: 1, lentStories: 7200, // a visiting keeper stays 8 hours; the owner gets 2 hours of stories
  tripStages: 25, tripMemory: 0.05, tripMin: 3, // weekly journey: stages for each active person, share of memories as a prize
  hedgeStep: 0.5, skiesStep: 1, temperStep: 0.25, mildStep: 0.25, bandStep: 0.01, // legacy: how much each level strengthens pairs, weather, character and caravan
  dayHour: 7, nightHour: 19, daySpeed: 0.04, nightDew: 0.2, phaseStep: 1, crossStep: 0.25, // day and night by the player's clock: when each starts, what it gives, legacy per level for its own phase and for the other one
  petHours: 24, petOwn: 100, petKind: 1.05, petUnit: 0.5, // pets: hours between two changes; things of one kind that bring its animal, what it adds to their dew, and to what each of them gives the whole garden
  tameStep: 0.5, doorStep: 6, herdStep: 0.01, // legacy for the pets, per level: stronger effects, hours less between two changes, dew for each pet that has come
  refrainEvery: 5, refrainFodder: 0.4, refrainPace: 0.1, refrainStory: 1.25, refrainSpirit: 0.25, refrainKeepers: 1, // songs: levels between two refrains, and what each refrain of rain, pace, work, hands and build gives
  autoShare: 0.5, autoFeedShare: 0.12,
};

// Garden: ten things that grow on the shell. `region` gates the blueprint.
export const PRODUCERS = [
  { id: 'moss',     cost: 10,     rate: 0.25,   region: 0, n: ['Muschio', 'Moss'], d: ['Beve la nebbia del mattino.', 'It drinks the morning fog.'] },
  { id: 'mushroom', cost: 130,    rate: 1.6,    region: 0, n: ['Funghi lanterna', 'Lantern mushrooms'], d: ['Si accendono quando passa qualcuno.', 'They light up when someone walks by.'] },
  { id: 'net',      cost: 1700,   rate: 11,     region: 0, n: ['Reti da nebbia', 'Fog nets'], d: ['Tessute con seta di ragno e pazienza.', 'Woven from spider silk and patience.'] },
  { id: 'plot',     cost: 2.4e4,  rate: 75,     region: 1, n: ['Orti', 'Vegetable plots'], d: ['Zucche, fave e un cavolo molto orgoglioso.', 'Pumpkins, beans and one very proud cabbage.'] },
  { id: 'hive',     cost: 3.8e5,  rate: 520,    region: 1, n: ['Alveari', 'Beehives'], d: ['Le api sanno sempre dov\'è il mare.', 'Bees always know where the sea is.'] },
  { id: 'mill',     cost: 6.5e6,  rate: 3900,   region: 2, n: ['Mulini a vento', 'Windmills'], d: ['Il vento viene dal passo lento di lei.', 'The wind comes from her slow stride.'] },
  { id: 'glass',    cost: 1.3e8,  rate: 3.1e4,  region: 3, n: ['Serre', 'Glasshouses'], d: ['Dentro è ancora primavera.', 'It is still spring in there.'] },
  { id: 'tree',     cost: 3e9,    rate: 2.7e5,  region: 4, n: ['Case sull\'albero', 'Treehouses'], d: ['Qualcuno torna sempre a dormire qui.', 'Someone always comes back here to sleep.'] },
  { id: 'bell',     cost: 8e10,   rate: 2.5e6,  region: 5, n: ['Campane della pioggia', 'Rain bells'], d: ['Suonano, e il cielo si ricorda.', 'They ring, and the sky remembers.'] },
  { id: 'moon',     cost: 2.6e12, rate: 2.6e7,  region: 6, n: ['Piccole lune', 'Little moons'], d: ['Legate con uno spago. Non si sa mai.', 'Tied on with string. You never know.'] },
];

// Three one-time improvements per producer.
export const UPGRADE_STEPS = [
  { owned: 10, costMult: 12, mult: 2 },
  { owned: 40, costMult: 12, mult: 2 },
  { owned: 90, costMult: 15, mult: 3 },
];
const UPGRADE_NAMES = [
  [['Muschio stellato', 'Star moss'], ['Tappeto profondo', 'Deep carpet'], ['Muschio che canta', 'Singing moss']],
  [['Spore gentili', 'Gentle spores'], ['Cerchi delle fate', 'Fairy rings'], ['Luce senza ombra', 'Shadowless light']],
  [['Nodi doppi', 'Double knots'], ['Trama d\'argento', 'Silver weave'], ['Reti per nuvole', 'Cloud nets']],
  [['Terra nera', 'Black soil'], ['Spaventapasseri educato', 'Polite scarecrow'], ['Semi di prima', 'Seeds from before']],
  [['Regina paziente', 'Patient queen'], ['Miele di mezzanotte', 'Midnight honey'], ['Danza delle api', 'Bee dance']],
  [['Pale di lino', 'Linen sails'], ['Ingranaggi d\'osso', 'Bone gears'], ['Vento addomesticato', 'Tame wind']],
  [['Vetro soffiato', 'Blown glass'], ['Stufa di ghisa', 'Cast-iron stove'], ['Estate in vaso', 'Potted summer']],
  [['Scale di corda', 'Rope ladders'], ['Finestre accese', 'Lit windows'], ['Radici nel guscio', 'Roots in the shell']],
  [['Bronzo antico', 'Old bronze'], ['Rintocco lungo', 'Long toll'], ['Temporale mansueto', 'Tame thunder']],
  [['Spago più forte', 'Stronger string'], ['Maree minuscole', 'Tiny tides'], ['Lato nascosto', 'Hidden side']],
];
export const UPGRADES = PRODUCERS.flatMap((p, i) => UPGRADE_STEPS.map((s, k) => ({
  id: `${p.id}${k}`, p: i, owned: s.owned, mult: s.mult,
  cost: p.cost * Math.pow(BALANCE.growth, s.owned) * s.costMult, n: UPGRADE_NAMES[i][k],
})));

// Regions, in leagues from the start. Each one (except the first and the sea) opens with a fork.
export const REGIONS = [
  { id: 'ash', at: 0, n: ['La Piana di Cenere', 'The Ash Plain'],
    d: ['Qui un tempo c\'era un lago. Lei lo ricorda, e gira intorno all\'acqua che non c\'è.', 'There was a lake here once. She remembers it, and walks around water that is gone.'] },
  { id: 'copper', at: 10, n: ['Le Dune di Rame', 'The Copper Dunes'],
    d: ['La sabbia suona sotto le zampe. Una nota bassa, sempre la stessa.', 'The sand hums under her feet. One low note, always the same.'],
    routes: [
      { n: ['La cresta', 'The crest'], d: ['Vento forte, sabbia dura.', 'Strong wind, hard sand.'], fx: { speed: 1.35 } },
      { n: ['La valle in ombra', 'The shaded valley'], d: ['L\'umidità resta fino a mezzogiorno.', 'The damp lingers until noon.'], fx: { dew: 2 } } ] },
  { id: 'petrified', at: 80, n: ['Il Bosco Pietrificato', 'The Petrified Wood'],
    d: ['Gli alberi sono diventati pietra mentre aspettavano la pioggia.', 'The trees turned to stone while they waited for rain.'],
    routes: [
      { n: ['Sotto i rami', 'Under the branches'], d: ['Gli spiriti dormono tra le pietre.', 'Spirits sleep among the stones.'], fx: { spirit: 2, story: 1.5 } },
      { n: ['La vecchia strada', 'The old road'], d: ['Lastricata da qualcuno che aveva fretta.', 'Paved by someone in a hurry.'], fx: { speed: 1.35 } } ] },
  { id: 'marsh', at: 320, n: ['La Palude degli Specchi', 'The Mirror Marsh'],
    d: ['L\'acqua è ferma da così tanto che riflette ancora il cielo di allora.', 'The water has been still so long it reflects the sky of years ago.'],
    routes: [
      { n: ['Tra le canne', 'Through the reeds'], d: ['Lento, ma tutto beve.', 'Slow, but everything drinks.'], fx: { dew: 3, speed: 0.9 } },
      { n: ['Le pietre asciutte', 'The dry stones'], d: ['Un sentiero che qualcuno ha contato.', 'A path someone has counted.'], fx: { speed: 1.4 } } ] },
  { id: 'city', at: 1200, n: ['La Città Sepolta', 'The Buried City'],
    d: ['Solo le torri escono dalla sabbia. Alcune finestre sono ancora accese.', 'Only the towers rise from the sand. Some windows are still lit.'],
    routes: [
      { n: ['La piazza', 'The square'], d: ['Chi abita qui ha molto da raccontare.', 'Those who live here have much to tell.'], fx: { story: 2.5 } },
      { n: ['I tetti', 'The rooftops'], d: ['Cisterne piene, dimenticate.', 'Full cisterns, forgotten.'], fx: { dew: 3 } } ] },
  { id: 'snow', at: 4200, n: ['Il Passo delle Nevi', 'The Snow Pass'],
    d: ['Fa freddo. Tutti sul guscio dormono vicini, e lei cammina più piano per non svegliarli.', 'It is cold. Everyone on the shell sleeps close, and she treads softly not to wake them.'],
    routes: [
      { n: ['Il ghiacciaio', 'The glacier'], d: ['Scivola, e per una volta le piace.', 'She slides, and for once enjoys it.'], fx: { speed: 1.45 } },
      { n: ['Le sorgenti calde', 'The hot springs'], d: ['Il vapore entra in ogni foglia.', 'Steam gets into every leaf.'], fx: { dew: 4 } } ] },
  { id: 'crystal', at: 13000, n: ['I Campi di Vetro', 'The Glass Fields'],
    d: ['Un fulmine cadde qui per cent\'anni. Ora la notte ha un pavimento.', 'Lightning struck here for a hundred years. Now the night has a floor.'],
    routes: [
      { n: ['Sotto l\'aurora', 'Under the aurora'], d: ['Il cielo scende a guardare.', 'The sky comes down to look.'], fx: { spirit: 2, dew: 3 } },
      { n: ['Il solco del fulmine', 'The lightning furrow'], d: ['Dritto, come le cose senza dubbi.', 'Straight, like things without doubts.'], fx: { speed: 1.45 } } ] },
  { id: 'salt', at: 36000, n: ['Le Saline', 'The Salt Flats'],
    d: ['L\'aria sa di sale. Lei allunga il collo. Non lo faceva da anni.', 'The air tastes of salt. She stretches her neck. She has not done that in years.'],
    routes: [
      { n: ['La linea bianca', 'The white line'], d: ['Nessuna ombra, nessuna curva.', 'No shadows, no bends.'], fx: { speed: 1.5 } },
      { n: ['Le pozze rosa', 'The pink pools'], d: ['Piccoli mari di prova.', 'Little practice seas.'], fx: { dew: 5 } } ] },
  { id: 'sea', at: 80000, n: ['Il Mare', 'The Sea'],
    d: ['Eccolo.', 'There it is.'] },
];

// Permanent finds. First discovery keeps the bonus for every generation.
export const RELICS = [
  { at: 4,    fx: { dew: 1.15 },   n: ['Secchio senza fondo', 'Bottomless bucket'], d: ['Chi l\'ha perso cercava ancora il lago.', 'Whoever lost it was still looking for the lake.'] },
  { at: 8,    fx: { speed: 1.04 }, n: ['Orma antica', 'Ancient footprint'], d: ['È grande quanto la sua. Va nella stessa direzione.', 'It is as big as hers. It points the same way.'] },
  { at: 24,   fx: { dew: 1.2 },    n: ['Campanella di rame', 'Copper handbell'], d: ['Suona solo se nessuno la guarda.', 'It only rings when nobody is watching.'] },
  { at: 55,   fx: { tap: 2 },      n: ['Guanto da giardiniere', 'Gardener\'s glove'], d: ['Solo il sinistro. Va bene lo stesso.', 'Only the left one. It will do.'] },
  { at: 130,   fx: { story: 1.25 }, n: ['Foglia di pietra', 'Stone leaf'], d: ['Pesa come una promessa.', 'It weighs as much as a promise.'] },
  { at: 230,   fx: { speed: 1.05 }, n: ['Cartello stradale', 'Road sign'], d: ['Dice: MARE. Qualcuno ha cancellato la distanza.', 'It says: SEA. Someone scratched out the distance.'] },
  { at: 500,  fx: { dew: 1.3 },    n: ['Specchio di palude', 'Marsh mirror'], d: ['Ti mostra com\'eri ieri. Eri stanco anche ieri.', 'It shows you as you were yesterday. You were tired then too.'] },
  { at: 850,  fx: { spirit: 1.2 }, n: ['Lanterna di canne', 'Reed lantern'], d: ['Gli spiriti la trovano familiare.', 'Spirits find it familiar.'] },
  { at: 1900,  fx: { story: 1.3 },  n: ['Chiave del teatro', 'Theatre key'], d: ['Lo spettacolo è stato solo rimandato.', 'The show was only postponed.'] },
  { at: 3000,  fx: { speed: 1.06 }, n: ['Orologio fermo', 'Stopped clock'], d: ['Segna l\'ora giusta, per una tartaruga.', 'It tells the right time, for a tortoise.'] },
  { at: 6500, fx: { dew: 1.5 },    n: ['Coperta rammendata', 'Mended blanket'], d: ['Ventidue toppe. Ventidue inverni.', 'Twenty-two patches. Twenty-two winters.'] },
  { at: 10000, fx: { memory: 1.1 }, n: ['Uovo di neve', 'Snow egg'], d: ['Non si schiude. Non si scioglie.', 'It will not hatch. It will not melt.'] },
  { at: 19000, fx: { dew: 1.6 },    n: ['Goccia di vetro', 'Glass drop'], d: ['Pioggia che non ha finito di cadere.', 'Rain that never finished falling.'] },
  { at: 27000, fx: { speed: 1.08 }, n: ['Ago di bussola', 'Compass needle'], d: ['Indica lei, non il nord.', 'It points at her, not north.'] },
  { at: 48000, fx: { dew: 2 },      n: ['Conchiglia', 'Seashell'], d: ['Se ascolti bene, senti i suoi passi.', 'Listen closely and you hear her footsteps.'] },
  { at: 66000, fx: { speed: 1.1 },  n: ['Remo spezzato', 'Broken oar'], d: ['Qualcuno è arrivato. Qualcuno è tornato indietro a dirlo.', 'Someone made it. Someone came back to tell.'] },
];

// Songs last one life. `r` is the refrain: an extra bonus every `refrainEvery` levels.
export const SONGS = [
  { id: 'rain',  cost: 20, growth: 2.2,  step: 1.35, n: ['Canto della pioggia', 'Rain song'],    e: ['Rugiada ×1,35 per livello', 'Dew ×1.35 per level'], r: ['costo del foraggio −60%', 'fodder cost −60%'] },
  { id: 'pace',  cost: 40, growth: 2.4,  step: 0.07, n: ['Canto del passo', 'Walking song'],     e: ['Passo +7% per livello', 'Pace +7% per level'], r: ['passo +10%', 'pace +10%'] },
  { id: 'work',  cost: 60, growth: 2.6,  step: 0.12, n: ['Canto del lavoro', 'Working song'],    e: ['Lavoro dei custodi +12% per livello', 'Keepers\' work +12% per level'], r: ['storie ×1,25', 'stories ×1.25'] },
  { id: 'hands', cost: 25, growth: 2.1,  step: 1,    n: ['Canto delle mani', 'Hand song'],       e: ['Per livello: ogni tocco +1% della rugiada al secondo, doni degli spiriti +20%', 'Per level: each tap +1% of your dew per second, spirit gifts +20%'], r: ['spiriti +25% più frequenti e generosi', 'spirits +25% more frequent and generous'] },
  { id: 'build', cost: 90, growth: 2.7,  step: 0.92, n: ['Canto dei costruttori', 'Builders\' song'], e: ['Costi del giardino −8% per livello', 'Garden costs −8% per level'], r: ['+1 custode', '+1 keeper'] },
];

// Legacy: permanent, bought with memories.
export const LEGACY = [
  { id: 'roots',  b: 0, max: 12, cost: 1,  growth: 1.75, n: ['Radici profonde', 'Deep roots'],     e: ['Rugiada ×1,6 per livello', 'Dew ×1.6 per level'] },
  { id: 'seeds',  b: 0, max: 5,  cost: 2,  growth: 2.2,  req: ['roots', 1], n: ['Semi in tasca', 'Pocket seeds'], e: ['Ogni vita inizia con 10 unità di un tipo in più', 'Each life starts with 10 units of one more kind'] },
  { id: 'hands',  b: 0, max: 1,  cost: 8,  growth: 1,    req: ['roots', 2], n: ['Giardinieri esperti', 'Skilled gardeners'], e: ['Il giardino cresce da solo: acquisti automatici', 'The garden grows by itself: automatic buying'] },
  { id: 'graft',  b: 0, max: 4,  cost: 20, growth: 2.2,  req: ['roots', 4], n: ['Innesti', 'Grafts'], e: ['I traguardi del giardino moltiplicano ×2. Ogni livello aggiunge 0,1', 'Garden milestones multiply by 2. Each level adds 0.1'] },
  { id: 'prune',  b: 0, max: 5,  cost: 10, growth: 2,    req: ['roots', 3], n: ['Potatura', 'Pruning'], e: ['Costi del giardino −20% per livello, sul costo già scontato', 'Garden costs −20% per level, on the cost already reduced'] },
  { id: 'hedge',  b: 0, max: 4,  cost: 5,  growth: 2,    req: ['roots', 2], n: ['Buon vicinato', 'Good neighbours'], e: ['Bonus delle coppie di aiuole +50% per livello', 'Bonuses of bed pairs +50% per level'] },
  { id: 'dusk',   b: 0, max: 3,  cost: 4,  growth: 2,    req: ['roots', 1], n: ['Rugiada notturna', 'Night dew'], e: ['Di notte la rugiada ha +20%. Ogni livello aggiunge +20%', 'At night dew has +20%. Each level adds +20%'] },
  { id: 'shade',  b: 0, max: 2,  cost: 10, growth: 2,    req: ['dusk', 1], n: ['Ombra fresca', 'Cool shade'], e: ['Di giorno vale anche il 25% del bonus della notte alla rugiada, per livello', 'By day, 25% of the night bonus to dew also counts, per level'] },
  { id: 'legs',   b: 1, max: 10, cost: 2,  growth: 1.8,  n: ['Zampe lunghe', 'Long legs'],         e: ['Passo +14% per livello', 'Pace +14% per level'] },
  { id: 'fodder', b: 1, max: 6,  cost: 4,  growth: 2,    req: ['legs', 1], n: ['Buon appetito', 'Good appetite'], e: ['Costo del foraggio −60% per livello, sul costo già scontato', 'Fodder cost −60% per level, on the cost already reduced'] },
  { id: 'feeder', b: 1, max: 1,  cost: 10, growth: 1,    req: ['legs', 2], n: ['Mangiatoia', 'Feeding trough'], e: ['Il foraggio si compra da solo', 'Fodder is bought automatically'] },
  { id: 'trail',  b: 1, max: 4,  cost: 6,  growth: 2.2,  req: ['legs', 1], n: ['Sentiero noto', 'Known trail'], e: ['Passo +75% per livello, fino a metà del record', 'Pace +75% per level, up to half the record'] },
  { id: 'fork',   b: 1, max: 1,  cost: 70, growth: 1,    req: ['legs', 5], n: ['Due sentieri', 'Two paths'], e: ['A ogni bivio valgono entrambe le strade, senza i loro svantaggi', 'At every fork both routes count, without their drawbacks'] },
  { id: 'skies',  b: 1, max: 3,  cost: 4,  growth: 2,    req: ['legs', 1], n: ['Occhio al cielo', 'Eye on the sky'], e: ['Effetto del meteo +100% per livello', 'Weather effect +100% per level'] },
  { id: 'dawn',   b: 1, max: 3,  cost: 4,  growth: 2,    req: ['legs', 1], n: ['Passo dell\'alba', 'Dawn stride'], e: ['Di giorno il passo ha +4%. Ogni livello aggiunge +4%', 'By day pace has +4%. Each level adds +4%'] },
  { id: 'lamps',  b: 1, max: 2,  cost: 10, growth: 2,    req: ['dawn', 1], n: ['Lanterne sul sentiero', 'Lanterns on the path'], e: ['Di notte vale anche il 25% del bonus del giorno al passo, per livello', 'At night, 25% of the day bonus to pace also counts, per level'] },
  { id: 'fire',   b: 2, max: 5,  cost: 3,  growth: 2.3,  n: ['Fuoco comune', 'Shared fire'],       e: ['+1 custode per livello', '+1 keeper per level'] },
  { id: 'voice',  b: 2, max: 8,  cost: 2,  growth: 1.9,  req: ['fire', 1], n: ['Voce alta', 'Clear voice'], e: ['Storie ×1,5 per livello', 'Stories ×1.5 per level'] },
  { id: 'sleep',  b: 2, max: 4,  cost: 4,  growth: 1.8,  req: ['fire', 1], n: ['Sonno vigile', 'Light sleep'], e: ['Assenza utile: 10 ore. Ogni livello aggiunge 4 ore', 'Useful time away: 10 hours. Each level adds 4 hours'] },
  { id: 'kin',    b: 2, max: 4,  cost: 5,  growth: 2,    req: ['fire', 1], n: ['Spiriti amici', 'Friendly spirits'], e: ['Spiriti +25% più frequenti e generosi per livello', 'Spirits +25% more frequent and generous per level'] },
  { id: 'recall', b: 2, max: 8,  cost: 8,  growth: 1.8,  req: ['fire', 2], n: ['Ricordi nitidi', 'Vivid memories'], e: ['Ricordi +10% per livello', 'Memories +10% per level'] },
  { id: 'temper', b: 2, max: 3,  cost: 8,  growth: 2.2,  req: ['fire', 1], n: ['Carattere forte', 'Strong character'], e: ['Pregio del carattere +25% per livello', 'Good side of the character +25% per level'] },
  { id: 'mild',   b: 2, max: 2,  cost: 12, growth: 2.5,  req: ['temper', 1], n: ['Difetti lievi', 'Milder flaws'], e: ['Difetto del carattere −25% per livello', 'Flaw of the character −25% per level'] },
  { id: 'band',   b: 2, max: 3,  cost: 6,  growth: 2,    req: ['fire', 1], n: ['Carovana unita', 'Close caravan'], e: ['Serve almeno un amico attivo nella carovana. Ogni amico attivo dà +5% a rugiada e passo. Ogni livello aggiunge +1% per amico', 'Needs at least one active friend in the caravan. Each active friend gives +5% dew and pace. Each level adds +1% per friend'] },
  { id: 'tame',   b: 2, max: 3,  cost: 5,  growth: 2,    req: ['fire', 1], n: ['Cuccia calda', 'Warm nest'], e: ['Bonus del pet attivo +50% per livello', 'Bonus of the active pet +50% per level'] },
  { id: 'herd',   b: 2, max: 3,  cost: 5,  growth: 2,    req: ['tame', 1], n: ['Famiglia numerosa', 'Big family'], e: ['Rugiada +1% per ogni pet sbloccato, per livello. Vale anche per i pet non attivi', 'Dew +1% for each unlocked pet, per level. Pets that are not active count too'] },
  { id: 'door',   b: 2, max: 3,  cost: 4,  growth: 2,    req: ['tame', 1], n: ['Porta aperta', 'Open door'], e: ['Puoi cambiare pet ogni 24 ore. Ogni livello toglie 6 ore', 'You can change your pet every 24 hours. Each level takes away 6 hours'] },
  // These open late, one level after the other: `lands`, see deep.js.
  { id: 'flask',   b: 3, max: 4, cost: 150, growth: 2, lands: [1, 3, 5, 7], ...DEEP.world.legacy.flask },
  { id: 'brook',   b: 3, max: 3, cost: 200, growth: 2, lands: [2, 4, 6], ...DEEP.world.legacy.brook },
  { id: 'cistern', b: 3, max: 3, cost: 100, growth: 2, lands: [2, 5, 8], ...DEEP.world.legacy.cistern },
];
export const BRANCHES = [['Giardino', 'Garden'], ['Cammino', 'Path'], ['Voci', 'Voices'], DEEP.world.title];

// Weather of the day, the same for everybody. Small on purpose.
export const SKIES = [
  { id: 'clear', fx: { story: 1.05 }, n: ['Cielo terso', 'Clear sky'], d: ['Oggi si vede lontano. Le storie vengono da sole.', 'You can see far today. Stories come by themselves.'] },
  { id: 'mist', fx: { dew: 1.05 }, n: ['Nebbia leggera', 'Light mist'], d: ['L\'aria è umida e il giardino beve.', 'The air is damp and the garden drinks.'] },
  { id: 'breeze', fx: { speed: 1.03 }, n: ['Brezza', 'Breeze'], d: ['Un po\' di vento alle spalle.', 'A little wind from behind.'] },
  { id: 'stars', fx: { spirit: 1.1 }, n: ['Cielo stellato', 'Starry sky'], d: ['Con tante stelle, gli spiriti si avvicinano.', 'With so many stars, the spirits come closer.'] },
  { id: 'seeds', fx: { tap: 1.1 }, n: ['Soffioni', 'Dandelions'], d: ['Semi leggeri nell\'aria. Ogni tocco raccoglie di più.', 'Light seeds in the air. Each tap gathers more.'] },
];
// Character of a tortoise. An heir picks one of three. The first effect is the good side, the second the price.
export const TRAITS = [
  { id: 'stubborn', fx: { speed: 1.07, dew: 0.5 }, n: ['Testarda', 'Stubborn'], d: ['Va dritta. Il giardino la segue come può.', 'She goes straight on. The garden keeps up as it can.'] },
  { id: 'brave', fx: { speed: 1.05, spirit: 0.5 }, n: ['Coraggiosa', 'Brave'], d: ['Non si ferma per nessuno, nemmeno per gli spiriti.', 'She stops for no one, not even for spirits.'] },
  { id: 'generous', fx: { dew: 2, speed: 0.97 }, n: ['Generosa', 'Generous'], d: ['Cammina piano, così le piante bevono con calma.', 'She walks slowly, so the plants can drink in peace.'] },
  { id: 'shy', fx: { dew: 1.8, story: 0.9 }, n: ['Timida', 'Shy'], d: ['Preferisce le foglie alle chiacchiere.', 'She prefers leaves to small talk.'] },
  { id: 'dreamer', fx: { story: 1.35, dew: 0.65 }, n: ['Sognatrice', 'Dreamer'], d: ['Ha sempre gli occhi un po\' chiusi. Ascolta.', 'Her eyes are always half closed. She is listening.'] },
  { id: 'curious', fx: { spirit: 1.6, speed: 0.97 }, n: ['Curiosa', 'Curious'], d: ['Si gira a guardare tutto. Tutto si avvicina.', 'She turns to look at everything. Everything comes closer.'] },
  { id: 'lively', fx: { tap: 3, story: 0.9 }, n: ['Vivace', 'Lively'], d: ['Le piace quando qualcuno le gratta il guscio.', 'She loves it when someone scratches her shell.'] },
  { id: 'wise', fx: { memory: 1.12, speed: 0.96 }, n: ['Saggia', 'Wise'], d: ['Ricorda anche quello che non ha visto.', 'She remembers even what she never saw.'] },
  { id: 'nostalgic', fx: { memory: 1.07, dew: 0.55 }, n: ['Nostalgica', 'Nostalgic'], d: ['Ogni pozza le ricorda qualcosa.', 'Every puddle reminds her of something.'] },
];

// The shell has ten beds: six around the rim (0-5), three on the step above (6-8), one on top (9). One kind grows in each.
export const BEDS = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [6, 7], [7, 8], [8, 6], [6, 0], [6, 1], [7, 2], [7, 3], [8, 4], [8, 5], [9, 6], [9, 7], [9, 8]];
export const FIRST_BEDS = [0, 6, 2, 4, 8, 1, 5, 9, 3, 7]; // kind in each bed at the start
// Kinds that help each other when their beds touch. All twelve fit together, in very few ways.
export const PAIRS = [
  { k: [0, 2], fx: { dew: 1.03 }, d: ['Le reti gocciolano sul muschio.', 'The nets drip on the moss.'] },
  { k: [3, 4], fx: { dew: 1.03 }, d: ['Le api impollinano gli orti.', 'The bees pollinate the plots.'] },
  { k: [5, 6], fx: { dew: 1.03 }, d: ['I mulini danno aria alle serre.', 'The mills send air to the glasshouses.'] },
  { k: [6, 8], fx: { dew: 1.03 }, d: ['La pioggia tamburella sui vetri.', 'Rain drums on the glass.'] },
  { k: [3, 6], fx: { dew: 1.03 }, d: ['Le piantine nascono in serra.', 'Seedlings start under glass.'] },
  { k: [1, 7], fx: { story: 1.04 }, d: ['Si racconta meglio alla luce dei funghi.', 'Tales are better by mushroom light.'] },
  { k: [4, 7], fx: { story: 1.04 }, d: ['Miele per chi racconta.', 'Honey for whoever tells the tale.'] },
  { k: [8, 9], fx: { spirit: 1.05 }, d: ['Un rintocco sotto la luna.', 'A toll beneath the moon.'] },
  { k: [1, 9], fx: { spirit: 1.05 }, d: ['Piccole luci, sopra e sotto.', 'Small lights, above and below.'] },
  { k: [2, 5], fx: { speed: 1.01 }, d: ['Reti e pale prendono il vento.', 'Nets and sails catch the wind.'] },
  { k: [5, 9], fx: { speed: 1.01 }, d: ['Le lune tirano, i mulini spingono.', 'The moons pull, the mills push.'] },
  { k: [0, 7], fx: { tap: 1.05 }, d: ['Il muschio sale sui tronchi.', 'Moss climbs the trunks.'] },
];

// Decorations: only for the eye. `a` is the feat that brings each one (its place in ACHIEVEMENTS); none means always there. `w` is for later (deep.js).
export const DECOR = [
  { id: 'shell', n: ['Colore del guscio', 'Shell colour'], items: [
    { n: ['Di nascita', 'By birth'] }, { c: [.3, .32, .4], a: 2, n: ['Muschio', 'Moss'] }, { c: [.51, .4, .42], a: 13, n: ['Laguna', 'Lagoon'] }, { c: [.11, .55, .46], a: 4, n: ['Miele', 'Honey'] },
    { c: [.95, .42, .5], a: 6, n: ['Pesca', 'Peach'] }, { c: [.76, .32, .44], a: 19, n: ['Viola', 'Violet'] }, { c: [.62, .4, .3], a: 20, n: ['Notte', 'Night'] }, { c: [.1, .18, .72], a: 26, n: ['Avorio', 'Ivory'] },
    { c: [.045, .45, .42], w: 1, n: DEEP.world.gifts['clay'] }, { c: [.98, .3, .8], w: 2, n: DEEP.world.gifts['salt'] }, { c: [.25, .5, .44], w: 5, n: DEEP.world.gifts['leaf'] }, { c: [.54, .35, .74], w: 7, n: DEEP.world.gifts['ice'] } ] },
  { id: 'rim', n: ['Bordo del guscio', 'Shell rim'], items: [{ n: ['Niente', 'Nothing'] }, { a: 8, n: ['Bandierine', 'Bunting'] }, { a: 3, n: ['Lanternine', 'Little lanterns'] }, { a: 16, n: ['Festa', 'Party'] }, { w: 3, n: DEEP.world.gifts['drops'] }, { w: 8, n: DEEP.world.gifts['coral'] }] },
  { id: 'head', n: ['Testa', 'Head'], items: [{ n: ['Niente', 'Nothing'] }, { a: 0, n: ['Cappello di paglia', 'Straw hat'] }, { a: 11, n: ['Corona di fiori', 'Flower crown'] }, { a: 9, n: ['Germoglio', 'Sprout'] }, { a: 23, n: ['Corona d\'oro', 'Golden crown'] }, { w: 9, n: DEEP.world.gifts['lily'] }, { w: 10, n: DEEP.world.gifts['bow'] }] },
  { id: 'neck', n: ['Collo', 'Neck'], items: [{ n: ['Niente', 'Nothing'] }, { a: 22, n: ['Sciarpa', 'Scarf'] }, { a: 14, n: ['Ghirlanda', 'Garland'] }, { a: 5, n: ['Campanella', 'Bell'] }, { w: 4, n: DEEP.world.gifts['beads'] }] },
  { id: 'lamp', n: ['Lanterna', 'Lantern'], items: [{ c: '#ff9d3c', n: ['Ambra', 'Amber'] }, { c: '#6fd0ff', a: 1, n: ['Azzurra', 'Blue'] }, { c: '#ff8fb8', a: 18, n: ['Rosa', 'Pink'] }, { c: '#9be87a', a: 12, n: ['Verde', 'Green'] }, { c: '#4fe3cf', w: 0, n: DEEP.world.gifts['water'] }, { c: '#b592ff', w: 6, n: DEEP.world.gifts['dusk'] }] },
];
// Pets: one at a time walks on the shell. `a` is the feat that brings it (its place in ACHIEVEMENTS); `k` is the kind it looks after, and it comes with `petOwn` things of that kind.
// `night`: the effect counts only at night. Saves use the id.
export const PETS = [
  { id: 'snail',   a: 22, fx: { dew: 1.05 },    n: ['Lumaca', 'Snail'], d: ['Anche lei porta la casa sulle spalle.', 'She carries her home on her back too.'] },
  { id: 'frog',    a: 25, fx: { tap: 1.15 },    n: ['Rana', 'Frog'], d: ['Salta a ogni goccia.', 'It jumps at every drop.'] },
  { id: 'mole',    a: 10, fx: { cost: 0.97 },   n: ['Talpa', 'Mole'], d: ['Scava le buche prima che tu le chieda.', 'It digs the holes before you ask.'] },
  { id: 'firefly', a: 7,  fx: { spirit: 1.1 },  n: ['Lucciola', 'Firefly'], d: ['Gli spiriti la credono una di loro.', 'Spirits think it is one of them.'] },
  { id: 'owl',     a: 15, fx: { dew: 1.12 }, night: true, n: ['Gufo', 'Owl'], d: ['Di giorno dorme. Di notte controlla le foglie.', 'By day it sleeps. By night it checks the leaves.'] },
  { id: 'cat',     a: 17, fx: { story: 1.08 },  n: ['Gatto', 'Cat'], d: ['Ascolta tutte le storie. Finge di dormire.', 'It listens to every story and pretends to sleep.'] },
  { id: 'crab',    a: 21, fx: { speed: 1.03 },  n: ['Granchio', 'Crab'], d: ['Conosce la strada, ma di lato.', 'It knows the way, but sideways.'] },
  { id: 'crow',    a: 24, fx: { memory: 1.03 }, n: ['Corvo', 'Crow'], d: ['Non dimentica una faccia. Nemmeno la tua.', 'It never forgets a face. Not even yours.'] },
  { id: 'grub',     k: 0, n: ['Bruco', 'Caterpillar'], d: ['Mangia un filo di muschio e ne pianta due.', 'It eats one strand of moss and plants two.'] },
  { id: 'moth',     k: 1, n: ['Falena', 'Moth'], d: ['Ha scelto una luce e le resta fedele.', 'It chose one light and stays true to it.'] },
  { id: 'spider',   k: 2, n: ['Ragnetto', 'Little spider'], d: ['Ripara le reti senza farsi notare.', 'It mends the nets when nobody looks.'] },
  { id: 'rabbit',   k: 3, n: ['Coniglio', 'Rabbit'], d: ['Ha promesso di non toccare il cavolo.', 'It promised not to touch the cabbage.'] },
  { id: 'bear',     k: 4, n: ['Orsetto', 'Bear cub'], d: ['Fa la guardia al miele. Quasi tutto.', 'It guards the honey. Most of it.'] },
  { id: 'hamster',  k: 5, n: ['Criceto', 'Hamster'], d: ['Quando manca il vento, corre lui.', 'When the wind drops, it runs instead.'] },
  { id: 'chameleon', k: 6, n: ['Camaleonte', 'Chameleon'], d: ['Nelle serre ha trovato tutti i suoi colori.', 'It found all of its colours in the glasshouses.'] },
  { id: 'squirrel', k: 7, n: ['Scoiattolo', 'Squirrel'], d: ['Nasconde ghiande. Poi crescono case.', 'It hides acorns. Then houses grow.'] },
  { id: 'bat',      k: 8, n: ['Pipistrello', 'Bat'], d: ['Suona le campane a testa in giù.', 'It rings the bells upside down.'] },
  { id: 'wolf',     k: 9, n: ['Lupetto', 'Wolf cub'], d: ['Ogni sera saluta le lune, una per una.', 'Every evening it greets the moons, one by one.'] },
];
export const ROLES = [
  { id: 'gardener', n: ['Giardinieri', 'Gardeners'], e: ['Rugiada', 'Dew'] },
  { id: 'guide',    n: ['Guide', 'Guides'], e: ['Passo', 'Pace'] },
  { id: 'teller',   n: ['Narratori', 'Storytellers'], e: ['Storie', 'Stories'] },
];

// `t` is the check kind, `v` the target.
export const ACHIEVEMENTS = [
  { t: 'tap', v: 50,    n: ['Mani bagnate', 'Wet hands'] },
  { t: 'tap', v: 1000,  n: ['Pioggia manuale', 'Handmade rain'] },
  { t: 'own', p: 0, v: 25,  n: ['Morbido', 'Soft'] },
  { t: 'own', p: 1, v: 50,  n: ['Luce di lettura', 'Reading light'] },
  { t: 'own', p: 4, v: 25,  n: ['Ronzio di fondo', 'Background hum'] },
  { t: 'own', p: 5, v: 50,  n: ['Aria di casa', 'Air of home'] },
  { t: 'own', p: 7, v: 25,  n: ['Vicini', 'Neighbours'] },
  { t: 'own', p: 9, v: 1,   n: ['Spago', 'String'] },
  { t: 'total', v: 100,  n: ['Più di un cespuglio', 'More than a bush'] },
  { t: 'total', v: 500,  n: ['Foresta portatile', 'Portable forest'] },
  { t: 'total', v: 1200, n: ['Il guscio regge', 'The shell holds'] },
  { t: 'vigour', v: 10,  n: ['Seconda porzione', 'Second helping'] },
  { t: 'vigour', v: 35,  n: ['Fame antica', 'Ancient hunger'] },
  { t: 'spirit', v: 1,   n: ['Ciao', 'Hello'] },
  { t: 'spirit', v: 25,  n: ['Buona compagnia', 'Good company'] },
  { t: 'spirit', v: 150, n: ['Uno di loro', 'One of them'] },
  { t: 'song', v: 10,    n: ['Coro', 'Choir'] },
  { t: 'song', v: 30,    n: ['Nessuno dorme', 'Nobody sleeps'] },
  { t: 'region', v: 2,   n: ['Oltre le dune', 'Past the dunes'] },
  { t: 'region', v: 4,   n: ['Buonasera, città', 'Good evening, city'] },
  { t: 'region', v: 6,   n: ['Pavimento di stelle', 'Floor of stars'] },
  { t: 'region', v: 8,   n: ['Acqua', 'Water'] },
  { t: 'gen', v: 2,      n: ['Piccola', 'Little one'] },
  { t: 'gen', v: 5,      n: ['Albero genealogico', 'Family tree'] },
  { t: 'gen', v: 10,     n: ['Dinastia lenta', 'Slow dynasty'] },
  { t: 'relic', v: 8,    n: ['Tasche piene', 'Full pockets'] },
  { t: 'relic', v: 16,   n: ['Museo ambulante', 'Walking museum'] },
  { t: 'pearl', v: 2,    n: ['Ancora una volta', 'Once more'] },
];

// Tortoise names, one per generation. Hue shifts the shell colour.
export const TORTOISES = [
  ['Ardesia', 'Slate'], ['Ginestra', 'Gorse'], ['Brina', 'Rime'], ['Ruggine', 'Rust'], ['Malva', 'Mallow'],
  ['Ambra', 'Amber'], ['Felce', 'Fern'], ['Sabbia', 'Sand'], ['Prugna', 'Plum'], ['Lichene', 'Lichen'],
  ['Corallo', 'Coral'], ['Nebbia', 'Mist'], ['Castagna', 'Chestnut'], ['Salvia', 'Sage'], ['Perla', 'Pearl'],
];
