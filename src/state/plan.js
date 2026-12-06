// The plan: its shape, the defaults it is filled in with, and the factories for new projectors, screens and people.
// Reads the live plan S only where the original did (numbering new items, keeping options in a fresh plan).
import { FT } from '../core/units.js';
import { MODEL } from '../core/catalog/projectors.js';
import { restShift } from '../core/catalog/shift.js';
import { S } from './live.js';
import { defaultLens, lensesFor } from './bound.js';

export const COLORS = ['#E8873A', '#3E8FD8', '#3FB27F', '#C55BC4', '#D9C14A', '#E05A5A', '#5BC7C7', '#9C7CE8'];
/* People and performers. Body = vertical capsule; props = extra capsules [ax,ay,az, bx,by,bz, radius] in local metres
   (x = performer's right, y = up, z = toward the audience they face). Props block light exactly like bodies do. */
export const PT = {
  standing: { g: 'Audience', label: 'Standing adult', h: 1.75, r: 0.22 },
  child: { g: 'Audience', label: 'Standing child', h: 1.15, r: 0.17 },
  chair: { g: 'Audience', label: 'Seated on chair', h: 1.32, r: 0.27, seat: 'chair' },
  floor: { g: 'Audience', label: 'Seated on floor', h: 0.9, r: 0.32 },
  wheel: { g: 'Audience', label: 'Wheelchair user', h: 1.35, r: 0.36, seat: 'wheel' },
  arms: { g: 'Audience', label: 'Standing, arms raised', h: 2.2, r: 0.24 },
  drums: {
    g: 'Musicians',
    label: 'Drummer at kit',
    h: 1.35,
    r: 0.27,
    seat: 'stool',
    props: [
      [0, 0.3, 0.48, 0, 0.3, 0.86, 0.28],
      [0.5, 0, 0.3, 0.5, 0.58, 0.3, 0.2],
      [-0.24, 0.56, 0.4, -0.24, 0.66, 0.4, 0.18],
      [0, 0.86, 0.6, 0.34, 0.9, 0.58, 0.15],
      [-0.55, 0, 0.32, -0.55, 0.92, 0.32, 0.025],
      [-0.72, 0.95, 0.32, -0.38, 0.95, 0.32, 0.04],
      [-0.62, 0, 0.78, -0.62, 1.5, 0.78, 0.025],
      [-0.86, 1.5, 0.78, -0.4, 1.5, 0.78, 0.04],
      [0.78, 0, 0.66, 0.78, 1.3, 0.66, 0.025],
      [0.54, 1.3, 0.66, 1.02, 1.3, 0.66, 0.04],
    ],
  },
  guitar: { g: 'Musicians', label: 'Guitarist', h: 1.78, r: 0.22, props: [[-0.2, 1.0, 0.2, 0.62, 1.4, 0.16, 0.13]] },
  bass: { g: 'Musicians', label: 'Bassist', h: 1.8, r: 0.22, props: [[-0.2, 0.95, 0.2, 0.8, 1.52, 0.16, 0.13]] },
  vocal: {
    g: 'Musicians',
    label: 'Vocalist with mic stand',
    h: 1.72,
    r: 0.21,
    props: [
      [0, 0, 0.4, 0, 1.55, 0.32, 0.035],
      [-0.14, 0.02, 0.4, 0.14, 0.02, 0.4, 0.05],
    ],
  },
  keys: {
    g: 'Musicians',
    label: 'Keyboardist',
    h: 1.75,
    r: 0.22,
    props: [
      [-0.66, 0.95, 0.42, 0.66, 0.95, 0.42, 0.1],
      [-0.5, 0, 0.42, -0.5, 0.88, 0.42, 0.03],
      [0.5, 0, 0.42, 0.5, 0.88, 0.42, 0.03],
    ],
  },
  horn: { g: 'Musicians', label: 'Horn / sax player', h: 1.75, r: 0.22, props: [[0, 1.05, 0.18, 0, 1.5, 0.4, 0.1]] },
  violin: { g: 'Musicians', label: 'Violinist', h: 1.75, r: 0.22, props: [[-0.1, 1.45, 0.12, 0.32, 1.5, 0.42, 0.07]] },
  cello: {
    g: 'Musicians',
    label: 'Cellist (seated)',
    h: 1.32,
    r: 0.27,
    seat: 'chair',
    props: [[0, 0.1, 0.44, 0, 1.22, 0.38, 0.2]],
  },
  dj: { g: 'Musicians', label: 'DJ at booth', h: 1.78, r: 0.22, props: [[-0.75, 0.85, 0.5, 0.75, 0.85, 0.5, 0.32]] },
};
export const RISER_SIZES = [
  ['2.44x1.22', '4 × 8 ft deck'],
  ['1.22x1.22', '4 × 4 ft deck'],
  ['2.44x2.44', '8 × 8 ft drum riser'],
  ['2.44x3.66', '8 × 12 ft riser'],
  ['2x1', '2 × 1 m deck'],
  ['custom', 'Custom size'],
];
export const RISER_H = [
  ['.2', '8 in (0.2 m)'],
  ['.4', '16 in (0.4 m)'],
  ['.6', '24 in (0.6 m)'],
  ['.8', '32 in (0.8 m)'],
  ['1', '40 in (1.0 m)'],
  ['custom', 'Custom height'],
];
export const AMBIENT = [
  [0.1, 'Blackout gallery / night field (0.1 lx)'],
  [1, 'Dim gallery, rural night (1 lx)'],
  [5, 'Urban night, exit signs (5 lx)'],
  [20, 'Dusk, lit lobby spill (20 lx)'],
  [100, 'Museum general lighting (100 lx)'],
  [400, 'Office / civil twilight (400 lx)'],
];
let uidN = 1;
export const uid = (p) => p + (uidN++).toString(36) + Math.random().toString(36).slice(2, 5);

export function newProjector(over = {}) {
  const m = MODEL[over.model] || MODEL['barco-udx-4k32'];
  return Object.assign(
    {
      id: uid('p'),
      name: 'P' + (S ? S.projectors.length + 1 : 1),
      model: m.id,
      lens: defaultLens(m),
      zoom: 0.5,
      x: 5,
      z: 12,
      h: 3.2,
      yaw: 0,
      pitch: 0,
      roll: 0,
      shiftV: restShift(
        m,
        lensesFor(m).find((l) => l.id === defaultLens(m)),
      ),
      shiftH: 0,
      content: 'native',
      out: 100,
      on: true,
      target: 'auto',
      cLm: 10000,
      cRw: 1920,
      cRh: 1200,
      cMin: 1.2,
      cMax: 1.8,
      cName: 'My projector',
      cLensName: 'My lens',
      lvl: 'floor',
      autoMount: false,
      img: null,
      cost: null,
      ks: false,
      pastWalls: false,
      color: COLORS[(S ? S.projectors.length : 0) % COLORS.length],
    },
    over,
  );
}
export function newScreen(over = {}) {
  return Object.assign(
    {
      id: uid('s'),
      name: 'Screen ' + (S ? S.screens.length + 1 : 1),
      type: 'flat',
      w: 6,
      h: 3.375,
      aspect: '16:9',
      x: 5,
      z: 0.15,
      elev: 0.5,
      yaw: 0,
      tilt: 0,
      R: 8,
      convex: false,
      bend: 'h',
      gain: 1.0,
      cost: null,
      pastWalls: false,
    },
    over,
  );
}
export function newPerson(over = {}) {
  return Object.assign({ id: uid('h'), type: 'standing', x: 5, z: 6, hh: null, yaw: 0, lvl: 'floor' }, over);
}
export function thDefaults() {
  return {
    stageW: 18,
    stageD: 11,
    stageH: 1.0,
    flyH: 16,
    apron: 1.8,
    apronW: 14,
    proW: 13,
    proH: 7.5,
    houseW: 20,
    houseL: 24,
    houseH: 11,
    rise: 1,
    run: 12,
    seatW: 15,
    seatD: 15,
    seatFront: 2.5,
    rowPitch: 0.95,
    seatPitch: 0.55,
    bal: true,
    balH: 5.5,
    balD: 7,
    balRows: 5,
    wallGain: 0.12,
    stageGain: 0.08,
    cycGain: 0.8,
  };
}
/* a new plan keeps the saved options, so trying an example or the wizard doesn't lose them */
export function freshState() {
  const ns = baseState();
  if (S) {
    ns.options = S.options || [];
    ns.currency = S.currency;
    ns.proposal = S.proposal || ns.proposal;
    ns.look = S.look;
  }
  return ns;
}
export function baseState() {
  return {
    name: 'Untitled plan',
    units: 'ft',
    mode: 'indoor',
    look: lookDefaults(),
    room: { L: 14, W: 10, H: 4.5, wallGain: 0.85, floorGain: 0.3, ceilGain: 0.8, walls: true, floor: true, ceil: true },
    site: { L: 70, W: 60, rise: 1, run: 12, dir: 0, gain: 0.18 },
    th: thDefaults(),
    model: modelDefaults(),
    ambient: 1,
    derate: 85,
    uniformity: 90,
    target: 100,
    quality: 'fine',
    beams: true,
    dist: 'sel',
    view: 'lum',
    lumUnit: 'nits',
    projectors: [],
    screens: [],
    people: [],
    risers: [],
    guides: [],
    snap: true,
    guideText: true,
    sel: null,
    measures: [],
    crowds: [],
    dimsV: 1,
    options: [],
    currency: '$',
    proposal: { by: '', for: '', notes: '', compare: true },
  };
}
export function modelDefaults() {
  return {
    name: '',
    ext: '',
    units: 'm',
    up: 'auto',
    rot: 0,
    scale: 1,
    gain: 0.6,
    twoSided: true,
    ground: false,
    floorH: 2,
    cut: 1,
  };
}
export function lookDefaults() {
  return {
    col: 'theme',
    shade: false,
    style: 'solid',
    op: 0.45,
    pat: 'none',
    gs: S && S.units === 'm' ? 1 : +(3 / FT).toFixed(4),
    edges: true,
  };
}
export function sameGuide(a, b) {
  return (
    a.run === b.run &&
    (a.run === 'x' || Math.abs(a.x - b.x) < 0.005) &&
    (a.run === 'z' || Math.abs(a.z - b.z) < 0.005) &&
    (a.run === 'y' || (!!a.floor === !!b.floor && (a.floor || Math.abs(a.y - b.y) < 0.005)))
  );
}

/* Fill in what an older or partial saved plan lacks. Shared by start-up and every load (afterLoad).
   Mutates and returns the plan it is given. */
export function withDefaults(o) {
  o.th = Object.assign(thDefaults(), o.th || {});
  o.model = Object.assign(modelDefaults(), o.model || {});
  o.look = Object.assign(lookDefaults(), o.look || {});
  if (!Array.isArray(o.risers)) o.risers = [];
  if (!Array.isArray(o.guides)) o.guides = [];
  o.guides.forEach((g) => {
    g.name = String(g.name).replace(/^(Guide \d+) \([^)]* from [^)]*\)$/, '$1');
    if (g.floor == null) g.floor = Math.abs(+g.y || 0) < 0.005;
  });
  o.guides = o.guides.filter((g, i) => !o.guides.slice(0, i).some((x) => sameGuide(x, g)));
  if (!Array.isArray(o.measures)) o.measures = [];
  if (!Array.isArray(o.crowds)) o.crowds = [];
  if (!o.dimsV) {
    o.dist = 'sel';
    o.dimsV = 1;
  }
  /* lock-to-screen was removed: drop any lock an older plan saved, leaving the projector where it was */
  if (Array.isArray(o.projectors)) o.projectors.forEach((p) => delete p.lock);
  if (o.snap == null) o.snap = true;
  if (o.guideText == null) o.guideText = true;
  return o;
}
