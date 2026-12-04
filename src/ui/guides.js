// Tape-measure guides: dotted floor lines at a set distance, snapping, and the Venue → Guides panel.
import { FT, clamp } from '../core/units.js';
import { castRay } from '../scene/beams.js';
import { V, groundY, lensPos, personBase, siteDims, thG } from '../scene/geometry.js';
import { MODELGEO } from '../scene/model.js';
import { personH } from '../scene/objects.js';
import { disposeGroup } from '../scene/surfaces.js';
import { G, TC, controls, labelsEl, renderer } from '../scene/three.js';
import { fmtLen, fromD } from '../state/bound.js';
import { sameGuide, uid } from '../state/plan.js';
import { save } from '../state/storage.js';
import { S, guideSnap, setGuideSnap, surfaces, tab } from '../state/live.js';
import { camMode, ray, setMouse } from './camera.js';
import { $, el, esc, toast } from './dom.js';
import { typing } from './loop.js';
import { measTool, setMeasTool } from './measure.js';
import { btn, changed, chk, fld, num, panel, render, sec, sel, setTab } from './panel.js';
import { crowdTool, setCrowdTool } from './panels/crowds.js';
/* runs where this section ran before, in start-up order (called from main.js) */
export function initGuides() {
  labelsEl.addEventListener('pointerdown', (e) => {
    const t = e.target.closest('.gtag');
    if (!t || e.target.closest('.edin')) return;
    e.stopPropagation();
    e.preventDefault();
    const del = e.target.closest('[data-gdel]');
    if (del) {
      deleteGuide(del.dataset.gdel);
      return;
    }
    selectGuide(t.dataset.id.slice(2));
  });
  labelsEl.addEventListener('dblclick', (e) => {
    const t = e.target.closest('.gtag');
    if (!t || e.target.closest('.edin,[data-gdel]')) return;
    const g = S.guides.find((x) => x.id === t.dataset.id.slice(2));
    if (g) renameGuide(t, g);
  });
  window.addEventListener(
    'keydown',
    (e) => {
      if (!guideTool || typing(e)) return;
      if (e.key === 'Escape') {
        if (gDrag) cancelGuide();
        else setGuideTool(false);
        e.preventDefault();
        return;
      }
      if (!gDrag) {
        if ((e.key === 'Delete' || e.key === 'Backspace') && guideSel) {
          deleteGuide(guideSel);
          e.preventDefault();
        }
        return;
      }
      const k = e.key.toLowerCase();
      if (k === 'v') {
        gDrag.run = gDrag.run === 'y' ? (gDrag.ax === 'x' ? 'z' : 'x') : 'y';
      } else if (/^[0-9.]$/.test(e.key)) {
        gDrag.typed += e.key;
      } else if (e.key === 'Backspace') {
        gDrag.typed = gDrag.typed.slice(0, -1);
      } else if (e.key === 'Enter') {
        const v = parseFloat(gDrag.typed);
        if (isFinite(v) && v >= 0) {
          gDrag.t = fromD(v);
          gDrag.g = guideFromDrag(gDrag);
          gDrag.typed = '';
          commitGuide();
        }
        e.preventDefault();
        return;
      } else return;
      e.preventDefault();
      e.stopImmediatePropagation();
      gDrag.g = guideFromDrag(gDrag);
      buildGuides();
    },
    true,
  );
}
/* ============================== GUIDES ============================== */
/* dotted reference lines that run along one axis: run 'x' = across the room (pinned by depth z and height y), 'z' = front to back
   (pinned by x and y), 'y' = vertical (pinned by x and z). Stored in world metres; refX / refZ pick the wall the panel measures from */
export const GUIDE_COLORS = ['#3E8FD8', '#E8873A', '#3FB27F', '#C55BC4', '#D9C14A', '#E05A5A'];
export const RUN_NAME = { x: 'across', z: 'front to back', y: 'vertical' };
export let guideSel = null,
  guideTool = false,
  gDrag = null;
export function wallNames() {
  return S.mode === 'indoor'
    ? { left: 'left wall', right: 'right wall', front: 'front wall', back: 'back wall' }
    : S.mode === 'theatre'
      ? { left: 'left side', right: 'right side', front: 'upstage wall', back: 'house back wall' }
      : { left: 'left edge', right: 'right edge', front: 'front edge', back: 'back edge' };
}
export function siteH() {
  return S.mode === 'indoor'
    ? S.room.H
    : S.mode === 'theatre'
      ? thG().H
      : S.mode === 'model' && MODELGEO
        ? MODELGEO.size[1]
        : 10;
}
export function newGuide(run, over = {}) {
  const { W, L } = siteDims();
  return Object.assign(
    {
      id: uid('g'),
      name: 'Guide ' + (S.guides.length + 1),
      run,
      x: +(W / 2).toFixed(3),
      z: +(L / 2).toFixed(3),
      y: 2.4,
      floor: true,
      refX: 'left',
      refZ: 'front',
      color: GUIDE_COLORS[S.guides.length % GUIDE_COLORS.length],
    },
    over,
  );
}
/* the panel's value on one axis: distance from the chosen wall (x, z) or height (y) */
export function gFrom(g, ax) {
  const { W, L } = siteDims();
  return ax === 'x' ? (g.refX === 'right' ? W - g.x : g.x) : ax === 'z' ? (g.refZ === 'back' ? L - g.z : g.z) : g.y;
}
export function gSetFrom(g, ax, v) {
  const { W, L } = siteDims();
  if (ax === 'x') g.x = +(g.refX === 'right' ? W - v : v).toFixed(4);
  else if (ax === 'z') g.z = +(g.refZ === 'back' ? L - v : v).toFixed(4);
  else g.y = +v.toFixed(4);
}
export function guideText(g) {
  const w = wallNames(),
    p = [];
  if (g.run !== 'x') p.push(`${fmtLen(gFrom(g, 'x'))} from ${w[g.refX]}`);
  if (g.run !== 'z') p.push(`${fmtLen(gFrom(g, 'z'))} from ${w[g.refZ]}`);
  if (g.run !== 'y') p.push(g.floor ? 'on the floor' : `${fmtLen(g.y)} high`);
  return p.join(', ');
}
/* a guide's points: floor guides follow the ground (rake, slope, stage deck), raised and vertical ones are straight */
export function guideEnds(g) {
  const { W, L } = siteDims(),
    pad = S.mode === 'outdoor' || S.mode === 'model' ? 2 : 0;
  if (g.run === 'x') return [V(-pad, g.y, g.z), V(W + pad, g.y, g.z)];
  if (g.run === 'z') return [V(g.x, g.y, -pad), V(g.x, g.y, L + pad)];
  return [V(g.x, groundY(g.x, g.z), g.z), V(g.x, Math.max(siteH(), groundY(g.x, g.z) + 1), g.z)];
}
export function guideAt(g, k) {
  const [a, b] = guideEnds(g),
    p = a.lerp(b, k);
  if (g.floor && g.run !== 'y') p.y = groundY(p.x, p.z) + 0.01;
  return p;
}
export function guidePoints(g) {
  if (!g.floor || g.run === 'y') return guideEnds(g);
  const n = 64,
    out = [];
  for (let i = 0; i <= n; i++) out.push(guideAt(g, i / n));
  return out;
}
export function guideLine(pts, color, opacity, solid) {
  const m = solid
    ? new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthTest: false })
    : new THREE.LineDashedMaterial({
        color,
        dashSize: 0.3,
        gapSize: 0.18,
        transparent: true,
        opacity,
        depthTest: false,
      });
  const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), m);
  if (!solid) l.computeLineDistances();
  l.renderOrder = 9;
  l.frustumCulled = false;
  return l;
}
/* the tool's tape: from the wall to the guide, drawn on the floor for floor guides */
export function tapeEnds(d) {
  const A = d.P.clone(),
    B = d.P.clone().addScaledVector(d.a, d.t);
  if (d.g && d.g.floor && d.g.run !== 'y') {
    A.y = groundY(A.x, A.z) + 0.01;
    B.y = groundY(B.x, B.z) + 0.01;
  }
  return [A, B];
}
export function buildGuides() {
  disposeGroup(G.guides);
  (S.guides || []).forEach((g) => {
    const hi = g.id === guideSel || g.id === guideSnap;
    G.guides.add(guideLine(guidePoints(g), new THREE.Color(g.color), hi ? 1 : 0.7));
  });
  if (gDrag && gDrag.g) {
    G.guides.add(guideLine(guidePoints(gDrag.g), TC['--accent'], 1));
    G.guides.add(guideLine(tapeEnds(gDrag), TC['--accent'], 1, true));
  }
}
/* a label on each guide, at the point nearest the orbit target, plus the live tape-measure readout while dragging one out */
export function guideLabels(items) {
  if (S.guideText !== false)
    (S.guides || []).forEach((g) => {
      const [a, b] = guideEnds(g),
        d = b.clone().sub(a),
        k = clamp(controls.target.clone().sub(a).dot(d) / Math.max(1e-9, d.lengthSq()), 0.04, 0.96);
      items.push({
        id: 'g:' + g.id,
        dist: true,
        cls: 'gtag',
        sel: g.id === guideSel,
        pos: guideAt(g, k),
        h: `<i class="d gname" title="Double-click to rename">${esc(g.name)}</i>${esc(guideText(g))}${guideTool || g.id === guideSel ? `<button type="button" class="gx" data-gdel="${g.id}" title="Delete this guide" aria-label="Delete ${esc(g.name)}">×</button>` : ''}`,
      });
    });
  if (gDrag && gDrag.g)
    items.push({
      id: 'g:drag',
      dist: true,
      pos: (([A, B]) => A.lerp(B, 0.5))(tapeEnds(gDrag)),
      h: `<i class="d">${esc(gDrag.from)}</i>${gDrag.typed ? esc(gDrag.typed) + ' ' + S.units + ' ↵' : fmtLen(gDrag.t)}`,
    });
}
export function selectGuide(id) {
  guideSel = id;
  buildGuides();
  if (tab === 'venue') render();
}
export function deleteGuide(id) {
  const g = S.guides.find((x) => x.id === id);
  if (!g) return;
  S.guides = S.guides.filter((x) => x !== g);
  if (guideSel === id) guideSel = null;
  changed('obj');
  render();
  toast(`Deleted ${g.name}`);
}
/* double-click a guide's name in the 3D view to rename it in place: Enter or clicking away keeps it, Esc cancels */
export function renameGuide(tag, g) {
  const nm = tag.querySelector('.gname');
  if (!nm || tag._edit) return;
  tag._edit = true;
  const inp = el('input', 'edin');
  inp.type = 'text';
  inp.value = g.name;
  inp.size = Math.max(8, g.name.length + 2);
  inp.setAttribute('aria-label', 'Guide name');
  nm.replaceWith(inp);
  tag._bw = 0;
  inp.focus();
  inp.select();
  const done = (ok) => {
    if (!tag._edit) return;
    tag._edit = false;
    tag._h = '';
    const v = inp.value.trim();
    if (ok && v && v !== g.name) {
      g.name = v;
      save();
      if (tab === 'venue') render();
    }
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
  inp.addEventListener('blur', () => done(true));
}
export function addGuide(run, over) {
  const g = newGuide(run, over);
  const dup = S.guides.find((x) => sameGuide(x, g));
  if (dup) {
    guideSel = dup.id;
    buildGuides();
    toast(`${dup.name} is already there`);
    if (tab !== 'venue') setTab('venue');
    else render();
    return dup;
  }
  S.guides.push(g);
  guideSel = g.id;
  changed('obj');
  if (tab !== 'venue') setTab('venue');
  else render();
  return g;
}
/* ---------- tape-measure tool: click a wall / screen / floor, drag away from it, release (or click again) to drop a guide ---------- */
export const GUIDE_HINT = 'Guide tool: drag out guides from a wall, screen or the floor (keys below)';
export function setGuideTool(on) {
  guideTool = on;
  if (on && crowdTool) setCrowdTool(null);
  if (on && measTool) setMeasTool(false);
  $('#guideBtn').setAttribute('aria-pressed', on ? 'true' : 'false');
  $('#guideHelp').hidden = !on;
  renderer.domElement.style.cursor = on ? 'crosshair' : '';
  if (!on) cancelGuide();
  $('#hint').textContent = on
    ? GUIDE_HINT
    : 'Drag objects to move them · drag space to orbit · WASD to walk, Q/E down/up, Shift for faster';
}
/* what a click hit: the wall the guide is measured from (axis + unit vector into the room) and the run along that wall.
   A floor or ceiling click measures from the nearest wall, starting under the cursor */
export const roundT = (t) => {
  const st = S.units === 'ft' ? 1 / 12 / FT : 0.01;
  return Math.max(0, Math.round(t / st) * st);
};
export function guideStart(hit, viewDir) {
  const { W, L } = siteDims(),
    w = wallNames(),
    n = hit.n.clone();
  if (n.dot(viewDir) > 0) n.negate();
  let ax = Math.abs(n.y) >= Math.max(Math.abs(n.x), Math.abs(n.z)) ? 'y' : Math.abs(n.x) >= Math.abs(n.z) ? 'x' : 'z';
  const P = hit.point.clone(),
    scr = String(hit.key || '').startsWith('scr:'),
    onFloor = ax === 'y';
  let t = 0;
  if (onFloor) {
    const c = [
      ['x', P.x, 1],
      ['x', W - P.x, -1],
      ['z', P.z, 1],
      ['z', L - P.z, -1],
    ].sort((u, v) => u[1] - v[1])[0];
    ax = c[0];
    t = c[1];
    P[ax] = c[2] > 0 ? 0 : ax === 'x' ? W : L;
    n.set(ax === 'x' ? c[2] : 0, 0, ax === 'z' ? c[2] : 0);
  }
  const a = V(ax === 'x' ? Math.sign(n.x) || 1 : 0, 0, ax === 'z' ? Math.sign(n.z) || 1 : 0);
  P[ax] = +P[ax].toFixed(4);
  const from = ax === 'x' ? w[P.x < W / 2 ? 'left' : 'right'] : scr ? 'screen' : w[P.z < L / 2 ? 'front' : 'back'];
  return {
    P,
    a,
    ax,
    run: ax === 'x' ? 'z' : 'x',
    t: roundT(t),
    typed: '',
    from,
    onFloor,
    y0: hit.point.y,
    refX: P.x < W / 2 ? 'left' : 'right',
    refZ: P.z < L / 2 ? 'front' : 'back',
    moved: false,
    sx: 0,
    sy: 0,
  };
}
/* the guide the tool would drop now: on the floor, t from the wall (or a vertical line there) */
export function guideFromDrag(d) {
  const Q = d.P.clone().addScaledVector(d.a, d.t);
  return {
    id: 'drag',
    name: '',
    run: d.run,
    x: +Q.x.toFixed(4),
    z: +Q.z.toFixed(4),
    y: 0,
    floor: true,
    refX: d.refX,
    refZ: d.refZ,
    color: '#000',
  };
}
/* pick only faces you can see (walls are one-sided, so a ceiling seen from above is skipped) */
export function guideDown(e) {
  setMouse(e);
  const hit = castRay(
    ray.ray.origin,
    ray.ray.direction,
    surfaces.filter((s) => !s.isModel).map((s) => s.mesh),
  );
  if (gDrag) {
    commitGuide();
    return;
  } /* second click of click-move-click */
  if (!hit) {
    toast('Click a wall, screen or the floor to measure from it.');
    return;
  }
  gDrag = guideStart(hit, ray.ray.direction);
  gDrag.sx = e.clientX;
  gDrag.sy = e.clientY;
  gDrag.g = guideFromDrag(gDrag);
  controls.enabled = false;
  renderer.domElement.setPointerCapture(e.pointerId);
  buildGuides();
}
export function guideMove(e) {
  if (!gDrag) return;
  setMouse(e);
  if (Math.hypot(e.clientX - gDrag.sx, e.clientY - gDrag.sy) > 4) gDrag.moved = true;
  if (gDrag.typed) return;
  /* from the floor: follow the cursor across the floor. From a wall: intersect the mouse ray with the plane through the offset
     axis that faces the camera. Either way, read the distance along the axis */
  const a = gDrag.a,
    cd = ray.ray.direction,
    Q = V();
  let pl;
  if (gDrag.onFloor) pl = new THREE.Plane(V(0, 1, 0), -gDrag.y0);
  else {
    const m = cd.clone().sub(a.clone().multiplyScalar(cd.dot(a)));
    if (m.lengthSq() < 1e-6) return;
    pl = new THREE.Plane().setFromNormalAndCoplanarPoint(m.normalize(), gDrag.P);
  }
  if (!ray.ray.intersectPlane(pl, Q)) return;
  gDrag.t = roundT(Q.clone().sub(gDrag.P).dot(a));
  gDrag.g = guideFromDrag(gDrag);
  buildGuides();
}
export function guideUp() {
  if (!gDrag) return;
  if (gDrag.moved && !gDrag.typed) commitGuide(); /* a plain click leaves it following the mouse until the next click */
}
export function commitGuide() {
  const d = gDrag;
  if (!d) return;
  gDrag = null;
  controls.enabled = camMode === 'orbit' || camMode === 'top';
  if (d.t <= 0 && !d.typed) {
    buildGuides();
    return;
  }
  const g = d.g;
  addGuide(g.run, { x: g.x, z: g.z, floor: true, refX: g.refX, refZ: g.refZ, name: `Guide ${S.guides.length + 1}` });
}
export function cancelGuide() {
  if (!gDrag) return;
  gDrag = null;
  controls.enabled = camMode === 'orbit' || camMode === 'top';
  buildGuides();
}
/* ---------- snapping: a dragged object's floor position locks onto guides near it. Floor and vertical guides work like a
   floor plan (any height); a raised guide only grabs objects near its height ---------- */
export function objSpan(kind, o) {
  if (kind === 'proj') {
    const y = lensPos(o).y;
    return [y - 0.6, y + 0.6];
  }
  if (kind === 'scr') {
    const b = groundY(o.x, o.z) + o.elev;
    return [b, b + o.h];
  }
  if (kind === 'rsr') {
    const b = groundY(o.x, o.z);
    return [b, b + o.h];
  }
  const b = personBase(o);
  return [b, b + personH(o)];
}
export function snapToGuides(kind, o, alt) {
  setGuideSnap(null);
  if (!S.snap || alt || !S.guides.length) return;
  const { W, L } = siteDims(),
    tol = clamp(Math.max(W, L) * 0.015, 0.1, 0.5),
    [lo, hi] = objSpan(kind, o);
  let bx = null,
    bz = null;
  for (const g of S.guides) {
    if (g.run !== 'y' && !g.floor && (g.y < lo - 1 || g.y > hi + 1)) continue;
    if (g.run !== 'x') {
      const d = Math.abs(o.x - g.x);
      if (d < tol && (!bx || d < bx.d)) bx = { d, v: g.x, id: g.id };
    }
    if (g.run !== 'z') {
      const d = Math.abs(o.z - g.z);
      if (d < tol && (!bz || d < bz.d)) bz = { d, v: g.z, id: g.id };
    }
  }
  if (bx) {
    o.x = bx.v;
    setGuideSnap(bx.id);
  }
  if (bz) {
    o.z = bz.v;
    setGuideSnap(bz.id);
  }
}
/* ---------- panel: Venue → Guides ---------- */
export function renderGuides() {
  const w = wallNames();
  const s = sec('Guides', [
    btn('+ Across', () => addGuide('x')),
    btn('+ Front–back', () => addGuide('z')),
    btn('+ Vertical', () => addGuide('y')),
  ]);
  s.append(
    el(
      'p',
      'note',
      'Dotted lines on the floor at set distances from the walls, like a floor plan or tape on the deck. Add one here, or turn on Guide in the 3D view and drag one out from a wall, screen or the floor. Dragged projectors, screens, risers and people snap over nearby guides at any height (hold Alt to drag without snapping). To rename a guide, double-click its name in the 3D view, or select it here and change Name.',
    ),
  );
  const list = el('div', 'list');
  S.guides.forEach((g) => {
    const it = el('button', 'item');
    it.type = 'button';
    it.setAttribute('aria-current', g.id === guideSel ? 'true' : 'false');
    const d = el('span', 'dot');
    d.style.background = g.color;
    const mid = el('div');
    mid.style.minWidth = '0';
    mid.append(el('div', 'nm', esc(g.name)), el('div', 'sub', esc(RUN_NAME[g.run] + ' · ' + guideText(g))));
    it.append(d, mid, el('div', 'ro'));
    it.addEventListener('click', () => {
      guideSel = g.id === guideSel ? null : g.id;
      buildGuides();
      render();
    });
    const row = el('div', 'grow'),
      x = btn('×', () => deleteGuide(g.id), 'btn sm danger');
    x.title = 'Delete ' + g.name;
    x.setAttribute('aria-label', 'Delete ' + g.name);
    row.append(it, x);
    list.append(row);
  });
  if (!S.guides.length) list.append(el('p', 'note', 'No guides yet.'));
  s.append(
    list,
    chk(S, 'guideText', 'Show guide measurements in the 3D view', { on: 'none' }),
    chk(S, 'snap', 'Snap dragged objects to guides', { on: 'none' }),
  );
  panel.append(s);
  const g = S.guides.find((x) => x.id === guideSel);
  if (!g) return;
  const e = sec(g.name, [
    btn('Duplicate', () => {
      const c = { ...g, id: uid('g'), name: g.name + ' copy' };
      if (g.run === 'x') c.z = +(g.z + 0.5).toFixed(4);
      else c.x = +(g.x + 0.5).toFixed(4);
      S.guides.push(c);
      guideSel = c.id;
      changed('obj');
      render();
    }),
    btn(
      'Delete',
      () => {
        S.guides = S.guides.filter((x) => x !== g);
        guideSel = null;
        changed('obj');
        render();
      },
      'btn sm danger',
    ),
  ]);
  const gr = el('div', 'grid2');
  const nm = el('input');
  nm.type = 'text';
  nm.id = 'f-' + g.id + '-name';
  nm.value = g.name;
  nm.addEventListener('input', () => {
    g.name = nm.value;
    changed();
  });
  const cl = el('input');
  cl.type = 'color';
  cl.id = 'f-' + g.id + '-color';
  cl.value = g.color;
  cl.style.height = '28px';
  cl.addEventListener('input', () => {
    g.color = cl.value;
    changed('obj');
  });
  gr.append(
    fld('Name', nm),
    fld('Colour', cl),
    fld(
      'Runs',
      sel(
        g,
        'run',
        [
          ['x', 'Across the room'],
          ['z', 'Front to back'],
          ['y', 'Vertical (floor to ceiling)'],
        ],
        { on: 'obj', after: render },
      ),
      { wide: true },
    ),
  );
  /* each pinned value is edited as a distance from the chosen wall */
  const proxy = (ax) => ({
    get v() {
      return gFrom(g, ax);
    },
    set v(val) {
      gSetFrom(g, ax, val);
    },
  });
  if (g.run !== 'x')
    gr.append(
      fld('Across', num(proxy('x'), 'v', { id: 'f-' + g.id + '-x', min: -500, max: 1500 })),
      fld(
        'Measured from',
        sel(
          g,
          'refX',
          [
            ['left', w.left],
            ['right', w.right],
          ],
          { on: 'obj', after: render },
        ),
      ),
    );
  if (g.run !== 'z')
    gr.append(
      fld('Depth', num(proxy('z'), 'v', { id: 'f-' + g.id + '-z', min: -500, max: 1500 })),
      fld(
        'Measured from',
        sel(
          g,
          'refZ',
          [
            ['front', w.front],
            ['back', w.back],
          ],
          { on: 'obj', after: render },
        ),
      ),
    );
  if (g.run !== 'y') {
    const f = el('div', 'fld wide');
    f.append(chk(g, 'floor', 'On the floor (follows rakes and slopes)', { on: 'obj', after: render }));
    gr.append(f);
    if (!g.floor) gr.append(fld('Height', num(g, 'y', { min: -50, max: 300 })));
  }
  e.append(
    gr,
    el(
      'p',
      'note',
      'Guides sit on the floor like a floor plan. Untick “On the floor” to raise one to a fixed height (above the floor datum: the room floor, or the house floor at the front of the stage in a theatre). Changing “Measured from” keeps the guide where it is and just measures it from the other wall.',
    ),
  );
  panel.append(e);
}
