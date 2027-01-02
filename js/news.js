// What changed in the game, for the players. The newest entry comes first: add yours at the top.
// `id` never changes and is never used twice: browsers remember the last one read. Texts are [italian, english].
export const NEWS = [
  { id: 'secret-looks', date: '2027-01-02', n: ['Decorazioni a sorpresa', 'Decorations are a surprise'], d: [
    ['Nel diario ora vedi solo le decorazioni che hai sbloccato. Le altre restano una sorpresa.', 'The diary now shows only the decorations you have unlocked. The others stay a surprise.'],
    ['Le sblocchi come prima, con le imprese.', 'You unlock them as before, with feats.'],
  ] },
  { id: 'one-answer', date: '2027-01-02', n: ['Il carattere si sceglie una volta sola', 'Choose a character only once'], d: [
    ['A volte il gioco perdeva la scelta del carattere e la chiedeva di nuovo. Ora basta una scelta.', 'Sometimes the game lost your choice of character and asked again. Now one choice is enough.'],
  ] },
  { id: 'clear-buttons', date: '2027-01-02', n: ['Più ordine sul telefono', 'A tidier screen on phones'], d: [
    ['Sui telefoni con la tacca, i messaggi ora appaiono sotto i pulsanti in alto a destra.', 'On phones with a notch, messages now appear below the buttons at the top right.'],
    ['Sul telefono, pioggia, neve e vento ora sono righe sotto i contatori.', 'On phones, rain, snow and wind are now lines under the counters.'],
    ['Quando passa uno spirito, il suo pulsante prende il posto di Raccogli rugiada. Puoi sempre toccare la tartaruga.', 'When a spirit drifts by, its button takes the place of Gather dew. You can still tap the tortoise.'],
  ] },
  { id: 'hatching', date: '2027-01-02', n: ['L\'uovo si schiude davvero', 'The egg really hatches'], d: [
    ['Il guscio si crepa a ogni colpo e poi si apre in pezzi. La piccola tartaruga sbuca dalla metà rimasta nel nido, si guarda intorno e salta fuori.', 'The shell cracks with each knock, then breaks into pieces. The little tortoise peeks out of the half left in the nest, looks around and leaps out.'],
  ] },
  { id: 'smooth-steps', date: '2027-01-02', n: ['Una camminata più naturale', 'A more natural walk'], d: [
    ['Le zampe della tartaruga si piegano sotto il guscio e non lo attraversano più.', 'The legs of the tortoise bend under her shell and no longer pass through it.'],
    ['Anche il collo si piega senza stacchi, e la lanterna pende dritta dal mento.', 'Her neck bends without seams too, and the lantern hangs straight from her chin.'],
    ['Quando la tartaruga respira, il terreno non copre più gli oggetti sul guscio.', 'When the tortoise breathes, the ground no longer covers what stands on her shell.'],
  ] },
  { id: 'new-models', date: '2027-01-02', n: ['Tutto il mondo ha forme nuove', 'The whole world has new shapes'], d: [
    ['Tartaruga, custodi, pet, decorazioni, giardino e paesaggi sono più lisci e più ricchi di dettagli.', 'Tortoise, keepers, pets, decorations, garden and lands are smoother and richer in detail.'],
    ['Ora i custodi hanno un volto, e il terreno e l\'acqua non hanno più spigoli.', 'The keepers now have a face, and land and water have lost their edges.'],
    ['Se il dispositivo rallenta, il gioco passa da solo a modelli più leggeri.', 'If your device slows down, the game switches to lighter models by itself.'],
  ] },
  { id: 'place-names', date: '2027-01-02', n: ['I luoghi hanno il loro articolo', 'Tidier names of places'], d: [
    ['I nomi dei luoghi ora hanno l\'articolo giusto: la Palude degli Specchi, i Campi di Vetro, il Passo delle Nevi.', 'In Italian, the names of places now have their article. In English, only a few sentences change.'],
  ] },
  { id: 'even-gifts', date: '2026-12-31', n: ['Doni uguali per ogni scelta', 'Gifts no longer depend on tasks'], d: [
    ['I doni di rugiada e di storie ora contano tutti i custodi, divisi in parti uguali tra i tre compiti. Vale per gli spiriti e per gli amici.', 'Gifts of dew and stories now count all your keepers, split evenly over the three tasks. This goes for spirits and for friends.'],
    ['Non serve più spostare i custodi prima di un dono. Se ne tieni molti sulle storie, i doni di storie sono più piccoli di prima.', 'You no longer need to move keepers before a gift. If you keep many of them on stories, gifts of stories are smaller than before.'],
  ] },
  { id: 'two-paths', date: '2026-12-31', n: ['Due sentieri non rallenta più', 'Two paths no longer slows her down'], d: [
    ['Con Due sentieri, nella Palude degli Specchi il passo ora è ×1,4 e non ×1,26. La rugiada resta ×3.', 'With Two paths, the pace in the Mirror Marsh is now ×1.4, not ×1.26. Dew stays ×3.'],
    ['Senza il potenziamento, le due strade della palude non cambiano.', 'Without the upgrade, the two routes of the marsh do not change.'],
  ] },
  { id: 'friends-dressed', date: '2026-12-31', n: ['Le decorazioni degli amici', 'The decorations of friends'], d: [
    ['La tartaruga di un amico vicino ora mostra le sue decorazioni e le piante del suo giardino.', 'The tortoise of a friend nearby now shows their decorations and the plants of their garden.'],
    ['Le vedi quando anche il tuo amico ha aperto il gioco aggiornato.', 'You see them once your friend has opened the updated game too.'],
  ] },
  { id: 'desert-dust', date: '2026-12-31', n: ['Il vento solleva la polvere', 'The wind raises dust'], d: [
    ['Nelle Dune di Rame e nella Città Sepolta il vento solleva un po\' di polvere dalla sabbia. I bonus non cambiano.', 'In the Copper Dunes and the Buried City, the wind raises a little dust from the sand. The bonuses do not change.'],
  ] },
  { id: 'snowfall', date: '2026-12-31', n: ['Al Passo delle Nevi nevica', 'It snows in the Snow Pass'], d: [
    ['Nel Passo delle Nevi, al posto della pioggia scende la neve. Il bonus è lo stesso: rugiada ×3.', 'In the Snow Pass, snow falls instead of rain. The bonus is the same: dew ×3.'],
  ] },
  { id: 'friends-in-sight', date: '2026-12-31', n: ['Gli amici vicini si vedono', 'Friends nearby are in sight'], d: [
    ['Quando un amico della carovana è vicino a te nel viaggio, vedi la sua tartaruga in lontananza, con il colore del suo guscio.', 'When a friend of the caravan is close to you on the journey, you see their tortoise in the distance, with the colour of its shell.'],
    ['È davanti se è più avanti di te, dietro se è più indietro. Toccala per sapere di chi è.', 'It walks ahead if your friend is further on, and behind if not. Tap it to see whose it is.'],
  ] },
  { id: 'calm-moss', date: '2026-12-31', n: ['Muschio più calmo nel vento', 'Calmer moss in the wind'], d: [
    ['Con il vento il muschio, l\'edera e gli orti si piegano piano, invece di agitarsi.', 'In the wind, moss, ivy and vegetable plots lean slowly instead of shaking.'],
    ['Il guscio color Muschio e la lanterna verde ora restano fermi.', 'The Moss shell colour and the green lantern now stay still.'],
  ] },
  { id: 'legacy-words', date: '2026-12-31', n: ['Descrizioni più chiare in Eredità', 'Clearer descriptions in Legacy'], d: [
    ['Otto potenziamenti, come Passo dell\'alba, ora dicono da quale valore partono o come si sommano i livelli. Così la descrizione corrisponde al valore di «Ora».', 'Eight upgrades, such as Dawn stride, now say which value they start from or how their levels add up. The description now matches the value after “Now”.'],
    ['Giardinieri esperti non mostra più il valore di un canto. Gli effetti non cambiano.', 'Skilled gardeners no longer shows the value of a song. The effects do not change.'],
  ] },
  { id: 'fodder-discount', date: '2026-12-31', n: ['Sconto del foraggio più preciso', 'Clearer fodder discount'], d: [
    ['In Eredità, Buon appetito al livello 6 ora mostra −99,6% e non −100%. Il foraggio costa come prima: molto poco, ma non è gratis.', 'In Legacy, Good appetite at level 6 now shows −99.6%, not −100%. Fodder costs the same as before: very little, but it is not free.'],
  ] },
  { id: 'kofi', date: '2026-12-30', n: ['Sostieni il gioco su Ko-fi', 'Support the game on Ko-fi'], d: [
    ['Nelle impostazioni trovi il link per offrire un caffè a chi fa il gioco. Il gioco resta gratis e il caffè non dà vantaggi.', 'In the settings you find a link to buy the author of the game a coffee. The game stays free and the coffee gives no advantage.'],
  ] },
  { id: 'refrains', date: '2026-12-30', n: ['I canti hanno i ritornelli', 'Songs have refrains'], d: [
    ['Ogni 5 livelli un canto dà un bonus in più: foraggio meno caro, passo, storie, spiriti o un nuovo custode.', 'Every 5 levels a song gives an extra bonus: cheaper fodder, pace, stories, spirits or a new keeper.'],
    ['Vale subito anche per i canti che hai già imparato.', 'It counts right away for the songs you have already learned.'],
  ] },
  { id: 'legacy-pets', date: '2026-12-30', n: ['Eredità per i pet', 'Legacy for the pets'], d: [
    ['Tre nuovi potenziamenti: il pet attivo aiuta di più, ogni pet sbloccato dà rugiada, e puoi cambiare pet più spesso.', 'Three new upgrades: the active pet helps more, every unlocked pet gives dew, and you can change your pet more often.'],
    ['I pet delle piante ora spiegano meglio il loro bonus.', 'The pets of the plants now explain their bonus better.'],
  ] },
  { id: 'pets', date: '2026-12-30', n: ['Arrivano i pet', 'Pets are here'], d: [
    ['Nel Diario scegli un animale che cammina sul guscio e dà un piccolo bonus. Sono 18, uno alla volta.', 'In the Diary you choose an animal that walks on the shell and gives a small bonus. There are 18, one at a time.'],
    ['Otto arrivano con le imprese. Gli altri dieci arrivano quando hai 100 unità di una pianta, e aiutano quella pianta.', 'Eight come with feats. The other ten come when you have 100 units of a plant, and they help that plant.'],
    ['Puoi cambiare pet una volta ogni 24 ore.', 'You can change your pet once every 24 hours.'],
  ] },
  { id: 'news', date: '2026-12-30', n: ['Le novità del gioco', 'What is new in the game'], d: [
    ['Da oggi le modifiche al gioco si leggono qui, nelle impostazioni.', 'From today you can read about changes to the game here, in the settings.'],
    ['Un punto sull\'ingranaggio segnala le novità che non hai ancora letto.', 'A dot on the gear marks the news that you have not read yet.'],
  ] },
  { id: 'iphone-screen', date: '2026-12-30', n: ['App su iPhone a tutto schermo', 'Full screen app on iPhone'], d: [
    ['L\'app installata su iPhone ora chiede tutto lo schermo, per togliere la fascia vuota in basso.', 'The installed iPhone app now asks for the whole screen, to remove the empty strip at the bottom.'],
  ] },
  { id: 'day-night', date: '2026-12-30', n: ['Giorno e notte', 'Day and night'], d: [
    ['Il gioco segue l\'ora del tuo dispositivo, con alba, tramonto, luna e stelle.', 'The game follows the clock of your device, with sunrise, sunset, moon and stars.'],
    ['Dalle 7 alle 19 il passo è +4%. Dalle 19 alle 7 la rugiada è +20%.', 'From 7 to 19 the pace is +4%. From 19 to 7 the dew is +20%.'],
    ['Quattro nuovi potenziamenti in Eredità rafforzano i due bonus.', 'Four new upgrades in Legacy strengthen the two bonuses.'],
  ] },
  { id: 'fold', date: '2026-12-30', n: ['Il pannello si chiude', 'The panel closes'], d: [
    ['Sul telefono una freccia chiude il pannello e lascia più spazio alla tartaruga.', 'On a phone, an arrow closes the panel and leaves more room for the tortoise.'],
    ['Per riaprirlo, tocca la freccia o una scheda.', 'To open it again, tap the arrow or a tab.'],
  ] },
  { id: 'keepers-walk', date: '2026-12-30', n: ['Custodi più attenti', 'More careful keepers'], d: [
    ['I custodi camminano intorno a piante ed edifici, senza attraversarli.', 'Keepers walk around plants and buildings, not through them.'],
  ] },
  { id: 'legacy-five', date: '2026-12-30', n: ['Cinque potenziamenti in Eredità', 'Five upgrades in Legacy'], d: [
    ['Rafforzano le coppie di aiuole, il meteo, il carattere e la carovana.', 'They strengthen bed pairs, weather, character and caravan.'],
  ] },
  { id: 'pairs-hint', date: '2026-12-30', n: ['Mappa delle aiuole più chiara', 'A clearer map of the beds'], d: [
    ['Le piante che non hai ancora sono sbiadite. La mappa dice quali servono per attivare una coppia.', 'Plants that you do not have yet look faded. The map says which ones a pair needs.'],
  ] },
  { id: 'no-overlap', date: '2026-12-30', n: ['Più ordine sul guscio', 'A tidier shell'], d: [
    ['Serre, alberi, mulini e altre cose grandi non si sovrappongono più.', 'Glasshouses, trees, mills and other big things no longer overlap.'],
  ] },
  { id: 'menu-marks', date: '2026-12-30', n: ['Menu più chiari', 'Clearer menus'], d: [
    ['Un punto azzurro segnala una scelta da fare. Un punto grigio segnala un acquisto possibile o una novità nel Diario.', 'A blue dot marks a choice to make. A grey dot marks a possible purchase or something new in the Diary.'],
    ['La quantità per acquisto resta visibile quando scorri. Un bivio aperto sta in cima al Cammino.', 'The amount per purchase stays in view when you scroll. An open fork is at the top of the Path.'],
  ] },
  { id: 'spare-copies', date: '2026-12-30', n: ['Salvataggio online senza domande', 'Online save without questions'], d: [
    ['Se accedi da un altro browser, il gioco carica da solo la partita online.', 'If you sign in from another browser, the game loads the online save by itself.'],
    ['Se anche la partita di quel browser è andata avanti, diventa una copia. La recuperi dalle impostazioni.', 'If the game in that browser also went on, it becomes a spare copy. You can bring it back from the settings.'],
  ] },
];
export const latest = (list = NEWS) => list[0]?.id;
/** How many entries came after the last one read. All of them, when that one is not known. */
export const unread = (seen, list = NEWS) => { const i = list.findIndex(x => x.id === seen); return i < 0 ? list.length : i; };
