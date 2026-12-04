// The Measure tool: distance between any two points.
import { castRay } from '../scene/beams.js';
import { personLabel } from '../scene/compute.js';
import { V, lensPos, personBase, riserMatrix, screenWorld } from '../scene/geometry.js';
import { personH } from '../scene/objects.js';
import { TC, labelsEl, renderer } from '../scene/three.js';
import { fmtLen } from '../state/bound.js';
import { uid } from '../state/plan.js';
import { save } from '../state/storage.js';
import { S, camera, surfaces, tab } from '../state/live.js';
import { camMode, ray, setMouse } from './camera.js';
import { $, esc, toast } from './dom.js';
import { guideTool, setGuideTool } from './guides.js';
import { typing } from './loop.js';
import { projCenter } from './mounting.js';
import { render } from './panel.js';
import { crowdTool, setCrowdTool } from './panels/crowds.js';
/* runs where this section ran before, in start-up order (called from main.js) */
export function initMeasure() {
  labelsEl.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('[data-mdel]');
    if (!b) return;
    e.stopPropagation();
    e.preventDefault();
    deleteMeasure(b.dataset.mdel);
  });
  window.addEventListener('keydown', (e) => {
    if (!measTool || typing(e) || e.key !== 'Escape') return;
    if (measA) measA = null;
    else setMeasTool(false);
    e.preventDefault();
  });
  $('#measBtn').addEventListener('click', () => setMeasTool(!measTool));
}
/* ============================== MEASURE ============================== */
/* point-to-point tape: click a start and an end. Ends snap to named points on objects (stored by object id, so a measurement follows
   the object when it moves) or land on a wall, screen or the floor (stored as a fixed point). S.measures = [{id, a, b}] */
export const SCR_PTS = [
  [0.5, 0.5, 'centre'],
  [0, 0, 'bottom-left corner'],
  [1, 0, 'bottom-right corner'],
  [0, 1, 'top-left corner'],
  [1, 1, 'top-right corner'],
  [0.5, 0, 'bottom edge'],
  [0.5, 1, 'top edge'],
  [0, 0.5, 'left edge'],
  [1, 0.5, 'right edge'],
];
export const RSR_PTS = [
  [0, 0, 'top centre'],
  [-1, -1, 'top corner'],
  [1, -1, 'top corner'],
  [-1, 1, 'top corner'],
  [1, 1, 'top corner'],
];
export let measTool = false,
  measA = null,
  measHover = null,
  mDown = null;
export function endPos(e) {
  const f = (a) => (a || []).find((o) => o.id === e.id);
  if (e.k === 'proj') {
    const p = f(S.projectors);
    return p ? (e.pt === 'lens' ? lensPos(p) : projCenter(p)) : null;
  }
  if (e.k === 'scr') {
    const s = f(S.screens);
    return s ? screenWorld(s, e.u, e.v).p : null;
  }
  if (e.k === 'rsr') {
    const r = f(S.risers);
    if (!r) return null;
    const [cx, cz] = RSR_PTS[e.c] || RSR_PTS[0];
    return V((cx * r.w) / 2, r.h, (cz * r.d) / 2).applyMatrix4(riserMatrix(r));
  }
  if (e.k === 'ppl') {
    const h = f(S.people);
    return h ? V(h.x, personBase(h) + (e.pt === 'eyes' ? personH(h) - 0.11 : 0), h.z) : null;
  }
  return V(e.x, e.y, e.z);
}
export function endName(e) {
  const f = (a) => (a || []).find((o) => o.id === e.id);
  if (e.k === 'proj') {
    const p = f(S.projectors);
    return p ? `${p.name} ${e.pt === 'lens' ? 'lens' : 'body centre'}` : '';
  }
  if (e.k === 'scr') {
    const s = f(S.screens),
      n = SCR_PTS.find((q) => q[0] === e.u && q[1] === e.v);
    return s ? `${s.name} ${n ? n[2] : 'point'}` : '';
  }
  if (e.k === 'rsr') {
    const r = f(S.risers);
    return r ? `${r.name} ${(RSR_PTS[e.c] || RSR_PTS[0])[2]}` : '';
  }
  if (e.k === 'ppl') {
    const i = S.people.findIndex((o) => o.id === e.id);
    return i < 0 ? '' : `${personLabel(S.people[i], i)} ${e.pt === 'eyes' ? 'eyes' : 'feet'}`;
  }
  return e.t || 'point';
}
export function measAnchors() {
  const out = [];
  S.projectors.forEach((p) => {
    out.push({ k: 'proj', id: p.id, pt: 'lens' }, { k: 'proj', id: p.id, pt: 'body' });
  });
  S.screens.forEach((s) => SCR_PTS.forEach(([u, v]) => out.push({ k: 'scr', id: s.id, u, v })));
  (S.risers || []).forEach((r) => RSR_PTS.forEach((q, c) => out.push({ k: 'rsr', id: r.id, c })));
  S.people.forEach((h) => {
    out.push({ k: 'ppl', id: h.id, pt: 'feet' }, { k: 'ppl', id: h.id, pt: 'eyes' });
  });
  return out;
}
/* what the cursor would pick: the nearest named point within 14 px, otherwise whatever surface is under it */
export function measSnap(e) {
  setMouse(e);
  const r = renderer.domElement.getBoundingClientRect(),
    mx = e.clientX - r.left,
    my = e.clientY - r.top;
  let best = null,
    bd = 14;
  for (const a of measAnchors()) {
    const p = endPos(a);
    if (!p) continue;
    const v = p.clone().project(camera);
    if (v.z > 1 || v.z < -1) continue;
    const d = Math.hypot(((v.x + 1) / 2) * r.width - mx, ((1 - v.y) / 2) * r.height - my);
    if (d < bd) {
      bd = d;
      best = { e: a, pos: p };
    }
  }
  if (best) return best;
  const hit = castRay(
    ray.ray.origin,
    ray.ray.direction,
    surfaces.filter((s) => !s.isModel).map((s) => s.mesh),
  );
  if (!hit) return null;
  const sf = surfaces.find((s) => s.key === hit.key),
    p = hit.point;
  return {
    e: { k: 'pt', x: +p.x.toFixed(4), y: +p.y.toFixed(4), z: +p.z.toFixed(4), t: sf ? sf.label : 'model surface' },
    pos: p.clone(),
  };
}
export function measInfo(a, b) {
  return { tot: a.distanceTo(b), plan: Math.hypot(b.x - a.x, b.z - a.z), rise: Math.abs(b.y - a.y) };
}
/* lines for updateDistances: the tape, its floor/height legs when it slopes, and a small cross at each end */
export function measSegs(seg) {
  if (camMode === 'pov') return;
  const ac = TC['--accent'],
    ed = TC['--edge'];
  const draw = (a, b) => {
    seg(a, b, ac);
    const m = measInfo(a, b);
    if (m.plan > 0.02 && m.rise > 0.02) {
      const lo = a.y < b.y ? a : b,
        hi = lo === a ? b : a,
        c = V(hi.x, lo.y, hi.z);
      seg(lo, c, ed);
      seg(c, hi, ed);
    }
    [a, b].forEach((p) => {
      const k = 0.08;
      seg(p.clone().add(V(-k, 0, 0)), p.clone().add(V(k, 0, 0)), ac);
      seg(p.clone().add(V(0, 0, -k)), p.clone().add(V(0, 0, k)), ac);
      seg(p.clone().add(V(0, -k, 0)), p.clone().add(V(0, k, 0)), ac);
    });
  };
  const keep = S.measures.filter((m) => endPos(m.a) && endPos(m.b));
  if (keep.length !== S.measures.length) {
    S.measures = keep;
    save();
  }
  S.measures.forEach((m) => draw(endPos(m.a), endPos(m.b)));
  if (measTool && measA && measHover) draw(measA.pos, measHover.pos);
  else if (measTool && measHover) {
    const p = measHover.pos,
      k = 0.12;
    seg(p.clone().add(V(-k, 0, 0)), p.clone().add(V(k, 0, 0)), ac);
    seg(p.clone().add(V(0, 0, -k)), p.clone().add(V(0, 0, k)), ac);
    seg(p.clone().add(V(0, -k, 0)), p.clone().add(V(0, k, 0)), ac);
  }
}
export function measText(a, b, ea, eb, id) {
  const m = measInfo(a, b);
  return `<span class="mv" title="${esc(endName(ea) + ' to ' + endName(eb))}">${fmtLen(m.tot)}</span>${m.plan > 0.02 && m.rise > 0.02 ? `<i class="d"> floor ${fmtLen(m.plan)} · height ${fmtLen(m.rise)}</i>` : ''}${id ? `<button type="button" class="gx" data-mdel="${id}" title="Delete this measurement" aria-label="Delete measurement">×</button>` : ''}`;
}
export function measLabels(items) {
  if (camMode === 'pov') return;
  S.measures.forEach((m) => {
    const a = endPos(m.a),
      b = endPos(m.b);
    if (a && b)
      items.push({
        id: 'm:' + m.id,
        dist: true,
        cls: 'mtag',
        pos: a.clone().lerp(b, 0.5),
        h: measText(a, b, m.a, m.b, m.id),
      });
  });
  if (!measTool || !measHover) return;
  if (measA)
    items.push({
      id: 'm:live',
      dist: true,
      pos: measA.pos.clone().lerp(measHover.pos, 0.5),
      h: measText(measA.pos, measHover.pos, measA.e, measHover.e),
    });
  items.push({
    id: 'm:snap',
    dist: true,
    dh: true,
    pos: measHover.pos,
    h: `<i class="d">${esc(endName(measHover.e))}</i>`,
  });
}
export const MEAS_HINT =
  'Measure: click a start point, then an end point · snaps to lenses, screen corners and edges, people, risers · Esc to stop';
export function setMeasTool(on) {
  measTool = on;
  if (on && crowdTool) setCrowdTool(null);
  measA = null;
  measHover = null;
  $('#measBtn').setAttribute('aria-pressed', on ? 'true' : 'false');
  if (on && guideTool) setGuideTool(false);
  renderer.domElement.style.cursor = on ? 'crosshair' : '';
  $('#hint').textContent = on
    ? MEAS_HINT
    : 'Drag objects to move them · drag space to orbit · WASD to walk, Q/E down/up, Shift for faster';
}
/* a click (not a drag, which still orbits) sets the start, then the end */
export function measDown(e) {
  mDown = { x: e.clientX, y: e.clientY };
}
export function measUp(e) {
  if (!measTool || !mDown) return;
  const moved = Math.hypot(e.clientX - mDown.x, e.clientY - mDown.y) > 5;
  mDown = null;
  if (moved) return;
  const s = measSnap(e);
  if (!s) {
    toast('Click a projector, screen, person, wall or the floor.');
    return;
  }
  if (!measA) {
    measA = s;
    return;
  }
  if (s.pos.distanceTo(measA.pos) < 0.005) return;
  S.measures.push({ id: uid('m'), a: measA.e, b: s.e });
  measA = null;
  save();
  if (tab === 'rep') render();
}
export function measMove(e) {
  if (!measTool || e.buttons) return;
  measHover = measSnap(e);
}
export function deleteMeasure(id) {
  S.measures = S.measures.filter((m) => m.id !== id);
  save();
  if (tab === 'rep') render();
}
