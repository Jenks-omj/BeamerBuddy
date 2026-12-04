// Venue geometry helpers: slopes, the theatre's dimensions, screen and riser frames, curved-screen maths. Uses three.js vectors.
import { D2R, PI, clamp } from '../core/units.js';
import { MODELGEO, modelGround } from './model.js';
import { S } from '../state/live.js';
/* ============================== GEOMETRY HELPERS ============================== */
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export function slope() {
  return S.mode === 'outdoor' && S.site.run > 0 ? S.site.rise / S.site.run : 0;
}
export function thG() {
  const t = S.th;
  const W = Math.max(t.houseW, t.stageW);
  const pw = Math.min(t.proW, t.houseW - 0.4, t.stageW - 0.4);
  const aw = clamp(t.apronW, pw, t.houseW);
  const zP = t.stageD,
    zA = t.stageD + t.apron,
    L = zA + t.houseL;
  return {
    t,
    W,
    cx: W / 2,
    pw,
    aw,
    zP,
    zA,
    L,
    rake: t.run > 0 ? t.rise / t.run : 0,
    zB: L - t.balD,
    H: Math.max(t.houseH, t.flyH),
  };
}
export function siteDims() {
  if (S.mode === 'model') {
    return MODELGEO ? { W: Math.max(1, MODELGEO.size[0]), L: Math.max(1, MODELGEO.size[2]) } : { W: 10, L: 10 };
  }
  if (S.mode === 'theatre') {
    const g = thG();
    return { W: g.W, L: g.L };
  }
  return S.mode === 'outdoor' ? { W: S.site.W, L: S.site.L } : { W: S.room.W, L: S.room.L };
}
export function groundY(x, z) {
  if (S.mode === 'model') return modelGround(x, z);
  if (S.mode === 'theatre') {
    const g = thG(),
      t = g.t;
    if (z <= g.zA) {
      const hw = z <= g.zP ? t.stageW / 2 : g.aw / 2;
      if (Math.abs(x - g.cx) <= hw) return t.stageH;
    }
    return Math.max(0, z - g.zA) * g.rake;
  }
  if (S.mode !== 'outdoor') return 0;
  const s = slope(),
    d = S.site.dir * D2R,
    { W, L } = siteDims();
  return s * ((x - W / 2) * Math.sin(d) + (z - L / 2) * Math.cos(d));
}
export function onBalcony(x, z, lvl) {
  if (S.mode !== 'theatre' || lvl !== 'balcony' || !S.th.bal) return false;
  const g = thG();
  return z >= g.zB - 1e-6 && Math.abs(x - g.cx) <= S.th.houseW / 2;
}
export function baseAt(x, z, lvl) {
  return onBalcony(x, z, lvl) ? S.th.balH : groundY(x, z);
}
export function lensPos(p) {
  return V(p.x, baseAt(p.x, p.z, p.lvl) + p.h, p.z);
}
export function projBasis(p) {
  const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(p.pitch * D2R, p.yaw * D2R, p.roll * D2R, 'YXZ'));
  const e = m.elements;
  return { r: V(e[0], e[1], e[2]), u: V(e[4], e[5], e[6]), f: V(-e[8], -e[9], -e[10]) };
}
export function screenMatrix(s) {
  const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(s.tilt * D2R, s.yaw * D2R, 0, 'YXZ'));
  m.setPosition(s.x, groundY(s.x, s.z) + s.elev, s.z);
  return m;
}
/* curved screens bend left to right ('h'), top to bottom ('v') or both ways ('both', a dish) */
export function bendOf(s) {
  return s.type !== 'curved' ? null : s.bend || 'h';
}
export function arcOf(s) {
  return bendOf(s) && bendOf(s) !== 'v' ? Math.min(s.w / Math.max(s.R, 0.1), 2 * PI) : 0;
}
export function arcVOf(s) {
  const b = bendOf(s);
  return b === 'v' || b === 'both' ? Math.min(s.h / Math.max(s.R, 0.1), PI) : 0;
}
export function screenLocal(s, u, v) {
  if (s.type !== 'curved') return { p: [(u - 0.5) * s.w, v * s.h, 0], n: [0, 0, 1] };
  /* th: angle across, ph: angle up; centre of curvature at z = +R (concave) or −R (convex); bottom edge stays at y = 0 */
  const R = Math.max(s.R, 0.1),
    A = arcOf(s),
    B = arcVOf(s),
    cv = s.convex ? -1 : 1,
    th = (u - 0.5) * A,
    ph = (v - 0.5) * B;
  const st = Math.sin(th),
    ct = Math.cos(th),
    sp = Math.sin(ph),
    cp = Math.cos(ph);
  return {
    p: [A ? R * st * cp : (u - 0.5) * s.w, B ? R * (sp + Math.sin(B / 2)) : v * s.h, cv * (R - R * ct * cp)],
    n: [-cv * st * cp, -cv * sp, ct * cp],
  };
}
export function screenWorld(s, u, v, M) {
  M = M || screenMatrix(s);
  const l = screenLocal(s, u, v);
  const p = V(...l.p).applyMatrix4(M);
  const n = V(...l.n).transformDirection(M);
  return { p, n };
}
export function chordOf(s) {
  const A = arcOf(s),
    R = s.R;
  if (!A) return s.w;
  return A >= PI ? 2 * R : 2 * R * Math.sin(A / 2);
}
export function chordHOf(s) {
  const B = arcVOf(s);
  return B ? 2 * s.R * Math.sin(B / 2) : s.h;
}
export function segsOf(a) {
  return a ? Math.max(8, Math.ceil(a / (4 * D2R))) : 1;
}
export function riserMatrix(r) {
  const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0, r.yaw * D2R, 0));
  m.setPosition(r.x, groundY(r.x, r.z), r.z);
  return m;
}
export function riserTopAt(x, z) {
  let best = -Infinity;
  for (const r of S.risers || []) {
    const dx = x - r.x,
      dz = z - r.z,
      c = Math.cos(r.yaw * D2R),
      s = Math.sin(r.yaw * D2R);
    const lx = dx * c - dz * s,
      lz = dx * s + dz * c;
    if (Math.abs(lx) <= r.w / 2 && Math.abs(lz) <= r.d / 2) best = Math.max(best, groundY(r.x, r.z) + r.h);
  }
  return best;
}
export function personBase(h) {
  return Math.max(baseAt(h.x, h.z, h.lvl), onBalcony(h.x, h.z, h.lvl) ? -Infinity : riserTopAt(h.x, h.z));
}
/* riser faces: local box x∈[-w/2,w/2], y∈[0,h], z∈[-d/2,d/2]; outward normals */
export function riserFaces(r) {
  const w = r.w,
    d = r.d,
    h = r.h;
  return [
    ['top', 'top', w, d, (u, v) => [-w / 2 + u * w, h, -d / 2 + v * d], [0, 1, 0]],
    ['front', 'front', w, h, (u, v) => [-w / 2 + u * w, v * h, d / 2], [0, 0, 1]],
    ['back', 'back', w, h, (u, v) => [w / 2 - u * w, v * h, -d / 2], [0, 0, -1]],
    ['left', 'left side', d, h, (u, v) => [-w / 2, v * h, -d / 2 + u * d], [-1, 0, 0]],
    ['right', 'right side', d, h, (u, v) => [w / 2, v * h, d / 2 - u * d], [1, 0, 0]],
  ];
}
export function aspectVal(a) {
  if (!a || a === 'custom') return null;
  const [x, y] = a.split(':').map(Number);
  return x / (y || 1);
}
