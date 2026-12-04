// What blocks light between a lens and a surface: people and their instruments as capsules, screens and risers as
// quads. Pure geometry on plain numbers; the shadows it finds feed brightness figures that are planning estimates.
import { clamp, D2R } from './units.js';

/* every person (and their instrument) becomes a list of capsules in world space; result[i] = {i, parts, box} */
export function buildCapsules(people, { PT, personH, personBase }) {
  return people.map((h, i) => {
    const t = PT[h.type] || PT.standing;
    const H = personH(h),
      r = t.r,
      g = personBase(h);
    const yw = (h.yaw || 0) * D2R,
      c = Math.cos(yw),
      s = Math.sin(yw);
    const W = (lx, ly, lz) => [h.x + lx * c + lz * s, g + ly, h.z - lx * s + lz * c];
    const parts = [[[h.x, g + r, h.z], [h.x, g + Math.max(H - r, r + 0.01), h.z], r]];
    (t.props || []).forEach((p) => parts.push([W(p[0], p[1], p[2]), W(p[3], p[4], p[5]), p[6]]));
    let mnx = 1e9,
      mny = 1e9,
      mnz = 1e9,
      mxx = -1e9,
      mxy = -1e9,
      mxz = -1e9;
    const P = parts.map(([a, b, rr]) => {
      mnx = Math.min(mnx, a[0] - rr, b[0] - rr);
      mxx = Math.max(mxx, a[0] + rr, b[0] + rr);
      mny = Math.min(mny, a[1] - rr, b[1] - rr);
      mxy = Math.max(mxy, a[1] + rr, b[1] + rr);
      mnz = Math.min(mnz, a[2] - rr, b[2] - rr);
      mxz = Math.max(mxz, a[2] + rr, b[2] + rr);
      const ex = b[0] - a[0],
        ey = b[1] - a[1],
        ez = b[2] - a[2];
      const e = Math.max(ex * ex + ey * ey + ez * ez, 1e-6);
      return { ax: a[0], ay: a[1], az: a[2], ex, ey, ez, e, r2: rr * rr };
    });
    return { i, parts: P, box: [mnx, mny, mnz, mxx, mxy, mxz] };
  });
}
export function blockedByQuads(quads, Lx, Ly, Lz, dx, dy, dz, owner) {
  for (let i = 0; i < quads.length; i++) {
    const q = quads[i];
    if (q.owner === owner) continue;
    const den = q.nx * dx + q.ny * dy + q.nz * dz;
    if (den > -1e-12 && den < 1e-12) continue;
    const t = (q.nx * (q.ox - Lx) + q.ny * (q.oy - Ly) + q.nz * (q.oz - Lz)) / den;
    if (t <= 1e-4 || t >= 0.999) continue;
    const wx = Lx + t * dx - q.ox,
      wy = Ly + t * dy - q.oy,
      wz = Lz + t * dz - q.oz;
    const u = (wx * q.ax + wy * q.ay + wz * q.az) / q.aa;
    if (u < 0 || u > 1) continue;
    const v = (wx * q.bx + wy * q.by + wz * q.bz) / q.bb;
    if (v < 0 || v > 1) continue;
    return true;
  }
  return false;
}
export function segSeg(Lx, Ly, Lz, dx, dy, dz, c) {
  const rx = Lx - c.ax,
    ry = Ly - c.ay,
    rz = Lz - c.az;
  const a = dx * dx + dy * dy + dz * dz,
    e = c.e,
    f = c.ex * rx + c.ey * ry + c.ez * rz,
    cc = dx * rx + dy * ry + dz * rz,
    b = dx * c.ex + dy * c.ey + dz * c.ez;
  const den = a * e - b * b;
  let s = den > 1e-12 ? clamp((b * f - cc * e) / den, 0, 1) : 0;
  let t = (b * s + f) / e;
  if (t < 0) {
    t = 0;
    s = clamp(-cc / a, 0, 1);
  } else if (t > 1) {
    t = 1;
    s = clamp((b - cc) / a, 0, 1);
  }
  if (s > 0.995) return false; // touching the receiving point itself is not a shadow
  const px = Lx + dx * s - (c.ax + c.ex * t),
    py = Ly + dy * s - (c.ay + c.ey * t),
    pz = Lz + dz * s - (c.az + c.ez * t);
  return px * px + py * py + pz * pz < c.r2;
}
export function segBox(Lx, Ly, Lz, dx, dy, dz, b) {
  let t0 = 0,
    t1 = 1;
  const o = [Lx, Ly, Lz],
    d = [dx, dy, dz];
  for (let k = 0; k < 3; k++) {
    if (Math.abs(d[k]) < 1e-12) {
      if (o[k] < b[k] || o[k] > b[k + 3]) return false;
    } else {
      let ta = (b[k] - o[k]) / d[k],
        tb = (b[k + 3] - o[k]) / d[k];
      if (ta > tb) {
        const x = ta;
        ta = tb;
        tb = x;
      }
      t0 = Math.max(t0, ta);
      t1 = Math.min(t1, tb);
      if (t0 > t1) return false;
    }
  }
  return true;
}
export function segCap(Lx, Ly, Lz, dx, dy, dz, c) {
  if (!segBox(Lx, Ly, Lz, dx, dy, dz, c.box)) return false;
  for (const p of c.parts) if (segSeg(Lx, Ly, Lz, dx, dy, dz, p)) return true;
  return false;
}
