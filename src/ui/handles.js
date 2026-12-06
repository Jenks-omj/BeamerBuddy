// Handles over the 3D view. The aim dot sits where the selected projector's picture centre lands; drag it and the
// projector turns and tilts so the centre follows the pointer (in Top view it only turns). The projector itself never
// moves. Escape mid-drag puts it back as it was. Everything the dot does can also be typed in the card's Turn and Tilt
// fields, so the handles are left out of the tab order.
import { aimAngles, heightOnVertical, turnAngle } from '../core/aim.js';
import { castRay, rayBegin, rayEnd } from '../scene/beams.js';
import { PJ, prep } from '../scene/compute.js';
import { ceilAt } from '../scene/collide.js';
import { baseAt, lensPos } from '../scene/geometry.js';
import { controls, view } from '../scene/three.js';
import { S, camera, setDraft, surfaces } from '../state/live.js';
import { camMode, ray, setMouse } from './camera.js';
import { fmtLen } from '../state/bound.js';
import { $, el, toast } from './dom.js';
import { guideTool } from './guides.js';
import { dirty } from './loop.js';
import { measTool } from './measure.js';
import { applyAutoMount } from './mounting.js';
import { changed, render } from './panel.js';
import { crowdTool } from './panels/crowds.js';

/* metres along the beam to put the ring when the picture centre hits nothing */
const MISS = 10;
/* the dot's radius in pixels: a 28 px hit target */
const DOT_R = 14;
const LABEL = "Aim: drag where the picture's centre should land (or use Turn and Tilt in the card)";
const FAR = "Can't aim that far with this lens shift";
const HLABEL = 'Height: drag up or down (or use Height in the card)';
/* metres above the lens to put the height arrow, and the least gap left under the ceiling */
const ARROW_UP = 0.6,
  CEIL_GAP = 0.1;
/* the held handle: { kind: 'aim' | 'height', p, id, ... }, or null. The aim dot also keeps yaw, pitch, target, hint, pt,
   key, far, moved; the height arrow keeps h, grab, moved */
export let handleDrag = null;
let dot,
  arrow,
  tag,
  xy = null,
  axy = null,
  cache = {};
/* per projector id, how far along the beam a ring dropped in the sky was, so it stays where it was let go (view only,
   never saved) */
const missAt = new Map();
/* runs where this section ran before, in start-up order (called from main.js) */
export function initHandles() {
  const layer = $('#handles');
  dot = el('button', 'aimdot');
  dot.type = 'button';
  dot.tabIndex = -1;
  dot.hidden = true;
  dot.setAttribute('aria-label', LABEL);
  dot.title = LABEL;
  layer.append(dot);
  wire(dot, grab, move);
  arrow = el('button', 'hhandle');
  arrow.type = 'button';
  arrow.tabIndex = -1;
  arrow.hidden = true;
  arrow.setAttribute('aria-label', HLABEL);
  arrow.title = HLABEL;
  arrow.append(el('span', 'hglyph'));
  tag = el('span', 'hlabel');
  tag.setAttribute('aria-hidden', 'true');
  tag.hidden = true;
  arrow.append(tag);
  layer.append(arrow);
  wire(arrow, grabHeight, moveHeight);
  /* capture: Escape mid-drag is ours alone, before the card or a tool can take it */
  window.addEventListener(
    'keydown',
    (e) => {
      if (!handleDrag || e.key !== 'Escape') return;
      e.preventDefault();
      e.stopPropagation();
      release(true);
    },
    true,
  );
}
/* a handle button's press, move, release and cancel events */
function wire(btn, down, move) {
  btn.addEventListener('pointerdown', down);
  btn.addEventListener('pointermove', move);
  btn.addEventListener('pointerup', () => release(false));
  btn.addEventListener('pointercancel', () => release(true));
  /* the hold lost some other way (the handle hidden, say): put things back, so orbit and picking never stay off */
  btn.addEventListener('lostpointercapture', (e) => {
    if (handleDrag && e.pointerId === handleDrag.id) release(true);
  });
}
/* the part of a press every handle shares: the 3D view's own pick, orbit and deselect never see it, the pointer is
   held, and the camera stays still until let go */
function hold(btn, e, state) {
  e.preventDefault();
  e.stopPropagation();
  btn.setPointerCapture(e.pointerId);
  handleDrag = { id: e.pointerId, ...state };
  controls.enabled = false;
  btn.classList.add('on');
}
/* the selected projector, when its aim dot should show: Orbit or Top view, and no floor tool in use */
function shown() {
  if (!S.sel || S.sel.kind !== 'proj') return null;
  if (camMode !== 'orbit' && camMode !== 'top') return null;
  if (guideTool || measTool || crowdTool) return null;
  return S.projectors.find((p) => p.id === S.sel.id) || null;
}
/* where p's picture centre lands: { pt, miss }. Cast again only when the light calculation or the surfaces change */
function centre(p) {
  if (cache.pj === PJ && cache.sf === surfaces && cache.p === p) return cache;
  const q = PJ.find((x) => x.p === p);
  if (!q) return null;
  const d = q.f.clone().addScaledVector(q.r, q.cx).addScaledVector(q.u, q.cy).normalize();
  const ms = rayBegin();
  const hit = castRay(q.L, d, ms);
  rayEnd(ms);
  const far = missAt.get(p.id) || MISS;
  cache = { pj: PJ, sf: surfaces, p, pt: hit ? hit.point.clone() : q.L.clone().addScaledVector(d, far), miss: !hit };
  return cache;
}
/* the aim dot's centre in view pixels, { x, y, r }, or null when it is hidden */
export function aimDotXY() {
  return xy;
}
/* the height arrow's centre in view pixels, { x, y, r }, or null when it is hidden */
export function arrowXY() {
  return axy;
}
/* each frame: put the dot on the picture centre, in whole pixels, writing the style only when it changes */
export function placeHandles() {
  if (!dot) return;
  const p = shown();
  placeArrow(p);
  const c = p && centre(p);
  let at = null;
  if (c) {
    const v = c.pt.clone().project(camera);
    if (v.z > -1 && v.z < 1 && Math.abs(v.x) <= 1 && Math.abs(v.y) <= 1) {
      const r = view.getBoundingClientRect();
      at = { x: Math.round(((v.x + 1) / 2) * r.width), y: Math.round(((1 - v.y) / 2) * r.height), r: DOT_R };
    }
  }
  /* a held dot stays put while it is off the view, so the drag is never dropped */
  if (!at && handleDrag) return;
  xy = at;
  if (dot.hidden !== !at) dot.hidden = !at;
  if (!at) return;
  if (dot.classList.contains('miss') !== c.miss) dot.classList.toggle('miss', c.miss);
  if (dot._x !== at.x) {
    dot.style.left = at.x + 'px';
    dot._x = at.x;
  }
  if (dot._y !== at.y) {
    dot.style.top = at.y + 'px';
    dot._y = at.y;
  }
}
/* the height arrow sits 0.6 m above the lens, in Orbit view only (in Top view up and down point at the camera) */
function placeArrow(p) {
  let at = null;
  if (p && camMode === 'orbit') {
    const v = lensPos(p)
      .setY(lensPos(p).y + ARROW_UP)
      .project(camera);
    if (v.z > -1 && v.z < 1 && Math.abs(v.x) <= 1 && Math.abs(v.y) <= 1) {
      const r = view.getBoundingClientRect();
      at = { x: Math.round(((v.x + 1) / 2) * r.width), y: Math.round(((1 - v.y) / 2) * r.height) };
    }
  }
  /* a held arrow stays put while it is off the view, so the drag is never dropped */
  if (!at && handleDrag && handleDrag.kind === 'height') return;
  axy = at && { ...at, r: DOT_R };
  if (arrow.hidden !== !at) arrow.hidden = !at;
  if (!at) return;
  if (arrow._x !== at.x) {
    arrow.style.left = at.x + 'px';
    arrow._x = at.x;
  }
  if (arrow._y !== at.y) {
    arrow.style.top = at.y + 'px';
    arrow._y = at.y;
  }
}
function grab(e) {
  if (e.button !== 0 || !e.isPrimary || handleDrag) return;
  const p = shown();
  if (!p) return;
  hold(dot, e, {
    kind: 'aim',
    p,
    yaw: p.yaw,
    pitch: p.pitch,
    target: p.target,
    hint: $('#hint').textContent,
    pt: null,
    key: null,
    far: false,
    moved: false,
    missAt: missAt.get(p.id),
  });
}
/* the lens height the pointer's ray reads off the vertical line through the projector, or null when it can't */
function readHeight(p) {
  return heightOnVertical(ray.ray.origin, ray.ray.direction, p.x, p.z);
}
function grabHeight(e) {
  if (e.button !== 0 || !e.isPrimary || handleDrag) return;
  const p = shown();
  if (!p || camMode !== 'orbit') return;
  setMouse(e);
  const y0 = readHeight(p);
  hold(arrow, e, { kind: 'height', p, h: p.h, grab: y0 == null ? 0 : lensPos(p).y - y0, moved: false });
  tag.textContent = fmtLen(p.h);
  tag.hidden = false;
}
function moveHeight(e) {
  const h = handleDrag;
  if (!h || h.kind !== 'height' || e.pointerId !== h.id) return;
  setMouse(e);
  const y = readHeight(h.p);
  if (y == null) return;
  const base = baseAt(h.p.x, h.p.z, h.p.lvl),
    top = ceilAt(),
    hi = Number.isFinite(top) ? Math.max(0, top - base - CEIL_GAP) : Infinity;
  const nh = Math.round(Math.min(Math.max(y + h.grab - base, 0), hi) * 1000) / 1000;
  tag.textContent = fmtLen(nh);
  if (nh === h.p.h) return;
  h.p.h = nh;
  h.moved = true;
  setDraft(true);
  dirty.objs = true;
  dirty.compute = true;
}
/* turn and tilt p so its picture centre lands on the world point pt (with turnOnly, turn it toward pt and keep its
   tilt); true when it can */
function aimAt(p, pt, turnOnly) {
  const q = prep()[S.projectors.indexOf(p)];
  if (!q) return true;
  const o = { cx: q.cx, cy: q.cy, roll: p.roll, pitch: p.pitch, yaw: p.yaw };
  const d = pt.clone().sub(lensPos(p));
  if (turnOnly) {
    p.yaw = turnAngle(d, o).yaw;
    return true;
  }
  const { yaw, pitch, reached } = aimAngles(d, o);
  p.yaw = yaw;
  p.pitch = pitch;
  return reached;
}
/* a point on the pointer's ray when it hits nothing (the sky, say): MISS metres from the lens where the ray passes that
   close, else the ray's nearest point to the lens. The ring is then drawn that far along the beam, under the pointer.
   Not MISS from the camera: in Orbit view the camera is often further than that from everything */
function missPoint({ origin, direction }, L) {
  const w = origin.clone().sub(L),
    b = w.dot(direction),
    disc = b * b - w.lengthSq() + MISS * MISS;
  return origin.clone().addScaledVector(direction, Math.max(0, disc >= 0 ? -b + Math.sqrt(disc) : -b));
}
/* where the pointer's ray meets the floor level under p, or null when it doesn't */
function floorPoint(p) {
  const pt = new THREE.Vector3();
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -baseAt(p.x, p.z, p.lvl));
  return ray.ray.intersectPlane(plane, pt);
}
function move(e) {
  const h = handleDrag;
  if (!h || h.kind !== 'aim' || e.pointerId !== h.id) return;
  setMouse(e);
  /* the surfaces facing the camera, as the measure and guide tools see them */
  const hit = castRay(
    ray.ray.origin,
    ray.ray.direction,
    surfaces.filter((s) => !s.isModel).map((s) => s.mesh),
  );
  const L = lensPos(h.p);
  h.pt = hit ? hit.point.clone() : missPoint(ray.ray, L);
  if (!hit) missAt.set(h.p.id, h.pt.distanceTo(L));
  h.key = hit ? hit.key : null;
  h.moved = true;
  /* Top view looks straight down, so up and down can't be shown: the dot only turns the projector, toward the
     pointer's spot on the floor under it, and the tilt stays as it is */
  h.turn = camMode === 'top' ? floorPoint(h.p) || h.pt : null;
  const far = !aimAt(h.p, h.turn || h.pt, !!h.turn);
  if (far !== h.far) {
    h.far = far;
    $('#hint').textContent = far ? FAR : h.hint;
  }
  setDraft(true);
  dirty.objs = true;
  dirty.compute = true;
}
/* let go: keep the new aim (and say what it targets now), or with cancel put the projector back as it was */
function release(cancel) {
  const h = handleDrag;
  if (!h) return;
  handleDrag = null;
  const btn = h.kind === 'height' ? arrow : dot;
  if (btn.hasPointerCapture(h.id)) btn.releasePointerCapture(h.id);
  btn.classList.remove('on');
  controls.enabled = camMode === 'orbit' || camMode === 'top';
  setDraft(false);
  if (h.kind === 'height') {
    tag.hidden = true;
    const p = h.p;
    if (cancel || !h.moved) {
      p.h = h.h;
      dirty.objs = true;
      dirty.compute = true;
      return;
    }
    if (p.autoMount) applyAutoMount(p);
    changed('obj');
    render();
    return;
  }
  if (h.far) $('#hint').textContent = h.hint;
  const p = h.p;
  if (cancel || !h.moved) {
    p.yaw = h.yaw;
    p.pitch = h.pitch;
    p.target = h.target;
    if (h.missAt) missAt.set(p.id, h.missAt);
    else missAt.delete(p.id);
    dirty.objs = true;
    dirty.compute = true;
    return;
  }
  /* the new target first, so auto mounting is checked against it */
  const scr = h.key && h.key.startsWith('scr:') ? S.screens.find((s) => s.id === h.key.slice(4)) : null;
  if (scr) {
    p.target = scr.id;
    if (h.target !== scr.id) toast(`${p.name} now targets ${scr.name}.`);
  } else {
    p.target = 'auto';
    if (h.target !== 'auto') toast(`${p.name} now targets whatever the beam hits.`);
  }
  if (p.autoMount) {
    applyAutoMount(p);
    /* a new mounting can change roll or shift: aim once more from there, with the optics worked out afresh */
    aimAt(p, h.turn || h.pt, !!h.turn);
  }
  changed('obj');
  render();
}
