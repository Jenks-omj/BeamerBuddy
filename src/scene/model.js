// Imported venue models (SketchUp .dae, .obj, .stl, .glb): reading, scaling, the ray-tracing index (BVH) and the floor height-field.
import { D2R, PI, clamp } from '../core/units.js';
import { V } from './geometry.js';
import { applyLook } from './look.js';
import { makeSurface } from './surfaces.js';
import { G, TC } from './three.js';
import { modelDefaults } from '../state/plan.js';
import { idbPut, save } from '../state/storage.js';
import { MODELMSG, S, setMODELMSG, surfaces } from '../state/live.js';
import { setCam } from '../ui/camera.js';
import { el, openModal, toast } from '../ui/dom.js';
import { changed, chk, fld, num, panel, render, sec, sel } from '../ui/panel.js';
import { updateReadouts } from '../ui/readouts.js';
/* runs where this section ran before, in start-up order (called from main.js) */
export function initModel() {
  /* ============================== IMPORTED MODEL (SketchUp export: .dae / .obj / .stl / .glb) ============================== */
}
export let RAWMODEL = null,
  MODELGEO = null,
  BVH = null,
  HF = null,
  MODELFILE = null;
export const UNIT_M = { m: 1, cm: 0.01, mm: 0.001, in: 0.0254, ft: 0.3048 };
/* collect world-space triangles grouped by SketchUp group / component / material name */
export function rebuildModel() {
  MODELGEO = null;
  BVH = null;
  HF = null;
  if (!RAWMODEL) return;
  const M = S.model;
  const root = new THREE.Group();
  const inner = RAWMODEL.clone(true);
  root.add(inner);
  const ext = M.ext;
  let up = M.up;
  if (up === 'auto') up = ext === 'stl' ? 'z' : 'y';
  const u = ext === 'dae' ? 1 : UNIT_M[M.units] || 1;
  const sc = u * (+M.scale || 1);
  inner.scale.multiplyScalar(sc);
  if (up === 'z') root.rotation.x = -PI / 2;
  const outer = new THREE.Group();
  outer.add(root);
  outer.rotation.y = (+M.rot || 0) * D2R;
  outer.updateMatrixWorld(true);
  const groups = {};
  const order = [];
  const tmp = V(),
    tmp2 = V(),
    tmp3 = V();
  outer.traverse((o) => {
    if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
    let nm = o.name || '' || (o.parent && o.parent.name) || '';
    const mat = Array.isArray(o.material) ? o.material[0] : o.material;
    if (!nm && mat && mat.name) nm = mat.name;
    nm = nm.replace(/[_-]+/g, ' ').trim() || 'Model surface';
    if (!groups[nm]) {
      groups[nm] = [];
      order.push(nm);
    }
    const g = o.geometry,
      pos = g.attributes.position,
      idx = g.index;
    const mw = o.matrixWorld;
    const arr = groups[nm];
    const n = idx ? idx.count : pos.count;
    for (let i = 0; i + 2 < n; i += 3) {
      const ia = idx ? idx.getX(i) : i,
        ib = idx ? idx.getX(i + 1) : i + 1,
        ic = idx ? idx.getX(i + 2) : i + 2;
      tmp.fromBufferAttribute(pos, ia).applyMatrix4(mw);
      tmp2.fromBufferAttribute(pos, ib).applyMatrix4(mw);
      tmp3.fromBufferAttribute(pos, ic).applyMatrix4(mw);
      arr.push(tmp.x, tmp.y, tmp.z, tmp2.x, tmp2.y, tmp2.z, tmp3.x, tmp3.y, tmp3.z);
    }
  });
  // merge into at most 40 named groups (largest first), rest pooled
  let names = order.filter((n) => groups[n].length);
  names.sort((a, b) => groups[b].length - groups[a].length);
  if (names.length > 40) {
    const rest = [];
    names.slice(39).forEach((n) => rest.push(...groups[n]));
    names = names.slice(0, 39);
    groups['Other model surfaces'] = rest;
    names.push('Other model surfaces');
  }
  let total = 0;
  names.forEach((n) => (total += groups[n].length / 9));
  if (!total) {
    setMODELMSG('The file loaded but contained no faces.');
    return;
  }
  const tris = new Float32Array(total * 9),
    tg = new Int32Array(total);
  let k = 0;
  const mn = [1e9, 1e9, 1e9],
    mx = [-1e9, -1e9, -1e9];
  names.forEach((n, gi) => {
    const a = groups[n];
    for (let i = 0; i < a.length; i += 9) {
      tris.set(a.slice(i, i + 9), k * 9);
      tg[k] = gi;
      k++;
    }
    for (let i = 0; i < a.length; i += 3) {
      for (let c = 0; c < 3; c++) {
        mn[c] = Math.min(mn[c], a[i + c]);
        mx[c] = Math.max(mx[c], a[i + c]);
      }
    }
  });
  for (let i = 0; i < tris.length; i += 3) {
    tris[i] -= mn[0];
    tris[i + 1] -= mn[1];
    tris[i + 2] -= mn[2];
  }
  MODELGEO = { tris, tg, names, mn, size: [mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]], count: total };
  BVH = buildBVH(tris, tg);
  buildHF();
  setMODELMSG('');
}
export function buildBVH(tris, tg) {
  const n = tris.length / 9;
  const idx = new Int32Array(n);
  const cen = new Float32Array(n * 3);
  const bb = new Float32Array(n * 6);
  for (let i = 0; i < n; i++) {
    idx[i] = i;
    let a = 1e9,
      b = 1e9,
      c = 1e9,
      d = -1e9,
      e = -1e9,
      f = -1e9;
    for (let v = 0; v < 3; v++) {
      const x = tris[i * 9 + v * 3],
        y = tris[i * 9 + v * 3 + 1],
        z = tris[i * 9 + v * 3 + 2];
      a = Math.min(a, x);
      b = Math.min(b, y);
      c = Math.min(c, z);
      d = Math.max(d, x);
      e = Math.max(e, y);
      f = Math.max(f, z);
    }
    bb.set([a, b, c, d, e, f], i * 6);
    cen[i * 3] = (a + d) / 2;
    cen[i * 3 + 1] = (b + e) / 2;
    cen[i * 3 + 2] = (c + f) / 2;
  }
  const nodes = [];
  function build(s, e) {
    const ni = nodes.length;
    const nd = { b: [1e9, 1e9, 1e9, -1e9, -1e9, -1e9], s, e, l: -1, r: -1 };
    nodes.push(nd);
    for (let i = s; i < e; i++) {
      const t = idx[i] * 6;
      for (let c = 0; c < 3; c++) {
        nd.b[c] = Math.min(nd.b[c], bb[t + c]);
        nd.b[c + 3] = Math.max(nd.b[c + 3], bb[t + c + 3]);
      }
    }
    if (e - s <= 6) return ni;
    let ax = 0,
      ext = -1;
    for (let c = 0; c < 3; c++) {
      const w = nd.b[c + 3] - nd.b[c];
      if (w > ext) {
        ext = w;
        ax = c;
      }
    }
    const sub = Array.from(idx.subarray(s, e));
    sub.sort((p, q) => cen[p * 3 + ax] - cen[q * 3 + ax]);
    idx.set(sub, s);
    const m = (s + e) >> 1;
    nd.l = build(s, m);
    nd.r = build(m, e);
    return ni;
  }
  build(0, n);
  const N = nodes.length,
    B = new Float32Array(N * 6),
    L = new Int32Array(N),
    R = new Int32Array(N),
    Sx = new Int32Array(N),
    E = new Int32Array(N);
  nodes.forEach((d, i) => {
    B.set(d.b, i * 6);
    L[i] = d.l;
    R[i] = d.r;
    Sx[i] = d.s;
    E[i] = d.e;
  });
  return { tris, tg, idx, B, L, R, S: Sx, E, stack: new Int32Array(128) };
}
/* segment/ray vs BVH. any=true: return true on first hit with t in (t0,t1). Otherwise nearest {t,tri}. d need not be normalised. */
export function bvhTrace(ox, oy, oz, dx, dy, dz, t0, t1, any) {
  const b = BVH;
  if (!b) return any ? false : null;
  const T = b.tris;
  const ix = 1 / dx,
    iy = 1 / dy,
    iz = 1 / dz;
  const st = b.stack;
  let sp = 0;
  st[sp++] = 0;
  let best = t1,
    bi = -1;
  while (sp) {
    const ni = st[--sp];
    const o = ni * 6;
    let ta = (b.B[o] - ox) * ix,
      tb = (b.B[o + 3] - ox) * ix;
    let tmin = Math.min(ta, tb),
      tmax = Math.max(ta, tb);
    ta = (b.B[o + 1] - oy) * iy;
    tb = (b.B[o + 4] - oy) * iy;
    tmin = Math.max(tmin, Math.min(ta, tb));
    tmax = Math.min(tmax, Math.max(ta, tb));
    ta = (b.B[o + 2] - oz) * iz;
    tb = (b.B[o + 5] - oz) * iz;
    tmin = Math.max(tmin, Math.min(ta, tb));
    tmax = Math.min(tmax, Math.max(ta, tb));
    if (tmax < Math.max(tmin, t0) || tmin > best) continue;
    if (b.L[ni] < 0) {
      for (let i = b.S[ni]; i < b.E[ni]; i++) {
        const tr = b.idx[i] * 9;
        const ax = T[tr],
          ay = T[tr + 1],
          az = T[tr + 2];
        const e1x = T[tr + 3] - ax,
          e1y = T[tr + 4] - ay,
          e1z = T[tr + 5] - az,
          e2x = T[tr + 6] - ax,
          e2y = T[tr + 7] - ay,
          e2z = T[tr + 8] - az;
        const px = dy * e2z - dz * e2y,
          py = dz * e2x - dx * e2z,
          pz = dx * e2y - dy * e2x;
        const det = e1x * px + e1y * py + e1z * pz;
        if (det > -1e-12 && det < 1e-12) continue;
        const inv = 1 / det;
        const sx = ox - ax,
          sy = oy - ay,
          sz = oz - az;
        const u = (sx * px + sy * py + sz * pz) * inv;
        if (u < 0 || u > 1) continue;
        const qx = sy * e1z - sz * e1y,
          qy = sz * e1x - sx * e1z,
          qz = sx * e1y - sy * e1x;
        const v = (dx * qx + dy * qy + dz * qz) * inv;
        if (v < 0 || u + v > 1) continue;
        const t = (e2x * qx + e2y * qy + e2z * qz) * inv;
        if (t > t0 && t < best) {
          if (any) return true;
          best = t;
          bi = b.idx[i];
        }
      }
    } else {
      st[sp++] = b.L[ni];
      st[sp++] = b.R[ni];
    }
  }
  return any ? false : bi >= 0 ? { t: best, tri: bi } : null;
}
export function bvhRay(o, d, maxT) {
  const h = bvhTrace(o.x, o.y, o.z, d.x, d.y, d.z, 1e-4, maxT, false);
  if (!h) return null;
  const T = BVH.tris,
    i = h.tri * 9;
  const a = V(T[i], T[i + 1], T[i + 2]),
    n = V(T[i + 3] - T[i], T[i + 4] - T[i + 1], T[i + 5] - T[i + 2])
      .cross(V(T[i + 6] - T[i], T[i + 7] - T[i + 1], T[i + 8] - T[i + 2]))
      .normalize();
  return { point: o.clone().addScaledVector(d, h.t), distance: h.t, n, key: 'md:' + BVH.tg[h.tri] };
}
/* floor height-field: objects stand on the highest model surface below the floor search height */
export function buildHF() {
  if (!MODELGEO) return;
  const [W, , L] = MODELGEO.size;
  const res = Math.max(0.2, Math.max(W, L) / 260);
  const nx = Math.ceil(W / res) + 1,
    nz = Math.ceil(L / res) + 1;
  const data = new Float32Array(nx * nz);
  const top = +S.model.floorH || 2;
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const h = bvhTrace(i * res, top, j * res, 0, -1, 0, 0, top + 50, false);
      data[j * nx + i] = h ? top - h.t : 0;
    }
  HF = { res, nx, nz, data };
}
export function modelGround(x, z) {
  if (!HF) return 0;
  const i = clamp(Math.round(x / HF.res), 0, HF.nx - 1),
    j = clamp(Math.round(z / HF.res), 0, HF.nz - 1);
  if (x < -0.01 || z < -0.01 || i * HF.res > MODELGEO.size[0] + HF.res || j * HF.res > MODELGEO.size[2] + HF.res)
    return 0;
  return HF.data[j * HF.nx + i];
}
/* sample mesh: subdivide to a target edge length, merge shared vertices, keep hard edges */
export function makeMeshSurface(key, label, tris, gain, twoSided, target) {
  const out = [];
  const L2 = target * target;
  const sub = (a, b, c, dp) => {
    const ab = (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2,
      bc = (b[0] - c[0]) ** 2 + (b[1] - c[1]) ** 2 + (b[2] - c[2]) ** 2,
      ca = (c[0] - a[0]) ** 2 + (c[1] - a[1]) ** 2 + (c[2] - a[2]) ** 2;
    const m = Math.max(ab, bc, ca);
    if (m <= L2 || dp > 14) {
      out.push(a, b, c);
      return;
    }
    const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2];
    if (m === ab) {
      const d = mid(a, b);
      sub(a, d, c, dp + 1);
      sub(d, b, c, dp + 1);
    } else if (m === bc) {
      const d = mid(b, c);
      sub(a, b, d, dp + 1);
      sub(a, d, c, dp + 1);
    } else {
      const d = mid(c, a);
      sub(a, b, d, dp + 1);
      sub(d, b, c, dp + 1);
    }
  };
  for (let i = 0; i < tris.length; i += 9)
    sub(
      [tris[i], tris[i + 1], tris[i + 2]],
      [tris[i + 3], tris[i + 4], tris[i + 5]],
      [tris[i + 6], tris[i + 7], tris[i + 8]],
      0,
    );
  const map = new Map();
  const P = [],
    Nn = [],
    ind = [];
  for (let i = 0; i < out.length; i += 3) {
    const a = out[i],
      b = out[i + 1],
      c = out[i + 2];
    const n = V(b[0] - a[0], b[1] - a[1], b[2] - a[2]).cross(V(c[0] - a[0], c[1] - a[1], c[2] - a[2]));
    if (n.lengthSq() < 1e-14) continue;
    n.normalize();
    const nk = `${Math.round(n.x * 3)},${Math.round(n.y * 3)},${Math.round(n.z * 3)}`;
    for (const p of [a, b, c]) {
      const k = `${Math.round(p[0] * 500)},${Math.round(p[1] * 500)},${Math.round(p[2] * 500)},${nk}`;
      let id = map.get(k);
      if (id === undefined) {
        id = P.length / 3;
        map.set(k, id);
        P.push(p[0], p[1], p[2]);
        Nn.push(n.x, n.y, n.z);
      }
      ind.push(id);
    }
  }
  const N = P.length / 3;
  if (!N) return null;
  const geo = new THREE.BufferGeometry();
  const PA = new Float32Array(P),
    NA = new Float32Array(Nn);
  geo.setAttribute('position', new THREE.BufferAttribute(PA, 3));
  const col = new Float32Array(N * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setIndex(ind);
  const cut = modelCutPlanes();
  const mesh = new THREE.Mesh(
    geo,
    new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, clippingPlanes: cut }),
  );
  mesh.userData.surfKey = key;
  G.surf.add(mesh);
  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(
      new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(tris), 3)),
      25,
    ),
    new THREE.LineBasicMaterial({ color: TC['--edge'], transparent: true, opacity: 0.55, clippingPlanes: cut }),
  );
  edges.userData.model = edges.userData.vedge = true;
  G.aux.add(edges);
  return {
    key,
    kind: 'model',
    isModel: true,
    label,
    owner: key,
    rear: twoSided,
    nu: 0,
    nv: 0,
    N,
    P: PA,
    N3: NA,
    col,
    mesh,
    gain,
    ref: null,
    E: new Float32Array(N),
    cnt: new Uint8Array(N),
    src: new Int8Array(N),
    sh: new Uint8Array(N),
  };
}
export function modelCutPlanes() {
  if (!MODELGEO || +S.model.cut >= 0.999) return [];
  return [new THREE.Plane(V(0, -1, 0), MODELGEO.size[1] * +S.model.cut + 0.001)];
}
export function buildModelSurfaces(q) {
  if (!MODELGEO) return;
  const M = S.model;
  let area = 0;
  const T = MODELGEO.tris;
  for (let i = 0; i < T.length; i += 9) {
    area +=
      V(T[i + 3] - T[i], T[i + 4] - T[i + 1], T[i + 5] - T[i + 2])
        .cross(V(T[i + 6] - T[i], T[i + 7] - T[i + 1], T[i + 8] - T[i + 2]))
        .length() / 2;
  }
  const cap = q < 1 ? 25000 : 70000;
  let target = q < 1 ? 0.6 : 0.32;
  const est = area / (target * target * 0.43) + MODELGEO.count * 1.5;
  if (est > cap) target *= Math.sqrt(est / cap);
  MODELGEO.target = target;
  MODELGEO.names.forEach((nm, gi) => {
    const parts = [];
    for (let i = 0; i < MODELGEO.count; i++)
      if (MODELGEO.tg[i] === gi) for (let c = 0; c < 9; c++) parts.push(T[i * 9 + c]);
    const sf = makeMeshSurface('md:' + gi, nm, parts, M.gain, M.twoSided, target);
    if (sf) surfaces.push(sf);
  });
  if (M.ground) {
    const [W, , L] = MODELGEO.size;
    const pad = 10;
    const n = (a) => clamp(Math.round(a / 1.2), 8, 90);
    surfaces.push(
      makeSurface(
        'ground',
        'room',
        'Ground',
        n(W + 2 * pad),
        n(L + 2 * pad),
        (u, v) => ({ p: V(-pad + u * (W + 2 * pad), -0.005, -pad + v * (L + 2 * pad)), n: V(0, 1, 0) }),
        S.site.gain,
        null,
        null,
        null,
      ),
    );
  }
}
/* ---- reading files ---- */
export async function parseModelFile(name, ext, data) {
  const mgr = new THREE.LoadingManager();
  mgr.setURLModifier(
    () =>
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
  );
  if (ext === 'dae') {
    if (!THREE.ColladaLoader)
      throw new Error('The COLLADA reader did not load. Check your connection and reload the page.');
    const txt = typeof data === 'string' ? data : new TextDecoder().decode(data);
    const c = new THREE.ColladaLoader(mgr).parse(txt, '');
    if (!c || !c.scene) throw new Error('This .dae file could not be read.');
    return c.scene;
  }
  if (ext === 'obj') {
    if (!THREE.OBJLoader) throw new Error('The OBJ reader did not load.');
    const txt = typeof data === 'string' ? data : new TextDecoder().decode(data);
    return new THREE.OBJLoader(mgr).parse(txt);
  }
  if (ext === 'stl') {
    if (!THREE.STLLoader) throw new Error('The STL reader did not load.');
    const g = new THREE.STLLoader(mgr).parse(data);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial());
    m.name = name.replace(/\.[^.]+$/, '');
    const gr = new THREE.Group();
    gr.add(m);
    return gr;
  }
  if (ext === 'glb' || ext === 'gltf') {
    if (!THREE.GLTFLoader) throw new Error('The glTF reader did not load.');
    return await new Promise((res, rej) =>
      new THREE.GLTFLoader(mgr).parse(
        data,
        '',
        (g) => res(g.scene),
        (e) => rej(new Error('This glTF file could not be read. Use a self-contained .glb.')),
      ),
    );
  }
  throw new Error('Unsupported file type .' + ext);
}
export async function importModelFile(file) {
  const name = file.name;
  const ext = (name.split('.').pop() || '').toLowerCase();
  if (ext === 'skp') {
    openModal('SketchUp file needs exporting', (b) => {
      b.append(
        el(
          'p',
          'note',
          'SketchUp’s .skp format is closed and can’t be read in a web browser. Export the model from SketchUp, then import that file here:',
        ),
        el(
          'ul',
          'msgs',
          '<li><b>SketchUp Pro / Studio (desktop):</b> File → Export → 3D Model… → COLLADA File (*.dae). OBJ also works.</li><li><b>SketchUp for Web:</b> the Download / Export menu offers .dae or .stl depending on your plan; STL keeps geometry only.</li><li>Export only what you need (hide furniture and entourage) to keep the model light. Groups and components keep their names as surface labels.</li>',
        ),
      );
    });
    return;
  }
  if (!['dae', 'obj', 'stl', 'glb', 'gltf'].includes(ext)) {
    toast('Choose a .dae, .obj, .stl or .glb file exported from SketchUp.');
    return;
  }
  const data = await file.arrayBuffer();
  await loadModelData(name, ext, data, true);
}
export async function loadModelData(name, ext, data, fresh) {
  setMODELMSG('Reading ' + name + '…');
  updateReadouts();
  try {
    RAWMODEL = await parseModelFile(name, ext, data);
  } catch (e) {
    RAWMODEL = null;
    setMODELMSG(e.message || String(e));
    toast(MODELMSG);
    render();
    return;
  }
  if (fresh) {
    const keep = S.model || modelDefaults();
    S.model = { ...modelDefaults(), gain: keep.gain, ground: keep.ground, name, ext };
    if (ext === 'obj') {
      const head = new TextDecoder().decode(data.slice(0, 600));
      S.model.units = /sketchup/i.test(head) ? 'in' : 'm';
    }
    if (ext === 'stl') S.model.units = 'in';
    S.mode = 'model';
    idbPut({ name, ext, data }).catch(() => {});
  }
  MODELFILE = { name, ext };
  rebuildModel();
  if (fresh && MODELGEO && MODELGEO.size[0] > 2 && MODELGEO.size[2] > 2) {
    const [W, , L] = MODELGEO.size;
    let moved = 0;
    const fit = (o) => {
      const x = clamp(o.x, 0.3, W - 0.3),
        z = clamp(o.z, 0.3, L - 0.3);
      if (x !== o.x || z !== o.z) {
        o.x = +x.toFixed(3);
        o.z = +z.toFixed(3);
        moved++;
      }
    };
    [...S.projectors, ...S.screens, ...S.people, ...(S.risers || [])].forEach(fit);
    if (moved) setTimeout(() => toast(`Moved ${moved} item${moved > 1 ? 's' : ''} inside the model's footprint.`), 900);
  }
  if (fresh && MODELGEO) {
    const big = Math.max(...MODELGEO.size);
    if (ext !== 'dae' && ext !== 'glb' && ext !== 'gltf' && (big > 500 || big < 1))
      toast(`Model is ${big.toFixed(1)} m across. If that looks wrong, change the import units.`);
  }
  changed('surf');
  render();
  if (fresh) setTimeout(() => setCam('orbit'), 50);
}
/* keep the source file in this browser so the plan reopens with its model */
export function renderModel() {
  const M = S.model;
  const a = sec('Imported model (SketchUp)');
  const fi = el('input');
  fi.type = 'file';
  fi.id = 'f-model-file';
  fi.accept = '.dae,.obj,.stl,.glb,.gltf,.skp';
  fi.addEventListener('change', () => {
    const f = fi.files[0];
    if (f) importModelFile(f);
  });
  const fl = el('label', 'fld');
  fl.append(el('span', '', 'Import a model file'), fi);
  a.append(fl);
  const info = el('dl', 'readout');
  info.dataset.ro = 'modelinfo';
  a.append(info);
  a.append(
    el(
      'p',
      'note',
      'From SketchUp: File → Export → 3D Model → COLLADA (.dae) is best: it keeps units, orientation and group names. OBJ, STL and .glb also work. The native .skp format can’t be read in a browser. The model file stays in this browser; on another device, import it again.',
    ),
  );
  panel.append(a);
  const b = sec('Import settings');
  const g = el('div', 'grid2');
  g.append(
    fld(
      'File units',
      sel(
        M,
        'units',
        [
          ['in', 'Inches'],
          ['ft', 'Feet'],
          ['mm', 'Millimetres'],
          ['cm', 'Centimetres'],
          ['m', 'Metres'],
        ],
        { id: 'f-model-units', on: 'model' },
      ),
    ),
    fld(
      'Up axis',
      sel(
        M,
        'up',
        [
          ['auto', 'Auto'],
          ['y', 'Y is up'],
          ['z', 'Z is up (SketchUp native)'],
        ],
        { id: 'f-model-up', on: 'model' },
      ),
    ),
  );
  g.append(
    fld(
      'Rotate model °',
      sel(
        M,
        'rot',
        [
          ['0', '0°'],
          ['90', '90°'],
          ['180', '180°'],
          ['270', '270°'],
        ],
        { id: 'f-model-rot', on: 'model' },
      ),
    ),
    fld(
      'Extra scale ×',
      num(M, 'scale', { kind: 'n', step: 0.01, min: 0.001, max: 1000, id: 'f-model-scale', on: 'model' }),
    ),
  );
  b.append(g);
  b.append(
    el(
      'p',
      'note',
      'COLLADA files carry their own units, so “File units” only applies to OBJ, STL and glTF. Rotate so the main projection wall faces +Z if you want the wall buttons on the Screens tab to line up.',
    ),
  );
  panel.append(b);
  const c = sec('Surfaces & floors');
  const g2 = el('div', 'grid2');
  g2.append(
    fld(
      'Model surface gain',
      num(M, 'gain', { kind: 'n', step: 0.05, min: 0, max: 2, id: 'f-model-gain', on: 'surf' }),
    ),
    fld('Floor search height', num(M, 'floorH', { min: 0.2, max: 500, id: 'f-model-floorh', on: 'model' })),
  );
  const cut = el('input');
  cut.type = 'range';
  cut.min = 0.05;
  cut.max = 1;
  cut.step = 0.01;
  cut.id = 'f-model-cut';
  cut.value = M.cut;
  cut.addEventListener('input', () => {
    M.cut = +cut.value;
    const cp = modelCutPlanes();
    surfaces.forEach((s) => {
      if (s.isModel) s.mesh.userData.mat0.clippingPlanes = cp;
    });
    G.aux.children.forEach((o) => {
      if (o.userData.model) o.material.clippingPlanes = cp;
    });
    applyLook();
    save();
  });
  g2.append(fld('Section cut (hide above)', cut, { wide: true, ro: 'cutro' }));
  c.append(g2);
  c.append(
    chk(M, 'twoSided', 'Faces receive light on both sides', { on: 'surf' }),
    chk(M, 'ground', 'Add a ground plane around the model', { on: 'surf' }),
  );
  c.append(
    el(
      'p',
      'note',
      'People, projectors, screens and risers stand on the highest model surface below the floor search height. Raise it to put them on a mezzanine or balcony; lower it if they land on a table. The section cut only hides geometry in the view so you can see inside; it still blocks and receives light.',
    ),
  );
  panel.append(c);
}
