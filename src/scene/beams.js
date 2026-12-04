// Projector beams and the traced edges of each projector's picture.
import { picEdge } from '../core/keystone.js';
import { PJ, stats } from './compute.js';
import { BVH, bvhRay } from './model.js';
import { disposeGroup } from './surfaces.js';
import { G } from './three.js';
import { S, draft, surfaces } from '../state/live.js';
/* ---------- beams ---------- */
export function buildBeams() {
  disposeGroup(G.beams);
  if (!S.beams) return;
  const meshes = rayBegin();
  for (const q of PJ) {
    if (!q.on) continue;
    const col = new THREE.Color(q.p.color);
    const cs = [0, 1, 2, 3].map((i) => {
      const [X, Y] = picEdge(q, i, i, 0);
      const d = q.f
        .clone()
        .add(q.r.clone().multiplyScalar(q.cx + X))
        .add(q.u.clone().multiplyScalar(q.cy + Y))
        .normalize();
      const h = castRay(q.L, d, meshes);
      return h ? h.point : q.L.clone().add(d.multiplyScalar(30));
    });
    const pts = [];
    cs.forEach((c, i) => {
      pts.push(q.L, c, c, cs[(i + 1) % 4]);
    });
    const lg = new THREE.BufferGeometry().setFromPoints(pts);
    G.beams.add(
      new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: 0.85 })),
    );
    const tri = [];
    cs.forEach((c, i) => {
      tri.push(q.L, c, cs[(i + 1) % 4]);
    });
    const tg = new THREE.BufferGeometry().setFromPoints(tri);
    G.beams.add(
      new THREE.Mesh(
        tg,
        new THREE.MeshBasicMaterial({
          color: col,
          transparent: true,
          opacity: 0.07,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      ),
    );
  }
  rayEnd(meshes);
}
export const _rc = new THREE.Raycaster();
export function rayBegin() {
  const ms = surfaces.filter((s) => !s.isModel).map((s) => s.mesh);
  ms.forEach((m) => (m.material.side = THREE.DoubleSide));
  return ms;
}
export function rayEnd(ms) {
  ms.forEach((m) => {
    m.material.side = m.userData.surfKey.startsWith('scr:') ? THREE.DoubleSide : THREE.FrontSide;
  });
}
export function castRay(o, d, ms) {
  _rc.set(o, d);
  _rc.far = Infinity;
  const h = ms.length ? _rc.intersectObjects(ms, false)[0] : null;
  let best = h
    ? {
        point: h.point,
        distance: h.distance,
        n: h.face.normal.clone().transformDirection(h.object.matrixWorld),
        key: h.object.userData.surfKey,
      }
    : null;
  if (BVH && S.mode === 'model') {
    const b = bvhRay(o, d, best ? best.distance : 1e9);
    if (b) best = b;
  }
  return best;
}
/* ---------- image edges: trace each side of every projector's picture onto whatever it lands on ---------- */
export function buildOutlines() {
  disposeGroup(G.outl);
  if (S.view !== 'edges') return;
  const meshes = rayBegin();
  const N = draft ? 60 : 180;
  for (const q of PJ) {
    if (!q.on) continue;
    const hits = [];
    for (let e = 0; e < 4; e++) {
      for (let i = 0; i <= N; i++) {
        const [X, Y] = picEdge(q, e, (e + 1) % 4, i / N);
        const d = q.f
          .clone()
          .addScaledVector(q.r, q.cx + X)
          .addScaledVector(q.u, q.cy + Y)
          .normalize();
        const h = castRay(q.L, d, meshes);
        if (!h) {
          hits.push(null);
          continue;
        }
        const n = h.n.clone();
        if (n.dot(d) > 0) n.negate();
        hits.push({ p: h.point, n, o: h.key, dist: h.distance });
      }
      hits.push(null);
    }
    const pos = [];
    const w0 = Math.max(0.025, 0.0035 * ((stats.proj[q.p.id] || {}).dist || 8));
    for (let i = 0; i < hits.length - 1; i++) {
      const a = hits[i],
        b = hits[i + 1];
      if (!a || !b || a.o !== b.o) continue;
      const seg = b.p.clone().sub(a.p);
      const len = seg.length();
      if (len > Math.max(0.6, a.dist * 0.08)) continue;
      const nn = a.n.clone().add(b.n).normalize();
      const side = seg
        .clone()
        .cross(nn)
        .normalize()
        .multiplyScalar(w0 / 2);
      const lift = nn.clone().multiplyScalar(0.015);
      const a1 = a.p.clone().add(lift).add(side),
        a2 = a.p.clone().add(lift).sub(side),
        b1 = b.p.clone().add(lift).add(side),
        b2 = b.p.clone().add(lift).sub(side);
      pos.push(
        a1.x,
        a1.y,
        a1.z,
        a2.x,
        a2.y,
        a2.z,
        b1.x,
        b1.y,
        b1.z,
        b1.x,
        b1.y,
        b1.z,
        a2.x,
        a2.y,
        a2.z,
        b2.x,
        b2.y,
        b2.z,
      );
    }
    if (pos.length) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      G.outl.add(
        new THREE.Mesh(
          g,
          new THREE.MeshBasicMaterial({
            color: new THREE.Color(q.p.color),
            side: THREE.DoubleSide,
            polygonOffset: true,
            polygonOffsetFactor: -2,
            polygonOffsetUnits: -2,
          }),
        ),
      );
    }
  }
  rayEnd(meshes);
}
