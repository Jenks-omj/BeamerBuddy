# BeamerBuddy code analysis

Date started: 2026-12-04. Written during the module split (`docs/superpowers/plans/2026-12-04-module-split.md`).
Nothing here was changed in that pass: the split keeps every number and word identical. These are for a later pass.
Line numbers refer to the pre-split `index.html` (commit 043fa2a).

## (a) Things that can affect the brightness or lens answers

- **Screen and projector averages are computed two ways.** A screen's average (`stats.scr[..].avg`, index.html:1416)
  divides the luminance sum by the lit samples; a projector's average on its target (index.html:1428) uses that
  projector's own accumulator. On the basic gallery they differ in the 9th digit (167.07560854 vs 167.07560840),
  so they agree in practice, but they are two code paths that could drift. Readouts show both.

## (b) Fragile code

- **One 2,960-line scope with shared mutable globals** (`S`, `LIB`, `PJ`, `stats`, `CAPS`, `quads`, `BVH`, …).
  Any function can change any number. The split addresses this.
- **Random ids** (`uid`, index.html:861; My equipment ids, 1763, 1771, 2348, 2355; crowd seeds, 1958, 2029) mean
  the same actions never give the same plan code twice. Harmless for users; makes testing harder.

## (c) Clarity and accessibility for artists and curators

