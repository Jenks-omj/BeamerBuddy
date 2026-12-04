// 3D objects for projectors, people and risers.
import { D2R, PI } from '../core/units.js';
import { V, arcOf, arcVOf, groundY, lensPos, personBase, riserMatrix, screenMatrix, screenWorld } from './geometry.js';
import { disposeGroup } from './surfaces.js';
import { G, TC } from './three.js';
import { PT } from '../state/plan.js';
import { S, pickables, setPickables } from '../state/live.js';
import { projBody } from '../ui/dimensions.js';
import { buildGuides } from '../ui/guides.js';
/* ---------- objects (projectors, people) ---------- */
export function buildObjects() {
  disposeGroup(G.objs);
  setPickables(pickables.filter((m) => m.userData.surfKey));
  buildGuides();
  for (const p of S.projectors) {
    const g = new THREE.Group();
    const [bw, bh, bd] = projBody(p);
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(bw, bh, bd),
      new THREE.MeshLambertMaterial({ color: new THREE.Color(p.color), transparent: !p.on, opacity: p.on ? 1 : 0.35 }),
    );
    body.position.set(0, 0, bd / 2);
    g.add(body);
    const lensM = new THREE.Mesh(
      new THREE.CylinderGeometry(bh * 0.33, bh * 0.38, 0.12, 20),
      new THREE.MeshLambertMaterial({ color: 0x222222 }),
    );
    lensM.rotation.x = PI / 2;
    lensM.position.set(0, 0, -0.05);
    g.add(lensM);
    const L = lensPos(p);
    g.position.copy(L);
    g.rotation.set(p.pitch * D2R, p.yaw * D2R, p.roll * D2R, 'YXZ');
    body.userData.pick = { kind: 'proj', id: p.id };
    pickables.push(body);
    // stand / drop line to ground
    const gy = groundY(p.x, p.z);
    const lg = new THREE.BufferGeometry().setFromPoints([V(p.x, gy, p.z), V(p.x, L.y, p.z)]);
    G.objs.add(
      new THREE.Line(
        lg,
        new THREE.LineDashedMaterial({ color: TC['--edge'], dashSize: 0.15, gapSize: 0.1 }),
      ).computeLineDistances(),
    );
    G.objs.add(g);
    if (S.sel && S.sel.id === p.id) {
      g.updateMatrixWorld(true);
      G.objs.add(new THREE.BoxHelper(body, TC['--accent']));
    }
  }
  const ss = S.sel && S.sel.kind === 'scr' && S.screens.find((s) => s.id === S.sel.id);
  if (ss) {
    const M = screenMatrix(ss);
    const pts = [];
    const K = arcOf(ss) ? 64 : 1,
      J = arcVOf(ss) ? 64 : 1;
    for (let k = 0; k <= K; k++) pts.push(screenWorld(ss, k / K, 0, M).p);
    for (let j = 1; j <= J; j++) pts.push(screenWorld(ss, 1, j / J, M).p);
    for (let k = K - 1; k >= 0; k--) pts.push(screenWorld(ss, k / K, 1, M).p);
    for (let j = J - 1; j >= 0; j--) pts.push(screenWorld(ss, 0, j / J, M).p);
    const n = screenWorld(ss, 0.5, 0.5, M).n.multiplyScalar(0.03);
    pts.forEach((p) => p.add(n));
    G.objs.add(
      new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(pts),
        new THREE.LineBasicMaterial({ color: TC['--accent'] }),
      ),
    );
  }
  const sr = S.sel && S.sel.kind === 'rsr' && (S.risers || []).find((r) => r.id === S.sel.id);
  if (sr) {
    const bx = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(sr.w + 0.02, sr.h + 0.02, sr.d + 0.02)),
      new THREE.LineBasicMaterial({ color: TC['--accent'] }),
    );
    bx.applyMatrix4(new THREE.Matrix4().makeTranslation(0, sr.h / 2, 0));
    bx.applyMatrix4(riserMatrix(sr));
    G.objs.add(bx);
  }
  for (const h of S.people) {
    const t = PT[h.type] || PT.standing;
    const H = personH(h);
    const r = t.r;
    const g = new THREE.Group();
    const selP = S.sel && S.sel.id === h.id;
    const mat = new THREE.MeshLambertMaterial({ color: selP ? TC['--accent'] : TC['--person'] });
    const pmat = new THREE.MeshLambertMaterial({ color: TC['--prop'] });
    const smat = new THREE.MeshLambertMaterial({ color: TC['--edge'] });
    const headR = Math.min(0.11, H * 0.08);
    /* shoulders wider than chest, and a nose, so you can see which way someone faces (display only: shadow checks use round capsules) */
    const body = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.75, r * 0.9, H - headR * 2.2, 14), mat);
    body.position.y = (H - headR * 2.2) / 2;
    body.scale.z = 0.7;
    g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(headR, 14, 10), mat);
    head.position.y = H - headR;
    g.add(head);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(headR * 0.5, headR * 1.3, 8), smat);
    nose.rotation.x = PI / 2;
    nose.position.set(0, H - headR * 1.05, headR * 1.35);
    g.add(nose);
    if (t.seat === 'chair') {
      const c = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 0.45), smat);
      c.position.set(0, 0.225, -0.12);
      g.add(c);
    }
    if (t.seat === 'stool') {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.5, 14), smat);
      c.position.set(0, 0.25, -0.1);
      g.add(c);
    }
    if (t.seat === 'wheel') {
      const w = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.03, 8, 24), smat);
      w.rotation.y = PI / 2;
      w.position.set(r * 0.9, 0.3, 0);
      g.add(w);
      const w2 = w.clone();
      w2.position.x = -r * 0.9;
      g.add(w2);
    }
    if (h.type === 'arms') {
      const a = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.7, 8), mat);
      a.position.set(0.18, H - 0.35, 0);
      g.add(a);
      const a2 = a.clone();
      a2.position.x = -0.18;
      g.add(a2);
    }
    (t.props || []).forEach((pr) => {
      const a = V(pr[0], pr[1], pr[2]),
        b = V(pr[3], pr[4], pr[5]);
      const len = Math.max(0.01, a.distanceTo(b));
      const thin = pr[6] < 0.06 && Math.abs(pr[1] - pr[4]) < 0.01;
      const m = thin
        ? new THREE.Mesh(new THREE.CylinderGeometry(len / 2, len / 2, 0.015, 24), pmat)
        : new THREE.Mesh(new THREE.CylinderGeometry(pr[6], pr[6], len, 16), pr[6] < 0.05 ? smat : pmat);
      m.position.copy(a.clone().add(b).multiplyScalar(0.5));
      if (!thin) m.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize());
      g.add(m);
    });
    g.position.set(h.x, personBase(h), h.z);
    g.rotation.y = (h.yaw || 0) * D2R;
    g.traverse((o) => {
      if (o.isMesh) {
        o.userData.pick = { kind: 'ppl', id: h.id };
        pickables.push(o);
      }
    });
    G.objs.add(g);
  }
}
export function personH(h) {
  const t = PT[h.type] || PT.standing;
  return h.hh ? h.hh : t.h;
}
