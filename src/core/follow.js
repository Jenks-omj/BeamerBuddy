// Keeping a locked projector filling its screen: the least disruptive change that refills it after the screen moves,
// resizes or turns. Zoom first, then lens shift, then the free tilt and pan (within the off-square limit), and a move
// to the nearest spot that works only when nothing else will. Plain numbers in and out, so it can be tested on its own.
// Throw ratios and shift ranges are planning estimates: confirm lens choice with the manufacturers' calculators.
import { v3 } from './vec3.js';
import { D2R } from './units.js';
import { shiftUse } from './catalog/shift.js';

const EPS = 1e-9;
/* how much bigger than the screen the picture may get so lens shift can place it */
const OVERFILL = 0.05;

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
   The tightest fill (largest throw ratio) wins, as "Zoom to fill" does; it may grow by up to 5% so the shift fits.
   opts.pin keeps the current shift exactly. */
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
  /* the exact fill on the tighter axis must be a zoom the lens has: nearer is too small a picture, farther spills */
  const exact = Math.min(x1 > x0 ? kw / (x1 - x0) : Infinity, y1 > y0 ? kh / (y1 - y0) : Infinity);
  if (exact < a - 1e-7 || exact > b + 1e-7) return { ok: false, reason: 'throw' };
  const trT = Math.max(a, Math.min(b, exact)),
    trLo = Math.max(a, trT * (1 - OVERFILL));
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
    const tr = trT - ((trT - trLo) * i) / N;
    const s = tryAt(tr);
    if (s) return { ok: true, tr, zoom: zoomOf(tr, range), ...s };
    if (trT - trLo < EPS) break;
  }
  return { ok: false, reason: 'shift' };
}

/* ---------- the in-place follow: zoom, then shift, then the free tilt / pan ---------- */
const wrap = (d) => ((((d + 180) % 360) + 360) % 360) - 180;
const trOf = (input) => {
  const [a, b] = input.range;
  return a + (b - a) * Math.max(0, Math.min(1, input.zoom));
};
/* the aim with held axes applied: a held or set tilt fixes pitch, a held or set pan fixes yaw */
function lockedAim(input, yaw, pitch) {
  const k = input.lock;
  return {
    yaw: k.pan === 'free' ? yaw : k.panDeg,
    pitch: k.tilt === 'free' ? pitch : k.tiltDeg,
  };
}
/* Aim from L so the current shifted picture centre lands on the screen centre c. Only the free axes move; a few
   Gauss-Newton steps on the centre's position in the view handle roll and lens offset. */
export function aimAt(input, L) {
  const free = [input.lock.pan === 'free', input.lock.tilt === 'free'];
  const start = aimOf(input.c.clone().sub(L));
  let { yaw, pitch } = lockedAim(input, start.yaw, start.pitch);
  if (!free[0] && !free[1]) return { yaw, pitch };
  const tr = trOf(input),
    tx = input.shiftH / 100 / tr,
    ty = input.shiftV / (100 * input.asp * tr);
  const err = (y, p) => {
    const q = toChip(input.c, L, basisOf(y, p, input.roll));
    return q.front ? [q.x - tx, q.y - ty] : null;
  };
  const h = 1e-4;
  for (let it = 0; it < 8; it++) {
    const e = err(yaw, pitch);
    if (!e || Math.hypot(e[0], e[1]) < 1e-9) break;
    const cols = [];
    if (free[0]) {
      const e2 = err(yaw + h, pitch);
      if (e2) cols.push(['yaw', [(e2[0] - e[0]) / h, (e2[1] - e[1]) / h]]);
    }
    if (free[1]) {
      const e2 = err(yaw, pitch + h);
      if (e2) cols.push(['pitch', [(e2[0] - e[0]) / h, (e2[1] - e[1]) / h]]);
    }
    if (!cols.length) break;
    if (cols.length === 1) {
      const [k, j] = cols[0],
        jj = j[0] * j[0] + j[1] * j[1];
      if (jj < 1e-12) break;
      const step = -(j[0] * e[0] + j[1] * e[1]) / jj;
      if (k === 'yaw') yaw += step;
      else pitch += step;
    } else {
      const [a, c] = cols[0][1],
        [b, d] = cols[1][1],
        det = a * d - b * c;
      if (Math.abs(det) < 1e-12) break;
      yaw += -(d * e[0] - b * e[1]) / det;
      pitch += -(-c * e[0] + a * e[1]) / det;
    }
    pitch = Math.max(-90, Math.min(90, pitch));
  }
  return { yaw, pitch };
}
/* try the in-place steps from lens position L; returns an adjust result or { reason } */
function inPlace(input, L, opts) {
  const n = input.n,
    maxOff = input.lock.maxOff,
    roll = input.roll;
  const offOf = (a) => offSquare(basisOf(a.yaw, a.pitch, roll).f, n);
  const okOff = (a) => opts.ignoreMaxOff || offOf(a) <= maxOff + 1e-9;
  const done = (step, a, r) => ({
    kind: 'adjust',
    step,
    zoom: r.zoom,
    tr: r.tr,
    shiftH: r.shiftH,
    shiftV: r.shiftV,
    yaw: a.yaw,
    pitch: a.pitch,
    off: offOf(a),
  });
  const base = lockedAim(input, input.yaw, input.pitch);
  const turned = Math.abs(wrap(base.yaw - input.yaw)) > 1e-9 || Math.abs(base.pitch - input.pitch) > 1e-9;
  let reason = 'angle';
  if (okOff(base)) {
    const pose = { L, roll, ...base };
    const r1 = fitInPlace(input, pose, { pin: true });
    if (r1.ok) return done(turned ? 'aim' : 'zoom', base, r1);
    const r2 = fitInPlace(input, pose);
    if (r2.ok) return done(turned ? 'aim' : 'shift', base, r2);
    reason = r2.reason;
  }
  if (input.lock.pan !== 'free' && input.lock.tilt !== 'free') return { reason };
  const T = aimAt(input, L);
  let aim = T;
  if (!okOff(T)) {
    /* the closest aim to T inside the off-square cone, on the way from square-on (held axes kept) */
    const S0 = aimOf(n.clone().negate()),
      S = lockedAim(input, S0.yaw, S0.pitch);
    if (!okOff(S)) return { reason: 'angle' };
    const at = (t) => ({ yaw: S.yaw + wrap(T.yaw - S.yaw) * t, pitch: S.pitch + (T.pitch - S.pitch) * t });
    let lo = 0,
      hi = 1;
    for (let i = 0; i < 30; i++) {
      const m = (lo + hi) / 2;
      if (okOff(at(m))) lo = m;
      else hi = m;
    }
    aim = at(lo);
    reason = 'angle';
  }
  const r3 = fitInPlace(input, { L, roll, ...aim });
  if (r3.ok) return done('aim', aim, r3);
  return { reason: aim === T ? r3.reason : 'angle' };
}
/* The least disruptive change that refills the screen. opts.allowMove (default true) permits a move as a last resort;
   opts.ignoreMaxOff lets "Lock here" accept an aim that is already past the off-square limit. */
export function follow(input, opts = {}) {
  const o = { allowMove: true, ignoreMaxOff: false, ...opts };
  const r = inPlace(input, input.L, o);
  if (r.kind) return r;
  if (o.allowMove) {
    const m = nearestSpot(input, o, true) || nearestSpot(input, o, false);
    if (m) return m;
    return { kind: 'none', reason: 'space' };
  }
  return { kind: 'none', reason: r.reason };
}
/* inside the venue's floor plan, between its floor and ceiling, and clear of walls where the input says how */
function inVenue(input, L) {
  const B = input.bounds;
  if (L.x < B.x0 || L.x > B.x1 || L.z < B.z0 || L.z > B.z1) return false;
  if (L.y < input.floorAt(L.x, L.z) - EPS || L.y > input.ceilAt(L.x, L.z) + EPS) return false;
  return !input.clear || input.clear(L);
}
/* is an in-place result comfortable: 10% of the zoom range and of the shift range left spare */
function roomy(input, r) {
  const [a, b] = input.range,
    ss = input.ss;
  if (b > a && (r.zoom < 0.1 - 1e-9 || r.zoom > 0.9 + 1e-9)) return false;
  if (ss && !ss.fixed && shiftUse(ss, r.shiftV, r.shiftH).f > 0.9 + 1e-9) return false;
  return true;
}
/* The nearest lens position (straight-line distance) from which the in-place steps fill the screen. Rings of growing
   radius around the current lens, 72 headings at five heights each; the first ring with a working spot wins, then a
   bisection along that direction finds the closest point. */
function nearestSpot(input, opts, headroom) {
  const L0 = input.L,
    B = input.bounds;
  const diag = Math.hypot(B.x1 - B.x0, B.z1 - B.z0) + 1;
  const tryAt = (L) => {
    if (!inVenue(input, L)) return null;
    const r = inPlace(input, L, { ignoreMaxOff: false });
    return r.kind && (!headroom || roomy(input, r)) ? r : null;
  };
  const dirs = [];
  for (const k of [0, 0.5, -0.5, 1, -1]) {
    const hr = Math.sqrt(Math.max(0, 1 - k * k));
    if (hr < EPS) dirs.push(v3(0, k, 0));
    else for (let i = 0; i < 72; i++) dirs.push(v3(Math.cos(i * 5 * D2R) * hr, k, Math.sin(i * 5 * D2R) * hr));
  }
  let prev = 0;
  for (let rad = 0.05; prev < diag; rad *= 1.15) {
    for (const d of dirs) {
      if (!tryAt(L0.clone().addScaledVector(d, rad))) continue;
      let lo = prev,
        hi = rad;
      for (let i = 0; i < 10; i++) {
        const m = (lo + hi) / 2;
        if (tryAt(L0.clone().addScaledVector(d, m))) hi = m;
        else lo = m;
      }
      const L = L0.clone().addScaledVector(d, hi);
      return { ...tryAt(L), kind: 'move', step: 'move', L, moved: hi };
    }
    prev = rad;
  }
  return null;
}
/* Auto-place: square to the screen's horizontal normal and centred, at the middle of the zoom range, at the height
   the lens offset needs (as "Place level for target" does). A screen facing up or down gets the aim instead. */
export function placeFor(input) {
  const [a, b] = input.range,
    ss = input.ss,
    tr = (a + b) / 2;
  const shiftV = ss ? Math.max(ss.v[0], Math.min(ss.v[1], ss.base)) : 0;
  const n = input.n,
    nh = v3(n.x, 0, n.z);
  if (nh.length() < Math.sin(5 * D2R)) {
    const A = aimAt({ ...input, shiftH: 0, shiftV, zoom: 0.5 }, input.L);
    return { L: input.L.clone(), ...A, zoom: 0.5, shiftH: 0, shiftV, faceUp: true };
  }
  nh.normalize();
  if (input.L.clone().sub(input.c).dot(nh) < 0) nh.negate();
  const yaw = Math.atan2(nh.x, nh.z) / D2R,
    pitch = 0;
  const Wc = input.kw / tr,
    Hc = input.kh / tr,
    cy = shiftV / 100 / (tr * input.asp);
  const Bs = basisOf(yaw, pitch, input.roll);
  const at = (D) =>
    input.c
      .clone()
      .addScaledVector(nh, D)
      .addScaledVector(Bs.u, -cy * D);
  /* the chord sets a first distance; a curved screen's nearer edges need the picture checked on the real points, so
     scale the distance until the exact fill sits at the middle of the zoom range */
  let D = Math.max(input.sw / Wc, input.sh / Hc),
    fit = null;
  const still = { ...input, shiftH: 0, shiftV };
  for (let i = 0; i < 12; i++) {
    const r = fitInPlace(still, { L: at(D), yaw, pitch, roll: input.roll });
    if (r.ok) {
      fit = r;
      if (Math.abs(r.tr - tr) < 1e-6) break;
      D *= tr / r.tr;
    } else D *= r.reason === 'throw' ? 1.1 : 1;
    if (!r.ok && r.reason !== 'throw') break;
  }
  const L = at(D);
  const ideal = fit
    ? { L, yaw, pitch, zoom: fit.zoom, shiftH: fit.shiftH, shiftV: fit.shiftV, faceUp: false, inside: true }
    : { L, yaw, pitch, zoom: 0.5, shiftH: 0, shiftV, faceUp: false, inside: true };
  if (inVenue(input, L)) return ideal;
  /* past a wall, floor or ceiling: the nearest spot inside that fills it, starting from the ideal pose */
  const from = { ...input, L, yaw, pitch, zoom: 0.5, shiftH: 0, shiftV };
  const o = { allowMove: true, ignoreMaxOff: false };
  const m = nearestSpot(from, o, true) || nearestSpot(from, o, false);
  return m ? { ...m, faceUp: false, inside: false } : { ...ideal, inside: false };
}
/* why a locked projector no longer fills its screen, in words for the warning */
export function reasonText(reason, maxOff) {
  return (
    {
      throw: "the lens can't zoom far enough",
      shift: 'lens shift is out of range',
      angle: `it would have to point more than ${maxOff}° off-square`,
      space: "there's no spot in the venue that works",
      behind: 'the screen is behind it',
    }[reason] || 'unknown reason'
  );
}
