// What changed in the game, for the players. The newest entry comes first: add yours at the top.
// `id` never changes and is never used twice: browsers remember the last one read. Texts are [italian, english].
export const NEWS = [
  { id: 'news', date: '2026-12-30', n: ['Le novità del gioco', 'What is new in the game'], d: [
    ['Da oggi le modifiche al gioco si leggono qui, nelle impostazioni.', 'From today you can read about changes to the game here, in the settings.'],
    ['Un punto sull\'ingranaggio segnala le novità che non hai ancora letto.', 'A dot on the gear marks the news that you have not read yet.'],
  ] },
];
export const latest = (list = NEWS) => list[0]?.id;
/** How many entries came after the last one read. All of them, when that one is not known. */
export const unread = (seen, list = NEWS) => { const i = list.findIndex(x => x.id === seen); return i < 0 ? list.length : i; };
