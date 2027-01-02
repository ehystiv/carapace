# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Carapace is a 3D idle game for the browser: plain ES modules, no framework, no dependencies to install. `README.md` is in Italian; code, comments and commit messages are in English.

## Commands

Node 22 is required. There is no lint, no type check and no build step for development.

```sh
npm start                                  # http://localhost:8080 (PORT=... to change it)
npm test                                   # all tests (node --test)
node --test tests/engine.test.mjs          # one file
node --test --test-name-pattern='weather' tests/engine.test.mjs   # tests by name
npm run sim                                # pacing of the three simulated players
npm run sim -- keen --verbose              # one profile (casual, regular, keen) with a log
node tools/build.mjs /tmp/site abc123      # the published copy: <folder> <version, only \w>
```

A push to `main` runs the tests and publishes to https://carapace.ehystiv.dev (`.github/workflows/pages.yml`). The workflow does not run on pull requests, so run `npm test` before opening one.

## News for the players

`js/news.js` is the changelog that players read in the settings. Every pull request that changes something a player can notice adds one entry at the top of `NEWS`, in the same pull request:

- `id`: new, short, never changed later. Browsers store the last one read (`prefs.news`), and a dot on the gear shows while there are newer entries.
- `date`: the day of the change, `YYYY-MM-DD`. Update it if the merge happens on a later day.
- `n` and `d`: title and one to three short sentences, as `[italian, english]` pairs. Say what changes for the player, not how the code does it.

If the player sees no difference (tests, tools, documents, internal code), add nothing. Never mention the hidden part of the game (see Surprises). If another branch added an entry first, keep both, with the last one merged on top.

## Surprises

`js/deep.js`, `js/deep-text.js`, `js/commons.js`, `tests/deep.test.mjs` and `tests/commons.test.mjs` hold a hidden part of the game. Do not describe it in the README, pull requests or other public text. `deep-text.js` is encoded on purpose; edit it through JSON:

```sh
node tools/pack.mjs out /tmp/deep.json     # unpack, then edit the JSON
node tools/pack.mjs in /tmp/deep.json      # write js/deep-text.js again
```

## Architecture

**Rules are separate from everything else.** `js/engine.js` has no DOM and no 3D, because the browser, the tests and `tools/sim.mjs` all run it. The game is one plain state object `s` (`newGame()`), changed in place by functions that take `s` first. Actions return a falsy value when they are not allowed.

- `derive(s)` computes every multiplier and rate from the state. Nothing derived is stored. `dewParts` and `speedParts` list the same bonuses for the interface, and tests check that their products match `derive`. A new bonus goes in both places.
- `tick` cuts a time step exactly at region borders, relics and ends of buffs, so one long tick equals many short ones. `advance` adds automatic buying, and `offline` replays time away in pieces, because weather changes each UTC day and day or night (`s.phase`) changes at 7 and 19 by the clock of the device. Tests of that clock must pass in any time zone.
- The engine reports events through an `on(type, value)` callback. `on` in `js/main.js` turns them into toasts, sounds and animations.

**Content and numbers live in `js/data.js`.** The arrays are also identifiers: saves store beds, relics, feats, routes and decorations by index, so reordering or inserting shifts what old saves mean. Append instead. Relics must also stay sorted by distance (`at`). After a change to numbers, run `npm run sim`; a test also limits the length of the journey. The simulator picks a pet once a day (`--no-pets` turns that off). It does not play beds, weather, characters or friends, so it cannot judge bonuses of those systems.

**Texts are `[italian, english]` pairs**, in `js/data.js` for content and `js/text.js` for the interface (`t`, `sub`, `pick`). Tests check that both languages exist and that some texts quote the real numbers from `BALANCE`.

**`js/main.js` wires the parts together**: the frame loop, dialogs, saving, and the callbacks given to `Cloud`, `Copies`, `Band` and `Caravan`. `js/ui.js` builds a page again only when its `sig_<tab>` signature changes; other values update through `page.live`. If a new piece of state changes the structure of a page, add it to that signature. In the console, `carapace.game`, `carapace.engine` and `carapace.stage` are available.

**The scene (`js/scene/`) only draws the state.** `main.js` imports it dynamically, and the game continues without it when WebGL fails, so `stage` can be null. `kit.js` has the primitives and materials, `models.js` the things on the shell, `stage.js` places them and `paths.js` finds free ground for the keepers. `tests/garden.test.mjs` checks with real geometry that big things do not touch and that keepers walk around them. Run it after any change to a model, size or position.

**The models come from Blender.** In `tools/blender/`, `garden.py`, `lands.py`, `body.py` (tortoise and keepers), `gear.py` (decorations), `pets.py` and `extras.py` (spirit, egg, food) build them. `kit.py` has the shapes, `make.py` writes one `js/scene/<set>-mesh.js` for each set, and `js/scene/mesh.js` reads those. Never edit the mesh files by hand. Players download them (about 1.9 MB compressed), so look at their size after a change.

```sh
python3 -m venv /tmp/blender && /tmp/blender/bin/pip install bpy==5.3.1   # needs Python 3.13
/tmp/blender/bin/python tools/blender/make.py --only tree,moss           # some models; without --only, all of them
/tmp/blender/bin/python tools/blender/make.py --save /tmp/carapace.blend  # also a file to open in Blender
/tmp/blender/bin/python tools/blender/make.py --from /tmp/carapace.blend  # export a file changed by hand; the next run of the scripts overwrites it
```

Each model has a full version and a light one (`name~`), except pets and extras. The light one is for things far away, for measures on the shell and for slow devices: `Stage.adapt` switches to it before it lowers the resolution. The ground itself comes from `landGeometry` in `world.js`, and `landAt` reads its height from the same points, because feet need it exact. The pieces of the tortoise have their origin at the joint where they turn, and `tortoise.js` joins and moves them. Each leg and the neck are one straight model that bends at joints (`BENDS`, a `SkinnedMesh`): the places of the joints there must match the model. The hips stay under the shell, and a test checks that no leg comes out through it. `height` in `body.py` must match `shellHeight` in `tortoise.js`. The colours of `scutes` are weights, and white or grey pieces (`robe`, `flag`, `bulb`, `pane`) get their colour in the game (`tinted`). Names must be unique across all the files.

Colour, glow (below 0: gloss), wind and shade between parts are stored in the points of the model, so there are no textures.

### Saves

`serialize` and `deserialize` are at the end of `engine.js`. `deserialize` copies known fields one by one, so a new field in `newGame()` is lost on reload until it is read there too. Broken fields fall back to defaults.

An older copy of the game silently drops legacy levels that it does not know and keeps the memories spent. For this reason `serialize` marks a save with the oldest version that knows all its upgrades, from the lists in `SINCE`; older games then refuse it. For new legacy upgrades, raise `SAVE_VERSION` and add their ids to `SINCE` under that version. After such a release, do not publish an older version of the game again.

### Online save and caravan

Both are optional and use one Google sign-in. Firebase Auth loads on demand from `vendor/`; Firestore is called through its REST API with `fetch`.

- `js/cloud.js`: one document per player, `saves/{uid}`. `decide()` chooses between push, pull and fork. On a fork the online game wins without a question, and the local game becomes a spare copy. Two games are never added together.
- `js/copies.js`: the last 5 spare copies, in localStorage and in `copies/{uid}`.
- `js/friends.js`: data of the caravan (`cards`, `codes`, `inbox`). `js/caravan.js` is its interface.

`firestore.rules` limits the exact fields of each document. The owner publishes it by hand in the Firebase console, so a change to it must be published before the merge that needs it: say so at the top of the pull request. The code must also continue to work with the older rules, which answer 403 (see `Band.show` and `Copies.exchange`).

For local tests against the Firebase emulators, add `emulator: { auth, firestore, token }` to `js/cloud-config.js`, and do not commit it.

### Published copy and offline use

`tools/build.mjs` adds `?v=<version>` to local imports and to the files in `index.html`, and fills placeholders by exact text: `BUILD = 'dev'` in `main.js` and `VERSION = 'dev', FILES = []` in `sw.js`. Keep those texts as they are. `main.js` and `sw.js` use the version to refuse a mix of old and new files. The service worker registers only in the published copy, so test offline use on a build served with `node tools/serve.mjs <folder>`. A new file or folder at the root must be added to the list in `build.mjs`.
