// Optics for one projector: where the zoom sits in the lens's throw range, how big the picture is per metre of
// throw, where lens shift puts it, and how many lumens leave the lens. These decide whether a body and lens work
// from where the projector can go. Throw ratios and lumens are planning estimates: confirm lens choice with the
// manufacturers' calculators.
import { clamp } from './units.js';

/**
 * @param p   the plan projector (zoom 0–1, out %, shiftV/shiftH %, on)
 * @param k   its index in the plan
 * @param ctx { model, lens, range:[min,max] throw ratio, contentAspect (null = the chip's own), L (lens position),
 *            basis:{r,u,f} (right, up, forward), derate %, uniformity % }
 * Field names are the ones the app has always used: tr throw ratio, W1/H1 image width/height at 1 m, Wc/Hc the
 * content area within it, cx/cy lens-shift offsets (same units), lm lumens out of the lens, sigma lumens per
 * square metre of image at 1 m, un/vn edge falloff and its normalising factor.
 */
export function projectorOptics(p, k, ctx) {
  const m = ctx.model, lens = ctx.lens, [a, b] = ctx.range;
  const tr = a + (b - a) * clamp(p.zoom, 0, 1);
  const asp = m.rw / m.rh, W1 = 1 / tr, H1 = W1 / asp;
  const ca = ctx.contentAspect || asp;
  let Wc, Hc;
  if (ca >= asp) { Wc = W1; Hc = W1 / ca; } else { Hc = H1; Wc = H1 * ca; }
  const cx = p.shiftH / 100 * W1, cy = p.shiftV / 100 * H1;
  const L = ctx.L, B = ctx.basis;
  const lm = m.lm * (lens.lm || 1) * p.out / 100 * ctx.derate / 100;
  const un = ctx.uniformity / 100;
  return { p, k, m, lens, a, b, tr, asp, W1, H1, Wc, Hc, cx, cy, L, ...B, lm, lmContent: lm * (Wc * Hc) / (W1 * H1), sigma: lm / (W1 * H1), un, vn: 1 / (1 - (1 - un) / 3), on: p.on !== false };
}
