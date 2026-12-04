# BeamerBuddy code analysis

Date started: 2026-12-04. Written during the module split (`docs/superpowers/plans/2026-12-04-module-split.md`).
Nothing here was changed in that pass: the split keeps every number and word identical. These are for a later pass.
Line numbers like `index.html:1416` refer to the pre-split file (commit 043fa2a); paths like `src/ui/readouts.js`
refer to the split code. Each section is ordered by how much it could affect the brightness and lens answers.

## (a) Things that can affect the brightness or lens answers

- **Numbers people see that are still worked out in the interface, not in `src/core/`.** They moved verbatim in this
  pass (rerouting them would change rounding or wording). A later pass should give each a core function and a test:
  - `src/ui/readouts.js` `updateReadouts()`: throw distance and image size at throw (`q.Wc*d`, `q.Hc*d`), the
    "calculated from N lm" line (`Math.round(q.lm)`), throw ratio text (`q.tr.toFixed(2)`), target in fL
    (`S.target/NITS_PER_FL`), screen area and arc, outdoor grade and theatre rake percentages.
  - `src/ui/readouts.js` `shiftMeter()` / `shiftMsg()`: lens-shift percentages shown against the limits.
  - `src/ui/panels/projectors.js` `ksReadout()` (keystone angles and pixels left) and `lensSuggest()` (the throw
    range text for lenses that reach).
  - `src/ui/help.js` `projVerdict()` / `screenVerdict()`: the plain "bright enough / dim" verdicts compare against
    the target with their own thresholds.
  - `src/ui/panels/report.js`, `options.js` and `proposal.js`: per-screen figures, contrast, the largest projected
    pixel, and cost totals are formatted there (the underlying metrics come from `core/stats.js`).
  - `src/ui/wizard.js` `wzWhy()`: image size, lumens needed and expected nits on the result page, rounded inline.
  - `src/ui/legend.js`: the fL tick labels (`v/NITS_PER_FL`).
  - `src/scene/compute.js`: per-screen brightness, coverage and shadow shares are gathered from `core/light.js` here;
    the arithmetic is in core, but the per-surface bookkeeping is not unit-tested.

- **A lens counts as reaching a throw ratio up to 1% beyond either end of its zoom** (`SUG_TOL`, `src/core/suggest.js`).
  The suggestions can therefore offer a lens that is just out of range at the planned distance. That is reasonable
  for planning, but the readouts don't say the lens is at its limit. Worth showing "at the end of the zoom" when
  the need falls in that 1% band.

- **Screen and projector averages are computed two ways.** A screen's average (`stats.scr[..].avg`, index.html:1416)
  divides the luminance sum by the lit samples; a projector's average on its target (index.html:1428) uses that
  projector's own accumulator. On the basic gallery they differ in the 9th digit (167.07560854 vs 167.07560840),
  so they agree in practice, but they are two code paths that could drift. Readouts show both.

- **Modelling assumptions sit in defaults.** Every projector is derated to 85% of rated lumens and given 90%
  uniformity with a simple quadratic edge falloff (`src/core/optics.js`, `src/core/light.js`). Both can be changed in
  the Venue panel and the Proposal sheet states the derate, but the falloff shape is fixed. Real lenses vary; this is
  a planning estimate, and the help text should keep saying so.

## (b) Fragile code

- **Start-up order matters.** `src/main.js` calls each part's `init*()` in the order the single-file app ran them;
  some depend on it (content-preview uniforms must exist before the shared venue materials are made). A comment in
  `main.js` says so. Nothing tests the order except the parity check.
- **State reassigned across modules lives in `src/state/live.js`** (plan `S`, `LIB`, camera, surfaces, pickables,
  quads, model message, content slots, tab, draft, guide snap) and must change through its setters. ES modules
  enforce this: a direct assignment to an imported binding fails the build.
- **No unit tests outside `src/core/` and `src/state/plan.js`.** The interface and the scene are covered only by
  the parity check (figures and on-screen text for each example plan, old saved plans, My equipment, keystone,
  options, and one imported model). Changes to panels should be checked with it.
- **Random ids** (`uid`, index.html:861; My equipment ids, 1763, 1771, 2348, 2355; crowd seeds, 1958, 2029) mean
  the same actions never give the same plan code twice. Harmless for users; testing needs a seeded random (the
  parity harness does this).
- **Two small browser preferences** (`throwline:ptype` for the People type, `throwline:fastcam` for fast orbit)
  are still read and written inline in `src/ui/panels/people.js` and `src/ui/camera.js`, not through
  `src/state/storage.js`.
- **The catalog patches run when `src/core/catalog/projectors.js` loads**, in a fixed order. Reordering them can
  change a body's lens list or shift data. The catalog tests pin a few entries; the parity check pins the rest that
  the examples use.

## (c) Clarity and accessibility for artists and curators

- **The brightness target is typed in nits only** ("Target (nits)", Venue panel), even when someone has chosen
  foot-lamberts or lux. A converted readout sits beside it, but people working in fL have to convert in their head
  to set it.
- **The app always opens in feet**, whatever units the plan was saved in (`src/main.js`). The m / ft switch works
  for the session, but a museum working in metres has to switch it on every visit.
- **The Start here wizard describes room sizes in metres** ("about 6 × 8 m, 3 m high") even while the app shows feet.
- **The heatmap and overlap views lean on colour.** The legend gives numbers for the brightness ramp, but the
  overlap and "which projector" views tell areas apart by colour only. Patterns or labels would help people with
  colour-vision differences.
- **What the 3D view shows is not available to screen readers.** The side panel's readouts and the Report carry the
  same figures as text, which is the accessible route; the panel should stay complete enough that nobody needs the
  picture to get an answer.
