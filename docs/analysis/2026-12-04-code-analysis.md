# BeamerBuddy code analysis

Date started: 2026-12-04. Written during the module split (`docs/superpowers/plans/2026-12-04-module-split.md`).
Nothing here was changed in that pass: the split keeps every number and word identical. These are for a later pass.
Line numbers refer to the pre-split `index.html` (commit 043fa2a).

## (a) Things that can affect the brightness or lens answers

- **Screen and projector averages are computed two ways.** A screen's average (`stats.scr[..].avg`, index.html:1416)
  divides the luminance sum by the lit samples; a projector's average on its target (index.html:1428) uses that
  projector's own accumulator. On the basic gallery they differ in the 9th digit (167.07560854 vs 167.07560840),
  so they agree in practice, but they are two code paths that could drift. Readouts show both.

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

## (b) Fragile code

- **One 2,960-line scope with shared mutable globals** (`S`, `LIB`, `PJ`, `stats`, `CAPS`, `quads`, `BVH`, …).
  Any function can change any number. The split addresses this.
- **Random ids** (`uid`, index.html:861; My equipment ids, 1763, 1771, 2348, 2355; crowd seeds, 1958, 2029) mean
  the same actions never give the same plan code twice. Harmless for users; makes testing harder.

## (c) Clarity and accessibility for artists and curators

