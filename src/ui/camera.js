// Camera modes, picking and dragging objects in the 3D view, and the view toolbar buttons.
import { D2R, clamp } from '../core/units.js';
import { PJ, personLabel } from '../scene/compute.js';
import { V, baseAt, groundY, personBase, screenWorld, siteDims, slope } from '../scene/geometry.js';
import { MODELGEO } from '../scene/model.js';
import { sweep } from '../core/collide.js';
import { PROJ_CLR, SCR_CLR, dragPoints, startsInside, venueHit } from '../scene/collide.js';
import { personH } from '../scene/objects.js';
import { OCAM, PCAM, controls, fitCam, renderer, viewAspect } from '../scene/three.js';
import { save } from '../state/storage.js';
import { S, camera, pickables, setCamera, setDraft, setGuideSnap } from '../state/live.js';
import { $, VIEW_HINT, toast } from './dom.js';
import { guideDown, guideMove, guideTool, guideUp, setGuideTool, snapToGuides } from './guides.js';
import { handleDrag } from './handles.js';
import { dirty } from './loop.js';
import { measDown, measMove, measTool, measUp } from './measure.js';
import { applyAutoMount } from './mounting.js';
import { changed, render, select } from './panel.js';
import { crowdDown, crowdMove, crowdTool, crowdUp } from './panels/crowds.js';
/* runs where this section ran before, in start-up order (called from main.js) */
export function initCamera() {
  document.querySelectorAll('#camSeg button').forEach((b) => b.addEventListener('click', () => setCam(b.dataset.v)));
  renderer.domElement.addEventListener('pointerdown', (e) => {
    /* a held handle owns the pointer: a second touch neither picks nor orbits */
    if (camMode === 'pov' || camMode === 'person' || handleDrag) return;
    if (guideTool) {
      guideDown(e);
      return;
    }
    if (measTool) {
      measDown(e);
      return;
    }
    if (crowdTool) {
      crowdDown(e);
      return;
    }
    setMouse(e);
    const hit = ray.intersectObjects(pickables, false)[0];
    if (!hit) {
      /* only the main button's click deselects: a right-click or a second touch on empty space does not */
      if (e.button === 0 && e.isPrimary) emptyDown = { x: e.clientX, y: e.clientY, t: performance.now() };
      return;
    }
    const pk = hit.object.userData.pick;
    const arr =
      pk.kind === 'proj' ? S.projectors : pk.kind === 'scr' ? S.screens : pk.kind === 'rsr' ? S.risers : S.people;
    const obj = arr.find((o) => o.id === pk.id);
    if (!obj) return;
    const by =
      pk.kind === 'proj' ? baseAt(obj.x, obj.z, obj.lvl) : pk.kind === 'ppl' ? personBase(obj) : groundY(obj.x, obj.z);
    const plane = S.mode === 'outdoor' ? groundPlane() : new THREE.Plane(V(0, 1, 0), -by);
    const gp = V();
    if (!ray.ray.intersectPlane(plane, gp)) return;
    const walls = (pk.kind === 'proj' || pk.kind === 'scr') && !obj.pastWalls && !startsInside(obj, pk.kind);
    drag = { plane, pk, obj, ox: obj.x - gp.x, oz: obj.z - gp.z, moved: false, id: e.pointerId, walls };
    controls.enabled = false;
    renderer.domElement.setPointerCapture(e.pointerId);
    if (!S.sel || S.sel.id !== obj.id) select(pk.kind, obj.id);
  });
  renderer.domElement.addEventListener('pointermove', guideMove);
  renderer.domElement.addEventListener('pointermove', measMove);
  renderer.domElement.addEventListener('pointerup', measUp);
  renderer.domElement.addEventListener('pointermove', crowdMove);
  renderer.domElement.addEventListener('pointerup', crowdUp);
  renderer.domElement.addEventListener('pointermove', (e) => {
    if (!drag) return;
    setMouse(e);
    const gp = V();
    if (!ray.ray.intersectPlane(drag.plane, gp)) return;
    const { W, L } = siteDims();
    const pad = S.mode === 'outdoor' ? 50 : S.mode === 'model' ? 20 : 0;
    moveTo(clamp(gp.x + drag.ox, -pad, W + pad), clamp(gp.z + drag.oz, -pad, L + pad));
    const bx = drag.obj.x,
      bz = drag.obj.z;
    snapToGuides(drag.pk.kind, drag.obj, e.altKey);
    /* a guide snap can't jump a wall either */
    if (drag.walls && (drag.obj.x !== bx || drag.obj.z !== bz)) {
      const sx = drag.obj.x,
        sz = drag.obj.z;
      drag.obj.x = bx;
      drag.obj.z = bz;
      moveTo(sx, sz);
    }
    drag.moved = true;
    setDraft(true);
    if (drag.pk.kind === 'scr' || drag.pk.kind === 'rsr') {
      dirty.surf = true;
    }
    dirty.objs = true;
    dirty.compute = true;
  });
  renderer.domElement.addEventListener('pointerup', endDrag);
  /* a click (not an orbit drag) on empty space deselects */
  renderer.domElement.addEventListener('pointerup', (e) => {
    const d = emptyDown;
    emptyDown = null;
    if (!d || !S.sel) return;
    if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 4 && performance.now() - d.t < 400) select(S.sel.kind, null);
  });
  renderer.domElement.addEventListener('pointercancel', () => (emptyDown = null));
  renderer.domElement.addEventListener('pointercancel', endDrag);
  $('#guideBtn').addEventListener('click', () => setGuideTool(!guideTool));
  try {
    fastCam = localStorage.getItem('throwline:fastcam') !== '0';
  } catch (e) {}
  $('#fastBtn').setAttribute('aria-pressed', fastCam);
  $('#fastBtn').addEventListener('click', () => {
    fastCam = !fastCam;
    $('#fastBtn').setAttribute('aria-pressed', fastCam);
    try {
      localStorage.setItem('throwline:fastcam', fastCam ? '1' : '0');
    } catch (e) {}
  });
  $('#beamBtn').addEventListener('click', () => {
    S.beams = !S.beams;
    $('#beamBtn').setAttribute('aria-pressed', S.beams);
    dirty.compute = true;
    save();
  });
}
/* ============================== CAMERA, PICKING, DRAG ============================== */
export let camMode = 'orbit';
export function frameScene(top, aspect = viewAspect()) {
  const { W, L } = siteDims();
  const H =
    S.mode === 'indoor'
      ? S.room.H
      : S.mode === 'theatre'
        ? S.th.houseH
        : S.mode === 'model' && MODELGEO
          ? MODELGEO.size[1]
          : 10;
  const c = V(W / 2, H * 0.35, L / 2);
  controls.target.copy(c);
  const D = Math.max(W, L);
  if (top) {
    /* straight down, front wall (z = 0) at the top; fit the whole site with a margin */
    c.y = 0;
    controls.target.copy(c);
    camera.position.set(W / 2, H + D + 20, L / 2 + 0.001);
    camera.up.set(0, 1, 0);
    camera.userData.vh = Math.max(L, W / aspect) * 1.3;
    camera.zoom = 1;
    fitCam(camera, aspect);
  } else {
    camera.position.set(W * 1.05, H * 1.6 + D * 0.35, L * 1.35);
    camera.up.set(0, 1, 0);
    camera.fov = 50;
    camera.updateProjectionMatrix();
  }
  if (controls.object === camera) controls.update();
}
export function setCam(m) {
  camMode = m;
  document
    .querySelectorAll('#camSeg button')
    .forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === m ? 'true' : 'false'));
  controls.enabled = m !== 'pov' && m !== 'person';
  /* Top: plan camera, left-drag pans instead of orbiting so the plan stays square */
  const want = m === 'top' ? OCAM : PCAM;
  if (camera !== want) {
    setCamera(want);
    controls.object = want;
  }
  controls.enableRotate = m !== 'top';
  controls.mouseButtons.LEFT = m === 'top' ? THREE.MOUSE.PAN : THREE.MOUSE.ROTATE;
  controls.touches.ONE = m === 'top' ? THREE.TOUCH.PAN : THREE.TOUCH.ROTATE;
  if (m === 'orbit') frameScene(false);
  if (m === 'top') frameScene(true);
  if (m === 'pov') {
    const p = (S.sel && S.sel.kind === 'proj' && S.projectors.find((x) => x.id === S.sel.id)) || S.projectors[0];
    if (!p) {
      toast('Add a projector first');
      setCam('orbit');
      return;
    }
    povId = p.id;
    $('#hint').textContent = `Looking through ${p.name}’s lens · choose Orbit to leave`;
  } else if (m !== 'person') $('#hint').textContent = VIEW_HINT;
}
export let povId = null,
  personCam = null;
export function personView(h) {
  const H = personH(h);
  const eye = V(h.x, personBase(h) + H - 0.11, h.z);
  const s = S.screens[0];
  const look = s ? screenWorld(s, 0.5, 0.5).p : V(h.x, eye.y, 0);
  personCam = { eye, look };
  setCam('person');
  $('#hint').textContent = `Eye-level view from ${personLabel(h, S.people.indexOf(h))} · choose Orbit to leave`;
}
export function updatePOV() {
  if (camMode === 'pov') {
    const q = PJ.find((x) => x.p.id === povId);
    if (!q) {
      setCam('orbit');
      return;
    }
    camera.position.copy(q.L);
    camera.up.copy(q.u);
    camera.lookAt(q.L.clone().add(q.f));
    const ha = Math.max(Math.abs(q.cy + q.Hc / 2), Math.abs(q.cy - q.Hc / 2)),
      wa = Math.max(Math.abs(q.cx + q.Wc / 2), Math.abs(q.cx - q.Wc / 2));
    const need = Math.max(ha, wa / camera.aspect);
    camera.fov = clamp((2 * Math.atan(need * 1.12)) / D2R, 5, 150);
    camera.updateProjectionMatrix();
  }
  if (camMode === 'person' && personCam) {
    camera.position.copy(personCam.eye);
    camera.up.set(0, 1, 0);
    camera.lookAt(personCam.look);
    camera.fov = 62;
    camera.updateProjectionMatrix();
  }
}
export const ray = new THREE.Raycaster(),
  mouse = new THREE.Vector2();
export function setMouse(e) {
  const r = renderer.domElement.getBoundingClientRect();
  mouse.x = ((e.clientX - r.left) / r.width) * 2 - 1;
  mouse.y = -((e.clientY - r.top) / r.height) * 2 + 1;
  ray.setFromCamera(mouse, camera);
}
export function groundPlane() {
  const s = slope(),
    d = S.site.dir * D2R;
  const { W, L } = siteDims();
  const n = V(-s * Math.sin(d), 1, -s * Math.cos(d)).normalize();
  return new THREE.Plane().setFromNormalAndCoplanarPoint(n, V(W / 2, 0, L / 2));
}
export let drag = null;
let emptyDown = null;
/* move the dragged object toward (x, z); a projector or screen stops at walls and slides along them */
function moveTo(x, z) {
  const o = drag.obj,
    k = drag.pk.kind;
  const hit = drag.walls && venueHit(k === 'proj' ? PROJ_CLR : SCR_CLR);
  if (hit) {
    const { y, pts } = dragPoints(o, k);
    const r = sweep({ x: o.x, y, z: o.z }, { x, y, z }, hit, pts);
    x = r.x;
    z = r.z;
  }
  o.x = +x.toFixed(3);
  o.z = +z.toFixed(3);
}
export const endDrag = () => {
  guideUp();
  if (!drag) return;
  const was = drag;
  drag = null;
  setGuideSnap(null);
  controls.enabled = camMode === 'orbit' || camMode === 'top';
  setDraft(false);
  if (was.moved) {
    if (was.pk.kind === 'proj' && was.obj.autoMount) applyAutoMount(was.obj);
    changed(was.pk.kind === 'scr' || was.pk.kind === 'rsr' ? 'surf' : 'obj');
    render();
  }
};
export let fastCam = true;
