// Venue panel: room, outdoor site, theatre or imported model, and the venue look.
import { FT } from '../../core/units.js';
import { groundY, thG } from '../../scene/geometry.js';
import { LOOK_COLS, LOOK_PRESETS } from '../../scene/look.js';
import { renderModel } from '../../scene/model.js';
import { fmtLen } from '../../state/bound.js';
import { AMBIENT, newPerson } from '../../state/plan.js';
import { S } from '../../state/live.js';
import { el, toast } from '../dom.js';
import { renderGuides } from '../guides.js';
import { drawLegend } from '../legend.js';
import { btn, changed, chk, fld, num, panel, render, sec, sel } from '../panel.js';
import { curProj } from './catalog.js';
import { fitProj, targetScreen } from './projectors.js';
/* ---------- Venue ---------- */
/* how the walls, floors and imported model are drawn, so beams, screens and equipment stand out; display only */
export function renderLook() {
  const L = S.look;
  const s = sec(S.mode === 'model' ? 'Model display' : 'Venue display');
  const ps = el('div', 'seg');
  LOOK_PRESETS.forEach(([n, v]) => {
    const b = btn(
      n,
      () => {
        Object.assign(L, v);
        changed('look');
        render();
      },
      '',
    );
    b.setAttribute('aria-pressed', Object.keys(v).every((k) => L[k] === v[k]) ? 'true' : 'false');
    ps.append(b);
  });
  s.append(ps);
  const g = el('div', 'grid2');
  const cs = el('select');
  cs.id = 'f-look-col';
  [...LOOK_COLS, ['custom', 'Custom…']].forEach(([v, l]) => {
    const o = el('option');
    o.value = v;
    o.textContent = l;
    cs.append(o);
  });
  const known = LOOK_COLS.some((c) => c[0] === L.col);
  cs.value = known ? L.col : 'custom';
  const cc = el('input');
  cc.type = 'color';
  cc.id = 'f-look-custom';
  cc.value = L.col === 'theme' ? '#c3cad3' : L.col;
  cc.style.height = '28px';
  cc.hidden = known;
  cs.addEventListener('change', () => {
    if (cs.value === 'custom') {
      cc.hidden = false;
      L.col = cc.value;
    } else {
      cc.hidden = true;
      L.col = cs.value;
    }
    changed('look');
  });
  cc.addEventListener('input', () => {
    L.col = cc.value;
    changed('look');
  });
  const cw = el('div', 'row');
  cw.append(cs, cc);
  g.append(
    fld('Colour', cw),
    fld(
      'Style',
      sel(
        L,
        'style',
        [
          ['solid', 'Solid'],
          ['ghost', 'See-through'],
          ['lines', 'Lines only'],
        ],
        { id: 'f-look-style', on: 'look', after: () => render() },
      ),
    ),
  );
  g.append(
    fld(
      'Pattern',
      sel(
        L,
        'pat',
        [
          ['none', 'None'],
          ['grid', 'Grid lines'],
          ['check', 'Checker'],
        ],
        { id: 'f-look-pat', on: 'look', after: () => render() },
      ),
    ),
  );
  if (L.pat !== 'none') {
    const sz =
      S.units === 'ft'
        ? [1, 2, 3, 5, 10].map((f) => [String(+(f / FT).toFixed(4)), f + ' ft'])
        : [0.25, 0.5, 1, 2, 5].map((m) => [String(m), m + ' m']);
    if (!sz.some((o) => +o[0] === +L.gs)) sz.push([String(L.gs), fmtLen(+L.gs, 2)]);
    const gs = sel(L, 'gs', sz, { id: 'f-look-gs', on: 'look' });
    gs.value = sz.find((o) => +o[0] === +L.gs)[0];
    g.append(fld('Pattern size', gs));
  }
  if (L.style === 'ghost') {
    const op = el('input');
    op.type = 'range';
    op.min = 0.05;
    op.max = 0.9;
    op.step = 0.05;
    op.id = 'f-look-op';
    op.value = L.op;
    op.addEventListener('input', () => {
      L.op = +op.value;
      changed('look');
    });
    g.append(fld('Opacity', op, { wide: true }));
  }
  s.append(g);
  const r = el('div', 'row');
  r.append(chk(L, 'shade', 'Shade faces by direction', { on: 'look' }));
  if (S.mode === 'model' || S.mode === 'indoor') r.append(chk(L, 'edges', 'Edge lines', { on: 'look' }));
  s.append(r);
  s.append(
    el(
      'p',
      'note',
      'Changes how the ' +
        (S.mode === 'model' ? 'imported model' : 'walls, floors and stage') +
        ' are drawn so beams, screens and equipment stand out. It doesn’t change any light readings: surfaces still receive and block light as before, and gain still sets how much they reflect. The pattern is fixed to the venue, so the grid also helps judge distances.',
    ),
  );
  panel.append(s);
}
export function renderVenue() {
  const s1 = sec('Venue type');
  const seg = el('div', 'seg');
  [
    ['indoor', 'Indoor gallery'],
    ['theatre', 'Theatre'],
    ['outdoor', 'Outdoor site'],
    ['model', 'Imported model'],
  ].forEach(([v, l]) => {
    const b = btn(
      l,
      () => {
        S.mode = v;
        changed('surf');
        render();
      },
      '',
    );
    b.setAttribute('aria-pressed', S.mode === v ? 'true' : 'false');
    seg.append(b);
  });
  s1.append(seg);
  panel.append(s1);
  if (S.mode === 'model') {
    renderModel();
  } else if (S.mode === 'theatre') {
    renderTheatre();
  } else if (S.mode === 'indoor') {
    const s = sec('Room');
    const g = el('div', 'grid3');
    g.append(
      fld('Length (Z)', num(S.room, 'L', { min: 2, max: 200, on: 'surf' })),
      fld('Width (X)', num(S.room, 'W', { min: 2, max: 200, on: 'surf' })),
      fld('Height', num(S.room, 'H', { min: 2, max: 60, on: 'surf' })),
    );
    s.append(g);
    const g2 = el('div', 'grid3');
    g2.append(
      fld('Wall gain', num(S.room, 'wallGain', { kind: 'n', step: 0.05, min: 0, max: 2, on: 'surf' })),
      fld('Floor gain', num(S.room, 'floorGain', { kind: 'n', step: 0.05, min: 0, max: 2, on: 'surf' })),
      fld('Ceiling gain', num(S.room, 'ceilGain', { kind: 'n', step: 0.05, min: 0, max: 2, on: 'surf' })),
    );
    s.append(g2);
    const r = el('div', 'row');
    r.append(
      chk(S.room, 'walls', 'Walls receive light', { on: 'surf' }),
      chk(S.room, 'floor', 'Floor', { on: 'surf' }),
      chk(S.room, 'ceil', 'Ceiling', { on: 'surf' }),
    );
    s.append(r);
    s.append(
      el(
        'p',
        'note',
        'Gain is the surface reflectance vs. a matte white reference: white paint ≈ 0.8–0.9, grey ≈ 0.3–0.5, black ≈ 0.05. The front wall sits at Z = 0 and the room runs toward +Z.',
      ),
    );
    panel.append(s);
  } else {
    const s = sec('Site & ground slope');
    const g = el('div', 'grid2');
    g.append(
      fld('Site length (Z)', num(S.site, 'L', { min: 5, max: 1000, on: 'surf' })),
      fld('Site width (X)', num(S.site, 'W', { min: 5, max: 1000, on: 'surf' })),
    );
    g.append(
      fld('Rise', num(S.site, 'rise', { kind: 'n', step: 0.1, min: -50, max: 50, on: 'surf' }), { ro: 'grade' }),
      fld('Run', num(S.site, 'run', { kind: 'n', step: 0.5, min: 0.1, max: 1000, on: 'surf' })),
    );
    g.append(
      fld('Uphill direction (°)', num(S.site, 'dir', { kind: 'n', step: 5, min: -180, max: 180, on: 'surf' })),
      fld('Ground gain', num(S.site, 'gain', { kind: 'n', step: 0.02, min: 0, max: 1.5, on: 'surf' })),
    );
    s.append(g);
    s.append(
      el(
        'p',
        'note',
        'Rise over run sets the slope of the field (1 over 12 ≈ 8.3% grade). Direction 0° means the ground climbs toward the back of the site (+Z), like a hillside audience facing a screen at the front. Projectors, screens and people all sit on the slope at their positions; their heights are measured from the ground under them.',
      ),
    );
    panel.append(s);
  }
  renderLook();
  const s3 = sec('Light & planning');
  const g3 = el('div', 'grid2');
  const ambOpts = AMBIENT.map((a) => [String(a[0]), a[1]]);
  const amb = el('select');
  amb.id = 'f-amb-preset';
  const o0 = el('option');
  o0.value = '';
  o0.textContent = 'Preset…';
  amb.append(o0);
  ambOpts.forEach((o) => {
    const op = el('option');
    op.value = o[0];
    op.textContent = o[1];
    amb.append(op);
  });
  amb.addEventListener('change', () => {
    if (amb.value) {
      S.ambient = +amb.value;
      changed();
      render();
    }
  });
  g3.append(
    fld('Ambient light (lux)', num(S, 'ambient', { kind: 'n', step: 0.1, min: 0, max: 100000 })),
    fld('Ambient preset', amb),
  );
  g3.append(
    fld('Lumen derate %', num(S, 'derate', { kind: 'n', step: 1, min: 10, max: 120 }), {}),
    fld('Uniformity %', num(S, 'uniformity', { kind: 'n', step: 1, min: 50, max: 100 })),
  );
  g3.append(
    fld(`Target (nits)`, num(S, 'target', { kind: 'n', step: 5, min: 1, max: 5000, after: () => drawLegend() }), {
      ro: 'targetfl',
    }),
    fld(
      'Resolution',
      sel(
        S,
        'quality',
        [
          ['fine', 'Fine (slower)'],
          ['draft', 'Draft (faster)'],
        ],
        { on: 'surf' },
      ),
    ),
  );
  s3.append(g3);
  s3.append(
    el(
      'p',
      'note',
      `Lumen derate scales every projector’s spec-sheet lumens before any brightness is calculated (${S.derate}% now), because installed projectors rarely reach their rated output once lamps or lasers age and colour is calibrated. 100% uses the raw spec figures.`,
    ),
  );
  s3.append(
    el(
      'p',
      'note',
      'Derate covers calibration, colour correction and laser/lamp ageing (80–85% is a common planning figure). Uniformity models the corner fall-off of the lens. Typical targets: 48 nits (14 fL) cinema in blackout, 80–150 nits gallery art, 200–400+ nits outdoors with ambient light.',
    ),
  );
  panel.append(s3);
  renderGuides();
}
export function fillSeats(where) {
  const g = thG(),
    t = g.t;
  const out = [];
  if (where === 'house') {
    S.people = S.people.filter((h) => h.aud !== 'house');
    const z0 = g.zA + t.seatFront,
      z1 = Math.min(z0 + t.seatD, g.L - 0.4);
    for (let z = z0 + 0.45; z <= z1 - 0.2; z += Math.max(0.5, t.rowPitch))
      for (let x = g.cx - t.seatW / 2 + 0.3; x <= g.cx + t.seatW / 2 - 0.3 + 1e-6; x += Math.max(0.4, t.seatPitch))
        out.push(newPerson({ type: 'chair', x: +x.toFixed(3), z: +z.toFixed(3), yaw: 180, aud: 'house' }));
  } else {
    S.people = S.people.filter((h) => h.aud !== 'bal');
    if (!t.bal) return 0;
    const rows = Math.max(1, Math.round(t.balRows));
    const pitch = Math.min(Math.max(0.5, t.rowPitch), (t.balD - 0.6) / rows);
    for (let r = 0; r < rows; r++) {
      const z = g.zB + 0.55 + r * pitch;
      for (let x = g.cx - t.houseW / 2 + 0.8; x <= g.cx + t.houseW / 2 - 0.8 + 1e-6; x += Math.max(0.4, t.seatPitch))
        out.push(
          newPerson({ type: 'chair', x: +x.toFixed(3), z: +z.toFixed(3), yaw: 180, aud: 'bal', lvl: 'balcony' }),
        );
    }
  }
  S.people.push(...out);
  return out.length;
}
export function thPlace(where) {
  const p = curProj();
  if (!p) {
    toast('Select a projector on the Projectors tab first.');
    return;
  }
  const g = thG(),
    t = g.t;
  p.x = g.cx;
  p.lvl = 'floor';
  if (where === 'booth') {
    p.z = +(g.L - 0.7).toFixed(3);
    p.lvl = t.bal ? 'balcony' : 'floor';
    p.h = t.bal ? Math.min(2.6, t.houseH - t.balH - 0.5) : Math.max(2, t.houseH - 1.5 - (g.L - 0.7 - g.zA) * g.rake);
  } else if (where === 'rail') {
    if (!t.bal) {
      toast('Turn on the balcony first.');
      return;
    }
    p.z = +(g.zB - 0.35).toFixed(3);
    p.h = +(t.balH + 0.9 - groundY(p.x, p.z)).toFixed(3);
  } else if (where === 'foh') {
    p.z = +(g.zA + t.houseL * 0.3).toFixed(3);
    p.h = +(t.houseH - 0.8 - groundY(p.x, p.z)).toFixed(3);
  } else if (where === 'rear') {
    p.z = 0.9;
    p.h = 3.5;
  }
  p.yaw = where === 'rear' ? 180 : 0;
  changed('obj');
  fitProj(p, 'aim');
  if (where === 'rear') {
    const sc = targetScreen(p);
    if (sc && !sc.rear) toast('Tip: tick “Rear-projection screen” on the target screen so light from behind counts.');
  }
}
export function renderTheatre() {
  const t = S.th;
  const o = { on: 'surf' };
  const a = sec('Proscenium opening');
  const g1 = el('div', 'grid2');
  g1.append(
    fld('Opening width', num(t, 'proW', { min: 2, max: 60, ...o })),
    fld('Opening height', num(t, 'proH', { min: 2, max: 30, ...o })),
  );
  a.append(g1);
  a.append(
    el(
      'p',
      'note',
      'The opening is measured from the stage floor up. The proscenium wall blocks any beam that misses the opening, so front-of-house projectors aiming at an upstage cyc show exactly what gets through.',
    ),
  );
  panel.append(a);
  const b = sec('Stage');
  const g2 = el('div', 'grid3');
  g2.append(
    fld('Stage width', num(t, 'stageW', { min: 2, max: 80, ...o })),
    fld('Stage depth', num(t, 'stageD', { min: 1, max: 60, ...o })),
    fld('Deck height', num(t, 'stageH', { min: 0, max: 3, ...o })),
  );
  g2.append(
    fld('Fly / grid height', num(t, 'flyH', { min: 3, max: 50, ...o })),
    fld('Apron depth', num(t, 'apron', { min: 0, max: 15, ...o })),
    fld('Apron width', num(t, 'apronW', { min: 1, max: 80, ...o })),
  );
  g2.append(
    fld('Stage floor gain', num(t, 'stageGain', { kind: 'n', step: 0.02, min: 0, max: 2, ...o })),
    fld('Cyc / back wall gain', num(t, 'cycGain', { kind: 'n', step: 0.05, min: 0, max: 2, ...o })),
    fld('House surfaces gain', num(t, 'wallGain', { kind: 'n', step: 0.02, min: 0, max: 2, ...o })),
  );
  b.append(g2);
  b.append(
    el(
      'p',
      'note',
      'Z = 0 is the upstage wall. The stage runs to the proscenium line, then the apron. Screens, risers and performers placed on the stage sit on the deck automatically.',
    ),
  );
  panel.append(b);
  const c = sec('House');
  const g3 = el('div', 'grid3');
  g3.append(
    fld('House width', num(t, 'houseW', { min: 3, max: 100, ...o })),
    fld('House length', num(t, 'houseL', { min: 3, max: 120, ...o })),
    fld('Ceiling height', num(t, 'houseH', { min: 3, max: 40, ...o })),
  );
  g3.append(
    fld('Rake rise', num(t, 'rise', { kind: 'n', step: 0.1, min: 0, max: 10, ...o }), { ro: 'rake' }),
    fld('Rake run', num(t, 'run', { kind: 'n', step: 0.5, min: 0.5, max: 100, ...o })),
  );
  c.append(g3);
  panel.append(c);
  const d = sec('Seating area', [
    btn('Fill house seats', () => {
      const n = fillSeats('house');
      changed('obj');
      render();
      toast(`Seated ${n} audience members.`);
    }),
    btn(
      'Clear',
      () => {
        S.people = S.people.filter((h) => h.aud !== 'house');
        changed('obj');
        render();
      },
      'btn sm danger',
    ),
  ]);
  const g4 = el('div', 'grid3');
  g4.append(
    fld('Seating width', num(t, 'seatW', { min: 1, max: 100, ...o })),
    fld('Seating depth', num(t, 'seatD', { min: 1, max: 120, ...o })),
    fld('First row from stage edge', num(t, 'seatFront', { min: 0, max: 30, ...o })),
  );
  g4.append(
    fld('Row pitch', num(t, 'rowPitch', { min: 0.5, max: 3, on: 'none' })),
    fld('Seat width', num(t, 'seatPitch', { min: 0.4, max: 2, on: 'none' })),
  );
  d.append(g4);
  d.append(
    el(
      'p',
      'note',
      'The dashed outline on the rake marks the seating area. Filling seats places seated audience members facing the stage; a large house slows the calculation, so widen row pitch to sample every other row.',
    ),
  );
  panel.append(d);
  const e = sec('Balcony', [
    btn('Fill balcony', () => {
      const n = fillSeats('bal');
      changed('obj');
      render();
      toast(n ? `Seated ${n} on the balcony.` : 'Turn on the balcony first.');
    }),
    btn(
      'Clear',
      () => {
        S.people = S.people.filter((h) => h.aud !== 'bal');
        changed('obj');
        render();
      },
      'btn sm danger',
    ),
  ]);
  e.append(chk(t, 'bal', 'Theatre has a balcony', { on: 'surf', after: () => render() }));
  if (t.bal) {
    const g5 = el('div', 'grid3');
    g5.append(
      fld('Balcony floor height', num(t, 'balH', { min: 1.5, max: 30, ...o })),
      fld('Balcony depth', num(t, 'balD', { min: 1, max: 40, ...o })),
      fld('Balcony rows', num(t, 'balRows', { kind: 'n', step: 1, min: 1, max: 30, on: 'none' })),
    );
    e.append(g5);
    e.append(
      el(
        'p',
        'note',
        'Height is measured from the house floor at the stage end. The balcony front (fascia) and underside block light, so check booth throws over it and under-balcony sightlines.',
      ),
    );
  }
  panel.append(e);
  const f = sec('Place the selected projector');
  const r = el('div', 'row');
  r.append(
    btn('Booth (back of house)', () => thPlace('booth')),
    btn('Balcony rail', () => thPlace('rail')),
    btn('FOH catwalk', () => thPlace('foh')),
    btn('Upstage, rear projection', () => thPlace('rear')),
  );
  f.append(r);
  f.append(
    el(
      'p',
      'note',
      'Each button moves the projector on the Projectors tab, keeps its lens, and aims it at its target screen. Then use Zoom to fill.',
    ),
  );
  panel.append(f);
}
