// Keystone correction: digital, so it reshapes the picture on the chip instead of moving the lens.
// Works out how far off square a projector meets a flat surface, what the model's published range can correct,
// and how much of the chip (and so how much resolution) is left. Limits are as published; check the source.
// These are planning estimates: confirm with the manufacturer before relying on a correction.
import { D2R } from './units.js';
import { v3 } from './vec3.js';

/* The picture is squeezed into a quad K on the chip so it lands as an upright rectangle on the flat surface under its centre. q.K holds
   K's corners (chip units, relative to the content centre, order (−,−) (+,−) (+,+) (−,+)) and q.H the homography K → content rectangle.
   Anything outside K is black. The correction is limited to what the projector's spec allows (m.ks: m = 'none' | '1D' | '2D' | 'warp',
   v / h = ± degrees or null when unpublished); 1D corrects only the vertical part. */
export const KS_CORNERS = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
];
export function solveLin(A, b) {
  const n = b.length,
    M = A.map((r, i) => [...r, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    if (Math.abs(M[p][c]) < 1e-12) return null;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = M[r][c] / M[c][c];
      for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
    }
  }
  return M.map((r, i) => r[n] / r[i]);
}
/* 3×3 homography (row-major, h33 = 1) taking four points src to dst */
export function homog(src, dst) {
  const A = [],
    b = [];
  for (let i = 0; i < 4; i++) {
    const [x, y] = src[i],
      [u, v] = dst[i];
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]);
    b.push(u);
    A.push([0, 0, 0, x, y, 1, -v * x, -v * y]);
    b.push(v);
  }
  const h = solveLin(A, b);
  return h ? [...h, 1] : null;
}
/* largest rectangle of aspect a, sides along the axes, inside a convex quad: a 3-variable LP (centre x, y and width w) solved at its vertices */
export function rectInQuad(Q, a) {
  let area = 0;
  for (let i = 0; i < 4; i++) {
    const p = Q[i],
      n = Q[(i + 1) % 4];
    area += p[0] * n[1] - n[0] * p[1];
  }
  const sg = area > 0 ? 1 : -1;
  const C = Q.map((p, i) => {
    const n = Q[(i + 1) % 4],
      ex = n[0] - p[0],
      ey = n[1] - p[1],
      mx = -ey * sg,
      my = ex * sg;
    return [mx, my, -(Math.abs(mx) / 2 + Math.abs(my) / (2 * a)), mx * p[0] + my * p[1]];
  });
  let best = null;
  for (let i = 0; i < 4; i++)
    for (let j = i + 1; j < 4; j++)
      for (let k = j + 1; k < 4; k++) {
        const r = solveLin(
          [C[i], C[j], C[k]].map((c) => c.slice(0, 3)),
          [C[i][3], C[j][3], C[k][3]],
        );
        if (!r || !(r[2] > 0)) continue;
        if (C.every((c) => c[0] * r[0] + c[1] * r[1] + c[2] * r[2] >= c[3] - 1e-7) && (!best || r[2] > best[2]))
          best = r;
      }
  return best;
}
/* the angles the projector meets a surface with normal n at: vertical (tilt) and horizontal (sideways), in degrees */
export function ksAngles(q, n) {
  const nf = Math.abs(n.dot(q.f));
  return { v: Math.atan2(Math.abs(n.dot(q.u)), nf) / D2R, h: Math.atan2(Math.abs(n.dot(q.r)), nf) / D2R };
}
export function ksSpec(m) {
  return m.ks || null;
}
export function applyKeystone(q, hit, surf) {
  q.ks = null;
  const p = q.p;
  if (!hit) {
    q.ks = { state: 'nohit' };
    return;
  }
  /* Vec3 copies of the projector's vectors and the hit, so the maths below is the app's, operation for operation */
  const Lp = v3(q.L.x, q.L.y, q.L.z),
    fv = v3(q.f.x, q.f.y, q.f.z),
    rv = v3(q.r.x, q.r.y, q.r.z),
    uv = v3(q.u.x, q.u.y, q.u.z);
  const n = v3(hit.n.x, hit.n.y, hit.n.z);
  if (n.dot(fv) > 0) n.negate();
  const need = ksAngles(q, n),
    sf = surf,
    spec = ksSpec(q.m);
  const info = (q.ks = { need, spec, surf: sf ? sf.label : 'surface', on: !!p.ks, state: 'off' });
  if (!p.ks) return;
  if (sf && sf.curved) {
    info.state = 'curved';
    return;
  }
  if (spec && spec.m === 'none') {
    info.state = 'none';
    return;
  }
  /* the surface as the correction sees it: 1D drops the sideways part, and published limits cap each angle */
  let nr = n.dot(rv),
    nu = n.dot(uv);
  const nf = n.dot(fv),
    lim = (ang, max) => (max == null ? ang : Math.min(ang, max));
  const vMax = spec ? spec.v : null,
    hMax = spec ? (spec.m === '1D' ? 0 : spec.h) : null;
  const av = lim(need.v, vMax),
    ah = lim(need.h, hMax);
  info.capped = av < need.v - 0.05 || ah < need.h - 0.05;
  info.got = { v: av, h: ah };
  nu = Math.sign(nu) * Math.abs(nf) * Math.tan(av * D2R);
  nr = Math.sign(nr) * Math.abs(nf) * Math.tan(ah * D2R);
  const ne = fv.clone().multiplyScalar(nf).addScaledVector(uv, nu).addScaledVector(rv, nr).normalize();
  /* rectangle axes on that plane: world up where it makes sense (walls), else the projector's own up (floors, ceilings) */
  let U = v3(0, 1, 0).addScaledVector(ne, -ne.y);
  if (U.lengthSq() < 0.04) U = uv.clone().addScaledVector(ne, -ne.dot(uv));
  U.normalize();
  if (U.dot(uv) < 0) U.negate();
  const R = U.clone().cross(ne).normalize();
  if (R.dot(rv) < 0) R.negate();
  const O = v3(hit.point.x, hit.point.y, hit.point.z),
    hw = q.Wc / 2,
    hh = q.Hc / 2,
    Q = [];
  for (const [sx, sy] of KS_CORNERS) {
    const d = fv
        .clone()
        .addScaledVector(rv, q.cx + sx * hw)
        .addScaledVector(uv, q.cy + sy * hh),
      den = d.dot(ne);
    const t = O.clone().sub(Lp).dot(ne) / den;
    if (!(t > 0)) {
      info.state = 'edge';
      return;
    }
    const P = Lp.clone().addScaledVector(d, t).sub(O);
    Q.push([P.dot(R), P.dot(U)]);
  }
  const r = rectInQuad(Q, q.Wc / q.Hc);
  if (!r) {
    info.state = 'edge';
    return;
  }
  const [x0, y0, w] = r,
    h = (w * q.Hc) / q.Wc;
  const K = KS_CORNERS.map(([sx, sy]) => {
    const P = O.clone()
        .addScaledVector(R, x0 + (sx * w) / 2)
        .addScaledVector(U, y0 + (sy * h) / 2),
      d = P.sub(Lp),
      z = d.dot(fv);
    return [d.dot(rv) / z - q.cx, d.dot(uv) / z - q.cy];
  });
  const H = homog(
    K,
    KS_CORNERS.map(([sx, sy]) => [sx * hw, sy * hh]),
  );
  if (!H) {
    info.state = 'edge';
    return;
  }
  let ka = 0;
  for (let i = 0; i < 4; i++) {
    const a = K[i],
      b = K[(i + 1) % 4];
    ka += a[0] * b[1] - b[0] * a[1];
  }
  info.use = Math.abs(ka) / 2 / (q.Wc * q.Hc);
  info.state = info.capped ? 'capped' : 'ok';
  q.K = K;
  q.H = H;
}
/* a point on the edge of the picture: corner i to corner j, fraction t (chip units relative to the content centre) */
export function picEdge(q, i, j, t) {
  if (q.K) {
    const a = q.K[i],
      b = q.K[j];
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  }
  const a = KS_CORNERS[i],
    b = KS_CORNERS[j];
  return [((a[0] + (b[0] - a[0]) * t) * q.Wc) / 2, ((a[1] + (b[1] - a[1]) * t) * q.Hc) / 2];
}
export function ksSpecText(sp) {
  if (!sp) return 'not on file for this model';
  const tp = sp.tp ? ' (third-party source)' : '';
  if (sp.m === 'none')
    return (
      (/^Needs an option/.test(sp.t || '')
        ? 'no on-board keystone (needs an option or external processor)'
        : 'no keystone correction') + tp
    );
  const d = (v) => (v == null ? 'limit not published' : `±${v}°`),
    c = (sp.c ? ' · corner adjustment' : '') + (sp.a ? ' · auto vertical' : '') + tp;
  if (sp.m === '1D') return `1D: vertical ${d(sp.v)}${c}`;
  if (sp.m === '2D') return `2D: vertical ${d(sp.v)}, horizontal ${d(sp.h)}${c}`;
  return `built-in warp / geometry correction${sp.v != null || sp.h != null ? `: vertical ${d(sp.v)}, horizontal ${d(sp.h)}` : ', no published angle limit'}${c}`;
}
