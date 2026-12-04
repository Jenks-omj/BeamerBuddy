// The built-in venues: theatre shell (stage, fly tower, proscenium, raked house, balcony).
import { clamp } from '../core/units.js';
import { V, arcOf, arcVOf, riserFaces, riserMatrix, screenMatrix, screenWorld, segsOf, thG } from './geometry.js';
import { makeSurface } from './surfaces.js';
import { G, TC } from './three.js';
import { S, quads, setQuads, surfaces } from '../state/live.js';
export let thOcc = [];
/* Theatre shell: stage + fly tower, proscenium wall with opening, apron, raked house, optional balcony. X centred on cx, Z = 0 is the upstage wall. */
export function buildTheatre(rs) {
  const g = thG(),
    t = g.t,
    cx = g.cx,
    hw = t.houseW / 2,
    sw = t.stageW / 2,
    pw = g.pw / 2,
    aw = g.aw / 2,
    Hs = t.stageH;
  thOcc = [];
  const n = (a) => clamp(Math.round(a / rs), 4, 90);
  const rect = (key, lab, kind, o, a, b, nrm, gain, occ) => {
    const la = a.length(),
      lb = b.length();
    if (la < 0.02 || lb < 0.02) return;
    surfaces.push(
      makeSurface(
        'th:' + key,
        kind,
        lab,
        n(la),
        n(lb),
        (u, v) => ({ p: o.clone().addScaledVector(a, u).addScaledVector(b, v), n: nrm }),
        gain,
        null,
        'th:' + key,
        null,
      ),
    );
    if (occ) thOcc.push({ key: 'th:' + key, o, a, b });
  };
  const zP = g.zP,
    zA = g.zA,
    L = g.L,
    fly = Math.max(t.flyH, Hs + t.proH + 0.5),
    hh = Math.max(t.houseH, Hs + t.proH + 0.3);
  rect(
    'stage',
    'Stage floor',
    'stage',
    V(cx - sw, Hs, 0),
    V(t.stageW, 0, 0),
    V(0, 0, zP),
    V(0, 1, 0),
    t.stageGain,
    true,
  );
  if (t.apron > 0) {
    rect('apron', 'Apron', 'stage', V(cx - aw, Hs, zP), V(g.aw, 0, 0), V(0, 0, t.apron), V(0, 1, 0), t.stageGain, true);
    rect(
      'apronF',
      'Apron front',
      'stage',
      V(cx - aw, 0, zA),
      V(g.aw, 0, 0),
      V(0, Hs, 0),
      V(0, 0, 1),
      t.stageGain,
      true,
    );
    rect(
      'pit',
      'House floor by apron',
      'room',
      V(cx - hw, 0, zP),
      V(t.houseW, 0, 0),
      V(0, 0, t.apron),
      V(0, 1, 0),
      t.wallGain,
      false,
    );
  } else
    rect(
      'stageF',
      'Stage front',
      'stage',
      V(cx - pw, 0, zP),
      V(g.pw, 0, 0),
      V(0, Hs, 0),
      V(0, 0, 1),
      t.stageGain,
      true,
    );
  rect(
    'cyc',
    'Upstage wall / cyc',
    'room',
    V(cx - sw, Hs, 0),
    V(t.stageW, 0, 0),
    V(0, fly - Hs, 0),
    V(0, 0, 1),
    t.cycGain,
    false,
  );
  rect(
    'sl',
    'Stage left wall',
    'room',
    V(cx - sw, Hs, 0),
    V(0, 0, zP),
    V(0, fly - Hs, 0),
    V(1, 0, 0),
    t.wallGain,
    false,
  );
  rect(
    'sr',
    'Stage right wall',
    'room',
    V(cx + sw, Hs, zP),
    V(0, 0, -zP),
    V(0, fly - Hs, 0),
    V(-1, 0, 0),
    t.wallGain,
    false,
  );
  rect(
    'flyc',
    'Fly tower ceiling',
    'room',
    V(cx - sw, fly, 0),
    V(t.stageW, 0, 0),
    V(0, 0, zP),
    V(0, -1, 0),
    t.wallGain,
    false,
  );
  rect(
    'proL',
    'Proscenium wall (left)',
    'room',
    V(cx - hw, 0, zP),
    V(hw - pw, 0, 0),
    V(0, hh, 0),
    V(0, 0, 1),
    t.wallGain,
    true,
  );
  rect(
    'proR',
    'Proscenium wall (right)',
    'room',
    V(cx + pw, 0, zP),
    V(hw - pw, 0, 0),
    V(0, hh, 0),
    V(0, 0, 1),
    t.wallGain,
    true,
  );
  rect(
    'proH',
    'Proscenium header',
    'room',
    V(cx - pw, Hs + t.proH, zP),
    V(g.pw, 0, 0),
    V(0, hh - Hs - t.proH, 0),
    V(0, 0, 1),
    t.wallGain,
    true,
  );
  rect(
    'hf',
    'House floor (raked)',
    'room',
    V(cx - hw, 0, zA),
    V(t.houseW, 0, 0),
    V(0, g.rake * t.houseL, t.houseL),
    V(0, 1, -g.rake).normalize(),
    t.wallGain,
    false,
  );
  const top = hh + g.rake * t.houseL * 0;
  rect('hl', 'House left wall', 'room', V(cx - hw, 0, zP), V(0, 0, L - zP), V(0, hh, 0), V(1, 0, 0), t.wallGain, false);
  rect(
    'hr',
    'House right wall',
    'room',
    V(cx + hw, 0, L),
    V(0, 0, zP - L),
    V(0, hh, 0),
    V(-1, 0, 0),
    t.wallGain,
    false,
  );
  rect(
    'hb',
    'House back wall',
    'room',
    V(cx + hw, 0, L),
    V(-t.houseW, 0, 0),
    V(0, hh, 0),
    V(0, 0, -1),
    t.wallGain,
    false,
  );
  rect(
    'hc',
    'House ceiling',
    'room',
    V(cx - hw, hh, zP),
    V(t.houseW, 0, 0),
    V(0, 0, L - zP),
    V(0, -1, 0),
    t.wallGain,
    false,
  );
  if (t.bal) {
    const zB = g.zB,
      bh = t.balH;
    rect(
      'balU',
      'Balcony underside',
      'room',
      V(cx - hw, bh - 0.4, zB),
      V(t.houseW, 0, 0),
      V(0, 0, t.balD),
      V(0, -1, 0),
      t.wallGain,
      true,
    );
    rect(
      'balT',
      'Balcony floor',
      'room',
      V(cx - hw, bh, zB),
      V(t.houseW, 0, 0),
      V(0, 0, t.balD),
      V(0, 1, 0),
      t.wallGain,
      true,
    );
    rect(
      'balF',
      'Balcony front (fascia)',
      'room',
      V(cx + hw, bh - 0.4, zB),
      V(-t.houseW, 0, 0),
      V(0, 1.45, 0),
      V(0, 0, -1),
      t.wallGain,
      true,
    );
  }
  // outlines
  const pts = [];
  const seg = (a, b) => pts.push(a.x, a.y, a.z, b.x, b.y, b.z);
  const po = [
    V(cx - pw, Hs, zP + 0.01),
    V(cx + pw, Hs, zP + 0.01),
    V(cx + pw, Hs + t.proH, zP + 0.01),
    V(cx - pw, Hs + t.proH, zP + 0.01),
  ];
  po.forEach((p, i) => seg(p, po[(i + 1) % 4]));
  seg(V(cx - aw, Hs + 0.01, zA), V(cx + aw, Hs + 0.01, zA));
  seg(V(cx - sw, Hs + 0.01, 0), V(cx - sw, Hs + 0.01, zP));
  seg(V(cx + sw, Hs + 0.01, 0), V(cx + sw, Hs + 0.01, zP));
  [
    [cx - hw, 0],
    [cx + hw, 0],
  ].forEach(([x]) => {
    seg(V(x, 0, zP), V(x, 0, L));
    seg(V(x, hh, zP), V(x, hh, L));
  });
  seg(V(cx - hw, hh, L), V(cx + hw, hh, L));
  seg(V(cx - hw, 0, L), V(cx + hw, 0, L));
  seg(V(cx - sw, fly, 0), V(cx + sw, fly, 0));
  seg(V(cx - sw, fly, zP), V(cx + sw, fly, zP));
  seg(V(cx - sw, fly, 0), V(cx - sw, fly, zP));
  seg(V(cx + sw, fly, 0), V(cx + sw, fly, zP));
  if (t.bal) {
    seg(V(cx - hw, t.balH + 1.05, g.zB), V(cx + hw, t.balH + 1.05, g.zB));
    seg(V(cx - hw, t.balH - 0.4, g.zB), V(cx + hw, t.balH - 0.4, g.zB));
  }
  G.aux.add(
    new THREE.LineSegments(
      new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)),
      new THREE.LineBasicMaterial({ color: TC['--edge'] }),
    ),
  );
  // seating block outline on the rake
  const z0 = zA + t.seatFront,
    z1 = Math.min(z0 + t.seatD, t.bal ? L : L),
    x0 = cx - t.seatW / 2,
    x1 = cx + t.seatW / 2,
    y = (z) => (z - zA) * g.rake + 0.02;
  const sp = [V(x0, y(z0), z0), V(x1, y(z0), z0), V(x1, y(z1), z1), V(x0, y(z1), z1)];
  const sq = [];
  sp.forEach((p, i) => {
    const q = sp[(i + 1) % 4];
    sq.push(p, q);
  });
  const sl = new THREE.LineSegments(
    new THREE.BufferGeometry().setFromPoints(sq),
    new THREE.LineDashedMaterial({ color: TC['--accent'], dashSize: 0.4, gapSize: 0.25 }),
  );
  sl.computeLineDistances();
  G.aux.add(sl);
}
export function buildOccluders() {
  setQuads([]);
  if (S.mode === 'theatre')
    for (const q of thOcc) {
      const nn = q.a.clone().cross(q.b);
      quads.push({
        owner: q.key,
        ox: q.o.x,
        oy: q.o.y,
        oz: q.o.z,
        ax: q.a.x,
        ay: q.a.y,
        az: q.a.z,
        bx: q.b.x,
        by: q.b.y,
        bz: q.b.z,
        nx: nn.x,
        ny: nn.y,
        nz: nn.z,
        aa: q.a.lengthSq(),
        bb: q.b.lengthSq(),
      });
    }
  for (const s of S.screens) {
    const M = screenMatrix(s);
    const K = segsOf(arcOf(s)),
      J = segsOf(arcVOf(s));
    for (let k = 0; k < K; k++)
      for (let j = 0; j < J; j++) {
        const o = screenWorld(s, k / K, j / J, M).p,
          p1 = screenWorld(s, (k + 1) / K, j / J, M).p,
          p2 = screenWorld(s, k / K, (j + 1) / J, M).p;
        const a = p1.clone().sub(o),
          b = p2.clone().sub(o),
          n = a.clone().cross(b);
        quads.push({
          owner: 'scr:' + s.id,
          ox: o.x,
          oy: o.y,
          oz: o.z,
          ax: a.x,
          ay: a.y,
          az: a.z,
          bx: b.x,
          by: b.y,
          bz: b.z,
          nx: n.x,
          ny: n.y,
          nz: n.z,
          aa: a.lengthSq(),
          bb: b.lengthSq(),
        });
      }
  }
  for (const r of S.risers || []) {
    const M = riserMatrix(r);
    for (const f of riserFaces(r)) {
      const fn = f[4];
      const o = V(...fn(0, 0)).applyMatrix4(M),
        p1 = V(...fn(1, 0)).applyMatrix4(M),
        p2 = V(...fn(0, 1)).applyMatrix4(M);
      const a = p1.clone().sub(o),
        b = p2.clone().sub(o),
        n = a.clone().cross(b);
      quads.push({
        owner: 'rs:' + r.id,
        ox: o.x,
        oy: o.y,
        oz: o.z,
        ax: a.x,
        ay: a.y,
        az: a.z,
        bx: b.x,
        by: b.y,
        bz: b.z,
        nx: n.x,
        ny: n.y,
        nz: n.z,
        aa: a.lengthSq(),
        bb: b.lengthSq(),
      });
    }
  }
}
