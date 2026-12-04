# Changing BeamerBuddy

People use BeamerBuddy to be confident a projection setup will work before they reach a venue: that the brightness
on the screen is right, and that the projector's throw, zoom and lens shift work from where it can go. Changes
should keep those numbers trustworthy. The tests and the parity check below are how we know they are.

## The short version

1. Edit files in `src/`. Never edit `index.html` by hand: it is built.
2. `npm install` (once).
3. `npm test`: the unit tests for the calculations.
4. `npm run build`: rebuilds `index.html` (one file, everything inlined, opens from disk).
5. Commit `src/` changes and `index.html` together.

`npm run check` fails if `index.html` is out of date with `src/`; GitHub runs it, with `npm run lint` and
`npm test`, on every push.

## Where things are

```
src/
  core/      the calculations: projector catalog, lens shift, optics, keystone, brightness, suggestions, the
             figures compared in Options. Pure: no three.js, no page. Every number people plan with comes from here.
  state/     the plan (S) and its defaults, saving in the browser, example plans, live shared state
  scene/     three.js: venue geometry, surfaces, imported models, objects, the brightness run over the scene
  ui/        the page: panels, readouts, camera and dragging, guides, measure, wizard, top bar
  export/    Export to SketchUp (.dae) and the zip writer
  main.js    start-up only: runs each part's init*() in order, then loads the plan
```

Rules that keep the numbers safe:

- `src/core/` imports only other `core/` files and never touches `THREE`, `document`, `window` or storage.
  `tests/core/purity.test.js` enforces it.
- Code that runs when the page loads lives in an `init*()` function, called from `main.js` in a fixed order.
- State that several modules reassign lives in `src/state/live.js`; change it only through its setters.
- Throw ratios and lumen figures are planning estimates. Say so wherever they are shown, and point people to the
  manufacturers' lens calculators.
- Artwork images stay in the browser; they are never written into the plan code.

## Proving a change moved no number (parity)

For refactors and anything that should not change results, compare the app against recorded results:

1. `npm run build:debug` writes `build/debug.html`: the app plus a small debug handle (not in the shipped file).
2. `npm run parity:serve` starts a local server on http://127.0.0.1:8765.
3. Open `http://127.0.0.1:8765/build/debug.html`, clear site storage, reload, and run in the browser console:
   `(await import('/tests/parity/capture.js?' + Date.now())).startSuite('build/parity')`
4. `sh tests/parity/wait-compare.sh` compares every case (each example plan, old saved plans, My equipment,
   keystone, options) at both quality settings, figures and on-screen text, against `tests/parity/golden/`.

The golden results were recorded from the app before the module split (`npm run parity:baseline` rebuilds that
version). If a change is meant to move a number, say so in the commit and re-record the golden from the new
version deliberately. Details: `tests/parity/README.md`.

`tests/parity/fixtures/` holds venue models people have shared for testing (for example an imported SketchUp
chapel). It is git-ignored: those files stay on the machine they were shared to and are never published.

## Formatting

`npx prettier --write src tests scripts` (120 columns, single quotes).
