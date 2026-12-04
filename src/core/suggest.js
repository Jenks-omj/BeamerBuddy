// Suggestions: the throw ratio a screen needs from where the projector stands, which lenses reach it, similar
// projectors that would, and the lumens a body needs to meet the brightness target. Throw ratios and lumens are
// planning estimates: confirm lens choice with the manufacturers' calculators.
import { PI } from './units.js';

/** A lens "reaches" a throw ratio within 1% beyond either end of its zoom range. */
export const SUG_TOL = 0.01;
export function reaches(r, need) {
  return need >= r[0] * (1 - SUG_TOL) && need <= r[1] * (1 + SUG_TOL);
}

/** Throw ratio body m needs to fill a screen chordW × chordH (m) from dist (m); contentAspect null = the chip's. */
export function throwNeeded(m, contentAspect, chordW, chordH, dist) {
  const chipAspect = m.rw / m.rh,
    aspect = contentAspect || chipAspect;
  // the content's share of the picture's width and height (1 = fills it)
  const widthShare = aspect >= chipAspect ? 1 : aspect / chipAspect,
    heightShare = aspect >= chipAspect ? 1 / aspect : 1 / chipAspect;
  // the picture must cover the screen both ways, so the larger requirement wins
  return dist / Math.max(chordW / widthShare, chordH / heightShare);
}

/** Spec-sheet lumens body m needs to average `target` nits on the screen, after the derate (%) and a picture that
 *  may not fill the chip. */
export function lumensNeeded(target, chordW, chordH, gain, derate, m, contentAspect) {
  const chipAspect = m.rw / m.rh,
    aspect = contentAspect || chipAspect,
    contentShareOfChip = aspect >= chipAspect ? chipAspect / aspect : aspect / chipAspect;
  // nits = lumens × gain / (π × area), solved for lumens, then grossed up for the derate and unused chip area
  return (target * PI * chordW * chordH) / (gain || 1) / (derate / 100) / contentShareOfChip;
}

/**
 * Which of the body's lenses reach `need` from `dist` (own = [{l, r:[min,max]}]). With none: the nearest lens and
 * k (distance per unit of throw ratio, so a lens fills it from r × k away), and comparable bodies (similar lumens,
 * same maker preferred) with a catalog lens that reaches from this spot, best first.
 * needForBody(c) / lensesForBody(c) / rangeFor(l, c) supply each candidate body's need, lenses and ranges.
 */
export function lensFit({ m, own, need, dist, models, needForBody, lensesForBody, rangeFor }) {
  const fits = own.filter((o) => reaches(o.r, need));
  if (fits.length) return { fits, near: null, k: dist / need, alt: [] };
  const k = dist / need;
  let near = null,
    nd = Infinity;
  for (const o of own) {
    const g = need < o.r[0] ? o.r[0] / need : need / o.r[1];
    if (g < nd) {
      nd = g;
      near = o;
    }
  }
  const lm0 = +m.lm || 1;
  const alt = [];
  for (const [lo, hi] of [
    [0.7, 1.45],
    [0.5, 2],
  ]) {
    alt.length = 0;
    for (const c of models) {
      if (c.custom || c.id === m.id || c.lm < lm0 * lo || c.lm > lm0 * hi) continue;
      const nc = needForBody(c);
      let best = null,
        bs = Infinity;
      for (const l of lensesForBody(c)) {
        if (l.custom || l.user) continue;
        const r = rangeFor(l, c);
        if (!reaches(r, nc)) continue;
        const sc = Math.abs(nc - (r[0] + r[1]) / 2) / ((r[1] - r[0]) / 2 + 0.05);
        if (sc < bs) {
          bs = sc;
          best = { l, r };
        }
      }
      if (best) alt.push({ c, ...best, d: Math.abs(Math.log(c.lm / lm0)) + (c.mfr === m.mfr ? 0 : 0.05) });
    }
    if (alt.length >= 3) break;
  }
  alt.sort((a, b) => a.d - b.d);
  return { fits, near, k, alt };
}

/** The wizard's pick plus up to three alternatives from other makers, then other series. */
export function pickWithAlternatives(list) {
  if (!list.length) return [];
  const res = [list[0]],
    seen = new Set([list[0].m.mfr]);
  for (const c of list) {
    if (res.length >= 4) break;
    if (!seen.has(c.m.mfr)) {
      res.push(c);
      seen.add(c.m.mfr);
    }
  }
  for (const c of list) {
    if (res.length >= 4) break;
    if (!res.includes(c) && res.every((x) => x.m.series !== c.m.series || x.m.mfr !== c.m.mfr)) res.push(c);
  }
  return res;
}
