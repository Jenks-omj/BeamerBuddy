# BeamerBuddy Module Split Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move BeamerBuddy's single 450 KB `index.html` into organised ES modules under `src/`, with a pure, tested
calculation core for brightness and lens feasibility, bundled back into one `index.html` that behaves identically.

**Architecture:** esbuild bundles `src/main.js` to one IIFE that `scripts/build.mjs` inlines (with `styles.css`) into
`src/index.html` → `./index.html`. `src/core/` is pure (no THREE, no DOM, no storage) and takes plan data as
arguments; the rest of the app keeps calling the same function names through thin bound wrappers in
`src/state/bound.js`. A parity harness captures numbers and on-screen text from the original file and compares
after every task.

**Tech Stack:** plain JS (ES2020 modules), three.js r128 from CDN as global `THREE` (unchanged), esbuild,
Prettier (formatting, last task), `node:test`, the built-in browser pane for parity capture, Python's
`http.server` to serve pages locally.

**Spec:** `docs/superpowers/specs/2026-12-04-module-split-design.md`

## Global Constraints

- No figure users see may change: brightness, throw ratio, image size, shift %, keystone, lumens, warnings, wording.
- No new features, no UI or wording changes, no three.js upgrade (r128 CDN `<script>` tags stay as they are).
- No calculation fixes, even where wrong: record them in `docs/analysis/2026-12-04-code-analysis.md` instead.
- Storage keys unchanged: `throwline:plan`, `throwline:tab`, `throwline:wizardSeen`, `throwline:lib`, plus the
  IndexedDB model store. Old plan codes / `.json` files must load.
- `./index.html` is a build output, one self-contained file that opens from `file://`, committed at the repo root.
- `src/core/**` imports only `src/core/**`; never references `THREE`, `document`, `window`, `localStorage`,
  `indexedDB`, `performance`.
- Artwork images stay in the browser, never in the plan code. Throw/lumen figures stay "planning estimates".
- `tests/parity/fixtures/` is git-ignored (user's own files). Never commit it.
- If a step can't keep exact parity, stop and ask the user. Don't accept a small difference.
- Work on branch `refactor/modules`. One commit per task minimum. Never push without the user saying so; never
  push to the `company` remote.

## Review Focus

1. **Order of side effects at start-up.** Today the IIFE runs top to bottom: catalog mutations, DOM wiring, then
   boot. Splitting it can reorder these (e.g. a listener wired before `S` exists, catalog `MODELS.forEach` patches
   running after `MODEL` is built). Expect identical start-up: modules only declare, and `main.js` calls
   `init*()` functions in the original order. Covered by parity text capture of a fresh load (Task 2 case `boot`).
2. **Reassigned shared state.** `S = …` happens on load, reset, preset, option switch and wizard. If a module keeps
   a stale `S`, edits silently go nowhere. Expect every reassignment to go through `setS()`. Test in Task 9:
   load preset, switch option, edit a projector, and check the readout changes.
3. **Duck-typed vectors in core.** Core optics returns `L/r/u/f` as the THREE vectors scene code passes in, and
   keystone uses `core/vec3.js`. Scene code may call a THREE-only method on a core vector (e.g. `applyMatrix4`).
   Expect no console errors in any view mode. Parity captures console errors per case (Task 1).
4. **Draft quality during interaction.** The loop swaps to draft sampling while the camera moves
   (`index.html:2859`). Captures taken mid-interaction differ. Expect the capture to wait until `dirty` is clear
   and quality is back to the plan's own setting (Task 1 capture rule).
5. **A plan saved before this change, opened after.** Expect identical numbers. Covered by the `oldPlan`,
   `noDefaults`, `renamedId` and `myEquipment` cases (Task 1), which go through `afterLoad`.

---

### Task 1: Parity harness and golden capture from the original file

**Files:**
- Create: `scripts/parity-baseline.mjs`, `tests/parity/capture.js`, `tests/parity/cases.js`,
  `tests/parity/compare.mjs`, `tests/parity/golden/*.json`, `docs/analysis/2026-12-04-code-analysis.md`,
  `package.json`, `.gitignore` (already has `tests/parity/fixtures/`, `node_modules/`; add `build/`)

**Interfaces:**
- Produces: `window.__bb` debug handle (only in baseline/debug builds) exposing
  `{ get S, set S, get LIB, get PJ, get stats, get dirty, preset, afterLoad, setTab, setView, loadModelData, render, compute }`.
- Produces: `capture(caseName, variant) -> Promise<Snapshot>` in `tests/parity/capture.js` (page-side, pasted via
  the browser pane's JS tool), where
  `Snapshot = { case, variant, optics:[...], keystone:[...], screens:{...}, projectors:{...}, warnings:[...], text:{...}, consoleErrors:[...] }`.
- Produces: `node tests/parity/compare.mjs <goldenDir> <newDir>` → exit 0 when identical, else prints each diff path.

- [ ] **Step 1:** Create branch `refactor/modules` from `main` (`043fa2a`).
- [ ] **Step 2:** `scripts/parity-baseline.mjs`: reads `git show 043fa2a:index.html`, inserts the `window.__bb`
  getter object just before the final `})();` of the main IIFE, writes `build/baseline.html`. No other change.
- [ ] **Step 3:** `tests/parity/cases.js` defines, as functions run in the page against `__bb`:
  - the seven presets: `basic`, `theatre`, `concert`, `gallery`, `field`, `round`, `curve`
  - `boot`: fresh load with empty storage
  - `oldPlan`: the `gallery` preset's `S` serialised, then reloaded through the Save / load text path
  - `noDefaults`: same with `th`, `model`, `look`, `risers` deleted
  - `renamedId`: a projector with model `barco-qdx-n4k-native-4k-40k-class-`
  - `myEquipment`: a plan whose `lib` holds one user projector and one user lens (with `lm` %) in use
  - `chapel`: model mode with `tests/parity/fixtures/TestChapel_Beamer.dae` (fetched from the local server,
    passed to `loadModelData`), one projector and one screen placed by fixed numbers in the case (fixture-only;
    its golden goes in `tests/parity/fixtures/golden/`)
- [ ] **Step 4:** `tests/parity/capture.js` records, per case, at quality `fine` and `draft`, after `dirty` is
  all false:
  - from `PJ`: `tr, W1, H1, Wc, Hc, cx, cy, lm, lmContent, sigma`
  - from `PJ[k].ks`: `state, need, got, use, capped`
  - from `stats.scr`: `cov, avg, mn, mx, ov, shd, contrast`, plus the `shadowBy` array
  - from `stats.proj`: `dist, avg, keystone, cov`, and `tgt.key`
  - the `stats.warn` texts
  - `text`: `innerText` of the side panel for each tab (via `setTab`), of the Report, of the Options compare table
    and of the Proposal sheet, in three settings: (`ft`, `nits`), (`m`, `lux`), (`ft`, `fl`)
  - console errors raised during the case
- [ ] **Step 5:** Serve with `python3 -m http.server 8765` from the repo root (background). Open
  `http://localhost:8765/build/baseline.html` in the browser pane, run every case, and save the snapshots to
  `tests/parity/golden/<case>.<quality>.json` (`chapel` goes to the fixtures folder).
- [ ] **Step 6:** Run `node tests/parity/compare.mjs tests/parity/golden tests/parity/golden` and expect exit 0.
  Then capture `basic` a second time into a temp folder and compare it with the golden: expect exit 0, which proves
  the capture gives the same result every run. If it doesn't, find the source (`Math.random` in crowds and
  library ids, timing) and fix the case, not the app.
- [ ] **Step 7:** Start `docs/analysis/2026-12-04-code-analysis.md` with headings (a) calculation concerns,
  (b) fragile code, (c) clarity / accessibility, each item with `index.html:line` and why it matters. Every later
  task appends what it finds.
- [ ] **Step 8:** Commit: `test: capture parity golden from the current single-file app`.

### Task 2: Build pipeline with the code moved in as-is

**Files:**
- Create: `src/index.html` (head + body markup + CDN tags, with `<!--STYLES-->` and `<!--SCRIPT-->` markers),
  `src/styles.css` (the `<style>` block at `index.html:12-240`, verbatim), `src/main.js` (the IIFE body,
  verbatim, `'use strict'` kept), `scripts/build.mjs`, `tests/build.test.js`, `.github/workflows/check.yml`
- Modify: `package.json`, `./index.html` (now built output)

**Interfaces:**
- Produces: `npm run build` (`node scripts/build.mjs`), `npm run build:debug` (adds `window.__bb`, writes
  `build/debug.html`), `npm test` (`node --test`), `npm run check` (rebuild to temp, fail if it differs from
  `./index.html`)
- Produces: in `scripts/build.mjs`, `build({ debug: boolean }) -> Promise<string>` (the HTML)

- [ ] **Step 1: Write failing tests** in `tests/build.test.js`:
  - `build({debug:false})` output contains no `__bb`, no `import `, no `<script type="module"`
  - it contains `three.min.js` from cdnjs r128 and the banner
    `<!-- Built from src/. Edit src/, then run npm run build. -->`
  - `build({debug:true})` contains `window.__bb`
- [ ] **Step 2:** Run `npm test` and expect FAIL (`build` isn't defined yet).
- [ ] **Step 3:** Run `npm i -D esbuild` and implement `build()`: esbuild `bundle:true, format:'iife',
  target:'es2020', minify:false`, with a `define`/banner switch for debug that appends the `__bb` object at the
  end of `main.js`'s scope. Inline the CSS and JS at the markers and write `./index.html` (or `build/debug.html`
  for debug).
- [ ] **Step 4:** Run `npm test` and expect PASS.
- [ ] **Step 5:** Run `npm run build:debug`, serve, capture all cases from `build/debug.html` into `build/parity/`,
  then run `node tests/parity/compare.mjs tests/parity/golden build/parity`. Expect exit 0, and the same for the
  fixture golden.
- [ ] **Step 6:** Open the built `./index.html` straight from `file://` in the browser pane. Expect the basic
  gallery to render and no console errors.
- [ ] **Step 7:** `.github/workflows/check.yml` on push and PR: Node 22, `npm ci && npm test && npm run check`.
- [ ] **Step 8:** Commit: `build: move source into src/ and bundle back to one index.html`.

### Task 3: `core/units`, `core/vec3`, purity guard, bound layer

**Files:**
- Create: `src/core/units.js`, `src/core/vec3.js`, `src/state/live.js`, `src/state/bound.js`,
  `tests/core/purity.test.js`, `tests/core/units.test.js`, `tests/core/vec3.test.js`
- Modify: `src/main.js`

**Interfaces:**
- Produces from `core/units.js`: `FT, PI, D2R, NITS_PER_FL, clamp(v,a,b)`,
  `nitsFromLux(lux, gain) = lux*gain/PI`, `luxFromNits(nits, gain) = nits*PI/(gain||1)`,
  `toFootLamberts(nits) = nits/NITS_PER_FL`, `formatLength(m, units, d=2)`, `formatBrightness(nits, lux, lumUnit)`,
  `pct(v)`. The formatting functions are the bodies of `fmtLen` / `fmtLum` / `pct` with units passed in.
- Produces from `core/vec3.js`: `class Vec3 {x,y,z; clone, copy, set, add, sub, multiplyScalar,
  addScaledVector, dot, cross, length, lengthSq, normalize, negate}`, matching three.js r128 `Vector3` line for line
  (same operation order, `normalize` = `divideScalar(length() || 1)`), and `v3(x,y,z)`.
- Produces from `state/live.js`: `export let S, LIB, PJ, stats, CAPS` with setters `setS, setLIB, setPJ, setStats,
  setCAPS`. ES live bindings mean importers always see the current object.
- Produces from `state/bound.js`: same-named wrappers the rest of the app calls. In this task: `fmtLen(m,d)`,
  `fmtLum(nits,E)`, `fmtL(nits,gain)`, `toD`, `fromD`, all reading `S.units` / `S.lumUnit` from `live`.

- [ ] **Step 1: Write failing tests:**
  - `purity.test.js` walks `src/core/**/*.js` and asserts no import outside `src/core/`, and no match for
    `/\b(THREE|document|window|localStorage|indexedDB|performance)\b/`
  - `units.test.js`:
    - `nitsFromLux(1000,1)` ≈ 318.3099
    - `toFootLamberts(342.626)` ≈ 100
    - `formatLength(3.048,'ft')` = `'10.00 ft'`, `formatLength(null,'m')` = `'—'`
    - `formatBrightness(5,0,'nits')` = `'5.0 nits'`, `formatBrightness(250,0,'nits')` = `'250 nits'`,
      `formatBrightness(0,812.4,'lux')` = `'812 lx'`
    - `pct(0.05)` = `'5.0%'`, `pct(0.5)` = `'50%'`
  - `vec3.test.js`:
    - `v3(3,4,0).normalize()` → `(0.6, 0.8, 0)`
    - `v3(0,0,0).normalize()` → `(0,0,0)`
    - `v3(1,0,0).cross(v3(0,1,0))` → `(0,0,1)`
    - `addScaledVector` mutates and returns `this`
- [ ] **Step 2:** Run `npm test` and expect FAIL (the modules are missing).
- [ ] **Step 3:** Implement the modules. In `main.js`, replace the moved definitions with imports from
  `core/units.js` and `state/bound.js`, and replace `S=` assignments with `setS(...)` (the `S` declared in
  `main.js` moves to `live.js`).
- [ ] **Step 4:** Run `npm test` and expect PASS. Then build:debug, capture and compare, and expect exit 0.
- [ ] **Step 5:** Commit: `refactor: add pure core units and vec3, live state and bound layer`.

### Task 4: `core/catalog` (lenses, projectors, shift, library)

**Files:**
- Create: `src/core/catalog/lenses.js` (`FAM`, chip sizes), `src/core/catalog/projectors.js` (the table at
  `index.html:480-732`, body classes, `ORIENT`, mounting patches, the `custom` entry, `MODEL` and the renamed-id
  alias), `src/core/catalog/shift.js`, `src/core/catalog/library.js`, `tests/core/catalog.test.js`,
  `tests/core/shift.test.js`
- Modify: `src/main.js`, `src/state/bound.js`

**Interfaces:**
- Produces from `projectors.js`: `MODELS, MODEL, FAM, bodyKeys(m), orientOf(m), CUSTOM_LENS`. The catalog patches
  (`MODELS.forEach` …) run at module top level in their original order.
- Produces from `shift.js`: `shiftSpec(m, lens)`, `hRange(ss)`, `restShift(m, lens)`, `circFrac`, `circMax`,
  `shiftUse(ss, v, h)`, and `clampShift(p, axis, m, lens) -> boolean` (mutates `p.shiftV` / `p.shiftH` as today).
- Produces from `library.js`: `parseLib(json) -> {projectors, lenses}`, `mergeLib(lib, incoming, rand=Math.random)
  -> number`, `userModel(lib, id)`, `userLenses(lib)`, `modelOf(p, lib)`, `lensesFor(m, lib)`,
  `lensOf(p, lib)`, `lensRangeFor(l, m, p)`, `lensRange(p, lib)`, `defaultLens(m, lib)`.
- Produces in `bound.js`: `modelOf(p)`, `lensesFor(m)`, `lensOf(p)`, `lensRange(p)`, `defaultLens(m)`,
  `clampShift(p, axis)`, `mergeLib(o)`, `loadLib()`, `saveLib()` bound to `live.LIB` and `localStorage`. The
  storage calls live in `state/storage.js` (Task 9). Until then they stay in `bound.js`.

- [ ] **Step 1: Write failing tests:**
  - `catalog.test.js`:
    - every `MODELS` entry has `id, mfr, name, lm>0, rw>0, rh>0`, and ids are unique
    - `MODEL['barco-qdx-n4k-native-4k-40k-class-'] === MODEL['barco-qdx-n4k45']`
    - `lensRangeFor` on a lens with `tr` lacking the body's `tc` returns `tr.WU` × 0.95 rounded to 2 dp
    - `userLenses({lenses:[{id:'ul-1',name:'X',min:2,max:1,lm:90}]})[0]` gives `{min:1,max:2,lm:0.9}`
    - `modelOf({model:'u-zz'}, emptyLib)` falls back to `MODELS[0]`
    - a fixed-lens BenQ model's `FAM['FX:'+id].fixed === true`
  - `shift.test.js`:
    - for a body with `off:100` and no range: `fixed:true`, `v:[50,50]`
    - for a `diamond` family entry: `shiftUse` with `fv=0.6, fh=0.5` gives `f=1.1`
    - `clampShift` on that projector with `shiftH` past the limit pulls `shiftH` back in, returns `true`, and
      leaves `shiftV` alone
    - with an image circle, `circFrac` is 0 at zero shift and `Infinity` when the chip doesn't fit (`R² ≤ k0`)
- [ ] **Step 2:** Run `npm test` and expect FAIL.
- [ ] **Step 3:** Move the code verbatim and add the `lib` / `m` / `lens` parameters. `bound.js` keeps today's
  call signatures for the rest of the app.
- [ ] **Step 4:** Run `npm test` and expect PASS. Then build:debug, capture and compare, and expect exit 0.
- [ ] **Step 5:** Commit: `refactor: move the projector and lens catalog and shift limits into core`.

### Task 5: `core/optics`

**Files:**
- Create: `src/core/optics.js`, `tests/core/optics.test.js`
- Modify: `src/main.js` (`prep()` at `index.html:1277`), `src/state/bound.js`

**Interfaces:**
- Consumes: `clamp` (Task 3), and `modelOf`, `lensOf`, `lensRange` from bound (Task 4)
- Produces: `projectorOptics(p, k, ctx) -> Q` where
  `ctx = { model, lens, range:[a,b], contentAspect:number|null, L, basis:{r,u,f}, derate, uniformity }` and `Q`
  has exactly today's `prep()` fields:
  `{p,k,m,lens,a,b,tr,asp,W1,H1,Wc,Hc,cx,cy,L,r,u,f,lm,lmContent,sigma,un,vn,on}`.
  `contentAspect` is `aspectVal(p.content)`, or `null` when native.
- Produces in `bound.js`: `prep()` builds each `ctx` (`lensPos`, `projBasis` and `aspectVal` stay in the scene /
  UI code) and maps over `S.projectors`. `live.PJ` is set by `compute()` as today.

- [ ] **Step 1: Write failing tests** with a fake 1920×1200 model of 10000 lm, lens 1.5–3.0, `derate:85`,
  `uniformity:90`, `out:100`, `zoom:1/3`:
  - `tr` = 2.0, `W1` = 0.5, `H1` = 0.3125, `sigma` = 8500/0.15625 = 54400, `lm` = 8500
  - with `contentAspect` 16/9: `Wc` = 0.5, `Hc` = 0.28125, `lmContent` = 8500 × 0.9
  - with `contentAspect` 4/3: `Hc` = 0.3125, `Wc` = 0.41667 (pillarbox)
  - `shiftV:50` → `cy` = 0.15625; `shiftH:-10` → `cx` = −0.05
  - `lens.lm:0.9` scales `lm` by 0.9; `zoom` outside 0..1 is clamped
  - `vn` = 1/(1−0.1/3)
  - `p.on===false` → `on:false`
- [ ] **Step 2:** Run `npm test` and expect FAIL.
- [ ] **Step 3:** Implement `projectorOptics` with `prep()`'s per-projector expression order unchanged.
- [ ] **Step 4:** Run `npm test` and expect PASS. Then build:debug, capture and compare, and expect exit 0.
- [ ] **Step 5:** Commit: `refactor: throw, zoom, shift and lumens per projector as pure core optics`.

### Task 6: `core/keystone`

**Files:**
- Create: `src/core/keystone.js`, `tests/core/keystone.test.js`
- Modify: `src/main.js` (`index.html:1315-1381`)

**Interfaces:**
- Consumes: `Vec3`, `v3` (Task 3)
- Produces: `KS_CORNERS, solveLin(A,b), homog(src,dst), rectInQuad(Q,a), ksAngles(q,n), ksSpec(m)`,
  `applyKeystone(q, hit, surf)`, which is `ksApply` after the ray cast, with
  `hit = {point, n} | null` (`Vec3`s) and `surf = {label, kind, curved:boolean} | null`. It sets `q.ks`, `q.K`,
  `q.H` exactly as today. `picEdge(q,i,j,t)` and `ksSpecText(sp)`.
- Stays in UI (moved verbatim later): `ksReadout`, `ksText` (they build HTML and do their own arithmetic; note this
  in the analysis).
- In `main.js`, `ksApply(q, meshes)` becomes: cast the ray (scene), convert the hit's point and normal and `q.L/f/r/u`
  into `Vec3` copies for the call, then call `applyKeystone`.

- [ ] **Step 1: Write failing tests:**
  - `homog(KS_CORNERS, KS_CORNERS)` ≈ identity `[1,0,0,0,1,0,0,0,1]`
  - `solveLin` on a singular matrix returns `null`
  - `rectInQuad` of the square (±1) with `a=1` gives `[0,0,2]`, and with `a=2` gives width 2
  - a projector square to a wall (`f` = −n): `need` = `{v:0,h:0}`, state `ok`, `use` ≈ 1
  - pitched 20° at a wall with `spec {m:'1D', v:15}`: state `capped`, `got.v` = 15
  - `spec.m === 'none'` gives state `none`; a curved surface gives state `curved`
- [ ] **Step 2:** Run `npm test` and expect FAIL.
- [ ] **Step 3:** Implement it by moving the code and swapping `.clone()` chains onto `Vec3`, keeping the operation
  order. `V(0,1,0)` becomes `v3(0,1,0)`.
- [ ] **Step 4:** Run `npm test` and expect PASS. Then build:debug, capture and compare, and expect exit 0. The
  keystone fields and the keystone readout text must match exactly.
- [ ] **Step 5:** Commit: `refactor: keystone correction maths into pure core`.

### Task 7: `core/light`

**Files:**
- Create: `src/core/light.js`, `src/core/occlusion.js` (`segSeg`, `segBox`, `segCap`, `buildCapsules`,
  `blockedByQuads`), `tests/core/light.test.js`, `tests/core/occlusion.test.js`
- Modify: `src/main.js` (`compute()` at `index.html:1382-1442`, `buildCaps` at `index.html:1298`)

**Interfaces:**
- Consumes: `projectorOptics` output `Q[]` (Task 5)
- Produces from `occlusion.js`: `buildCapsules(people, {PT, personH, personBase, D2R}) -> CAPS[]`,
  `blockedByQuads(quads, Lx,Ly,Lz,dx,dy,dz, owner) -> boolean`, `segSeg`, `segBox`, `segCap`.
- Produces from `light.js`:
  - `illuminate(surfaces, PJ, occ, opts) -> { pAcc, shadowBy }`. This is the per-surface loop. It writes
    `sf.E, sf.cnt, sf.src, sf.sh` (and `sf.W0/W1` for content slots). Here
    `occ = { quads, caps, bvhTrace: fn|null }` and `opts = { target, peopleCount, slotOf:Int8Array, contentView:boolean }`.
    `contentAttrs(sf)` stays in scene and is called by `compute()` after `illuminate` for each surface, in the
    same order as today.
  - `screenStats(sf, ambient, shadowBy) -> {sf,cov,avg,mn,mx,ov,shd,contrast,shadowBy}`
  - `projectorAverage(acc, tgt) -> number` (`a.n ? a.sum/a.n*(tgt.gain/PI) : 0`)
- `compute()` in `main.js` keeps the THREE parts: the ray casts for `stats.proj`, the eye-in-beam check (it uses
  `fmtLen` text), the content uniforms, and `paint/buildBeams/buildOutlines`. The `contentAttrs` order rule means
  `illuminate` takes an `onSurfaceDone(sf)` callback so the per-surface call stays inside the loop.

- [ ] **Step 1: Write failing tests:**
  - `light.test.js`, the hand-worked case:
    - one projector of 10000 lm at derate 100, uniformity 100, tr 2.0, 16:10, 8 m square onto a 4 × 2.5 m
      gain-1.0 screen sampled on a 41×41 grid
    - average illuminance ≈ 1000 lux (±0.5%) and `screenStats(...).avg` ≈ 318.31 nits (±0.5%)
    - with uniformity 90, the centre sample `E` = 1000 × 1/(1−0.1/3) ± 1e-9 and the average is still ≈ 1000
    - derate 85 scales `avg` to ≈ 270.56 nits
    - one capsule between the lens and the screen centre puts `sh[centre]=1` and `shadowBy[0] > 0`
    - a rear-projection surface hit from behind is lit; a front surface hit from behind is not
  - `occlusion.test.js`:
    - `segBox` hits and misses on axis-aligned rays
    - `segSeg` returns false when the closest point is at `s > 0.995` (the receiving point)
    - `blockedByQuads` ignores the surface's own `owner`
- [ ] **Step 2:** Run `npm test` and expect FAIL.
- [ ] **Step 3:** Implement it by moving the loop verbatim, replacing globals with `occ` / `opts`, and keeping
  every expression and the loop order.
- [ ] **Step 4:** Run `npm test` and expect PASS. Then build:debug, capture all cases including `chapel` (the BVH
  branch), compare, and expect exit 0.
- [ ] **Step 5:** Commit: `refactor: brightness and shadow maths into pure core, proven by hand-worked tests`.

### Task 8: `core/suggest` and `core/stats`

**Files:**
- Create: `src/core/suggest.js`, `src/core/stats.js`, `tests/core/suggest.test.js`, `tests/core/stats.test.js`
- Modify: `src/main.js` (`index.html:1839-1890`, `2180-2212`, wizard maths `3133-3175`)

**Interfaces:**
- Produces from `suggest.js`: `needFor(m, …)`, `reaches(…)`, `SUG_TOL`, `lensSuggest(p, ctx)`, and the wizard's
  `lumensNeeded(…)`, `candidates(…)`, `pickWithAlternatives(…)`. Keep today's parameters, plus the catalog / plan
  values they currently read from globals, passed as a trailing `ctx` object. The builder lists the exact fields
  in the Interfaces block of their commit message.
- Produces from `stats.js`: `contentWidthPx(q)` (`index.html:2180`) and `optionMetrics(S, stats, PJ) -> object`
  (the raw numbers at `index.html:2183`).

- [ ] **Step 1: Write failing tests:**
  - `lensSuggest` for a 1920×1200 body at 8 m from a 4 m-wide target picks a lens whose range covers 2.0:1
  - with no lens reaching it, it returns the nearest lens and the distance that lens needs
  - `contentWidthPx` for a 16:9 picture on a 1920×1200 chip is 1920
  - `optionMetrics` on the `basic` golden plan equals the values captured in its golden snapshot (load the golden
    JSON in the test)
- [ ] **Step 2:** Run `npm test` and expect FAIL.
- [ ] **Step 3:** Move the code verbatim and add the parameters.
- [ ] **Step 4:** Run `npm test` and expect PASS. Then build:debug, capture and compare, and expect exit 0.
- [ ] **Step 5:** Commit: `refactor: lens suggestions and option metrics into core`.

### Task 9: `state/` split

**Files:**
- Create: `src/state/plan.js` (`PT`, `RISER_*`, `AMBIENT`, the `new*` factories, `thDefaults`, `freshState`,
  `baseState`, `modelDefaults`, `lookDefaults`, and the defaults merge shared by boot and `afterLoad`, as
  `withDefaults(o)`), `src/state/storage.js` (`save`, `load`, `loadLib`, `saveLib`, tab and wizardSeen keys,
  IndexedDB `idbGet/idbPut`), `src/state/presets.js` (`preset(name)`), `tests/state/plan.test.js`
- Modify: `src/main.js`, `src/state/bound.js`

**Interfaces:**
- Produces: `withDefaults(o) -> S` holds the merge lines duplicated today at boot and in `afterLoad`
  (`index.html:3279`, `3287`). Both call sites use it. The behaviour must be identical, including
  `Array.isArray(S.risers)` and the other fix-ups on those lines.
- Produces: `preset(name)` calls `setS(freshState())` and then mutates `live.S` as today.

- [ ] **Step 1: Write failing tests:**
  - `withDefaults({projectors:[]})` has `th`, `model`, `look`, `risers:[]`
  - `withDefaults` keeps the plan's own values over the defaults
  - `freshState()` keeps `options`, `currency`, `proposal` and `look` from the live `S`
- [ ] **Step 2:** Run `npm test` and expect FAIL.
- [ ] **Step 3:** Move the code, routing reassignments through `setS`.
- [ ] **Step 4:** Run `npm test` and expect PASS. Then build:debug, capture and compare, and expect exit 0. Also, by
  hand in the pane: load `gallery`, switch to a saved option, change a projector's zoom, and check its throw
  readout changes (Review Focus 2).
- [ ] **Step 5:** Commit: `refactor: plan state, storage and example plans into state/`.

### Task 10: `scene/` and `export/` split

**Files:**
- Create: `src/scene/three.js`, `geometry.js`, `surfaces.js`, `venue.js`, `model.js`, `objects.js`, `beams.js`,
  `look.js`, `content.js`, `src/export/collada.js`, `src/export/zip.js` (boundaries are the builder's call, along
  the `index.html` section banners: THREE SETUP 922, surfaces 951, IMPORTED MODEL 1010, Theatre 1172, objects
  1225, colors and content 1445-1540, beams 1541, edges 1561, SKETCHUP EXPORT 2868)
- Modify: `src/main.js`

**Interfaces:**
- Each module declares functions only. Anything that ran at top level becomes `initScene()`, `initModel()` and so
  on, called from `main.js` at the point where it ran before (Review Focus 1).
- Module-level `let` state that other modules reassign (`surfaces`, `quads`, `BVH`, `MODELGEO`, `RAWMODEL`,
  `MODELFILE`, `MODELMSG`, `CSLOT`) moves to `state/live.js` with setters.

- [ ] **Step 1:** Move one section at a time. After each, build:debug, capture and compare, and expect exit 0.
- [ ] **Step 2:** In the pane, switch to every view mode and export a `.dae` (with and without textures). Expect
  no console errors, and the `.dae` byte-identical to one exported from `build/baseline.html` for the `basic` plan.
- [ ] **Step 3:** Commit: `refactor: split three.js scene and SketchUp export into modules`.

### Task 11: `ui/` split

**Files:**
- Create: `src/ui/dom.js` (`$`, `el`, `esc`, `btn`, `openModal`, `toast`, `copyText`, `showText`),
  `src/ui/help.js`, `src/ui/readouts.js`, `src/ui/legend.js`, `src/ui/camera.js`, `src/ui/dimensions.js`,
  `src/ui/guides.js`, `src/ui/measure.js`, `src/ui/labels.js`, `src/ui/loop.js`, `src/ui/wizard.js`,
  `src/ui/panels/{venue,projectors,screens,people,crowds,catalog,report,options,proposal}.js`
- Modify: `src/main.js` (left holding only boot, in the original order)

**Interfaces:**
- Same rule as Task 10: declarations only, with `init*()` called by `main.js` in the original order.
- Readouts and panels move verbatim, inline arithmetic included. Each place that computes a user-facing number
  outside `core/` gets a line in analysis section (a), for a later pass.

- [ ] **Step 1:** Move one area at a time. After each, build:debug, capture and compare, and expect exit 0.
- [ ] **Step 2:** In the pane, run the Start here wizard once and the Measure tool once. Expect no console errors.
- [ ] **Step 3:** Commit: `refactor: split the interface into ui/ modules; main.js is boot only`.

### Task 12: Formatting, names, docs, final check

**Files:**
- Modify: `src/**` (formatting), `src/core/**` (names and comments), `README.md`, `package.json`
- Create: `CONTRIBUTING.md`, `.prettierrc`

**Interfaces:** none new.

- [ ] **Step 1:** Run `npm i -D prettier`. Add `.prettierrc` with `{"printWidth":120,"singleQuote":true}` and run
  `npx prettier --write src tests scripts`.
- [ ] **Step 2:** In `src/core/` only, give terse locals in exported function bodies readable names where it doesn't
  touch expression order (`W1` → `imageWidthAt1m` and so on), keeping the exported property names on `Q` / stats
  unchanged. Add a header comment to each core file saying what it computes, in plain words, and that throw ratios
  and lumens are planning estimates.
- [ ] **Step 3:** Update README "Running it": the live link is unchanged, and a downloaded `index.html` still opens
  directly. Add CONTRIBUTING: edit `src/`, then `npm install`, `npm test`, `npm run build`, commit `index.html`;
  explain the parity harness, and that `tests/parity/fixtures/` stays local.
- [ ] **Step 4:** Run `npm test && npm run check`. Then build:debug and run the full capture at both qualities,
  including `chapel`, and compare. Expect exit 0 throughout. Open `./index.html` from `file://` and expect no
  console errors.
- [ ] **Step 5:** Finish `docs/analysis/2026-12-04-code-analysis.md`: order each section by impact on brightness /
  lens answers first.
- [ ] **Step 6:** Commit: `chore: format, document core, add contributing guide and code analysis`.
