# BeamerBuddy: analysis, cleanup and module split

Date: 2026-12-04
Status: draft for approval

## Why

BeamerBuddy is how museums, artists, curators and production companies get confidence that a projection setup
will work **before arriving at a venue**, and how we make suggestions to them. The two answers they rely on:

1. **Brightness on the screen is right** (nits / foot-lamberts / lux against their target).
2. **The projector and lens work from where it can go**: throw distance, zoom range, lens shift limits.

Everything else (3D view, people, guides, export, wizard) supports those answers. Today all of it lives in one
450 KB `index.html` (≈230 lines CSS, ≈2,960 dense lines of JS in one IIFE sharing global state, no tests, no
build). The numbers people trust cannot be checked on their own, and a change anywhere can silently move them.

The aim is code organised so those numbers are **isolated, readable and proven by tests**, and the rest of the app
is easy to find and change, while users see the same app.

## Goals

- Split the code into organised ES modules under `src/`, grouped by what they do.
- A **pure calculation core** (catalog data, optics, brightness maths) with no three.js and no DOM, taking plain
  data in and returning plain data out.
- Tests that prove the core: hand-worked examples (e.g. 10,000 lm, 2.0:1, 4 m wide gain-1.0 screen → expected
  nits) plus shift-limit and zoom-range cases from catalog entries.
- A **parity check** proving the refactor changed no number: results captured from the current app for every
  example plan, compared against the refactored app.
- Readable code: formatted, with the terse names in the core given clear names or comments.
- A short written **analysis** of what was found (suspected bugs, fragile spots, UX/clarity issues), recorded, not
  fixed, in this pass.

## Non-goals

- No new features, no visual or UI changes, no change to wording users see.
- No three.js upgrade (stays r128 from CDN, loaded as classic scripts that set the global `THREE`).
- No fixes to calculation behaviour, even where something looks wrong. Those go in the analysis for a later pass.
- No changes to the Proposal sheet's content or layout (it will read from the same core, unchanged output).

## Anti-goals (failure even if it "works")

- Any brightness, throw ratio, image size, shift %, keystone or lumens figure differs from today for the same plan.
- Saved plans (`localStorage` keys `throwline:plan`, `throwline:tab`, `throwline:wizardSeen`, the My equipment
  library, IndexedDB model store) or plan codes / `.json` files from before stop loading.
- The published `index.html` no longer opens as one file, or Pages serves something stale.
- Pushing to the `company` remote (foundation50/Beamer50). Only `origin` (Jenks-omj/BeamerBuddy), and only when the
  user says to.

## Constraints

- GitHub Pages serves `index.html` from the root of `main`. The built single file must be committed there.
- Opening the downloaded `index.html` directly must keep working: everything inlined in one file (one inline
  `<script type="module">` works from `file://`; external module imports do not).
- Keep artwork images in the browser, not in the plan code (CLAUDE.md).
- Throw ratios and lumen figures remain described as planning estimates (CLAUDE.md, README).
- Node 26 is available. No other tooling is installed.
- Only the user edits `index.html`. Checked 2026-12-04: `main` equals `origin/main`; `company/main` is 16 commits
  behind with nothing of its own, so there is nothing to carry over. The CI guard only concerns `origin`.

## Approaches considered

- **A. Modules in `src/`, bundled back into one `index.html` (chosen).** Keeps single-file portability and lets the
  core be tested in Node. Cost: a build command before pushing, guarded against staleness.
- **B. Modules loaded directly by the browser, no build.** Simplest to maintain, but a downloaded copy no longer
  opens by double-click. Rejected because handing someone a file is part of distribution.
- **C. Plain script files sharing globals.** Opens from disk, no build, but keeps the global state that makes the
  numbers fragile. Rejected.

The user picked A.

## Design

### Layout

```
src/
  index.html            page template: <head>, CSS link, body markup, CDN <script> tags; build inlines CSS + JS
  styles.css            the current <style> block, unchanged
  main.js               boot: load state, wire everything, start the loop
  core/                 PURE: no THREE, no document/window
    units.js            constants (FT, NITS_PER_FL…), clamp, length/brightness conversion and formatting maths
    catalog/
      lenses.js         lens families (FAM), chip sizes, by/no keys
      projectors.js     the projector table, body classes, mounting, renamed entries
      shift.js          shiftSpec, restShift, shiftUse, clampShift, circle/diamond envelopes
      library.js        My equipment merge/lookup logic (storage access passed in, not read directly)
    optics.js           per-projector optics from prep(): lens range, zoom → throw ratio, image W/H at 1 m,
                        content area, shift offsets, output lumens after lens/output/derate
    keystone.js         homography, rectInQuad, keystone angles/limits/apply maths
    light.js            the brightness kernel: illuminance at a point from a projector (falloff, vignette,
                        uniformity, gain → luminance), and the per-surface accumulation in compute() expressed
                        over plain surface/occluder data
    suggest.js          lens and projector suggestions (needFor, reaches, lensSuggest), wizard pick logic
    stats.js            the numbers compared in Options / the Proposal sheet
  state/
    plan.js             S, factories (newProjector…), freshState/baseState, defaults merging used by afterLoad
    storage.js          localStorage/IndexedDB read/write, same keys
    presets.js          example plans
  scene/                three.js
    three.js            renderer, cameras, controls
    geometry.js         venue geometry helpers, screen matrices, curved screens
    surfaces.js         sampled grids built from the scene
    venue.js            gallery/theatre/outdoor shells, venue look
    model.js            imported model loading, BVH, ray tracing
    objects.js          projectors, people, risers, beams, image edges, content preview textures
    occluders.js        people capsules and screen quads as plain data for core/light.js
  ui/
    dom.js              $, el, esc, btn, modal, toast, help (ⓘ)
    panels/             venue, projectors, screens, people, crowd, catalog, report, options, proposal
    readouts.js         live readouts, shift alert, plain verdicts, legend
    camera.js           picking, dragging, WASD, views
    measure.js, guides.js, dimensions.js, labels.js
    wizard.js           Start here
  export/
    collada.js, zip.js
tests/
  core/*.test.js        node:test unit tests for core/
  parity/               golden results captured from the pre-refactor app + the compare script
scripts/
  build.mjs             esbuild bundle → inline into src/index.html → write ./index.html
```

The exact file boundaries inside `scene/` and `ui/` are the builder's call; the rule that matters is below.

### The rule that protects the numbers

- `src/core/**` may import only other `core/` files. No `THREE`, `document`, `window`, `localStorage`.
  A test enforces this by scanning imports and these globals.
- Core functions take the plan (or the parts they need) as arguments. They never read the global plan state.
- In this pass, readouts, the Report, Options and the Proposal sheet move **verbatim**, including any arithmetic
  they do inline (e.g. the keystone pixels-left readout). Rerouting them through `core/` would change rounding or
  wording, so each such spot is listed in the analysis for a later pass instead. *(Builder's call, settled.)*

### Shared state

Today everything closes over `S`, `LIB`, `PJ`, `CAPS`, `BVH`, `stats`, `dirty`, etc. Outside `core/`, these move
to a small shared `state` module that exports the live objects plus setters for the ones reassigned (`S = …` on
load/reset/preset). This is a mechanical move, not a redesign. Inside `core/`, they become arguments.

### Build and staleness guard

- `npm run build` → `scripts/build.mjs`: esbuild bundles `src/main.js` (format `iife` or inline `esm`, target
  browsers that run three r128), inlines `styles.css` and the bundle into `src/index.html`, writes `./index.html`
  with a banner comment "Built from src/. Edit src/, then npm run build."
- `npm test` runs `node --test`.
- `npm run check` rebuilds to a temp file and fails if it differs from the committed `./index.html`.
- A GitHub Action on push runs `npm ci && npm test && npm run check` so a stale or broken build is flagged.
- `esbuild` is the only dev dependency. `node_modules/` is git-ignored; `package-lock.json` is committed.

### Proving nothing changed (parity)

1. **Before touching code**, capture from the current `index.html` in a real browser (the built-in browser pane),
   for each example plan (`basic`, `gallery`, `field`, `round`, and the others in `preset()`), for every projector
   and screen: throw ratio, image width/height, shift %, output lumens, keystone result, and per-screen
   average/min/max brightness, coverage, uniformity, plus warnings. Save as `tests/parity/golden.json`.
   Capture uses a small script run through the page; no change to the shipped file.
2. After the refactor, the same capture against the built file must match (exact for catalog/optics figures;
   within 1e-9 relative for floating-point brightness sums, since operation order should be preserved).
3. A saved plan from the current version (a plan code) loads in the new version with identical numbers.
4. Parity also records **what users see**: the text of the live readouts, Report, Options table and Proposal sheet
   for each case, compared exactly. *(Builder's call, settled.)*
5. If any extraction step cannot hold exact parity, stop and bring it to the user rather than accept a small
   difference. *(Builder's call, settled.)*
6. Cases beyond the seven presets (all of which start from `freshState()`): parity also covers plans that go
   through the load path: a plan code saved from today's version, a plan missing `th`/`model`/`look`, a plan using
   a renamed catalog id, a My equipment projector and lens, and an imported-model plan (so the BVH occlusion
   branch of the brightness loop and the IndexedDB store are covered). Capture at both quality settings.
   The imported-model case uses the user's own export `tests/parity/fixtures/TestChapel_Beamer.dae` (SketchUp 26,
   inches, Z up, with its textures folder). `tests/parity/fixtures/` is git-ignored: the user's files are tested
   locally and never published unless the user says so. CI runs the cases that don't need them.

### Work order (so it's never broken for long)

1. Capture parity golden + write the analysis notes while reading.
2. Add the build: move the current file into `src/` as-is (CSS + one big `main.js`), build, confirm parity.
3. Extract `core/` piece by piece (units → catalog → shift → optics → keystone → light → suggest → stats), with unit
   tests for each, parity after each.
4. Split `scene/`, `ui/`, `export/`, `state/`. Parity after each.
5. Format, rename terse names inside `core/`, update README "Running it" + add a short CONTRIBUTING section on
   src/build/test.

Each step is its own commit on a branch; nothing is pushed until the user says so.

### Analysis deliverable

`docs/analysis/2026-12-04-code-analysis.md`: what was found, grouped as (a) possible calculation issues that
affect brightness or lens feasibility, (b) fragile code, (c) clarity/accessibility issues for artists and
curators. Each item says where it is and why it matters. Nothing in it is fixed in this pass.

## Left to the builder

- Exact boundaries inside `scene/` and `ui/`, and module names there.
- esbuild output format and target details, as long as the file opens from `file://` and runs in current browsers.
- How the parity capture script drives presets (through the page's own `preset()` exposed temporarily in a debug
  build, or by simulating the menu), as long as the shipped file is unchanged.
- Formatter choice (Prettier adds a second dev dependency; esbuild alone can't reformat source). Builder may
  format by hand during the move instead.
