// Live readouts and the lens-shift limit banner. Readout arithmetic moves verbatim.
import { hRange, shiftSpec, shiftUse } from '../core/catalog/shift.js';
import { D2R, FT, NITS_PER_FL, pct } from '../core/units.js';
import { ksReadout, personLabel, stats } from '../scene/compute.js';
import { arcOf, arcVOf, bendOf, chordHOf, chordOf, slope, thG } from '../scene/geometry.js';
import { MODELGEO } from '../scene/model.js';
import { fmtL, fmtLen, lensOf, modelOf } from '../state/bound.js';
import { MODELMSG, S, surfaces, tab } from '../state/live.js';
import { dimsFor } from './dimensions.js';
import { $, esc } from './dom.js';
import { projVerdict, screenVerdict } from './help.js';
import { projCenter } from './mounting.js';
import { crowdOf, shadowGroups, shadowText } from './panels/crowds.js';
import { lensSuggest, targetScreen } from './panels/projectors.js';
import { buildReportTables, projWarnings } from './panels/report.js';
import { lockNote } from './lock.js';
import { wallWarning } from '../scene/collide.js';
/* ---------- live readouts ---------- */
export function setRO(k, html) {
  document.querySelectorAll(`[data-ro="${k}"]`).forEach((e) => (e.innerHTML = html));
}
/* ---------- lens shift limit: a banner over the 3D view while any projector is at (or past) the edge of its shift range ---------- */
export function shiftState(p) {
  const ss = shiftSpec(modelOf(p), lensOf(p));
  if (!ss || ss.fixed) return null;
  const u = shiftUse(ss, p.shiftV, p.shiftH);
  return { ss, ...u, max: u.f >= 0.995, over: u.f > 1.005 };
}
export const pctS = (v) => (v > 0 ? '+' : '') + +(+v).toFixed(1) + '%';
export function shiftMsg(p, st) {
  const { ss } = st,
    ax = [];
  if (ss.env === 'diamond' && st.fv > 0 && st.fh > 0)
    return `${esc(p.name)}: V ${pctS(p.shiftV)} with H ${pctS(p.shiftH)} ${st.over ? 'is past' : 'uses all of'} this lens’s combined shift range`;
  if (st.fv >= 0.995) ax.push(`V ${pctS(p.shiftV)} (range ${pctS(ss.v[0])} to ${pctS(ss.v[1])})`);
  if (st.fh >= 0.995) ax.push(`H ${pctS(p.shiftH)} (range ${hRange(ss)})`);
  if (!ax.length)
    return `${esc(p.name)}: V ${pctS(p.shiftV)} with H ${pctS(p.shiftH)} ${st.over ? 'pushes' : 'puts'} the image corners ${st.over ? 'outside' : 'at the edge of'} the lens’s image circle`;
  return `${esc(p.name)}: ${st.over ? 'past the limit' : 'at the limit'}, ${ax.join(' and ')}`;
}
export let shiftFlash = false;
export function flashShift() {
  shiftFlash = true;
}
export function updateShiftAlert() {
  const box = $('#shiftAlert');
  const hits = [];
  S.projectors.forEach((p) => {
    const st = shiftState(p),
      hit = (a) => !!st && st.max && (st.ss.env === 'diamond' ? a > 0 : a >= 0.995 || (st.fc >= 0.995 && a > 0));
    if (st && st.max) hits.push({ p, st });
    const fv = $('#f-' + p.id + '-shiftV'),
      fh = $('#f-' + p.id + '-shiftH');
    if (fv) fv.classList.toggle('atmax', hit(st && st.fv));
    if (fh) fh.classList.toggle('atmax', hit(st && st.fh));
  });
  box.hidden = !hits.length;
  box.classList.toggle(
    'over',
    hits.some((x) => x.st.over),
  );
  if (hits.length)
    box.innerHTML =
      `<div><b>${hits.some((x) => x.st.over) ? 'Beyond lens shift range' : 'Max lens shift'}</b></div>` +
      hits
        .slice(0, 3)
        .map((x) => `<div>${shiftMsg(x.p, x.st)}</div>`)
        .join('') +
      (hits.length > 3 ? `<div>+ ${hits.length - 3} more projectors</div>` : '');
  if (shiftFlash) {
    shiftFlash = false;
    if (hits.length) {
      box.classList.remove('flash');
      void box.offsetWidth;
      box.classList.add('flash');
    }
  }
}
export function shiftMeter(p) {
  const st = shiftState(p);
  if (!st) return '';
  const row = (t, f, val) => {
    const w = Math.min(1, isFinite(f) ? f : 1),
      c = f > 1.005 ? 'bad' : f >= 0.995 ? 'warn' : '';
    return `<span>${t}</span><i><b class="${c}" style="width:${(w * 100).toFixed(0)}%"></b></i><em>${isFinite(f) ? Math.round(f * 100) : '—'}%${f >= 0.995 ? ' · max' : ''}</em>`;
  };
  return st.ss.env === 'diamond' && st.ss.h
    ? row('Shift used (V + H)', st.f)
    : row('V shift used', st.fv) +
        (st.ss.h ? row('H shift used', st.fh) : '') +
        (st.ss.circ && st.ss.h ? row('Image circle used', st.fc) : '');
}
export function updateReadouts() {
  updateShiftAlert();
  S.projectors.forEach((p) => {
    const st = stats.proj[p.id];
    if (!st) return;
    setRO(
      'plist-' + p.id,
      st.tgt ? `${fmtL(st.avg, st.tgt.gain)}<br>${st.q.tr.toFixed(2)}:1` : `${st.q.tr.toFixed(2)}:1`,
    );
  });
  S.screens.forEach((x) => {
    const st = stats.scr[x.id];
    if (!st) return;
    setRO('slist-' + x.id, `${fmtL(st.avg, x.gain)}<br>${pct(st.cov)} lit`);
  });
  S.people.forEach((h, i) => {
    if (crowdOf(h)) return;
    let n = 0;
    S.screens.forEach((x) => {
      const st = stats.scr[x.id];
      if (st && st.shadowBy && st.shadowBy[i] > 0) n++;
    });
    const inBeam = stats.warn.some((w) => w.t.startsWith(personLabel(h, i) + ' '));
    setRO(
      'hlist-' + h.id,
      (n ? `<span class="bad">shadow ×${n}</span>` : '<span class="ok">clear</span>') +
        (inBeam ? '<br><span class="bad">in beam</span>' : ''),
    );
  });
  if (S.mode === 'theatre') {
    const g = thG();
    setRO('rake', `${(g.rake * 100).toFixed(1)}% · rises ${fmtLen(g.rake * S.th.houseL, 2)}`);
  }
  if (S.mode === 'model') {
    const M = S.model;
    setRO(
      'modelinfo',
      MODELGEO
        ? `<dt>File</dt><dd>${esc(M.name)}</dd><dt>Size (W × H × D)</dt><dd>${fmtLen(MODELGEO.size[0], 2)} × ${fmtLen(MODELGEO.size[1], 2)} × ${fmtLen(MODELGEO.size[2], 2)}</dd><dt>Faces</dt><dd>${MODELGEO.count.toLocaleString()}</dd><dt>Named surfaces</dt><dd>${MODELGEO.names.length}</dd><dt>Sample spacing</dt><dd>${MODELGEO.target ? fmtLen(MODELGEO.target, 2) : '—'}</dd>`
        : `<dt>Status</dt><dd>${esc(MODELMSG || 'No model imported yet')}</dd>`,
    );
    setRO('cutro', +M.cut >= 0.999 ? 'off' : MODELGEO ? 'above ' + fmtLen(MODELGEO.size[1] * M.cut, 2) : '');
  }
  setRO('grade', `${(slope() * 100).toFixed(1)}% · ${(Math.atan(slope()) / D2R).toFixed(1)}°`);
  setRO('targetfl', `${(S.target / NITS_PER_FL).toFixed(1)} fL`);
  const p = S.sel && S.sel.kind === 'proj' && S.projectors.find((x) => x.id === S.sel.id);
  if (p && stats.proj[p.id]) setRO('ksro', ksReadout(stats.proj[p.id].q));
  if (p)
    setRO(
      'pdim',
      dimsFor({ id: p.id, pos: projCenter(p) }, true)
        .map((d) => `<dt>${esc(d.row[0])}</dt><dd>${d.row[1]}</dd>`)
        .join(''),
    );
  if (p && stats.proj[p.id]) {
    const st = stats.proj[p.id],
      q = st.q;
    const d = st.dist;
    setRO('tr', `${q.tr.toFixed(2)}:1 (${q.a}–${q.b})`);
    const s = targetScreen(p);
    let fitTxt = '';
    if (s) {
      const kw = q.Wc / q.W1,
        kh = q.Hc / q.W1;
      const qf = Math.max(chordOf(s) / kw, chordHOf(s) / kh);
      fitTxt = `<dt>To fill ${esc(s.name)}</dt><dd>${fmtLen(q.a * qf)} – ${fmtLen(q.b * qf)} throw</dd>`;
    }
    setRO(
      'pread',
      `<dt>Throw distance</dt><dd>${fmtLen(d)}</dd><dt>Image at throw</dt><dd>${d ? fmtLen(q.Wc * d) + ' × ' + fmtLen(q.Hc * d) : '—'}</dd><dt>Image diagonal</dt><dd>${d ? fmtLen(Math.hypot(q.Wc, q.Hc) * d) : '—'}</dd><dt>Effective lumens</dt><dd>${Math.round(q.lm).toLocaleString()} lm</dd><dt>Lumens on content</dt><dd>${Math.round(q.lmContent).toLocaleString()} lm</dd><dt>Lands on</dt><dd>${st.tgt ? esc(st.tgt.label) : 'nothing'}</dd><dt>Average on it</dt><dd>${st.tgt ? fmtL(st.avg, st.tgt.gain) : '—'}</dd><dt>Off-axis angle</dt><dd>${st.keystone != null ? st.keystone.toFixed(1) + '°' : '—'}</dd>${fitTxt}`,
    );
    {
      const lf = q.lens.lm || 1;
      const parts = [`× ${S.derate}% lumen derate (Venue → Light & planning) for ageing and real-world output`];
      if (lf !== 1) parts.push(`× ${Math.round(lf * 100)}% for this lens`);
      if (+p.out !== 100) parts.push(`× ${p.out}% light output`);
      setRO(
        'plm',
        `Brightness is calculated from ${Math.round(q.lm).toLocaleString()} lm, not the ${(+q.m.lm).toLocaleString()} lm spec: ${parts.join(', ')}.`,
      );
    }
    setRO('pshift', shiftMeter(p));
    /* only when it changes: the note is a live region, and rewriting it re-announces it to screen readers */
    const ln = esc(lockNote(p));
    document.querySelectorAll('[data-ro="plock"]').forEach((e) => {
      if (e.innerHTML !== ln) e.innerHTML = ln;
    });
    setRO('pverdict', projVerdict(p));
    const ws = projWarnings(p).concat(stats.warn.filter((w) => w.t.includes(' ' + p.name + ' ')));
    setRO('pwarn', ws.map((w) => `<li class="${w.lvl}">${esc(w.t)}</li>`).join(''));
    if (s) setRO('psug', lensSuggest(p, s));
    else setRO('psug', '');
  }
  const x = S.sel && S.sel.kind === 'scr' && S.screens.find((a) => a.id === S.sel.id);
  if (x && stats.scr[x.id]) {
    const st = stats.scr[x.id];
    const u = st.mx > 0 ? st.mn / st.mx : 0;
    setRO(
      'arc',
      {
        h: `${(arcOf(x) / D2R).toFixed(0)}° arc`,
        v: `${(arcVOf(x) / D2R).toFixed(0)}° arc, top to bottom`,
        both: `${(arcOf(x) / D2R).toFixed(0)}° across × ${(arcVOf(x) / D2R).toFixed(0)}° up`,
      }[bendOf(x)] || '',
    );
    const hitters = S.projectors
      .filter((p) => {
        const sp = stats.proj[p.id];
        return sp && sp.tgt && sp.tgt.key === 'scr:' + x.id;
      })
      .map((p) => p.name);
    setRO(
      'sread',
      `<dt>Area</dt><dd>${S.units === 'ft' ? (x.w * x.h * FT * FT).toFixed(1) + ' ft²' : (x.w * x.h).toFixed(1) + ' m²'}</dd><dt>Chord width</dt><dd>${fmtLen(chordOf(x))}</dd>${arcVOf(x) ? `<dt>Chord height</dt><dd>${fmtLen(chordHOf(x))}</dd>` : ''}<dt>Covered</dt><dd>${pct(st.cov)}</dd><dt>Average</dt><dd>${fmtL(st.avg, x.gain)}</dd><dt>Min – max</dt><dd>${fmtL(st.mn, x.gain)} – ${fmtL(st.mx, x.gain)}</dd><dt>Uniformity</dt><dd>${pct(u)}</dd><dt>Blend overlap</dt><dd>${pct(st.ov)}</dd><dt>Shadowed by people</dt><dd>${pct(st.shd)}</dd><dt>Contrast at ${S.ambient} lx</dt><dd>${isFinite(st.contrast) ? st.contrast.toFixed(0) + ':1' : '∞'}</dd><dt>Aimed here</dt><dd>${hitters.length ? esc(hitters.join(', ')) : '—'}</dd>`,
    );
    const ws = shadowGroups(st).map((g) => ({ lvl: 'bad', t: shadowText(g, x, st.sf.N) }));
    const ww = wallWarning(x, 'scr');
    if (ww) ws.unshift({ lvl: 'warn', t: ww });
    if (st.cov > 0 && st.avg < S.target * 0.7)
      ws.push({ lvl: 'warn', t: `Below the ${fmtL(S.target, x.gain)} target.` });
    else if (st.cov > 0)
      ws.push({ lvl: 'ok', t: `Average is ${((st.avg / S.target) * 100).toFixed(0)}% of the target.` });
    setRO('sverdict', screenVerdict(x));
    setRO('swarn', ws.map((w) => `<li class="${w.lvl}">${esc(w.t)}</li>`).join(''));
  }
  if (tab === 'ppl') {
    const ws = [];
    S.screens.forEach((x) => {
      const st = stats.scr[x.id];
      if (st) shadowGroups(st).forEach((g) => ws.push({ lvl: 'bad', t: shadowText(g, x, st.sf.N) }));
    });
    stats.warn.forEach((w) => ws.push(w));
    setRO(
      'pplsum',
      ws.length
        ? ws.map((w) => `<li class="${w.lvl}">${esc(w.t)}</li>`).join('')
        : S.people.length
          ? '<li class="ok">Nobody blocks a beam or stands in one.</li>'
          : '',
    );
  }
  if (tab === 'rep') buildReportTables();
  $('#perf').textContent =
    `${surfaces.reduce((a, s) => a + s.N, 0).toLocaleString()} sample points · ${stats.ms ? stats.ms.toFixed(0) : 0} ms`;
}
