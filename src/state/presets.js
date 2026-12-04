// The example plans in the Load example menu. preset(name) replaces the live plan.
import { D2R, PI, clamp } from '../core/units.js';
import { prep } from '../scene/compute.js';
import { V, chordHOf, chordOf, lensPos, screenWorld, thG } from '../scene/geometry.js';
import { lensRange, modelOf } from './bound.js';
import { COLORS, freshState, newPerson, newProjector, newScreen, thDefaults } from './plan.js';
import { S, setS } from './live.js';
import { placeBand } from '../ui/panels/people.js';
import { fillSeats } from '../ui/panels/venue.js';
/* ============================== PRESETS ============================== */
export function aimAt(p, pt) {
  const L = lensPos(p);
  const d = pt.clone().sub(L);
  p.yaw = +(Math.atan2(-d.x, -d.z) / D2R).toFixed(2);
  p.pitch = +(Math.atan2(d.y, Math.hypot(d.x, d.z)) / D2R).toFixed(2);
}
export function zoomForWidth(p, width, dist) {
  const m = modelOf(p);
  const [a, b] = lensRange(p);
  const tr = dist / width;
  p.zoom = b > a ? clamp((tr - a) / (b - a), 0, 1) : 0;
}
export function preset(name) {
  const ns = freshState();
  setS(ns);
  if (name === 'basic') {
    S.name = 'Basic gallery';
    S.room = { ...S.room, L: 12, W: 9, H: 4 };
    S.ambient = 1;
    S.target = 100;
    const sc = newScreen({ name: 'Wall screen', w: 6, h: 3.375, aspect: '16:9', x: 4.5, z: 0.04, elev: 0.4, gain: 1 });
    S.screens.push(sc);
    const p = newProjector({ name: 'P1', model: 'barco-g62-w14', x: 4.5, z: 10, h: 3.6, color: COLORS[0] });
    p.lens = 'g-152';
    S.projectors.push(p);
    fitTemp(p, sc);
    S.people.push(newPerson({ type: 'standing', x: 3.6, z: 6 }), newPerson({ type: 'standing', x: 5.6, z: 7.5 }));
    S.sel = { kind: 'proj', id: p.id };
  } else if (name === 'theatre') {
    S.name = 'Proscenium theatre';
    S.mode = 'theatre';
    S.th = thDefaults();
    S.ambient = 0.5;
    S.target = 80;
    const g = thG();
    const sc = newScreen({ name: 'Cyc', w: 16, h: 8, aspect: '2:1', x: g.cx, z: 0.4, elev: 0.3, gain: 0.8 });
    S.screens.push(sc);
    const p = newProjector({
      name: 'Booth',
      model: 'christie-griffyn-4k50-rgb',
      x: g.cx,
      z: +(g.L - 0.7).toFixed(2),
      h: 2.6,
      lvl: 'balcony',
      color: COLORS[0],
    });
    p.lens = 'ch4k-195326';
    S.projectors.push(p);
    fitTemp(p, sc);
    S.people.push(
      newPerson({ type: 'standing', x: g.cx - 2, z: 8.5, yaw: 0 }),
      newPerson({ type: 'arms', x: g.cx + 1.5, z: 9.6, yaw: 0 }),
      newPerson({ type: 'standing', x: g.cx, z: 12, yaw: 0 }),
    );
    fillSeats('house');
    fillSeats('bal');
    S.sel = { kind: 'proj', id: p.id };
  } else if (name === 'concert') {
    S.name = 'Band in front of a projection wall';
    S.room = { ...S.room, L: 20, W: 14, H: 7 };
    S.ambient = 5;
    S.target = 120;
    const sc = newScreen({ name: 'Upstage wall', w: 12, h: 6.75, aspect: '16:9', x: 7, z: 0.04, elev: 0.2, gain: 1 });
    S.screens.push(sc);
    const p1 = newProjector({
      name: 'FOH projector',
      model: 'barco-udx-4k40-flex',
      x: 7,
      z: 18.5,
      h: 3.2,
      color: COLORS[0],
    });
    p1.lens = 'tld-150';
    S.projectors.push(p1);
    fitTemp(p1, sc);
    placeBand();
    for (let r = 0; r < 3; r++)
      for (let i = 0; i < 8; i++)
        S.people.push(
          newPerson({ type: 'standing', x: 3.6 + i * 1, z: 9 + r * 1.1, hh: 1.6 + ((i * 7 + r * 3) % 5) * 0.07 }),
        );
    S.sel = { kind: 'scr', id: sc.id };
  } else if (name === 'gallery') {
    S.name = 'Gallery: blended wall + floor';
    S.room = { ...S.room, L: 16, W: 11, H: 5 };
    S.ambient = 1;
    S.target = 100;
    const sc = newScreen({
      name: 'Feature wall',
      w: 9.6,
      h: 4.2,
      aspect: 'custom',
      x: 5.5,
      z: 0.04,
      elev: 0.4,
      gain: 0.85,
    });
    S.screens.push(sc);
    const p1 = newProjector({ name: 'P1 left', model: 'barco-udx-4k32', x: 3.9, z: 13, h: 4.4, color: COLORS[0] });
    p1.lens = 'tld-150';
    const p2 = newProjector({ name: 'P2 right', model: 'barco-udx-4k32', x: 7.1, z: 13, h: 4.4, color: COLORS[1] });
    p2.lens = 'tld-150';
    S.projectors.push(p1, p2);
    [p1, p2].forEach((p, i) => {
      const tx = i ? 7.1 : 3.9;
      const t = V(tx, sc.elev + sc.h / 2, 0.04);
      aimAt(p, t);
      zoomForWidth(p, 6.9, lensPos(p).distanceTo(t));
    });
    const p3 = newProjector({
      name: 'P3 floor',
      model: 'christie-dwu1100-gs',
      x: 5.5,
      z: 8.5,
      h: 4.85,
      pitch: -90,
      yaw: 0,
      color: COLORS[2],
    });
    p3.lens = 'gs-095';
    p3.zoom = 0.35;
    S.projectors.push(p3);
    S.people.push(
      newPerson({ type: 'standing', x: 4.2, z: 6.2 }),
      newPerson({ type: 'standing', x: 6.8, z: 10.4, hh: 1.9 }),
      newPerson({ type: 'child', x: 5.8, z: 8.2 }),
      newPerson({ type: 'floor', x: 5.2, z: 9.1 }),
      newPerson({ type: 'chair', x: 2.2, z: 7.5 }),
      newPerson({ type: 'wheel', x: 8.6, z: 6.5 }),
    );
    S.sel = { kind: 'proj', id: p1.id };
  } else if (name === 'field') {
    S.name = 'Outdoor sloped field';
    S.mode = 'outdoor';
    S.site = { L: 70, W: 60, rise: 1, run: 12, dir: 0, gain: 0.18 };
    S.ambient = 1;
    S.target = 75;
    S.room.H = 10;
    const sc = newScreen({ name: 'Field screen', w: 24, h: 13.5, aspect: '16:9', x: 30, z: 6, elev: 1.5, gain: 1.0 });
    S.screens.push(sc);
    const p1 = newProjector({
      name: 'P1 stack A',
      model: 'christie-griffyn-4k50-rgb',
      x: 29,
      z: 48,
      h: 2.2,
      color: COLORS[0],
    });
    p1.lens = 'ch4k-145217';
    const p2 = newProjector({
      name: 'P2 stack B',
      model: 'christie-griffyn-4k50-rgb',
      x: 31,
      z: 48,
      h: 2.2,
      color: COLORS[1],
    });
    p2.lens = 'ch4k-145217';
    S.projectors.push(p1, p2);
    [p1, p2].forEach((p) => {
      const t = screenWorld(sc, 0.5, 0.5).p;
      aimAt(p, t);
      const q = prep().find((x) => x.p === p);
      const dist = lensPos(p).distanceTo(t);
      const [a, b] = lensRange(p);
      const tr = dist / Math.max(sc.w / (q.Wc / q.W1), sc.h / (q.Hc / q.W1));
      p.zoom = clamp((tr - a) / (b - a), 0, 1);
    });
    for (let i = 0; i < 10; i++) S.people.push(newPerson({ type: 'floor', x: 22 + i * 1.8, z: 22 }));
    for (let i = 0; i < 8; i++) S.people.push(newPerson({ type: 'chair', x: 23 + i * 2, z: 30 }));
    S.people.push(
      newPerson({ type: 'standing', x: 30.2, z: 38, hh: 1.85 }),
      newPerson({ type: 'arms', x: 29.6, z: 45 }),
      newPerson({ type: 'standing', x: 12, z: 40 }),
    );
    S.sel = { kind: 'scr', id: sc.id };
  } else if (name === 'round') {
    S.name = '360° immersive room';
    S.room = { ...S.room, L: 16, W: 16, H: 5 };
    S.ambient = 0.1;
    S.target = 80;
    const R = 6.5;
    const sc = newScreen({
      name: 'Panorama',
      type: 'curved',
      w: +(2 * PI * R).toFixed(3),
      h: 4.2,
      aspect: 'custom',
      R,
      x: 8,
      z: 8 - R,
      elev: 0.3,
      gain: 1,
    });
    S.screens.push(sc);
    for (let i = 0; i < 6; i++) {
      const a = i * 60;
      const p = newProjector({
        name: 'P' + (i + 1),
        model: 'barco-g62-w14',
        x: 8,
        z: 8,
        h: 4.6,
        color: COLORS[i % COLORS.length],
      });
      p.lens = 'g-065';
      p.x = +(8 + Math.sin(a * D2R) * 0.5).toFixed(3);
      p.z = +(8 + Math.cos(a * D2R) * 0.5).toFixed(3);
      p.yaw = a;
      p.pitch = -18;
      p.zoom = 0;
      S.projectors.push(p);
    }
    S.people.push(
      newPerson({ type: 'standing', x: 7, z: 9 }),
      newPerson({ type: 'standing', x: 9.5, z: 6.5 }),
      newPerson({ type: 'floor', x: 8.6, z: 9.6 }),
      newPerson({ type: 'child', x: 6.2, z: 7 }),
    );
    S.sel = { kind: 'scr', id: sc.id };
  } else if (name === 'curve') {
    S.name = 'Curved screen, 2.39:1';
    S.room = { ...S.room, L: 22, W: 16, H: 7 };
    S.ambient = 0.1;
    S.target = 48;
    const sc = newScreen({
      name: 'Scope curve',
      type: 'curved',
      w: 13.4,
      h: 5.6,
      aspect: '2.39:1',
      R: 16,
      x: 8,
      z: 0.3,
      elev: 0.8,
      gain: 1.3,
    });
    S.screens.push(sc);
    const p = newProjector({
      name: 'Booth',
      model: 'christie-griffyn-4k35-rgb',
      x: 8,
      z: 21.5,
      h: 4.2,
      content: '2.39',
      color: COLORS[0],
    });
    p.lens = 'ch4k-113166';
    S.projectors.push(p);
    for (let r = 0; r < 4; r++)
      for (let i = 0; i < 8; i++) S.people.push(newPerson({ type: 'chair', x: 4.5 + i, z: 10 + r * 1.6 }));
    S.sel = { kind: 'proj', id: p.id };
    fitTemp(p, sc);
  }
  S.projectors.forEach((p) => {
    if (p.target === 'auto' && S.screens[0]) p.target = 'auto';
  });
}
export function fitTemp(p, s) {
  const c = screenWorld(s, 0.5, 0.5).p;
  aimAt(p, c);
  const q = prep().find((x) => x.p === p);
  const dist = lensPos(p).distanceTo(c);
  const tr = dist / Math.max(chordOf(s) / (q.Wc / q.W1), chordHOf(s) / (q.Hc / q.W1));
  const [a, b] = lensRange(p);
  p.zoom = clamp((tr - a) / (b - a), 0, 1);
}
