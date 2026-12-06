// Aiming and raising a projector from handles in the 3D view. aimAngles turns a world direction into the yaw and pitch
// that put the picture centre on it (matching the scene's projBasis: Euler 'YXZ', centre ray f + cx·r + cy·u, degrees).
// heightOnVertical finds the height on a vertical line nearest a pointer ray. Plain numbers in and out.

const D2R = Math.PI / 180;
const r2 = (x) => Math.round(x * 100) / 100 + 0;

/* d: world direction from the lens to the target (any length). cx, cy: picture-centre offsets. pitch: the current
   pitch, to choose between the two solutions. reached is false when no pitch within ±90° lands on d */
export function aimAngles(d, { cx, cy, roll, pitch }) {
  const rr = roll * D2R,
    c0 = { x: cx * Math.cos(rr) - cy * Math.sin(rr), y: cx * Math.sin(rr) + cy * Math.cos(rr), z: -1 };
  const len = Math.hypot(d.x, d.y, d.z) || 1,
    n = Math.hypot(c0.x, c0.y, c0.z);
  /* A cos P + B sin P = k */
  const A = c0.y,
    B = -c0.z,
    k = (n * d.y) / len,
    R = Math.hypot(A, B);
  let P = null;
  if (Math.abs(k) <= R) {
    const base = Math.atan2(B, A) / D2R,
      off = Math.acos(k / R) / D2R;
    const wrap = (a) => ((((a + 180) % 360) + 360) % 360) - 180;
    const cands = [wrap(base + off), wrap(base - off)].filter((a) => a >= -90 - 1e-9 && a <= 90 + 1e-9);
    if (cands.length) P = cands.reduce((a, b) => (Math.abs(b - pitch) < Math.abs(a - pitch) ? b : a));
  }
  const reached = P != null;
  if (!reached) P = k < 0 ? -90 : 90;
  const p = P * D2R,
    vz = c0.y * Math.sin(p) + c0.z * Math.cos(p),
    vx = c0.x;
  let yaw = Math.atan2(d.x, d.z) / D2R - Math.atan2(vx, vz) / D2R;
  yaw = ((((yaw + 180) % 360) + 360) % 360) - 180;
  if (yaw === -180) yaw = 180;
  return { yaw: r2(yaw), pitch: r2(P), reached };
}

/* y of the point on the vertical line through (px, pz) nearest the ray o + t·dir (t ≥ 0); null when the ray is within
   1° of vertical or the nearest point is behind its origin */
export function heightOnVertical(o, dir, px, pz) {
  const len = Math.hypot(dir.x, dir.y, dir.z);
  if (!len) return null;
  const hx = Math.hypot(dir.x, dir.z) / len;
  if (hx < Math.sin(D2R)) return null;
  /* nearest in the horizontal plane: t minimising the horizontal distance to the line's foot point */
  const t = ((px - o.x) * dir.x + (pz - o.z) * dir.z) / (dir.x * dir.x + dir.z * dir.z);
  if (t < 0) return null;
  return o.y + t * dir.y;
}
