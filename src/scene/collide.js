// The live venue's walls for collision: the room or theatre box, or an imported model's own surfaces (through the
// lighting's ray index). Drags sweep against venueHit(); typed positions are never refused, only warned about by
// wallWarning(). Anything with "Can sit past walls" switched on is left alone.
import { boxHit, insideFromProbes } from '../core/collide.js';
import { S } from '../state/live.js';
import { V, baseAt, lensPos, screenMatrix, screenWorld, siteDims, thG } from './geometry.js';
import { BVH, MODELGEO, bvhRay, bvhTrace } from './model.js';

export const PROJ_CLR = 0.3;
/* screens sit flush, 2 cm off the wall so the lighting never sees them in the wall's own plane */
export const SCR_CLR = 0.02;
const HUGE = 1e9;
/* built on first use: geometry.js may still be loading when this module runs (circular imports) */
let HORIZ = null;
const HINT = ` If that's intended (a booth or window), turn on "Can sit past walls".`;
const UV = [0, 0.5, 1];

const hasMesh = () => S.mode === 'model' && !!(BVH && MODELGEO);
/* outdoor has no walls; a model still loading has only placeholder bounds, so nothing collides or warns yet */
const noWalls = () => S.mode === 'outdoor' || (S.mode === 'model' && !MODELGEO);
/* the plan rectangle; height is left free (drags are level, and floors and ceilings get their own warnings) */
function planBox() {
  const { W, L } = siteDims();
  return { x0: 0, x1: W, y0: -HUGE, y1: HUGE, z0: 0, z1: L };
}
function ceilH() {
  if (S.mode === 'theatre') return thG().H;
  if (S.mode === 'indoor') return S.room.H;
  return Infinity;
}
/* segment test against the venue keeping clr away from walls, or null where nothing collides (outdoor) */
export function venueHit(clr) {
  if (noWalls()) return null;
  const box = boxHit(planBox(), clr);
  if (!hasMesh()) return box;
  return (a, b) => {
    const t0 = box(a, b);
    const dx = b.x - a.x,
      dy = b.y - a.y,
      dz = b.z - a.z,
      len = Math.hypot(dx, dy, dz);
    if (len < 1e-9) return t0;
    const ahead = clr / len;
    /* drags are level: only walls stop them, so a floor, step top, threshold or ceiling face the sweep grazes is
       stepped past (a screen standing on the floor slides along it) */
    let from = 1e-6,
      h = null;
    for (let i = 0; i < 8; i++) {
      h = bvhTrace(a.x, a.y, a.z, dx, dy, dz, from, 1 + ahead, false);
      if (!h || !flat(h.tri)) break;
      from = h.t + 1e-6;
      h = null;
    }
    const t1 = h ? Math.max(0, h.t - ahead) : null;
    return t0 == null ? t1 : t1 == null ? t0 : Math.min(t0, t1);
  };
}
/* a near-horizontal triangle (floor, ceiling, step top): its normal is within ~45° of vertical */
function flat(tri) {
  const T = BVH.tris,
    i = tri * 9;
  const ux = T[i + 3] - T[i],
    uy = T[i + 4] - T[i + 1],
    uz = T[i + 5] - T[i + 2],
    vx = T[i + 6] - T[i],
    vy = T[i + 7] - T[i + 1],
    vz = T[i + 8] - T[i + 2];
  const nx = uy * vz - uz * vy,
    ny = uz * vx - ux * vz,
    nz = ux * vy - uy * vx;
  return Math.abs(ny) > 0.7 * Math.hypot(nx, ny, nz);
}
/* four horizontal rays: does the spot sit inside a solid, or behind a wall's back face */
function probes(o) {
  HORIZ = HORIZ || [V(1, 0, 0), V(-1, 0, 0), V(0, 0, 1), V(0, 0, -1)];
  return HORIZ.map((d) => {
    const h = bvhRay(o, d, 50);
    return h ? { hit: true, back: h.n.dot(d) > 0, t: h.distance } : { hit: false, back: false, t: Infinity };
  });
}
const insideMesh = (o) => hasMesh() && insideFromProbes(probes(o));
const outside = (P, tol = 0.005) => {
  const B = planBox();
  return P.x < B.x0 - tol || P.x > B.x1 + tol || P.z < B.z0 - tol || P.z > B.z1 + tol;
};
function screenPts(s) {
  const M = screenMatrix(s),
    out = [];
  for (const u of UV) for (const w of UV) out.push(screenWorld(s, u, w, M).p);
  return out;
}
/* sample points of a dragged object as offsets from its (x, y, z) reference: the lens for a projector, the screen's
   nine points for a screen */
export function dragPoints(obj, kind) {
  if (kind === 'proj') return { y: lensPos(obj).y, pts: [{ x: 0, y: 0, z: 0 }] };
  const P = screenPts(obj),
    y = P[4].y;
  return { y, pts: P.map((p) => ({ x: p.x - obj.x, y: p.y - y, z: p.z - obj.z })) };
}
/* an old plan with this already inside a wall: let the drag move it out freely */
export function startsInside(obj, kind) {
  if (!hasMesh()) return false;
  return insideMesh(kind === 'proj' ? lensPos(obj) : screenPts(obj)[4]);
}
/* the warning for a typed (or loaded) spot in a wall, outside the room or past the floor or ceiling; null when fine */
export function wallWarning(obj, kind) {
  if (obj.pastWalls || noWalls()) return null;
  const n = obj.name;
  if (kind === 'proj') {
    const L = lensPos(obj);
    if (outside(L)) return `${n} is outside the room.` + HINT;
    if (L.y < baseAt(L.x, L.z, obj.lvl) - 1e-3) return `${n}'s lens is below the floor.` + HINT;
    if (L.y > ceilH() + 1e-3) return `${n}'s lens is above the ceiling.` + HINT;
    if (insideMesh(L)) return `${n} is inside a wall or behind one.` + HINT;
    return null;
  }
  const P = screenPts(obj);
  if (P.some((p) => outside(p))) return `${n} is outside the room.` + HINT;
  if (insideMesh(P[4])) return `${n} is inside a wall or behind one.` + HINT;
  return null;
}
/* lock-to-screen: may a projector's lens stand at L and still see the screen centre c */
export function projClear(L, c) {
  if (!hasMesh()) return true;
  const o = V(L.x, L.y, L.z);
  if (probes(o).some((p) => p.t < PROJ_CLR)) return false;
  const d = V(c.x - L.x, c.y - L.y, c.z - L.z),
    len = d.length();
  if (len < 0.1) return true;
  return !bvhTrace(L.x, L.y, L.z, d.x, d.y, d.z, 1e-6, 1 - 0.05 / len, true);
}
