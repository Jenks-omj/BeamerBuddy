// Locking a projector to a screen: auto-place it, then keep it filling that screen whenever the screen (or the
// projector's own body, lens or picture shape) changes. The least disruptive change comes from core/follow.js; this
// builds its input from the live plan and writes the result back. Planning estimates: confirm lens choice with the
// manufacturers' calculators.
import { shiftSpec } from '../core/catalog/shift.js';
import { follow, placeFor, reasonText } from '../core/follow.js';
import { v3 } from '../core/vec3.js';
import { prep } from '../scene/compute.js';
import { projClear } from '../scene/collide.js';
import { HF, MODELGEO } from '../scene/model.js';
import { baseAt, chordHOf, chordOf, lensPos, screenMatrix, screenWorld, siteDims, thG } from '../scene/geometry.js';
import { fmtLen, lensOf, modelOf, toD } from '../state/bound.js';
import { save } from '../state/storage.js';
import { S } from '../state/live.js';
import { toast } from './dom.js';
import { dirty } from './loop.js';
import { applyAutoMount } from './mounting.js';
import { changed, render } from './panel.js';

const SIG = new Map(), // projector id → what it last followed (not saved)
  NOTE = new Map(),
  STATE = new Map(),
  TOASTED = new Map();
const UV = [0, 0.5, 1];
const toV = (p) => v3(p.x, p.y, p.z);
const screenOf = (p) => (p.lock ? S.screens.find((s) => s.id === p.lock.screen) : null);

function ceilAt() {
  if (S.mode === 'theatre') return thG().H;
  if (S.mode === 'outdoor' || S.mode === 'model') return Infinity;
  return S.room.H;
}
/* the plain-number input core/follow.js works on */
export function lockInput(p, s) {
  const q = prep().find((x) => x.p === p);
  const M = screenMatrix(s);
  const pts = [];
  for (const u of UV) for (const w of UV) pts.push(toV(screenWorld(s, u, w, M).p));
  const mid = screenWorld(s, 0.5, 0.5, M);
  const { W, L } = siteDims();
  return {
    L: toV(lensPos(p)),
    yaw: p.yaw,
    pitch: p.pitch,
    roll: p.roll,
    zoom: p.zoom,
    shiftH: p.shiftH,
    shiftV: p.shiftV,
    range: [q.a, q.b],
    asp: q.asp,
    kw: q.Wc / q.W1,
    kh: q.Hc / q.W1,
    ss: shiftSpec(modelOf(p), lensOf(p)),
    pts,
    c: toV(mid.p),
    n: toV(mid.n),
    sw: chordOf(s),
    sh: chordHOf(s),
    lock: p.lock,
    floorAt: (x, z) => baseAt(x, z, p.lvl),
    ceilAt,
    bounds: { x0: 0, x1: W, z0: 0, z1: L },
    clear: p.pastWalls ? null : (P) => projClear(P, mid.p),
  };
}
/* the screen's shape and place and the projector's own spec: a change to any of these re-runs it. Lock settings re-run
   it through refollow() once committed, so typing "25" doesn't follow at "2" on the way */
function sigOf(p, s) {
  const M = screenMatrix(s),
    r = (x) => Math.round(x * 1e4);
  const g = [];
  for (const u of UV)
    for (const w of UV) {
      const P = screenWorld(s, u, w, M).p;
      g.push(r(P.x), r(P.y), r(P.z));
    }
  const n = screenWorld(s, 0.5, 0.5, M).n;
  g.push(r(n.x), r(n.y), r(n.z));
  return [g.join(','), p.model, p.lens, p.content, p.roll, p.cMin, p.cMax, p.cRw, p.cRh].join('|');
}
const r2 = (x) => +x.toFixed(2),
  r3 = (x) => +x.toFixed(3);
function writePose(p, r) {
  p.zoom = r.zoom;
  p.shiftH = r2(r.shiftH);
  p.shiftV = r2(r.shiftV);
  p.yaw = r2(r.yaw);
  p.pitch = r2(r.pitch);
  if (r.L) {
    p.x = r3(r.L.x);
    p.z = r3(r.L.z);
    p.h = r3(r.L.y - baseAt(r.L.x, r.L.z, p.lvl));
  }
}
const STEP = {
  zoom: 'zoom adjusted',
  shift: 'zoom and lens shift adjusted',
  aim: 'zoom, lens shift and aim adjusted',
};
/* a follow changed the projector: show the new values in its open fields, leaving the one being typed in alone */
function refreshInputs(p) {
  for (const k of ['x', 'z', 'h', 'yaw', 'pitch', 'shiftH', 'shiftV']) {
    const i = document.getElementById(`f-${p.id}-${k}`);
    if (!i || i === document.activeElement) continue;
    i.value = k === 'x' || k === 'z' || k === 'h' ? +toD(p[k]).toFixed(3) : p[k];
  }
}
/* write a follow result back into the projector and say what changed */
function apply(p, s, r) {
  if (r.kind === 'none') {
    STATE.set(p.id, { ok: false, reason: r.reason });
    NOTE.set(p.id, `Can't keep filling ${s.name} from here: ${reasonText(r.reason, p.lock.maxOff)}.`);
    return false;
  }
  writePose(p, r);
  STATE.set(p.id, { ok: true });
  let t =
    r.kind === 'move'
      ? `Following ${s.name}: moved ${fmtLen(r.moved)} to keep filling it.`
      : `Following ${s.name}: ${STEP[r.step]}.`;
  if (p.ks && r.off > 1) t += ' Keystone squares the picture.';
  NOTE.set(p.id, t);
  if (r.kind === 'move') {
    const now = Date.now();
    if (!(now - (TOASTED.get(p.id) || 0) < 3000)) {
      TOASTED.set(p.id, now);
      toast(`${p.name}: moved ${fmtLen(r.moved)} to keep filling ${s.name}.`);
    }
  }
  return true;
}
const lockFor = (p, s) => ({
  screen: s.id,
  tilt: 'free',
  tiltDeg: p.pitch,
  pan: 'free',
  panDeg: p.yaw,
  maxOff: 15,
});
/* square to the screen at the middle of the zoom range, then lock */
export function placeAndLock(p, screenId) {
  const s = S.screens.find((x) => x.id === screenId);
  if (!s) return;
  if (p.autoMount) applyAutoMount(p, true);
  p.lock = lockFor(p, s);
  const P = placeFor(lockInput(p, s));
  writePose(p, P);
  p.lock.tiltDeg = p.pitch;
  p.lock.panDeg = p.yaw;
  p.target = s.id;
  if (p.h < 0)
    toast(
      `Level, ${p.name} would need its lens ${fmtLen(-p.h)} below the floor. Try ceiling mounting or a smaller image.`,
    );
  const L = lensPos(p);
  const twin = S.projectors.find((o) => o !== p && o.lock && o.lock.screen === s.id && lensPos(o).distanceTo(L) < 0.3);
  if (twin) toast(`${twin.name} is already locked to ${s.name} at this spot; they would share it.`);
  STATE.set(p.id, { ok: true });
  const inVenue = P.inside !== false || P.moved != null;
  NOTE.set(
    p.id,
    P.faceUp
      ? `Aimed at ${s.name}, which faces up or down, and locked.`
      : P.inside !== false
        ? `Placed square to ${s.name} at the middle of its zoom range, and locked.`
        : inVenue
          ? `The ideal spot for ${s.name} is outside the venue, so it's at the nearest spot inside that fills it, and locked.`
          : `No spot inside the venue fills ${s.name}. It's at the ideal spot, outside the venue, and locked.`,
  );
  if (!inVenue) toast(`No spot inside the venue lets ${p.name} fill ${s.name}. Try another lens or a smaller screen.`);
  SIG.set(p.id, sigOf(p, s));
  changed('obj');
  render();
}
/* lock where it stands: only zoom, shift and the free aim may change now */
export function lockHere(p, screenId) {
  const s = S.screens.find((x) => x.id === screenId);
  if (!s) return;
  p.lock = lockFor(p, s);
  p.target = s.id;
  const r = follow(lockInput(p, s), { allowMove: false, ignoreMaxOff: true });
  if (!apply(p, s, r)) toast(`${p.name} doesn't fill ${s.name} from here: ${reasonText(r.reason, p.lock.maxOff)}.`);
  else {
    NOTE.set(p.id, `Locked to ${s.name} where it stands.`);
    if (r.off > p.lock.maxOff)
      toast(
        `${p.name} is ${r.off.toFixed(0)}° off-square, past the ${p.lock.maxOff}° limit. It stays here for now, and moves inside the limit the next time ${s.name} changes.`,
      );
  }
  p.lock.tiltDeg = p.pitch;
  p.lock.panDeg = p.yaw;
  SIG.set(p.id, sigOf(p, s));
  changed('obj');
  render();
}
export function unlock(p, why) {
  p.lock = null;
  SIG.delete(p.id);
  NOTE.delete(p.id);
  STATE.delete(p.id);
  if (why) toast(why);
}
/* the user moved a locked projector by hand: it stops following and stays where they put it */
export function unlockMoved(p) {
  if (!p.lock) return;
  const s = screenOf(p);
  unlock(p, `Unlocked from ${s ? s.name : 'its screen'}. The projector stays where you put it.`);
}
/* the lock settings changed (committed, not mid-typing): refollow on the next frame */
export function refollow(p) {
  if (p.lock) SIG.set(p.id, '#settings');
}
let lastGeo = null,
  lastHF = null;
/* from the redraw loop: refollow every locked projector whose screen or own spec changed */
export function runFollows() {
  if (!S.projectors.some((p) => p.lock)) return;
  /* a model venue still loading has a flat stand-in floor and placeholder bounds: wait, and when its geometry arrives
     forget what was followed, so the real floor doesn't count as the screen moving */
  if (S.mode === 'model') {
    if (!MODELGEO) return;
    if (MODELGEO !== lastGeo || HF !== lastHF) {
      lastGeo = MODELGEO;
      lastHF = HF;
      SIG.clear();
    }
  }
  let any = false;
  for (const p of S.projectors) {
    if (!p.lock) continue;
    const s = screenOf(p);
    if (!s) {
      unlock(p);
      continue;
    }
    const sg = sigOf(p, s),
      old = SIG.get(p.id);
    SIG.set(p.id, sg);
    if (old === undefined || old === sg) continue;
    if (apply(p, s, follow(lockInput(p, s)))) {
      any = true;
      refreshInputs(p);
    }
  }
  if (any) {
    dirty.objs = dirty.compute = true;
    save();
  }
}
/* a newly loaded plan: forget what was followed, so nothing moves until something changes */
export function resetFollowSigs() {
  SIG.clear();
  NOTE.clear();
  STATE.clear();
}
export const lockNote = (p) => NOTE.get(p.id) || '';
export const lockState = (p) => STATE.get(p.id) || { ok: true };
export { screenOf as lockScreen };
