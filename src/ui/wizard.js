// Start here: plain questions in, one projector and lens out, with the reasons and a few alternatives.
import { lensRangeFor } from '../core/catalog/library.js';
import { MODELS, orientOf } from '../core/catalog/projectors.js';
import { restShift } from '../core/catalog/shift.js';
import { lumensNeeded, pickWithAlternatives, reaches } from '../core/suggest.js';
import { D2R } from '../core/units.js';
import { compute, stats } from '../scene/compute.js';
import { V, aspectVal, baseAt, chordHOf, chordOf, screenWorld, siteDims, thG } from '../scene/geometry.js';
import { buildObjects } from '../scene/objects.js';
import { buildSurfaces } from '../scene/surfaces.js';
import { fmtL, fmtLen, fromD, lensesFor } from '../state/bound.js';
import { COLORS, freshState, newProjector, newScreen, thDefaults } from '../state/plan.js';
import { markWizardSeen, save } from '../state/storage.js';
import { LIB, S, setS } from '../state/live.js';
import { setCam } from './camera.js';
import { $, el, esc, openModal } from './dom.js';
import { syncHeader } from './header.js';
import { applyAutoMount, isPortrait, mountOK, mountOf } from './mounting.js';
import { btn, changed, fld, num, render, setTab } from './panel.js';
import { fitProj, needFor } from './panels/projectors.js';
import { pctS, setRO } from './readouts.js';
export let wzChoices;
/* runs where this section ran before, in start-up order (called from main.js) */
export function initWizard() {
  /* the pick plus up to three alternatives from other makers or another brightness tier */
  wzChoices = pickWithAlternatives;
}
/* ============================== START HERE: setup wizard ============================== */
/* plain questions in, one projector + lens out, with the reasons and a few alternatives. Single projector for now */
export const WZ_ROOMS = {
  small: { t: 'Small room', d: 'about 6 × 8 m, 3 m high: a project space or small gallery', W: 6, L: 8, H: 3 },
  medium: { t: 'Medium room', d: 'about 9 × 12 m, 4 m high: a typical gallery', W: 9, L: 12, H: 4 },
  large: { t: 'Large room', d: 'about 15 × 20 m, 6 m high: a hall or big white cube', W: 15, L: 20, H: 6 },
};
export const WZ_LIGHT = {
  blackout: { t: 'Blackout', d: 'like a cinema: no light except the projection', amb: 0.1, target: 60 },
  dim: { t: 'Dim gallery', d: 'like a museum room with a few spotlights on other works', amb: 1, target: 120 },
  some: { t: 'Some light', d: 'like a lobby or a room with daylight kept out but lights on', amb: 20, target: 300 },
  bright: {
    t: 'Bright',
    d: 'normal room lighting or daylight; projection will look washed out',
    amb: 400,
    target: 600,
  },
};
export const WZ_ASPECT = { '16:9': 1.78, '4:3': 1.33, '1:1': 1, '2.39:1': 2.39, '9:16': 0.5625 };
export let WZ = null;
export function wzDefaults() {
  return {
    step: 0,
    space: 'gallery',
    room: 'medium',
    W: 9,
    L: 12,
    H: 4,
    surface: 'wall',
    fill: true,
    width: 4,
    aspect: '16:9',
    light: 'dim',
    place: 'back',
  };
}
/* the scene the answers describe, without a projector yet */
export function wzScene(a) {
  const ns = freshState();
  ns.units = S ? S.units : 'ft';
  ns.lib = LIB;
  ns.wizard = { ...a };
  ns.name = 'My mockup';
  setS(ns);
  const L = WZ_LIGHT[a.light];
  S.ambient = L.amb;
  S.target = L.target;
  if (a.space === 'theatre') {
    S.mode = 'theatre';
    S.th = thDefaults();
  } else if (a.space === 'outdoor') {
    S.mode = 'outdoor';
  } else {
    S.mode = 'indoor';
    S.room = { ...S.room, W: a.W, L: a.L, H: a.H };
  }
  const { W, L: Ln } = siteDims(),
    asp = WZ_ASPECT[a.aspect] || 1.78,
    g = S.mode === 'theatre' ? thG() : null;
  const Hroom = S.mode === 'indoor' ? S.room.H : S.mode === 'theatre' ? S.th.flyH : 12;
  /* how wide the image can be: "fill" uses most of the wall (or floor) without running into the ceiling */
  /* a floor image seen from overhead can only be as wide as a short lens reaches from the ceiling (about 0.7 × the height) */
  let w = a.fill
    ? a.surface === 'floor'
      ? Math.min(W * 0.6, Ln * 0.5 * asp, (Hroom - 0.35) / 0.7)
      : S.mode === 'theatre'
        ? S.th.stageW * 0.8
        : W * 0.85
    : fromD(+a.width || 1);
  const elev = a.surface === 'floor' ? 0.01 : S.mode === 'theatre' ? 0.3 : a.surface === 'screen' ? 0.6 : 0.5;
  if (a.surface !== 'floor') {
    const room = Hroom - elev - 0.3;
    if (w / asp > room) w = room * asp;
  }
  w = Math.max(0.3, +w.toFixed(2));
  const h = +(w / asp).toFixed(2);
  const cx = g ? g.cx : W / 2;
  let sc;
  if (a.surface === 'floor') {
    const zc = S.mode === 'theatre' ? g.zP * 0.5 : Math.min(Ln * 0.45, Ln - h / 2 - 0.5);
    sc = newScreen({
      name: 'Floor image',
      w,
      h,
      aspect: 'custom',
      x: cx,
      z: +(zc + h / 2).toFixed(3),
      elev: 0.01,
      tilt: -90,
      gain: 0.6,
    });
  } else {
    const z = a.surface === 'screen' ? (S.mode === 'theatre' ? g.zP - 1.2 : 1.5) : S.mode === 'theatre' ? 0.4 : 0.04;
    sc = newScreen({
      name: a.surface === 'screen' ? 'Screen' : 'Wall image',
      w,
      h,
      aspect: 'custom',
      x: cx,
      z,
      elev,
      gain: a.surface === 'screen' ? 1 : 0.85,
    });
  }
  S.screens.push(sc);
  return sc;
}
/* where the projector starts for each answer; 'close' is placed later from the lens (Place level for target) */
export function wzSpot(a, sc) {
  const { W, L } = siteDims(),
    c = screenWorld(sc, 0.5, 0.5).p,
    g = S.mode === 'theatre' ? thG() : null;
  const H = S.mode === 'indoor' ? S.room.H : S.mode === 'theatre' ? S.th.houseH : 6,
    w = chordOf(sc);
  if (a.place === 'down') return { x: c.x, z: c.z, h: H - 0.35, lvl: 'floor' };
  if (a.place === 'ceiling') {
    const z = S.mode === 'theatre' ? g.zA + S.th.houseL * 0.3 : Math.min(c.z + Math.max(2.5, w * 1.3), L - 0.6);
    return { x: c.x, z, h: H - 0.35, lvl: 'floor' };
  }
  if (S.mode === 'theatre')
    return S.th.bal
      ? { x: g.cx, z: g.L - 0.7, h: Math.min(2.6, S.th.houseH - S.th.balH - 0.5), lvl: 'balcony' }
      : { x: g.cx, z: g.L - 0.7, h: 3, lvl: 'floor' };
  if (S.mode === 'outdoor') return { x: c.x, z: Math.min(L - 1, c.z + Math.max(10, w * 2)), h: 3, lvl: 'floor' };
  return { x: c.x, z: L - 0.6, h: Math.min(2.5, H - 0.3), lvl: 'floor' };
}
/* spec-sheet lumens a body needs to average the target on this surface, after the derate and a picture that may not fill the chip */
export function wzLumens(sc, target, m, content) {
  return lumensNeeded(target, chordOf(sc), chordHOf(sc), sc.gain, S.derate, m, aspectVal(content));
}
/* every catalog body + lens that can do the job from this spot, best first; one entry per body (its best lens) */
export function pickProjector(sc, spot, a) {
  const out = [],
    probe = { ...newProjector(), ...spot, content: String(WZ_ASPECT[a.aspect] || 'native'), lens: '' };
  const close = a.place === 'close',
    down = a.place === 'down',
    c = screenWorld(sc, 0.5, 0.5).p;
  const L0 = V(spot.x, baseAt(spot.x, spot.z, spot.lvl) + spot.h, spot.z),
    dist = L0.distanceTo(c),
    above = a.place === 'ceiling' || down;
  for (const m of MODELS) {
    if (m.custom) continue;
    const o = orientOf(m);
    if (above && !mountOK(o, 'ceiling')) continue; /* would have to hang upside down */
    if (down && !(o && o.free)) continue; /* pointing straight down needs a body rated for any tilt */
    if (o && !o.free && o.tilt != null && !down) {
      const pitch = Math.abs(Math.atan2(c.y - L0.y, Math.hypot(c.x - L0.x, c.z - L0.z)) / D2R);
      if (pitch > o.tilt) continue;
    }
    const need = needFor(m, probe, sc, dist),
      req = wzLumens(sc, S.target, m, probe.content);
    let best = null;
    for (const l of lensesFor(m)) {
      if (l.custom || l.user) continue;
      const r = lensRangeFor(l, m, probe),
        lm = m.lm * (l.lm || 1);
      if (lm < req) continue;
      if (close) {
        if (r[0] > 0.9) continue;
      } else if (!reaches(r, need)) continue;
      const k = lm / req,
        mid = r[1] > r[0] ? Math.abs((close ? r[0] : need) - (r[0] + r[1]) / 2) / ((r[1] - r[0]) / 2) : 0;
      const sc0 = Math.abs(Math.log(k / 1.3)) + 0.25 * mid + (close ? r[0] : 0) + (m.unc ? 0.3 : 0) + (l.est ? 0.2 : 0);
      if (!best || sc0 < best.score) best = { m, l, r, need, req, lm, score: sc0 };
    }
    if (best) out.push(best);
  }
  return out.sort((x, y) => x.score - y.score);
}
/* put the chosen body in the scene, mount it, aim and zoom */
export function wzBuild(a, sc, spot, ch) {
  S.projectors = [];
  const p = newProjector({
    name: 'P1',
    model: ch.m.id,
    lens: ch.l.id,
    ...spot,
    target: sc.id,
    autoMount: true,
    roll: 0,
    content: String(WZ_ASPECT[a.aspect] || 'native'),
    color: COLORS[0],
  });
  p.shiftV = restShift(ch.m, ch.l);
  p.shiftH = 0;
  S.projectors.push(p);
  S.sel = { kind: 'proj', id: p.id };
  /* on a shelf or stand it sits upright; on the ceiling Auto hangs it the right way */
  if (a.place === 'back' || a.place === 'close') p.autoMount = false;
  else applyAutoMount(p, true);
  fitProj(p, a.place === 'close' ? 'place' : 'fill');
  return p;
}
export function wzRun(a) {
  const sc = wzScene(a),
    spot = wzSpot(a, sc),
    list = pickProjector(sc, spot, a),
    ch = wzChoices(list);
  WZ.sc = sc;
  WZ.spot = spot;
  WZ.choices = ch;
  WZ.pick = ch[0] || null;
  if (WZ.pick) wzBuild(a, sc, spot, WZ.pick);
  else S.projectors = [];
  changed('surf');
  syncHeader();
  buildSurfaces();
  buildObjects();
  compute();
}
export function wzWhy(a) {
  const ch = WZ.pick,
    sc = WZ.sc,
    L = WZ_LIGHT[a.light];
  const img = `${fmtLen(chordOf(sc))} × ${fmtLen(chordHOf(sc))}`;
  if (!ch) {
    const req = wzLumens(sc, S.target, { rw: 16, rh: 9 }, '1.78'),
      maxLm = Math.max(...MODELS.filter((m) => !m.custom).map((m) => m.lm));
    const tips = [
      req > maxLm
        ? `Even the brightest projector in the catalog (${maxLm.toLocaleString()} lm) can’t light ${img} to ${L.t.toLowerCase()} levels: make the image smaller or the room darker.`
        : '',
      'Try another spot for the projector (closer, or overhead), a smaller image, or a darker room.',
    ];
    return `<p><b>Nothing in the catalog fits these answers.</b></p><p class="note">Your image is ${img} in ${L.t.toLowerCase()} light, so it needs roughly ${(Math.round(req / 1000) * 1000).toLocaleString()} lumens.</p>${tips
      .filter(Boolean)
      .map((t) => `<p class="note">${esc(t)}</p>`)
      .join('')}`;
  }
  const p = S.projectors[0],
    st = stats.proj[p.id],
    q = st && st.q,
    mk = mountOf(p),
    dist = st && st.dist;
  const flags = [];
  if (mk === 'ceiling') flags.push('It hangs upside down (ceiling mount); the app flips the picture for you.');
  if (isPortrait(mk)) flags.push('It runs on its side (portrait).');
  if (Math.abs(p.shiftV) > 0.5 || Math.abs(p.shiftH) > 0.5)
    flags.push(`It uses lens shift (${pctS(p.shiftV)} up/down) to line the picture up without tilting.`);
  if (st && st.keystone > 12)
    flags.push(`It meets the surface at ${st.keystone.toFixed(0)}°, so expect some keystone correction.`);
  if (a.light === 'bright') flags.push('The room is bright: blacks will look grey. Darken the room if you can.');
  if (a.aspect === '9:16')
    flags.push(
      'A portrait image uses the middle of a landscape projector’s frame. A projector turned on its side would be brighter, if the model allows it.',
    );
  const where = {
    back: 'from the back of the room',
    ceiling: 'from the ceiling',
    close: 'close to the wall',
    down: 'from overhead, pointing down',
  }[a.place];
  const got =
    st && st.avg
      ? ` It should reach about ${fmtL(st.avg, sc.gain)} on the image (you asked for ${fmtL(S.target, sc.gain)}).`
      : '';
  return `<p>Your image is <b>${img}</b> in <b>${L.t.toLowerCase()}</b> light, so it needs about <b>${(Math.round(ch.req / 100) * 100).toLocaleString()} lumens</b>.</p>
    <p>${esc(where[0].toUpperCase() + where.slice(1))}, ${dist ? fmtLen(dist) + ' away, ' : ''}that needs a lens with a throw ratio near <b>${(q ? q.tr : ch.need).toFixed(2)}:1</b>.</p>
    <p>We chose the <b>${esc(ch.m.mfr)} ${esc(ch.m.name)}</b> (${ch.m.lm.toLocaleString()} lm) with the <b>${esc(ch.l.name.split(' (')[0])}</b> lens: bright enough with some headroom, and the lens covers that distance.${got}</p>
    ${flags.length ? `<ul class="wzflags">${flags.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>` : ''}`;
}
export function wzCard(title, desc, on, fn, dis) {
  const b = el('button', 'wzcard');
  b.type = 'button';
  b.setAttribute('aria-pressed', on ? 'true' : 'false');
  if (dis) {
    b.disabled = true;
  }
  b.append(el('b', '', esc(title)), el('span', '', esc(desc)));
  b.addEventListener('click', fn);
  return b;
}
export function openWizard() {
  if (!WZ) WZ = Object.assign(wzDefaults(), S && S.wizard ? { ...S.wizard, step: 0 } : {});
  WZ.step = 0;
  markWizardSeen();
  wzRender();
}
export function wzClose() {
  $('#modal').hidden = true;
  markWizardSeen();
}
export function wzRender() {
  const a = WZ;
  const steps = ['Space', 'Surface', 'Light', 'Projector', 'Result'];
  openModal('Start here', (b) => {
    b.classList.add('wzbox');
    const ind = el('div', 'wzsteps');
    steps.forEach((t, i) => {
      const s = el('span', i === a.step ? 'on' : i < a.step ? 'done' : '', `${i + 1}. ${t}`);
      ind.append(s);
    });
    b.append(ind);
    const body = el('div', 'wzbody');
    b.append(body);
    const grid = () => {
      const g = el('div', 'wzgrid');
      body.append(g);
      return g;
    };
    const set = (k, v) => {
      a[k] = v;
      wzRender();
    };
    if (a.step === 0) {
      body.append(el('p', 'wzq', 'Where will the artwork be shown?'));
      const g = grid();
      [
        ['gallery', 'Gallery or room', 'A room with walls: gallery, studio, project space'],
        ['theatre', 'Theatre', 'A stage with a proscenium and seating'],
        ['outdoor', 'Outdoors', 'A field, courtyard or building front'],
        ['model', 'I have a SketchUp model', 'Import your own venue from SketchUp'],
      ].forEach(([v, t, d]) => g.append(wzCard(t, d, a.space === v, () => set('space', v))));
      if (a.space === 'gallery') {
        body.append(el('p', 'wzq', 'How big is the room?'));
        const g2 = grid();
        Object.entries(WZ_ROOMS).forEach(([k, r]) =>
          g2.append(
            wzCard(r.t, r.d, a.room === k, () => {
              a.room = k;
              a.W = r.W;
              a.L = r.L;
              a.H = r.H;
              wzRender();
            }),
          ),
        );
        g2.append(
          wzCard('Exact size', 'type the width, length and height', a.room === 'exact', () => set('room', 'exact')),
        );
        if (a.room === 'exact') {
          const r = el('div', 'grid3');
          r.append(
            fld('Width', num(a, 'W', { min: 2, max: 200, on: 'none', id: 'wz-W' })),
            fld('Length', num(a, 'L', { min: 2, max: 200, on: 'none', id: 'wz-L' })),
            fld('Height', num(a, 'H', { min: 2, max: 60, on: 'none', id: 'wz-H' })),
          );
          body.append(r);
        }
      }
      if (a.space === 'model')
        body.append(
          el(
            'p',
            'note',
            'Import your model in Venue → Imported model, then come back here, or set up the projector yourself on the Projectors tab.',
          ),
        );
    } else if (a.step === 1) {
      body.append(el('p', 'wzq', 'What are you projecting onto?'));
      const g = grid();
      [
        ['wall', 'A wall', 'straight onto a painted wall'],
        ['screen', 'A screen', 'a free-standing screen or panel'],
        ['floor', 'The floor', 'a picture on the floor, seen from above'],
      ].forEach(([v, t, d]) =>
        g.append(
          wzCard(t, d, a.surface === v, () => {
            a.surface = v;
            if (v !== 'floor' && a.place === 'down') a.place = 'ceiling';
            if (v === 'floor') a.place = 'down';
            wzRender();
          }),
        ),
      );
      body.append(el('p', 'wzq', 'How big should the image be?'));
      const g2 = grid();
      g2.append(
        wzCard(
          a.surface === 'floor' ? 'As big as fits' : 'Fill the wall',
          'the largest image that fits the space',
          a.fill,
          () => set('fill', true),
        ),
        wzCard('A set width', 'type how wide it should be', !a.fill, () => set('fill', false)),
      );
      if (!a.fill) {
        const r = el('div', 'grid3');
        r.append(
          fld('Image width', num(a, 'width', { kind: 'n', step: 0.5, min: 0.3, max: 200, on: 'none', id: 'wz-w' }), {
            ro: 'wzu',
          }),
        );
        body.append(r);
        setTimeout(() => setRO('wzu', S.units), 0);
      }
      body.append(el('p', 'wzq', 'What shape is the artwork?'));
      const g3 = grid();
      [
        ['16:9', 'Widescreen 16:9', 'most video'],
        ['4:3', '4:3', 'older video, many photos'],
        ['1:1', 'Square', '1:1'],
        ['2.39:1', 'Cinema wide', '2.39:1'],
        ['9:16', 'Portrait', '9:16, phone-shaped'],
      ].forEach(([v, t, d]) => g3.append(wzCard(t, d, a.aspect === v, () => set('aspect', v))));
    } else if (a.step === 2) {
      body.append(el('p', 'wzq', 'How much light will be in the room?'));
      const g = grid();
      Object.entries(WZ_LIGHT).forEach(([k, l]) => g.append(wzCard(l.t, l.d, a.light === k, () => set('light', k))));
      body.append(
        el(
          'p',
          'note',
          'Darker rooms need far less projector. Every bit of room light that falls on the image greys out the blacks.',
        ),
      );
    } else if (a.step === 3) {
      body.append(el('p', 'wzq', 'Where can the projector go?'));
      const g = grid();
      const opts =
        a.surface === 'floor'
          ? [
              ['down', 'Overhead, pointing down', 'hung from the ceiling above the floor image'],
              ['ceiling', 'On the ceiling, angled', 'hung from the ceiling to one side'],
            ]
          : [
              ['back', 'Behind the audience', 'at the back of the room, on a shelf or stand above heads'],
              ['ceiling', 'On the ceiling', 'hung upside down between the audience and the image'],
              ['close', 'Close to the wall', 'a short-throw projector just in front of the image'],
            ];
      opts.forEach(([v, t, d]) => g.append(wzCard(t, d, a.place === v, () => set('place', v))));
    } else {
      const r = el('div', 'wzresult');
      r.innerHTML = wzWhy(a);
      body.append(r);
      if (WZ.choices.length > 1) {
        body.append(el('p', 'wzq', 'Other projectors that would work'));
        const g = el('div', 'sugl');
        WZ.choices.slice(1).forEach((c) => {
          const row = el('div', 'row');
          const u = btn('Use this instead', () => {
            WZ.pick = c;
            wzBuild(a, WZ.sc, WZ.spot, c);
            changed('obj');
            buildObjects();
            compute();
            wzRender();
          });
          const why =
            c.m.lm > WZ.pick.m.lm * 1.4
              ? 'brighter, more headroom'
              : c.m.lm < WZ.pick.m.lm * 0.75
                ? 'smaller and lighter, less headroom'
                : 'similar brightness';
          row.append(
            u,
            el(
              'span',
              '',
              `<b>${esc(c.m.mfr)} ${esc(c.m.name)}</b> · ${c.m.lm.toLocaleString()} lm · ${esc(c.l.name.split(' (')[0])} · ${why}`,
            ),
          );
          g.append(row);
        });
        body.append(g);
      }
    }
    const nav = el('div', 'row wznav');
    if (a.step > 0)
      nav.append(
        btn(
          'Back',
          () => {
            a.step--;
            wzRender();
          },
          'btn',
        ),
      );
    else
      nav.append(
        btn(
          'Skip',
          () => {
            wzClose();
          },
          'btn ghost',
        ),
      );
    const sp = el('span');
    sp.style.flex = '1';
    nav.append(sp);
    if (a.step < 3)
      nav.append(
        btn(
          'Next',
          () => {
            if (a.step === 0 && a.space === 'model') {
              wzClose();
              setTab('venue');
              S.mode = 'model';
              changed('surf');
              render();
              return;
            }
            a.step++;
            wzRender();
          },
          'btn pri',
        ),
      );
    else if (a.step === 3)
      nav.append(
        btn(
          'Build my mockup',
          () => {
            wzRun(a);
            a.step = 4;
            wzRender();
          },
          'btn pri',
        ),
      );
    else {
      nav.append(
        btn(
          'Start over',
          () => {
            a.step = 0;
            wzRender();
          },
          'btn',
        ),
      );
      nav.append(
        btn(
          WZ.pick ? 'Open my mockup' : 'Open the space anyway',
          () => {
            wzClose();
            setCam('orbit');
            setTab(WZ.pick ? 'proj' : 'scr');
            save();
          },
          'btn pri',
        ),
      );
    }
    b.append(nav);
  });
}
