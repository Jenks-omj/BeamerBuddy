// Sampled surface grids built from the scene: every point where brightness is worked out.
import { D2R, clamp } from '../core/units.js';
import {
  V,
  arcOf,
  arcVOf,
  groundY,
  riserFaces,
  riserMatrix,
  screenMatrix,
  screenWorld,
  siteDims,
  slope,
} from './geometry.js';
import { G, TC } from './three.js';
import { buildModelSurfaces } from './model.js';
import { buildOccluders, buildTheatre } from './venue.js';
import { S, pickables, setPickables, setSurfaces, surfaces } from '../state/live.js';
/* ---------- surfaces (sampled grids) ---------- */
export function disposeGroup(g) {
  g.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    const ms = [].concat(o.material || [], o.userData.mat0 || []);
    ms.forEach((m) => {
      if (!m.userData.shared) m.dispose();
    });
  });
  while (g.children.length) g.remove(g.children[0]);
}
export function makeSurface(key, kind, label, nu, nv, fn, gain, ref, owner, pick) {
  const N = nu * nv,
    P = new Float32Array(N * 3),
    Nn = new Float32Array(N * 3);
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const k = j * nu + i;
      const r = fn(i / (nu - 1), j / (nv - 1));
      P[k * 3] = r.p.x;
      P[k * 3 + 1] = r.p.y;
      P[k * 3 + 2] = r.p.z;
      Nn[k * 3] = r.n.x;
      Nn[k * 3 + 1] = r.n.y;
      Nn[k * 3 + 2] = r.n.z;
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
  const col = new Float32Array(N * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const a0 = V(P[0], P[1], P[2]),
    a1 = V(P[3], P[4], P[5]),
    a2 = V(P[nu * 3], P[nu * 3 + 1], P[nu * 3 + 2]);
  const gn = a1.clone().sub(a0).cross(a2.clone().sub(a0));
  const n0 = V(Nn[0], Nn[1], Nn[2]);
  const flip = gn.dot(n0) < 0;
  const idx = [];
  for (let j = 0; j < nv - 1; j++)
    for (let i = 0; i < nu - 1; i++) {
      const a = j * nu + i,
        b = a + 1,
        c = a + nu,
        d = c + 1;
      if (flip) idx.push(a, d, b, a, c, d);
      else idx.push(a, b, d, a, d, c);
    }
  geo.setIndex(idx);
  const mat = new THREE.MeshBasicMaterial({
    vertexColors: true,
    side: kind === 'screen' ? THREE.DoubleSide : THREE.FrontSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.userData.surfKey = key;
  if (pick) {
    mesh.userData.pick = pick;
    pickables.push(mesh);
  }
  G.surf.add(mesh);
  return {
    key,
    kind,
    label,
    owner,
    rear: !!(kind === 'screen' && ref && ref.rear),
    nu,
    nv,
    N,
    P,
    N3: Nn,
    col,
    mesh,
    gain,
    ref,
    E: new Float32Array(N),
    cnt: new Uint8Array(N),
    src: new Int8Array(N),
    sh: new Uint8Array(N),
  };
}
export function buildSurfaces() {
  disposeGroup(G.surf);
  disposeGroup(G.aux);
  setSurfaces([]);
  setPickables(pickables.filter((m) => !m.userData.surfKey));
  const q = S.quality === 'fine' ? 1 : 0.55;
  const step = 0.07 / q;
  for (const s of S.screens) {
    const M = screenMatrix(s);
    const len = arcOf(s) ? arcOf(s) * s.R : s.w,
      ht = arcVOf(s) ? arcVOf(s) * s.R : s.h;
    const nu = clamp(Math.round(len / step), 16, arcOf(s) ? 260 : 180),
      nv = clamp(Math.round(ht / step), 10, arcVOf(s) ? 200 : 140);
    surfaces.push(
      makeSurface(
        'scr:' + s.id,
        'screen',
        s.name,
        nu,
        nv,
        (u, v) => screenWorld(s, u, v, M),
        s.gain,
        s,
        'scr:' + s.id,
        { kind: 'scr', id: s.id },
      ),
    );
  }
  for (const r of S.risers || []) {
    const M = riserMatrix(r);
    const nrot = new THREE.Matrix3().setFromMatrix4(M);
    for (const [fk, fl, a, b, fn, n] of riserFaces(r)) {
      const nn = V(...n)
        .applyMatrix3(nrot)
        .normalize();
      surfaces.push(
        makeSurface(
          'rs:' + r.id + ':' + fk,
          'riser',
          r.name + ' ' + fl,
          clamp(Math.round(a / (step * 1.4)), 3, 48),
          clamp(Math.round(b / (step * 1.4)), 3, 48),
          (u, v) => ({ p: V(...fn(u, v)).applyMatrix4(M), n: nn }),
          r.gain,
          r,
          'rs:' + r.id,
          { kind: 'rsr', id: r.id },
        ),
      );
    }
  }
  const rs = 0.22 / q;
  if (S.mode === 'indoor') {
    const { L, W, H } = S.room;
    const R = S.room;
    const n = (a) => clamp(Math.round(a / rs), 8, 90);
    const mk = (k, lab, a, b, fn, g) => surfaces.push(makeSurface(k, 'room', lab, n(a), n(b), fn, g, null, null, null));
    if (R.floor) mk('floor', 'Floor', W, L, (u, v) => ({ p: V(u * W, 0, v * L), n: V(0, 1, 0) }), R.floorGain);
    if (R.ceil) mk('ceil', 'Ceiling', W, L, (u, v) => ({ p: V(u * W, H, v * L), n: V(0, -1, 0) }), R.ceilGain);
    if (R.walls) {
      mk('wF', 'Front wall', W, H, (u, v) => ({ p: V(u * W, v * H, 0), n: V(0, 0, 1) }), R.wallGain);
      mk('wB', 'Back wall', W, H, (u, v) => ({ p: V(u * W, v * H, L), n: V(0, 0, -1) }), R.wallGain);
      mk('wL', 'Left wall', L, H, (u, v) => ({ p: V(0, v * H, u * L), n: V(1, 0, 0) }), R.wallGain);
      mk('wR', 'Right wall', L, H, (u, v) => ({ p: V(W, v * H, u * L), n: V(-1, 0, 0) }), R.wallGain);
    }
    const box = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(W, H, L)),
      new THREE.LineBasicMaterial({ color: TC['--edge'] }),
    );
    box.position.set(W / 2, H / 2, L / 2);
    box.userData.vedge = true;
    G.aux.add(box);
  } else if (S.mode === 'model') {
    buildModelSurfaces(q);
  } else if (S.mode === 'theatre') {
    buildTheatre(rs);
  } else {
    const { W, L } = S.site;
    const s = slope(),
      d = S.site.dir * D2R;
    const nrm = V(-s * Math.sin(d), 1, -s * Math.cos(d)).normalize();
    const n = (a) => clamp(Math.round(a / (rs * 2.2)), 12, 110);
    surfaces.push(
      makeSurface(
        'ground',
        'room',
        'Ground',
        n(W),
        n(L),
        (u, v) => ({ p: V(u * W, groundY(u * W, v * L), v * L), n: nrm }),
        S.site.gain,
        null,
        null,
        null,
      ),
    );
  }
  // grid lines following ground
  const { W, L } = siteDims();
  const pts = [];
  if (S.mode !== 'theatre' && S.mode !== 'model') {
    const st = S.mode === 'outdoor' ? 5 : 1;
    const lift = 0.004;
    for (let x = 0; x <= W + 1e-6; x += st) pts.push(x, groundY(x, 0) + lift, 0, x, groundY(x, L) + lift, L);
    for (let z = 0; z <= L + 1e-6; z += st) pts.push(0, groundY(0, z) + lift, z, W, groundY(W, z) + lift, z);
    const gg = new THREE.BufferGeometry();
    gg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    G.aux.add(
      new THREE.LineSegments(
        gg,
        new THREE.LineBasicMaterial({ color: TC['--scene-grid'], transparent: true, opacity: 0.7 }),
      ),
    );
  }
  // occluder quads from screens
  buildOccluders();
}
