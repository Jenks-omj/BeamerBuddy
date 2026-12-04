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
  const m = ctx.model,
    lens = ctx.lens,
    [minThrow, maxThrow] = ctx.range;
  // zoom 0 is the short end of the lens, 1 the long end
  const throwRatio = minThrow + (maxThrow - minThrow) * clamp(p.zoom, 0, 1);
  // the picture per metre of throw: width = 1 / throw ratio, height from the chip's own shape
  const chipAspect = m.rw / m.rh,
    imageWidthAt1m = 1 / throwRatio,
    imageHeightAt1m = imageWidthAt1m / chipAspect;
  // the content fills the chip's width (letterboxed) or its height (pillarboxed)
  const contentAspect = ctx.contentAspect || chipAspect;
  let contentWidthAt1m, contentHeightAt1m;
  if (contentAspect >= chipAspect) {
    contentWidthAt1m = imageWidthAt1m;
    contentHeightAt1m = imageWidthAt1m / contentAspect;
  } else {
    contentHeightAt1m = imageHeightAt1m;
    contentWidthAt1m = imageHeightAt1m * contentAspect;
  }
  // lens shift moves the picture by a percentage of its own width / height
  const shiftOffsetX = (p.shiftH / 100) * imageWidthAt1m,
    shiftOffsetY = (p.shiftV / 100) * imageHeightAt1m;
  const L = ctx.L,
    B = ctx.basis;
  // rated lumens × the lens's own factor × light output % × the derate (calibration, ageing)
  const lumensOut = (((m.lm * (lens.lm || 1) * p.out) / 100) * ctx.derate) / 100;
  const uniformity = ctx.uniformity / 100;
  return {
    p,
    k,
    m,
    lens,
    a: minThrow,
    b: maxThrow,
    tr: throwRatio,
    asp: chipAspect,
    W1: imageWidthAt1m,
    H1: imageHeightAt1m,
    Wc: contentWidthAt1m,
    Hc: contentHeightAt1m,
    cx: shiftOffsetX,
    cy: shiftOffsetY,
    L,
    ...B,
    lm: lumensOut,
    lmContent: (lumensOut * (contentWidthAt1m * contentHeightAt1m)) / (imageWidthAt1m * imageHeightAt1m),
    sigma: lumensOut / (imageWidthAt1m * imageHeightAt1m),
    un: uniformity,
    vn: 1 / (1 - (1 - uniformity) / 3),
    on: p.on !== false,
  };
}
