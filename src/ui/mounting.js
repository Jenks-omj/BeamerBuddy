// Projector mounting: upright, ceiling or portrait, and the automatic choice.
import { orientOf } from '../core/catalog/projectors.js';
import { V, chordHOf, chordOf, lensPos, projBasis, screenWorld } from '../scene/geometry.js';
import { modelOf } from '../state/bound.js';
import { projBody } from './dimensions.js';
import { toast } from './dom.js';
import { targetScreen } from './panels/projectors.js';
/* ---------- mounting: roll 0 upright, 180 ceiling, ±90 portrait (+90 turns the top to the left, seen from behind) ---------- */
export const MOUNTS = [
  ['table', 'Table / floor (upright)', 0],
  ['ceiling', 'Ceiling (upside down)', 180],
  ['portL', 'Portrait, top to the left', 90],
  ['portR', 'Portrait, top to the right', -90],
];
export const wrap180 = (a) => {
  a = ((((a + 180) % 360) + 360) % 360) - 180;
  return a === -180 ? 180 : a;
};
export function mountOf(p) {
  const r = wrap180(+p.roll || 0);
  return Math.abs(r) <= 45 ? 'table' : Math.abs(r) >= 135 ? 'ceiling' : r > 0 ? 'portL' : 'portR';
}
export const isPortrait = (k) => k === 'portL' || k === 'portR';
export function mountOK(o, k) {
  return !o || (k === 'ceiling' ? o.ceil !== false : isPortrait(k) ? o.port !== false : true);
}
/* switch mount but keep any small roll trim the user dialled in */
export function setMount(p, k) {
  const cur = MOUNTS.find((x) => x[0] === mountOf(p))[2],
    to = MOUNTS.find((x) => x[0] === k)[2];
  p.roll = +wrap180(to + wrap180((+p.roll || 0) - cur)).toFixed(2);
}
/* auto: portrait for a tall target, otherwise ceiling when the lens sits above the image centre; only mounts this body allows */
export function pickMount(p) {
  const m = modelOf(p),
    o = orientOf(m),
    s = targetScreen(p);
  if (!s) return { k: mountOf(p) };
  const c = screenWorld(s, 0.5, 0.5).p,
    L = lensPos(p),
    d = c.clone().sub(L);
  let note = '';
  if (chordHOf(s) > chordOf(s) * 1.05 && m.rw >= m.rh) {
    /* turn the top toward the side the image sits on, so upward lens shift moves the image toward the screen */
    const n = screenWorld(s, 0.5, 0.5).n,
      f = V(-n.x, 0, -n.z);
    if (f.dot(d) < 0) f.negate();
    const k = d.dot(V(-f.z, 0, f.x)) > 0.05 ? 'portR' : 'portL';
    if (mountOK(o, k)) return { k };
    note = `The ${m.name} isn't rated for portrait, so ${p.name} stays landscape.`;
  }
  const up = L.y > c.y + 0.05,
    k = up ? 'ceiling' : 'table';
  if (mountOK(o, k)) return { k, note };
  return { k: 'table', note: note || `The ${m.name} can't hang upside down, so ${p.name} stays upright.` };
}
export function applyAutoMount(p, quiet) {
  const { k, note } = pickMount(p);
  if (k !== mountOf(p)) setMount(p, k);
  if (note && !quiet) toast(note);
}
export function projCenter(p) {
  return lensPos(p).addScaledVector(projBasis(p).f, -projBody(p)[2] / 2);
}
