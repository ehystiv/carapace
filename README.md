# Carapace

Un idle game 3D nel browser. L'ultima tartaruga gigante cammina verso il mare con un giardino sul guscio.

![La tartaruga nei Campi di Vetro](docs/carapace.png)

## Giocare

- In locale: `npm start`, poi apri <http://localhost:8080>. Serve Node 22, nessuna installazione.
- Online: <https://carapace.ehystiv.dev>. Ogni push su `main` pubblica il gioco con `.github/workflows/pages.yml`.

### Attivare GitHub Pages

Un repository privato richiede un piano GitHub a pagamento per usare Pages.

1. Apri **Settings > Pages**.
2. In **Source** scegli **GitHub Actions**.
3. Apri **Actions > Test and publish** e premi **Run workflow**.

## Come funziona

1. **Rugiada**: il giardino la produce. La spendi in dieci tipi di piante ed edifici, e nelle migliorie.
2. **Passo**: il foraggio aumenta il vigore. Il cammino apre otto regioni, nuovi edifici, custodi e reperti.
3. **Scelte**: a ogni bivio prendi una strada su due. I custodi lavorano come giardinieri, guide o narratori.
4. **Storie**: i narratori le raccolgono. Le storie diventano canti, cioè bonus per la vita in corso. Ogni 5 livelli un canto dà anche un ritornello, cioè un bonus in più.
5. **Uovo**: dopo 80 leghe puoi ricominciare con una nuova tartaruga. Ottieni ricordi, da spendere in bonus permanenti.
6. **Mare**: il finale è a 80.000 leghe.
7. **Giorno e notte**: seguono l'ora del dispositivo. Dalle 7 alle 19 il passo è +4%, dalle 19 alle 7 la rugiada è +20%. Quattro potenziamenti di Eredità rafforzano i due bonus.
8. **Pet**: un animale alla volta cammina sul guscio e dà un piccolo bonus. Sono 18: arrivano con le imprese o con 100 unità di una pianta. Puoi cambiarlo una volta ogni 24 ore. Tre potenziamenti di Eredità rafforzano i pet.

La partita continua anche a gioco chiuso, per 10 ore (26 con tutti i livelli di Sonno vigile).

## Bilanciamento

`npm run sim` fa giocare tre giocatori simulati con le regole vere del gioco.

| Giocatore | Visite al giorno | Primo uovo | Finale |
| --- | --- | --- | --- |
| casual | 2 | 1,1 ore | 7,8 giorni |
| regular | 4 | 2,0 ore | 6,4 giorni |
| keen | 7 | 0,9 ore | 5,0 giorni |

Tutti i numeri stanno in `js/data.js`. `npm test` controlla regole, salvataggi e ritmo.

## Salvataggio online

Facoltativo. Usa Firebase: accesso con Google e un documento Firestore per giocatore.

Se due browser vanno avanti ognuno per conto suo, vale la partita online. L'altra diventa una copia (`js/copies.js`), nel browser e online, e si recupera dalle impostazioni. Restano le ultime 5.

La carovana (`js/friends.js`, `js/caravan.js`) usa lo stesso accesso. Gli amici attivi danno un bonus, si mandano doni e custodi, lasciano tracce e fanno insieme il viaggio della settimana. Quando un amico è entro un quarto di regione, la scena mostra la sua tartaruga in lontananza (`js/scene/mates.js`).

1. Incolla `firebaseConfig` in `js/cloud-config.js`. Finché vale `null`, la funzione resta nascosta.
2. Pubblica `firestore.rules` nella console di Firebase. Ripeti il passo quando il file cambia.
3. Aggiungi il dominio del gioco ai domini autorizzati di Firebase Authentication.

> **Attenzione:** `js/deep.js` e `tests/deep.test.mjs` rovinano una sorpresa. Gioca prima di leggerli.

## App installabile

`manifest.webmanifest` e `sw.js` permettono di installare il gioco e di aprirlo senza rete. `tools/build.mjs` scrive in `sw.js` la versione e l'elenco dei file. In locale la copia senza rete è spenta.

## Struttura

| File | Contenuto |
| --- | --- |
| `js/data.js` | Contenuti e numeri |
| `js/engine.js` | Regole, senza grafica |
| `js/text.js` | Testi in italiano e inglese |
| `js/news.js` | Novità per i giocatori: ogni modifica visibile aggiunge una voce in cima |
| `js/ui.js`, `css/style.css` | Interfaccia |
| `js/audio.js` | Musica e suoni sintetizzati |
| `js/store.js` | Salvataggi in localStorage |
| `js/scene/` | Modelli 3D, mondo, tartaruga, animazioni, camera |
| `tools/blender/` | Script di Blender che creano `garden-mesh.js`, `lands-mesh.js` e `body-mesh.js` in `js/scene/` |
| `js/deep*.js` | Sorprese: gioca prima di leggere |
| `tools/`, `tests/` | Server locale, simulatore, test |

Librerie, incluse in `vendor/`: three.js r188 (MIT) e Firebase 13.5.1 (Apache 2.0). Firebase si carica solo per il salvataggio online. Caratteri: Alegreya e Alegreya Sans (OFL). La tartaruga, i custodi e gli oggetti del giardino e delle zone sono fatti con Blender (`tools/blender/`). I pet e le decorazioni sono generati dal codice.

## Licenza

Il gioco ha licenza [MIT](LICENSE). Le librerie in `vendor/` e i caratteri in `fonts/` mantengono la propria licenza.
