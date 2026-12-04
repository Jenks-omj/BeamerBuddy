// People and risers panel.
import { D2R, clamp } from '../../core/units.js';
import { siteDims } from '../../scene/geometry.js';
import { PT, newPerson, uid } from '../../state/plan.js';
import { S } from '../../state/live.js';
import { toast } from '../dom.js';
import { changed, render } from '../panel.js';
export function newRiser(over = {}) {
  return Object.assign(
    {
      id: uid('r'),
      name: 'Riser ' + ((S && S.risers ? S.risers.length : 0) + 1),
      w: 2.44,
      d: 1.22,
      h: 0.4,
      x: siteDims().W / 2,
      z: 2.5,
      yaw: 0,
      gain: 0.08,
    },
    over,
  );
}
/* ---------- People ---------- */
export function typeOptions() {
  const g = {};
  Object.entries(PT).forEach(([k, v]) => {
    (g[v.g] = g[v.g] || []).push([k, v.label]);
  });
  return Object.entries(g).map(([group, items]) => ({ group, items }));
}
export function stageAnchor() {
  const sc = S.screens[0];
  const { W, L } = siteDims();
  if (sc) {
    const yw = sc.yaw * D2R;
    return { x: sc.x, z: sc.z, yaw: sc.yaw, c: Math.cos(yw), s: Math.sin(yw) };
  }
  return { x: W / 2, z: 0, yaw: 0, c: 1, s: 0 };
}
export function stagePt(A, lx, lz) {
  const { W, L } = siteDims();
  return {
    x: +clamp(A.x + lx * A.c + lz * A.s, 0, W).toFixed(3),
    z: +clamp(A.z - lx * A.s + lz * A.c, 0, L).toFixed(3),
  };
}
export function addBand() {
  const dr = placeBand();
  S.sel = { kind: 'rsr', id: dr.id };
  changed('surf');
  render();
  toast(
    'Added a 5-piece band on two risers in front of ' + (S.screens[0] ? S.screens[0].name : 'the front wall') + '.',
  );
}
export function placeBand() {
  const A = stageAnchor();
  if (!Array.isArray(S.risers)) S.risers = [];
  const dr = newRiser({ name: 'Drum riser', w: 2.44, d: 2.44, h: 0.6, yaw: A.yaw, ...stagePt(A, 0, 1.9) });
  const kr = newRiser({ name: 'Keys riser', w: 2.44, d: 1.22, h: 0.4, yaw: A.yaw, ...stagePt(A, 3.0, 2.3) });
  S.risers.push(dr, kr);
  const band = [
    ['drums', 0, 1.75],
    ['keys', 3.0, 2.25],
    ['guitar', -2.8, 3.4],
    ['bass', 1.5, 3.7],
    ['vocal', 0, 4.7],
  ];
  band.forEach(([t, lx, lz]) => {
    S.people.push(newPerson({ type: t, yaw: A.yaw, ...stagePt(A, lx, lz) }));
  });
  return dr;
}
