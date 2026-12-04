// Keeping a locked projector filling its screen: the least disruptive change that refills it after the screen moves,
// resizes or turns. Zoom first, then lens shift, then the free tilt and pan (within the off-square limit), and a move
// to the nearest spot that works only when nothing else will. Plain numbers in and out, so it can be tested on its own.
// Throw ratios and shift ranges are planning estimates: confirm lens choice with the manufacturers' calculators.
import { v3 } from './vec3.js';
import { D2R } from './units.js';
import { shiftUse } from './catalog/shift.js';

const EPS = 1e-9;

/* the projector's right / up / forward, as three.js r128 builds them from Euler (pitch, yaw, roll) in order 'YXZ' */
export function basisOf(yaw, pitch, roll) {
  const a = Math.cos(pitch * D2R),
    b = Math.sin(pitch * D2R),
    c = Math.cos(yaw * D2R),
    d = Math.sin(yaw * D2R),
    e = Math.cos(roll * D2R),
    f = Math.sin(roll * D2R);
  return {
    r: v3(c * e + d * f * b, a * f, c * f * b - d * e),
    u: v3(d * e * b - c * f, a * e, d * f + c * e * b),
    f: v3(-a * d, b, -a * c),
  };
}
/* yaw and pitch (degrees) that point the projector along dir */
export function aimOf(dir) {
  return {
    yaw: Math.atan2(-dir.x, -dir.z) / D2R,
    pitch: Math.atan2(dir.y, Math.hypot(dir.x, dir.z)) / D2R,
  };
}
/* how far off square (degrees) the lens axis f meets a surface facing n */
export function offSquare(f, n) {
  const k = -(f.x * n.x + f.y * n.y + f.z * n.z) / (f.length() * n.length());
  return Math.acos(Math.max(-1, Math.min(1, k))) / D2R;
}
/* where world point P lands in the projector's view, as offsets per metre of throw (tangent plane at 1 m) */
export function toChip(P, L, B) {
  const d = P.clone().sub(L),
    z = d.dot(B.f);
  return { x: d.dot(B.r) / z, y: d.dot(B.u) / z, front: z > EPS };
}
const zoomOf = (tr, [a, b]) => (b > a ? (tr - a) / (b - a) : 0);
const clampLoose = (x, lo, hi) => (lo > hi ? (lo + hi) / 2 : Math.max(lo, Math.min(hi, x)));
const inside = (x, lo, hi) => x >= lo - 1e-7 && x <= hi + 1e-7;

/* Zoom and lens shift only, from a fixed position and aim. The picture covers the screen when every sample point lands
   inside the content rectangle: in image widths at 1 m, |x·tr − sH/100| ≤ kw/2 and |y·tr − sV/(100·asp)| ≤ kh/2.
   The tightest fill (largest throw ratio) wins, as "Zoom to fill" does. opts.pin keeps the current shift exactly. */
export function fitInPlace(input, pose, opts = {}) {
  const { pts, range, asp, kw, kh, ss } = input;
  const [a, b] = range;
  const B = basisOf(pose.yaw, pose.pitch, pose.roll);
  let x0 = Infinity,
    x1 = -Infinity,
    y0 = Infinity,
    y1 = -Infinity;
  for (const P of pts) {
    const q = toChip(P, pose.L, B);
    if (!q.front) return { ok: false, reason: 'behind' };
    x0 = Math.min(x0, q.x);
    x1 = Math.max(x1, q.x);
    y0 = Math.min(y0, q.y);
    y1 = Math.max(y1, q.y);
  }
  const trT = Math.min(b, x1 > x0 ? kw / (x1 - x0) : Infinity, y1 > y0 ? kh / (y1 - y0) : Infinity);
  if (trT < a - EPS) return { ok: false, reason: 'throw' };
  /* the shift each axis allows at throw ratio tr, in % (H of image width, V of image height) */
  const allowed = (tr) => ({
    h: [(x1 * tr - kw / 2) * 100, (x0 * tr + kw / 2) * 100],
    v: [(y1 * tr - kh / 2) * 100 * asp, (y0 * tr + kh / 2) * 100 * asp],
  });
  const curH = input.shiftH,
    curV = input.shiftV;
  const tryAt = (tr) => {
    const A = allowed(tr);
    if (opts.pin) return inside(curH, ...A.h) && inside(curV, ...A.v) ? { shiftH: curH, shiftV: curV } : null;
    if (ss && ss.fixed) return inside(0, ...A.h) && inside(ss.base, ...A.v) ? { shiftH: 0, shiftV: ss.base } : null;
    const cands = [
      [clampLoose(curH, ...A.h), clampLoose(curV, ...A.v)],
      [clampLoose(0, ...A.h), clampLoose(ss ? ss.base : 0, ...A.v)],
    ];
    for (const [h, sv] of cands) {
      if (!inside(h, ...A.h) || !inside(sv, ...A.v)) continue;
      if (!ss || shiftUse(ss, sv, h).f <= 1 + 1e-7) return { shiftH: h, shiftV: sv };
    }
    return null;
  };
  const N = 50;
  for (let i = 0; i <= N; i++) {
    const tr = trT - ((trT - a) * i) / N;
    const s = tryAt(tr);
    if (s) return { ok: true, tr, zoom: zoomOf(tr, range), ...s };
    if (trT - a < EPS) break;
  }
  return { ok: false, reason: 'shift' };
}
