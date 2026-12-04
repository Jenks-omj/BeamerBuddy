// Options: named snapshots of the plan compared side by side, and the 3D-view snapshots they show.
import { contentWidthPx, planMetrics } from '../../core/stats.js';
import { pct } from '../../core/units.js';
import { compute, stats } from '../../scene/compute.js';
import { dropImg } from '../../scene/content.js';
import { slope } from '../../scene/geometry.js';
import { MODELGEO } from '../../scene/model.js';
import { OCAM, controls, fitCam, renderer, resize, scene } from '../../scene/three.js';
import { fmtL, fmtLen } from '../../state/bound.js';
import { baseState, uid } from '../../state/plan.js';
import { save } from '../../state/storage.js';
import { S, camera, setCamera, setS } from '../../state/live.js';
import { camMode, frameScene, setCam } from '../camera.js';
import { $, el, esc, openModal, toast } from '../dom.js';
import { afterLoad } from '../header.js';
import { FULL_PR, camMoving, dirty, setLite } from '../loop.js';
import { btn, changed, chk, fld, panel, render, sec } from '../panel.js';
import { openSheet } from './proposal.js';
import { allWarnings, buildReportTables } from './report.js';
export let contentPx;
/* runs where this section ran before, in start-up order (called from main.js) */
export function initOptionsPanel() {
  /* width in pixels of the content area on the chip */
  contentPx = contentWidthPx;
}
/* ---------- Options: named snapshots of the plan (layout, kit, settings) compared side by side ---------- */
/* display settings and the shared title stay with whatever is on screen, so loading an option doesn't flip units or view */
export const OPT_SHARED = [
  'look',
  'options',
  'lib',
  'sel',
  'activeOpt',
  'name',
  'view',
  'units',
  'lumUnit',
  'beams',
  'dist',
  'currency',
  'proposal',
  'wizard',
];
export const money = (v) => (v == null ? '—' : `${S.currency || '$'}${Math.round(v).toLocaleString()}`);
export function costIn(o) {
  const i = el('input');
  i.type = 'number';
  i.min = 0;
  i.step = 50;
  i.id = 'f-' + o.id + '-cost';
  i.placeholder = '—';
  i.value = o.cost != null ? o.cost : '';
  i.addEventListener('input', () => {
    const v = parseFloat(i.value);
    o.cost = isFinite(v) && v >= 0 ? v : null;
    changed();
  });
  return i;
}
export function stableJSON(v) {
  return JSON.stringify(v, (k, x) =>
    x && typeof x === 'object' && !Array.isArray(x)
      ? Object.keys(x)
          .sort()
          .reduce((o, k2) => ((o[k2] = x[k2]), o), {})
      : x,
  );
}
export function planSnap() {
  const o = JSON.parse(JSON.stringify(S));
  OPT_SHARED.forEach((k) => delete o[k]);
  return o;
}
export function savedAs() {
  const j = stableJSON(planSnap());
  return S.options.find((o) => stableJSON(o.plan) === j) || null;
}
export function venueText() {
  return S.mode === 'model'
    ? `Imported model ${S.model.name}${MODELGEO ? ` (${fmtLen(MODELGEO.size[0])} × ${fmtLen(MODELGEO.size[1])} × ${fmtLen(MODELGEO.size[2])})` : ''}`
    : S.mode === 'theatre'
      ? `Theatre: proscenium ${fmtLen(S.th.proW)} × ${fmtLen(S.th.proH)}, stage ${fmtLen(S.th.stageW)} × ${fmtLen(S.th.stageD)} at ${fmtLen(S.th.stageH)}, house ${fmtLen(S.th.houseW)} × ${fmtLen(S.th.houseL)}, ${S.th.bal ? `balcony at ${fmtLen(S.th.balH)}` : 'no balcony'}`
      : S.mode === 'indoor'
        ? `Indoor ${fmtLen(S.room.L)} L × ${fmtLen(S.room.W)} W × ${fmtLen(S.room.H)} H`
        : `Outdoor ${fmtLen(S.site.L)} × ${fmtLen(S.site.W)}, slope ${S.site.rise}/${S.site.run} (${(slope() * 100).toFixed(1)}%)`;
}
export function fmtPix(m) {
  return m == null ? '—' : S.units === 'ft' ? `${(m * 39.3701).toFixed(2)} in` : `${(m * 1000).toFixed(1)} mm`;
}
/* the numbers a curator or producer compares; stored raw (metres, nits) so they reformat with the current units */
export function planSummary() {
  if (dirty.compute) {
    dirty.compute = false;
    compute();
  }
  return planMetrics(S, stats, allWarnings());
}
export function nextOptName() {
  for (let i = 0; ; i++) {
    const n = 'Option ' + (i < 26 ? String.fromCharCode(65 + i) : i + 1);
    if (!S.options.some((o) => o.name === n)) return n;
  }
}
export function saveOption() {
  const o = { id: uid('o'), name: nextOptName() };
  fillOption(o);
  S.options.push(o);
  S.activeOpt = o.id;
  save();
  render();
  toast(`Saved as ${o.name}`);
}
export function fillOption(o) {
  o.sum = planSummary();
  o.plan = planSnap();
  o.thumb = shot(480, 300);
  o.at = new Date().toISOString();
}
export function updateOption(o) {
  fillOption(o);
  S.activeOpt = o.id;
  save();
  render();
  toast(`${o.name} updated`);
}
export function loadOption(o, force) {
  if (!force && !savedAs()) {
    openModal('Load ' + o.name, (b) => {
      b.append(el('p', 'note', 'What’s on screen now hasn’t been saved as an option. Loading replaces it.'));
      const r = el('div', 'row');
      r.append(
        btn(
          'Save it as a new option, then load',
          () => {
            saveOption();
            $('#modal').hidden = true;
            loadOption(o, true);
          },
          'btn sm pri',
        ),
        btn(
          'Load without saving',
          () => {
            $('#modal').hidden = true;
            loadOption(o, true);
          },
          'btn sm danger',
        ),
        btn('Cancel', () => {
          $('#modal').hidden = true;
        }),
      );
      b.append(r);
    });
    return;
  }
  const keep = {};
  OPT_SHARED.forEach((k) => {
    if (k in S) keep[k] = S[k];
  });
  const cam = { p: camera.position.clone(), t: controls.target.clone(), m: camMode };
  setS(Object.assign(baseState(), JSON.parse(JSON.stringify(o.plan)), keep));
  S.sel = null;
  S.activeOpt = o.id;
  afterLoad();
  if (cam.m === 'orbit') {
    camera.position.copy(cam.p);
    controls.target.copy(cam.t);
    controls.update();
  } else if (cam.m === 'top') setCam('top');
  o.plan = planSnap();
  /* store the loaded (normalised) form so it reads as saved */ save();
  render();
  toast(`${o.name} loaded`);
}
export function deleteOption(o) {
  openModal('Delete ' + o.name, (b) => {
    b.append(el('p', 'note', 'The plan on screen is not affected.'));
    const r = el('div', 'row');
    r.append(
      btn(
        'Delete option',
        () => {
          S.options = S.options.filter((x) => x !== o);
          if (S.activeOpt === o.id) S.activeOpt = null;
          (o.plan.projectors || []).forEach((p) => dropImg(p.img));
          $('#modal').hidden = true;
          save();
          render();
        },
        'btn sm danger',
      ),
      btn('Cancel', () => {
        $('#modal').hidden = true;
      }),
    );
    b.append(r);
  });
}
/* columns: [{name, sum, thumb, live}] → comparison table, best value per row marked */
export function compareHTML(cols) {
  const best = (f, hi) => {
    const v = cols.map((c) => f(c.sum)),
      ok = v.filter((x) => x != null);
    if (cols.length < 2 || ok.length < 2 || Math.min(...ok) === Math.max(...ok)) return v.map(() => false);
    const b = hi ? Math.max(...ok) : Math.min(...ok);
    return v.map((x) => x === b);
  };
  const row = (label, f, fmt, hi) => {
    const b = hi == null ? cols.map(() => false) : best(f, hi);
    return `<tr><th scope="row">${label}</th>${cols.map((c, i) => `<td class="${b[i] ? 'best' : ''}">${fmt(c.sum)}</td>`).join('')}</tr>`;
  };
  const vs = (s) =>
    !s.dim
      ? '<span class="pill bad">Unlit</span>'
      : s.dim.avg >= s.target
        ? '<span class="pill ok">Meets target</span>'
        : s.dim.avg >= s.target * 0.7
          ? '<span class="pill warn">Close</span>'
          : '<span class="pill bad">Too dim</span>';
  return (
    `<table class="cmp"><thead><tr><th></th>${cols.map((c) => `<th>${esc(c.name)}${c.live ? ' <span class="muted">(on screen)</span>' : ''}</th>`).join('')}</tr></thead><tbody>` +
    `<tr><th scope="row"></th>${cols.map((c) => `<td>${c.thumb ? `<img class="cthumb" src="${c.thumb}" alt="${esc(c.name)}">` : ''}</td>`).join('')}</tr>` +
    row(
      'Projectors',
      (s) => null,
      (s) => (s.kit.length ? s.kit.map(esc).join('<br>') : 'none'),
    ) +
    row(
      'Total lumens',
      (s) => s.lm,
      (s) => Math.round(s.lm).toLocaleString(),
    ) +
    row(
      'Dimmest screen',
      (s) => s.dim && s.dim.avg,
      (s) =>
        s.dim ? `${fmtL(s.dim.avg, s.dim.gain)} <span class="muted">${esc(s.dim.name)}</span><br>${vs(s)}` : vs(s),
      true,
    ) +
    row(
      'Least covered screen',
      (s) => s.cov,
      (s) => (s.cov == null ? '—' : pct(s.cov)),
      true,
    ) +
    row(
      'Lowest uniformity',
      (s) => s.uni,
      (s) => (s.uni == null ? '—' : pct(s.uni)),
      true,
    ) +
    row(
      'Lowest contrast',
      (s) => s.con,
      (s) => (s.con == null ? '—' : s.con >= 1e5 ? '∞' : s.con.toFixed(0) + ':1'),
      true,
    ) +
    row(
      'Most shadowed',
      (s) => s.shd,
      (s) => (s.shd == null ? '—' : pct(s.shd)),
      false,
    ) +
    row(
      'Largest pixel',
      (s) => s.pix,
      (s) => fmtPix(s.pix),
      false,
    ) +
    row(
      'Problems',
      (s) => s.bad * 1000 + s.warn,
      (s) => `${s.bad ? `<span class="bad">${s.bad} to fix</span>` : '0 to fix'} · ${s.warn} to check`,
      false,
    ) +
    row(
      'Cost',
      (s) => s.cost,
      (s) => money(s.cost),
      false,
    ) +
    '</tbody></table>'
  );
}
export function compareCols() {
  const cur = savedAs();
  const cols = S.options.map((o) => ({ name: o.name, sum: o.sum, thumb: o.thumb, live: cur === o }));
  if (!cur) cols.push({ name: 'Unsaved changes', sum: planSummary(), thumb: null, live: true });
  return cols;
}
export function renderOptions() {
  const s = sec('Options', [btn('Save as new option', saveOption, 'btn sm pri')]);
  s.append(
    el(
      'p',
      'note',
      'Try a version of the plan, save it as an option, change the projectors, screens or positions, and save again. The table compares them. Loading an option replaces what’s on screen.',
    ),
  );
  const cur = savedAs();
  if (S.options.length) {
    const list = el('div', 'list');
    S.options.forEach((o) => {
      const it = el('div', 'item optrow');
      it.setAttribute('aria-current', cur === o ? 'true' : 'false');
      const t = el('img', 'othumb');
      t.src = o.thumb || '';
      t.alt = '';
      const mid = el('div');
      mid.style.minWidth = '0';
      const nm = el('input');
      nm.type = 'text';
      nm.id = 'f-' + o.id + '-name';
      nm.value = o.name;
      nm.setAttribute('aria-label', 'Option name');
      nm.addEventListener('input', () => {
        o.name = nm.value;
        save();
      });
      nm.addEventListener('change', () => render());
      mid.append(
        nm,
        el(
          'div',
          'sub',
          `${cur === o ? 'On screen · ' : ''}saved ${new Date(o.at).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}`,
        ),
      );
      const acts = el('div', 'row');
      acts.style.flexWrap = 'nowrap';
      if (cur !== o) acts.append(btn('Load', () => loadOption(o)));
      if (S.activeOpt === o.id && cur !== o) acts.append(btn('Save changes', () => updateOption(o)));
      acts.append(btn('×', () => deleteOption(o), 'btn sm danger'));
      acts.lastChild.setAttribute('aria-label', 'Delete ' + o.name);
      it.append(t, mid, acts);
      list.append(it);
    });
    s.append(list);
  }
  const w = el('div', 'tblwrap');
  w.dataset.ro = 'rcmp';
  s.append(w);
  const g = el('div', 'grid2');
  const cu = el('input');
  cu.type = 'text';
  cu.id = 'f-g-currency';
  cu.value = S.currency || '$';
  cu.maxLength = 4;
  cu.addEventListener('input', () => {
    S.currency = cu.value;
    save();
    buildReportTables();
  });
  g.append(fld('Currency symbol', cu));
  s.append(g);
  s.append(el('p', 'note', 'Add costs (rental or purchase) on each projector and screen to see a total here.'));
  panel.append(s);
}
export function renderProposal() {
  const P = S.proposal;
  const s = sec('Proposal sheet', [btn('Open proposal sheet', openSheet, 'btn sm pri')]);
  s.append(
    el(
      'p',
      'note',
      'A printable page for a curator, venue or funder: renders of the space with the artwork, the equipment list, how it performs and what still needs checking. Print it or save it as a PDF. Set up the 3D view first; the sheet uses the current camera.',
    ),
  );
  const g = el('div', 'grid2');
  const tx = (k, label, ph) => {
    const i = el('input');
    i.type = 'text';
    i.id = 'f-prop-' + k;
    i.value = P[k] || '';
    i.placeholder = ph;
    i.addEventListener('input', () => {
      P[k] = i.value;
      save();
    });
    return fld(label, i);
  };
  g.append(tx('by', 'Prepared by', 'Your name'), tx('for', 'Prepared for', 'Venue, curator or funder'));
  s.append(g);
  const ta = el('textarea', 'notes');
  ta.id = 'f-prop-notes';
  ta.value = P.notes || '';
  ta.placeholder = 'Concept, schedule, open questions…';
  ta.addEventListener('input', () => {
    P.notes = ta.value;
    save();
  });
  const nf = el('label', 'fld wide');
  nf.append(el('span', '', 'Notes'), ta);
  s.append(nf);
  if (S.options.length) s.append(chk(P, 'compare', 'Include the options comparison', { after: save }));
  panel.append(s);
}
/* ---------- snapshots of the 3D view for options and the proposal sheet ---------- */
/* rendered at a fixed size and shape (w × h) so the result doesn't depend on the window */
export function shot(w, h, { view: v, top } = {}) {
  const keepV = S.view,
    keepCam = camera,
    keepObj = controls.object;
  if (top) {
    setCamera(OCAM);
    controls.object = OCAM;
  }
  const cam = {
    p: camera.position.clone(),
    u: camera.up.clone(),
    q: camera.quaternion.clone(),
    t: controls.target.clone(),
    fov: camera.fov,
    zoom: camera.zoom,
    vh: camera.userData.vh,
  };
  if (camMoving) setLite(false);
  if (v && v !== S.view) {
    S.view = v;
    compute();
  } else if (dirty.compute) {
    dirty.compute = false;
    compute();
  }
  if (top) frameScene(true, w / h);
  renderer.setPixelRatio(1);
  renderer.setSize(w, h, false);
  fitCam(camera, w / h);
  renderer.render(scene, camera);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  c.getContext('2d').drawImage(renderer.domElement, 0, 0, w, h);
  if (top) {
    camera.position.copy(cam.p);
    camera.up.copy(cam.u);
    camera.quaternion.copy(cam.q);
    controls.target.copy(cam.t);
    camera.zoom = cam.zoom;
    camera.userData.vh = cam.vh;
  }
  camera.fov = cam.fov;
  setCamera(keepCam);
  controls.object = keepObj;
  renderer.setPixelRatio(camMoving ? Math.min(1, FULL_PR) : FULL_PR);
  resize();
  if (S.view !== keepV) {
    S.view = keepV;
    compute();
  }
  return c.toDataURL('image/jpeg', 0.85);
}
