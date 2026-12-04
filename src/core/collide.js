// Collision with walls: a dragged projector or screen goes as far toward the pointer as its sample points allow, then
// slides along the wall. Works on any segment test firstHit(a, b) → fraction t ∈ [0, 1] of first contact, or null, so
// the venue (a room box or an imported model) is plugged in from outside. Plain numbers in and out.

const add = (p, o) => ({ x: p.x + o.x, y: p.y + o.y, z: p.z + o.z });
const lerp = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t });
const ZERO = [{ x: 0, y: 0, z: 0 }];

/* a room box kept clr away from every face. A start already outside (an old plan in a wall) is let move freely; one
   within 1 mm of a face (rounding) still counts as inside */
export function boxHit(box, clr) {
  const lo = { x: box.x0 + clr, y: box.y0 + clr, z: box.z0 + clr },
    hi = { x: box.x1 - clr, y: box.y1 - clr, z: box.z1 - clr };
  return (a, b) => {
    for (const k of ['x', 'y', 'z']) if (a[k] < lo[k] - 1e-3 || a[k] > hi[k] + 1e-3) return null;
    let t = null;
    for (const k of ['x', 'y', 'z']) {
      const d = b[k] - a[k];
      let s = null;
      /* only a move outward on this axis can leave through its face: no movement (a slide) never does */
      if (d > 0 && b[k] > hi[k]) s = (hi[k] - a[k]) / d;
      else if (d < 0 && b[k] < lo[k]) s = (lo[k] - a[k]) / d;
      if (s != null && (t == null || s < t)) t = Math.max(0, s);
    }
    return t;
  };
}

/* first contact over all the object's sample points (offsets from its reference point) */
function hitAll(a, b, firstHit, pts) {
  let t = null;
  for (const o of pts) {
    const s = firstHit(add(a, o), add(b, o));
    if (s != null && (t == null || s < t)) t = s;
  }
  return t;
}
function upTo(a, b, firstHit, pts) {
  const t = hitAll(a, b, firstHit, pts);
  return t == null ? { p: b, blocked: false } : { p: lerp(a, b, Math.max(0, t - 1e-3)), blocked: true };
}
/* move from → to as far as the walls allow; when stopped, slide along the wall on whichever axis gets farther */
export function sweep(from, to, firstHit, pts = ZERO) {
  const r = upTo(from, to, firstHit, pts);
  if (!r.blocked) return { x: to.x, z: to.z, blocked: false };
  const s = r.p;
  const ax = upTo(s, { x: to.x, y: s.y, z: s.z }, firstHit, pts).p,
    az = upTo(s, { x: s.x, y: s.y, z: to.z }, firstHit, pts).p;
  const best = Math.abs(ax.x - s.x) >= Math.abs(az.z - s.z) ? ax : az;
  return { x: best.x, z: best.z, blocked: true };
}

/* four horizontal rays from a spot, in the order +x, −x, +z, −z: inside a solid (or behind a wall) when 3+ hit and 3+
   of those hit a face's back, and one opposite pair of back faces is a wall's thickness apart. That last check keeps a
   model with flipped faces (every room wall seen from behind, metres away) from reading as inside everywhere */
export const WALL_MAX = 1.5;
export function insideFromProbes(probes) {
  const hits = probes.filter((p) => p.hit);
  if (hits.length < 3 || hits.filter((p) => p.back).length < 3) return false;
  const thin = (i, j) => {
    const a = probes[i],
      b = probes[j];
    return a.back && b.back && (a.t ?? 0) + (b.t ?? 0) <= WALL_MAX;
  };
  return thin(0, 1) || thin(2, 3);
}
