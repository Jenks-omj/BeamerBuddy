// Lens shift limits: how far the picture can move off the lens axis for a body and lens, and how much of that
// range a projector is using. Planning estimates: confirm with the manufacturers' lens calculators.
import { FAM } from './lenses.js';
import { bodyKeys } from './projectors.js';
import { clamp } from '../units.js';

/* lens shift limits. off = maker's "projection offset" (image bottom above the lens axis as % of image height: 100% = bottom edge on
   the axis, 0% = centred), so the image centre sits at base = off − 50. sv (V range) and sh (±H) adjust around base; a lens's own
   base / sv / sh win over the body's, and a family can set defaults (sv / sh / env) for all its lenses. `by` on a lens or family
   overrides them for one series or model. env 'diamond' = V and H share one budget. A known offset with no range is fixed.
   null = unknown, so anything goes. */
export function shiftSpec(m, lens) {
  if (!m) return null;
  const F = (m.fam && FAM[m.fam]) || {},
    pick = (o) => {
      if (o) for (const k of bodyKeys(m)) if (k && o[k]) return o[k];
      return {};
    };
  /* most specific first: this lens on this body, the lens, the body, the family on this body, the family */
  const lb = pick(lens && lens.by),
    fb = pick(F.by),
    L = [lb, lens || {}, m, fb, F],
    first = (k) => {
      for (const o of L) if (o[k] != null) return o[k];
      return null;
    };
  const base =
    lb.base != null ? lb.base : lens && lens.base != null ? lens.base : m.off > 0 ? +(m.off - 50).toFixed(2) : 0;
  const sv = first('sv'),
    sh = first('sh') || 0,
    env = first('env') || 'rect',
    D = first('D'),
    hr = Array.isArray(sh) ? sh : [-sh, sh];
  const circ = D && m.chip ? { R: D / 2, W: m.chip[0], H: m.chip[1] } : null;
  if (sv)
    return {
      base,
      v: [base + sv[0], base + sv[1]],
      hr,
      h: Math.max(-hr[0], hr[1]),
      env,
      circ,
      fixed: sv[0] === sv[1] && !hr[0] && !hr[1],
    };
  if (m.off != null || (lens && lens.base != null))
    return { base, v: [base, base], hr: [0, 0], h: 0, fixed: true, env };
  return null;
}
export const hRange = (ss) => (ss.hr[0] === -ss.hr[1] ? `±${ss.hr[1]}%` : `${ss.hr[0]}% to +${ss.hr[1]}%`);
export function restShift(m, lens) {
  const s = shiftSpec(m, lens);
  return s ? clamp(s.base, s.v[0], s.v[1]) : 0;
}
/* how much of the shift range is in use on each axis (1 = at the limit). A 'diamond' envelope trades V against H: fv + fh ≤ 1.
   With an image circle the chip's corners must stay inside it: ((|h|+½)·W)² + ((|v|+½)·H)² ≤ R², shifts as fractions of the image */
export function circFrac(c, v, h) {
  const k = ((Math.abs(h) / 100 + 0.5) * c.W) ** 2 + ((Math.abs(v) / 100 + 0.5) * c.H) ** 2,
    k0 = (0.5 * c.W) ** 2 + (0.5 * c.H) ** 2;
  return c.R * c.R > k0 ? Math.max(0, (k - k0) / (c.R * c.R - k0)) : Infinity;
}
export function circMax(c, other, oSize, size) {
  const r = c.R * c.R - ((Math.abs(other) / 100 + 0.5) * oSize) ** 2;
  return r > 0 ? Math.max(0, (Math.sqrt(r) / size - 0.5) * 100) : 0;
}
export function shiftUse(ss, v, h) {
  const dv = v - ss.base,
    vm = dv >= 0 ? ss.v[1] - ss.base : ss.base - ss.v[0],
    hm = h >= 0 ? ss.hr[1] : -ss.hr[0];
  const fv = Math.abs(dv) < 0.05 ? 0 : vm > 0 ? Math.abs(dv) / vm : Infinity,
    fh = Math.abs(h) < 0.05 ? 0 : hm > 0 ? Math.abs(h) / hm : Infinity;
  const fc = ss.circ && (fv || fh) ? circFrac(ss.circ, v, h) : 0;
  return { fv, fh, fc, f: Math.max(ss.env === 'diamond' ? fv + fh : Math.max(fv, fh), fc) };
}
/* pull one axis back inside the envelope, leaving the other alone; true if it had to move */
export function clampShift(p, axis, m, lens) {
  const ss = shiftSpec(m, lens);
  if (!ss || ss.fixed) return false;
  const u = shiftUse(ss, p.shiftV, p.shiftH),
    c = ss.circ;
  if (axis === 'v') {
    const k = ss.env === 'diamond' ? clamp(1 - u.fh, 0, 1) : 1;
    let lo = ss.base - k * (ss.base - ss.v[0]),
      hi = ss.base + k * (ss.v[1] - ss.base);
    if (c) {
      const mx = circMax(c, p.shiftH, c.W, c.H);
      lo = Math.max(lo, -mx);
      hi = Math.min(hi, mx);
    }
    const v = +clamp(p.shiftV, Math.min(lo, hi), hi).toFixed(2);
    if (Math.abs(v - p.shiftV) < 1e-6) return false;
    p.shiftV = v;
    return true;
  }
  const k = ss.env === 'diamond' ? clamp(1 - u.fv, 0, 1) : 1;
  let lo = k * ss.hr[0],
    hi = k * ss.hr[1];
  if (c) {
    const mx = circMax(c, p.shiftV, c.H, c.W);
    lo = Math.max(lo, -mx);
    hi = Math.min(hi, mx);
  }
  const h = +clamp(p.shiftH, Math.min(lo, hi), hi).toFixed(2);
  if (Math.abs(h - p.shiftH) < 1e-6) return false;
  p.shiftH = h;
  return true;
}
