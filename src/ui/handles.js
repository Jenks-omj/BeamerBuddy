// Handles over the 3D view. The aim dot sits where the selected projector's picture centre lands; drag it and the
// projector turns and tilts so the centre follows the pointer. The projector itself never moves. Escape mid-drag puts
// it back as it was. Everything the dot does can also be typed in the card's Turn and Tilt fields.
import { aimAngles } from '../core/aim.js';
import { castRay, rayBegin, rayEnd } from '../scene/beams.js';
import { PJ, prep } from '../scene/compute.js';
import { lensPos } from '../scene/geometry.js';
import { controls, view } from '../scene/three.js';
import { S, camera, setDraft, surfaces } from '../state/live.js';
import { camMode, ray, setMouse } from './camera.js';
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
const LABEL = "Aim: drag where the picture's centre should land";
const FAR = "Can't aim that far with this lens shift";
/* the held aim dot: { p, id, yaw, pitch, target, hint, pt, key, far, moved }, or null */
export let handleDrag = null;
let dot,
  xy = null,
  cache = {};
/* per projector id, how far along the beam a ring dropped in the sky was, so it stays where it was let go (view only,
   never saved) */
const missAt = new Map();
/* runs where this section ran before, in start-up order (called from main.js) */
export function initHandles() {
  const layer = $('#handles');
  dot = el('button', 'aimdot');
  dot.type = 'button';
  dot.hidden = true;
  dot.setAttribute('aria-label', LABEL);
  dot.title = LABEL;
  layer.append(dot);
  dot.addEventListener('pointerdown', grab);
  dot.addEventListener('pointermove', move);
  dot.addEventListener('pointerup', () => release(false));
  dot.addEventListener('pointercancel', () => release(true));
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
/* each frame: put the dot on the picture centre, in whole pixels, writing the style only when it changes */
export function placeHandles() {
  if (!dot) return;
  const p = shown();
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
function grab(e) {
  if (e.button !== 0 || !e.isPrimary || handleDrag) return;
  const p = shown();
  if (!p) return;
  /* the 3D view's own pick, orbit and deselect never see this press */
  e.preventDefault();
  e.stopPropagation();
  dot.setPointerCapture(e.pointerId);
  handleDrag = {
    p,
    id: e.pointerId,
    yaw: p.yaw,
    pitch: p.pitch,
    target: p.target,
    hint: $('#hint').textContent,
    pt: null,
    key: null,
    far: false,
    moved: false,
    missAt: missAt.get(p.id),
  };
  controls.enabled = false;
  dot.classList.add('on');
}
/* turn and tilt p so its picture centre lands on the world point pt; true when it can */
function aimAt(p, pt) {
  const q = prep()[S.projectors.indexOf(p)];
  if (!q) return true;
  const { yaw, pitch, reached } = aimAngles(pt.clone().sub(lensPos(p)), {
    cx: q.cx,
    cy: q.cy,
    roll: p.roll,
    pitch: p.pitch,
  });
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
function move(e) {
  const h = handleDrag;
  if (!h || e.pointerId !== h.id) return;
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
  const far = !aimAt(h.p, h.pt);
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
  if (dot.hasPointerCapture(h.id)) dot.releasePointerCapture(h.id);
  dot.classList.remove('on');
  controls.enabled = camMode === 'orbit' || camMode === 'top';
  setDraft(false);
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
  if (p.autoMount) {
    applyAutoMount(p);
    /* a new mounting can change roll or shift: aim once more from there */
    aimAt(p, h.pt);
  }
  const scr = h.key && h.key.startsWith('scr:') ? S.screens.find((s) => s.id === h.key.slice(4)) : null;
  if (scr) {
    p.target = scr.id;
    if (h.target !== scr.id) toast(`${p.name} now targets ${scr.name}.`);
  } else {
    p.target = 'auto';
    if (h.target !== 'auto') toast(`${p.name} now targets whatever the beam hits.`);
  }
  changed('obj');
  render();
}
