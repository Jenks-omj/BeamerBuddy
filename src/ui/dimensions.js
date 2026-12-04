// Floor-plan dimensions in the 3D view: distances to walls and screens, typed lengths that move objects.
import { D2R, FT, clamp } from '../core/units.js';
import { personLabel } from '../scene/compute.js';
import { V, arcOf, groundY, personBase, screenLocal, screenWorld, thG } from '../scene/geometry.js';
import { BVH, bvhRay } from '../scene/model.js';
import { TC, labelsEl, scene } from '../scene/three.js';
import { fmtLen, fromD, modelOf, toD } from '../state/bound.js';
import { save } from '../state/storage.js';
import { S } from '../state/live.js';
import { camMode } from './camera.js';
import { $, el, esc, toast } from './dom.js';
import { measSegs } from './measure.js';
import { unlockMoved } from './lock.js';
import { applyAutoMount, projCenter } from './mounting.js';
import { changed, render } from './panel.js';
import { crowdSegs } from './panels/crowds.js';
import { targetScreen } from './panels/projectors.js';
export let distLines;
/* runs where this section ran before, in start-up order (called from main.js) */
export function initDimensions() {
  labelsEl.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('.ed');
    if (!b) return;
    e.stopPropagation();
    e.preventDefault();
    const tag = b.closest('.tag'),
      dim = distLast[+tag.dataset.id.split(':').pop()];
    if (dim && dim.e) editDim(tag, b, dim, b.dataset.p);
  });
  distLines = new THREE.LineSegments(
    new THREE.BufferGeometry(),
    new THREE.LineBasicMaterial({ vertexColors: true, depthTest: false, transparent: true, opacity: 0.9 }),
  );
  distLines.renderOrder = 10;
  distLines.frustumCulled = false;
  scene.add(distLines);
  $('#dimBtn').addEventListener('click', () => setDist(S.dist === 'off' ? 'sel' : 'off'));
}
/* ---------- dimensions: floor-plan distances (square to screen faces, to walls) and height above the floor ---------- */
/* reference points: projector = centre of the body, screen = centre of its bottom edge, riser = top centre, person = feet */
export function projBody(p) {
  return modelOf(p).lm >= 20000 ? [0.75, 0.42, 1.0] : [0.5, 0.22, 0.55];
}
/* the venue floor under a point: stage decks and risers are ignored */
export function floorY(x, z) {
  if (S.mode === 'theatre') {
    const g = thG();
    return Math.max(0, z - g.zA) * g.rake;
  }
  return S.mode === 'indoor' ? 0 : groundY(x, z);
}
export function refOf(kind, o) {
  return kind === 'proj'
    ? projCenter(o)
    : kind === 'scr'
      ? screenWorld(o, 0.5, 0).p
      : kind === 'rsr'
        ? V(o.x, groundY(o.x, o.z) + o.h, o.z)
        : V(o.x, personBase(o), o.z);
}
export function objById(id) {
  for (const [kind, a] of [
    ['proj', S.projectors],
    ['scr', S.screens],
    ['rsr', S.risers || []],
    ['ppl', S.people],
  ]) {
    const o = a.find((x) => x.id === id);
    if (o) return { kind, o };
  }
  return null;
}
export function dimPoints() {
  const out = [];
  S.projectors.forEach((p) => out.push({ id: p.id, t: p.name, kind: 'proj', obj: p, pos: refOf('proj', p) }));
  S.screens.forEach((s) => out.push({ id: s.id, t: s.name, kind: 'scr', obj: s, pos: refOf('scr', s), scr: s }));
  (S.risers || []).forEach((r) => out.push({ id: r.id, t: r.name, kind: 'rsr', obj: r, pos: refOf('rsr', r) }));
  S.people.forEach((h, i) =>
    out.push({ id: h.id, t: personLabel(h, i), kind: 'ppl', obj: h, pos: refOf('ppl', h), ppl: true }),
  );
  return out;
}
/* plan view of a screen (its mid-height line, tilt ignored): d = distance square to the face (+ in front), lat = offset from its centre line (+ right when facing it) */
export function toScreenPlan(s, x, z) {
  const c = Math.cos(s.yaw * D2R),
    sn = Math.sin(s.yaw * D2R),
    dx = x - s.x,
    dz = z - s.z;
  const lx = dx * c - dz * sn,
    lz = dx * sn + dz * c;
  let ux = lx,
    uz = 0,
    nx = 0,
    nz = 1,
    edge = false;
  if (arcOf(s)) {
    const R = Math.max(s.R, 0.1),
      A = arcOf(s),
      cv = s.convex ? -1 : 1;
    let th = Math.atan2(lx, cv * (cv * R - lz));
    if (Math.abs(th) > A / 2) {
      th = clamp(th, -A / 2, A / 2);
      edge = true;
    }
    const l = screenLocal(s, th / A + 0.5, 0.5);
    ux = l.p[0];
    uz = l.p[2];
    nx = l.n[0];
    nz = l.n[2];
  }
  const ex = lx - ux,
    ez = lz - uz,
    dn = ex * nx + ez * nz;
  const d = edge ? Math.hypot(ex, ez) * (dn < 0 ? -1 : 1) : dn;
  return { d, lat: lx, edge, foot: [s.x + ux * c + uz * sn, s.z - ux * sn + uz * c] };
}
/* walls around a plan point as [name, axis, coordinate]; outdoor sites have none */
export function wallsAt(x, z, y) {
  if (S.mode === 'indoor') {
    const { W, L } = S.room;
    return [
      ['Left wall', 'x', 0],
      ['Right wall', 'x', W],
      ['Front wall', 'z', 0],
      ['Back wall', 'z', L],
    ];
  }
  if (S.mode === 'theatre') {
    const g = thG(),
      t = g.t;
    if (z < g.zP)
      return [
        ['Stage left wall', 'x', g.cx - t.stageW / 2],
        ['Stage right wall', 'x', g.cx + t.stageW / 2],
        ['Upstage wall', 'z', 0],
        ['Proscenium', 'z', g.zP],
      ];
    return [
      ['House left wall', 'x', g.cx - t.houseW / 2],
      ['House right wall', 'x', g.cx + t.houseW / 2],
      ['Proscenium', 'z', g.zP],
      ['House back wall', 'z', g.L],
    ];
  }
  if (S.mode === 'model' && BVH) {
    const out = [];
    [
      ['−X wall', 'x', -1, 0],
      ['+X wall', 'x', 1, 0],
      ['−Z wall', 'z', 0, -1],
      ['+Z wall', 'z', 0, 1],
    ].forEach(([t, ax, dx, dz]) => {
      const d = V(dx, 0, dz);
      const h = bvhRay(V(x, y, z), d, 500) || bvhRay(V(x, floorY(x, z) + 1.2, z), d, 500);
      if (h) out.push([t, ax, ax === 'x' ? h.point.x : h.point.z]);
    });
    return out;
  }
  return [];
}
/* every dimension for one object: lines (a→b, optional leg), a tag for the 3D view, a row for the side panel, and e: what typing
   a new value changes. Numbers in .ed spans can be clicked and typed over */
export const edSpan = (p, t) =>
  `<span class="ed" data-p="${p}" title="Click, type a distance, press Enter">${t}</span>`;
export function dimsFor(A, walls) {
  const out = [],
    { x, z } = A.pos,
    f = floorY(x, z),
    at = (px, pz) => V(px, floorY(px, pz), pz),
    yEd = A.kind === 'proj' || A.kind === 'scr',
    hy = A.pos.y - f;
  out.push({
    k: 'y',
    m: hy,
    e: yEd ? { t: 'y' } : null,
    a: V(x, f, z),
    b: A.pos.clone(),
    tag: `<i class="y">${A.scr ? 'Bottom edge' : 'Height'} ${yEd ? edSpan('v', fmtLen(hy)) : fmtLen(hy)}</i>`,
    row: [A.scr ? 'Bottom edge above floor' : 'Height above floor', fmtLen(hy)],
  });
  if (walls)
    wallsAt(x, z, A.pos.y).forEach(([t, ax, v]) => {
      const b = ax === 'x' ? at(v, z) : at(x, v);
      const m = Math.abs(ax === 'x' ? v - x : v - z);
      out.push({
        k: ax,
        m,
        e: { t: 'wall', ax, v },
        a: at(x, z),
        b,
        tag: `<i class="d">${esc(t)}</i>${edSpan('v', fmtLen(m))}`,
        row: ['To ' + t, fmtLen(m)],
      });
    });
  S.screens.forEach((s) => {
    if (A.scr === s) return;
    const r = toScreenPlan(s, x, z),
      side = Math.abs(r.lat) < 0.0005 ? 'on' : r.lat < 0 ? 'left of' : 'right of';
    const pd = fmtLen(Math.abs(r.d)),
      perp = `${pd}${r.d < 0 ? ' behind' : ''}${r.edge ? ' to its end' : ''}`;
    out.push({
      k: 's',
      e: { t: 'scr', s, d: r.d, lat: r.lat },
      a: at(x, z),
      b: at(...r.foot),
      leg: arcOf(s) ? null : [at(...r.foot), at(s.x, s.z)],
      tag: `<i class="d">${esc(s.name)}</i><i class="z">⟂ ${edSpan('perp', pd)}${r.d < 0 ? ' behind' : ''}${r.edge ? ' to its end' : ''}</i><i class="x">${side === 'on' ? edSpan('lat', 'on centre') : edSpan('lat', fmtLen(Math.abs(r.lat))) + ' ' + (side === 'left of' ? 'L' : 'R')}</i>`,
      row: [
        `To ${s.name} (square to face)`,
        `${perp} · ${side === 'on' ? 'on centre line' : fmtLen(Math.abs(r.lat)) + ' ' + side + ' centre'}`,
      ],
    });
  });
  return out;
}
/* what the 3D view shows for the selected object: height, the nearest wall each way, and its screen (a projector's target, else the nearest) */
export function liveDims(A) {
  const all = dimsFor(A, true),
    out = all.filter((d) => d.k === 'y');
  ['x', 'z'].forEach((ax) => {
    const ws = all.filter((d) => d.e && d.e.t === 'wall' && d.k === ax);
    if (ws.length) out.push(ws.reduce((a, b) => (a.m <= b.m ? a : b)));
  });
  const sc = all.filter((d) => d.k === 's');
  if (sc.length) {
    const t = A.kind === 'proj' ? targetScreen(A.obj) : null;
    out.push(sc.find((d) => d.e.s === t) || sc.reduce((a, b) => (Math.abs(a.e.d) <= Math.abs(b.e.d) ? a : b)));
  }
  return out;
}
/* typed lengths: 12 · 12.5 · 12' 6" · 12 6 (feet and inches) · 150" · 3.8 m · 380 cm; a bare number is in the current units */
export function parseLen(t) {
  t = String(t).trim().toLowerCase().replace(/[′’]/g, "'").replace(/[″”]/g, '"');
  if (!t) return null;
  const n = '(\\d*\\.?\\d+)';
  let m;
  if ((m = t.match(new RegExp(`^${n}\\s*(?:'|ft|feet|foot)\\s*(?:${n}\\s*(?:"|in|inch|inches)?)?$`))))
    return (+m[1] + (m[2] ? +m[2] / 12 : 0)) / FT;
  if ((m = t.match(new RegExp(`^${n}\\s*(?:"|in|inch|inches)$`)))) return +m[1] * 0.0254;
  if ((m = t.match(new RegExp(`^${n}\\s*(mm|cm|m)$`)))) return +m[1] * { m: 1, cm: 0.01, mm: 0.001 }[m[2]];
  if (S.units === 'ft' && (m = t.match(new RegExp(`^${n}\\s+${n}$`)))) return (+m[1] + +m[2] / 12) / FT;
  if ((m = t.match(new RegExp(`^${n}$`)))) return fromD(+m[1]);
  return null;
}
/* move the object so the clicked dimension reads v metres */
export function applyDim(dim, part, v) {
  const hit = objById(dim.id);
  if (!hit) return;
  const { kind, o } = hit,
    ref = () => refOf(kind, o);
  if (dim.e.t === 'y') {
    const p = ref(),
      cur = p.y - floorY(p.x, p.z);
    if (kind === 'proj') o.h = +(o.h + v - cur).toFixed(4);
    else o.elev = +(o.elev + v - cur).toFixed(4);
  } else if (dim.e.t === 'wall') {
    const { ax, v: w } = dim.e,
      c = ref()[ax];
    o[ax] = +(o[ax] + w + (c >= w ? 1 : -1) * v - c).toFixed(4);
  } else {
    const s = dim.e.s,
      c = Math.cos(s.yaw * D2R),
      sn = Math.sin(s.yaw * D2R);
    /* lateral runs along the screen's own x axis; square distance along the face normal at the foot (curved screens settle in a few steps) */
    for (let it = 0; it < 6; it++) {
      const p = ref(),
        r = toScreenPlan(s, p.x, p.z);
      let dx, dz, err;
      if (part === 'lat') {
        err = (r.lat < 0 ? -1 : 1) * v - r.lat;
        dx = c;
        dz = -sn;
      } else {
        err = (r.d < 0 ? -1 : 1) * v - r.d;
        const fx = p.x - r.foot[0],
          fz = p.z - r.foot[1],
          fl = Math.hypot(fx, fz),
          k = r.d < 0 ? -1 : 1;
        if (fl > 1e-6) {
          dx = (fx / fl) * k;
          dz = (fz / fl) * k;
        } else {
          dx = sn;
          dz = c;
        }
      }
      if (Math.abs(err) < 1e-4) break;
      o.x += dx * err;
      o.z += dz * err;
    }
    o.x = +o.x.toFixed(4);
    o.z = +o.z.toFixed(4);
  }
  if (kind === 'proj') unlockMoved(o);
  if (kind === 'proj' && o.autoMount) applyAutoMount(o, true);
  changed(kind === 'scr' || kind === 'rsr' ? 'surf' : 'obj');
  render();
}
export function editDim(tag, b, dim, part) {
  if (tag._edit) return;
  tag._edit = true;
  const cur = part === 'lat' ? Math.abs(dim.e.lat) : part === 'perp' ? Math.abs(dim.e.d) : dim.m;
  const inp = el('input', 'edin');
  inp.type = 'text';
  inp.value = String(+toD(cur).toFixed(2));
  inp.size = Math.max(4, inp.value.length + 1);
  inp.setAttribute('aria-label', 'Distance in ' + S.units);
  b.replaceWith(inp);
  tag._bw = 0;
  inp.focus();
  inp.select();
  const done = (ok) => {
    if (!tag._edit) return;
    tag._edit = false;
    tag._h = '';
    if (!ok) return;
    const v = parseLen(inp.value);
    if (v == null || v < 0) {
      toast(`Type a distance, like 12, 12.5, 12' 6" or 3.8 m`);
      return;
    }
    applyDim(dim, part, v);
  };
  inp.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Enter') {
      e.preventDefault();
      done(true);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      done(false);
    }
  });
  inp.addEventListener('blur', () => done(false));
}
export function distPairs() {
  if (S.dist === 'off' || camMode === 'pov' || !S.sel) return [];
  const a = dimPoints().find((o) => o.id === S.sel.id);
  return a ? liveDims(a).map((d) => ({ ...d, id: a.id })) : [];
}
export let distLast = [];
export function updateDistances() {
  const dims = distPairs();
  distLast = dims;
  const P = [],
    C = [];
  const col = { x: TC['--ax-x'], y: TC['--ax-y'], z: TC['--ax-z'], s: TC['--accent'] };
  const seg = (a, b, c) => {
    P.push(a.x, a.y, a.z, b.x, b.y, b.z);
    C.push(c.r, c.g, c.b, c.r, c.g, c.b);
  };
  dims.forEach((d) => {
    seg(d.a, d.b, col[d.k]);
    if (d.leg) seg(d.leg[0], d.leg[1], TC['--edge']);
  });
  measSegs(seg);
  crowdSegs(seg);
  distLines.geometry.dispose();
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  distLines.geometry = g;
  distLines.visible = P.length > 0;
  $('#dimnote').hidden = !dims.some((d) => d.e);
}
export function setDist(v) {
  S.dist = v;
  $('#dimBtn').setAttribute('aria-pressed', v !== 'off' ? 'true' : 'false');
  save();
}
