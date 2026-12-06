// The frame loop: rebuilds what changed, recomputes brightness, WASD walking and the fast-orbit mode.
import { clamp } from '../core/units.js';
import { compute, stats } from '../scene/compute.js';
import { paint } from '../scene/content.js';
import { V, siteDims } from '../scene/geometry.js';
import { buildObjects } from '../scene/objects.js';
import { buildSurfaces } from '../scene/surfaces.js';
import { G, controls, labelsEl, renderer, scene } from '../scene/three.js';
import { S, camera, draft } from '../state/live.js';
import { camMode, drag, fastCam, personCam, updatePOV } from './camera.js';
import { distLines, updateDistances } from './dimensions.js';
import { placeCard } from './card.js';
import { handleDrag, placeHandles } from './handles.js';
import { $ } from './dom.js';
import { updateLabels } from './labels.js';
import { refreshBound } from './panel.js';
import { updateReadouts } from './readouts.js';
export let lastT, FULL_PR;
/* runs where this section ran before, in start-up order (called from main.js) */
export function initLoop() {
  lastT = performance.now();
  window.addEventListener('keydown', (e) => {
    if (typing(e) || e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if ('wasdqe'.includes(k) && k.length === 1) {
      KEYS.add(k);
      e.preventDefault();
    }
    if (e.key === 'Shift') KEYS.add('shift');
  });
  window.addEventListener('keyup', (e) => {
    const k = e.key.toLowerCase();
    KEYS.delete(k);
    if (e.key === 'Shift') KEYS.delete('shift');
  });
  window.addEventListener('blur', () => KEYS.clear());
  /* ---------- fast orbit: drop the costly layers while the camera moves, restore once it has been still for a moment ---------- */
  FULL_PR = Math.min(2, window.devicePixelRatio || 1);
}
/* ============================== LOOP ============================== */
export const dirty = { surf: true, objs: true, compute: true, color: false };
export let lastQ = null;
/* ---------- WASD walk: moves the camera (and its orbit point) across the floor plane ---------- */
export const KEYS = new Set();
export const typing = (e) => {
  const t = e.target;
  return t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
};
export function walk(dt) {
  if (!KEYS.size || camMode === 'pov' || !$('#modal').hidden) return;
  const fw = (KEYS.has('w') ? 1 : 0) - (KEYS.has('s') ? 1 : 0),
    rt = (KEYS.has('d') ? 1 : 0) - (KEYS.has('a') ? 1 : 0),
    up = (KEYS.has('e') ? 1 : 0) - (KEYS.has('q') ? 1 : 0);
  if (!fw && !rt && !up) return;
  const dir = new THREE.Vector3();
  camera.getWorldDirection(dir);
  let f = V(dir.x, 0, dir.z);
  if (f.lengthSq() < 0.01) {
    const e = camera.matrixWorld.elements;
    f = V(e[4], 0, e[6]);
  }
  f.normalize();
  const r = V(-f.z, 0, f.x);
  const { W, L } = siteDims();
  const sp = clamp(Math.max(W, L) * 0.22, 1.5, 25) * (KEYS.has('shift') ? 3 : 1) * (camMode === 'person' ? 0.35 : 1);
  const mv = f.multiplyScalar(fw).add(r.multiplyScalar(rt));
  if (mv.lengthSq() > 0) mv.normalize();
  mv.y = up;
  mv.multiplyScalar(sp * dt);
  if (camMode === 'person' && personCam) {
    personCam.eye.add(mv);
    personCam.look.add(mv);
  } else {
    camera.position.add(mv);
    controls.target.add(mv);
  }
}
export let lastCam = new THREE.Matrix4();
export let camMoving = false,
  camStill = 0;
export function setLite(on) {
  camMoving = on;
  renderer.setPixelRatio(on ? Math.min(1, FULL_PR) : FULL_PR);
  G.beams.visible = G.outl.visible = !on;
  G.aux.children.forEach((o) => {
    if (o.userData.model) o.visible = !on;
  });
  if (on) distLines.visible = false;
  /* updateDistances restores it */ labelsEl.hidden = on;
}
/* damping keeps nudging the camera by ever smaller amounts after you let go; ignore moves too small to see, or the view
   flips between fast and full detail and flickers */
export function trackCamera(now) {
  camera.updateMatrixWorld();
  const a = camera.matrixWorld.elements,
    b = lastCam.elements,
    tol = 1e-4 * Math.max(1, camera.position.distanceTo(controls.target));
  let moved = false;
  for (let i = 0; i < 16; i++)
    if (Math.abs(a[i] - b[i]) > (i >= 12 ? tol : 1e-5)) {
      moved = true;
      break;
    }
  lastCam.copy(camera.matrixWorld);
  if (moved) camStill = now;
  if (fastCam && moved && !camMoving && !drag && !handleDrag) setLite(true);
  else if (camMoving && (!fastCam || now - camStill > 180)) setLite(false);
}
export function loop() {
  requestAnimationFrame(loop);
  const now = performance.now();
  walk(Math.min(0.1, (now - lastT) / 1000));
  lastT = now;
  const q = draft ? 'draft' : S.quality;
  if (q !== lastQ) {
    lastQ = q;
    dirty.surf = true;
  }
  if (dirty.surf) {
    const keep = S.quality;
    S.quality = q;
    buildSurfaces();
    S.quality = keep;
    dirty.surf = false;
    dirty.compute = true;
  }
  if (dirty.objs) {
    buildObjects();
    dirty.objs = false;
    dirty.compute = true;
  }
  if (dirty.compute) {
    dirty.compute = false;
    dirty.color = false;
    compute();
    if (!drag && !handleDrag) updateReadouts();
    else $('#perf').textContent = `dragging · ${stats.ms.toFixed(0)} ms`;
  } else if (dirty.color) {
    dirty.color = false;
    paint();
  }
  refreshBound();
  updatePOV();
  if (controls.enabled) controls.update();
  trackCamera(now);
  if (camMoving) renderer.render(scene, camera);
  else {
    updateDistances();
    renderer.render(scene, camera);
    updateLabels();
  }
  /* every frame, so the card keeps up with the camera even while fast orbit hides the labels. The handles first: the
     card keeps clear of where they are this frame, not the last */
  placeHandles();
  placeCard();
}
