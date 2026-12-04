// Report panel: per-screen brightness, coverage and the problems to resolve. Figures move verbatim.
import { bodyKeys, orientOf } from '../../core/catalog/projectors.js';
import { hRange, shiftSpec, shiftUse } from '../../core/catalog/shift.js';
import { ksSpecText } from '../../core/keystone.js';
import { pct } from '../../core/units.js';
import { stats } from '../../scene/compute.js';
import { bendOf } from '../../scene/geometry.js';
import { fmtL, fmtLen } from '../../state/bound.js';
import { save } from '../../state/storage.js';
import { S } from '../../state/live.js';
import { copyText, el, esc } from '../dom.js';
import { RUN_NAME, guideText } from '../guides.js';
import { endName, endPos, measInfo } from '../measure.js';
import { MOUNTS, isPortrait, mountOf, wrap180 } from '../mounting.js';
import { btn, panel, render, sec } from '../panel.js';
import { reasonText } from '../../core/follow.js';
import { lockScreen, lockState } from '../lock.js';
import { wallWarning } from '../../scene/collide.js';
import { shadowGroups, shadowText } from './crowds.js';
import { compareCols, compareHTML, renderOptions, renderProposal, venueText } from './options.js';
/* ---------- Report ---------- */
export function renderReport() {
  renderOptions();
  renderProposal();
  const s = sec('Screens', [btn('Copy report', copyReport)]);
  const w = el('div', 'tblwrap');
  w.dataset.ro = 'rscr';
  s.append(w);
  panel.append(s);
  const s2 = sec('Projectors');
  const w2 = el('div', 'tblwrap');
  w2.dataset.ro = 'rproj';
  s2.append(w2);
  panel.append(s2);
  if (S.guides.length) {
    const sg = sec('Guides');
    const wg = el('div', 'tblwrap');
    wg.innerHTML = `<table><thead><tr><th>Guide</th><th>Runs</th><th>Position</th></tr></thead><tbody>${S.guides.map((g) => `<tr><td><span class="dot" style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${esc(g.color)};margin-right:6px"></span>${esc(g.name)}</td><td>${RUN_NAME[g.run]}</td><td>${esc(guideText(g))}</td></tr>`).join('')}</tbody></table>`;
    sg.append(wg);
    panel.append(sg);
  }
  if (S.measures.length) {
    const sm = sec('Measurements', [
      btn(
        'Clear all',
        () => {
          S.measures = [];
          save();
          render();
        },
        'btn sm danger',
      ),
    ]);
    const wm = el('div', 'tblwrap');
    wm.innerHTML = `<table><thead><tr><th>From</th><th>To</th><th>Distance</th><th>Along floor</th><th>Height</th></tr></thead><tbody>${S.measures
      .map((m) => {
        const a = endPos(m.a),
          b = endPos(m.b);
        if (!a || !b) return '';
        const q = measInfo(a, b);
        return `<tr><td>${esc(endName(m.a))}</td><td>${esc(endName(m.b))}</td><td class="n">${fmtLen(q.tot)}</td><td class="n">${fmtLen(q.plan)}</td><td class="n">${fmtLen(q.rise)}</td></tr>`;
      })
      .join('')}</tbody></table>`;
    sm.append(wm);
    panel.append(sm);
  }
  const s3 = sec('Warnings');
  const w3 = el('ul', 'msgs');
  w3.dataset.ro = 'rwarn';
  s3.append(w3);
  panel.append(s3);
  const s4 = sec('How the numbers are made');
  s4.append(
    el(
      'p',
      'note',
      `Each surface point receives E = (lumens ÷ image area at 1 m) × cos(incidence) ÷ (axial distance² × cos(off-axis angle)), summed over every projector that reaches it without being blocked by a screen or a person. Luminance = E × gain ÷ π (nits); 1 fL = 3.426 nits. Lumens are spec values × lens factor × output % × derate. Contrast is (projected + ambient) ÷ ambient luminance. These are planning estimates: confirm lens choice and shift range with the Christie and Barco lens calculators before ordering.`,
    ),
  );
  panel.append(s4);
}
export function buildReportTables() {
  const rs = document.querySelector('[data-ro="rscr"]');
  if (rs) {
    let h = `<table><thead><tr><th>Screen</th><th>Coverage</th><th>Average</th><th>Min–max</th><th>Uniformity</th><th>Blend overlap</th><th>Shadowed</th><th>Contrast</th><th>vs target</th></tr></thead><tbody>`;
    S.screens.forEach((x) => {
      const st = stats.scr[x.id];
      if (!st) return;
      const u = st.mx > 0 ? st.mn / st.mx : 0;
      const rating =
        st.avg >= S.target
          ? '<span class="pill ok">Meets</span>'
          : st.avg >= S.target * 0.7
            ? '<span class="pill warn">Close</span>'
            : '<span class="pill bad">Low</span>';
      h += `<tr><td>${esc(x.name)}</td><td class="n">${pct(st.cov)}</td><td class="n">${fmtL(st.avg, x.gain)}</td><td class="n">${fmtL(st.mn, x.gain)} – ${fmtL(st.mx, x.gain)}</td><td class="n">${pct(u)}</td><td class="n">${pct(st.ov)}</td><td class="n">${st.shd > 0 ? `<span class="bad">${pct(st.shd)}</span>` : '0%'}</td><td class="n">${isFinite(st.contrast) ? st.contrast.toFixed(0) + ':1' : '∞'}</td><td>${st.cov ? rating : '<span class="pill bad">Unlit</span>'}</td></tr>`;
    });
    if (!S.screens.length) h += `<tr><td colspan="9">No screens in this plan.</td></tr>`;
    rs.innerHTML = h + '</tbody></table>';
  }
  const rp = document.querySelector('[data-ro="rproj"]');
  if (rp) {
    let h = `<table><thead><tr><th>Projector</th><th>Model</th><th>Lens · TR</th><th>Lumens used</th><th>Throw</th><th>Image W × H</th><th>Lands on</th><th>Avg on target</th><th>Off-axis</th><th>Keystone</th></tr></thead><tbody>`;
    S.projectors.forEach((p) => {
      const st = stats.proj[p.id];
      if (!st) return;
      const q = st.q;
      const d = st.dist;
      h += `<tr><td><span class="dot" style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${p.color};margin-right:6px"></span>${esc(p.name)}</td><td>${esc(q.m.name)}</td><td>${esc(q.lens.name.split(' (')[0])} · <span class="mono">${q.tr.toFixed(2)}:1</span></td><td class="n">${Math.round(q.lmContent).toLocaleString()}</td><td class="n">${fmtLen(d)}</td><td class="n">${d ? fmtLen(q.Wc * d, 1) + ' × ' + fmtLen(q.Hc * d, 1) : '—'}</td><td>${st.tgt ? esc(st.tgt.label) : 'nothing'}</td><td class="n">${st.tgt ? fmtL(st.avg, st.tgt.gain) : '—'}</td><td class="n">${st.keystone != null ? st.keystone.toFixed(0) + '°' : '—'}</td><td>${((k) => (!k || !k.on ? (k && k.spec ? 'off' : 'off · not on file') : k.state === 'ok' ? `on · ${pct(k.use)} of chip` : k.state === 'capped' ? 'partial' : 'not applied'))(q.ks)}</td></tr>`;
    });
    if (!S.projectors.length) h += `<tr><td colspan="10">No projectors in this plan.</td></tr>`;
    rp.innerHTML = h + '</tbody></table>';
  }
  const rc = document.querySelector('[data-ro="rcmp"]');
  if (rc) {
    const cols = compareCols();
    rc.hidden = !S.options.length;
    if (S.options.length) rc.innerHTML = compareHTML(cols);
  }
  const rw = document.querySelector('[data-ro="rwarn"]');
  if (rw) {
    const ws = allWarnings();
    rw.innerHTML = ws.length
      ? ws.map((w) => `<li class="${w.lvl}">${esc(w.t)}</li>`).join('')
      : '<li class="ok">No shadows, out-of-range lenses or people in beams.</li>';
  }
}
export function projWarnings(p) {
  const st = stats.proj[p.id];
  const out = [];
  if (!st) return out;
  const q = st.q;
  if (!q.on) {
    out.push({ lvl: 'warn', t: `${p.name} is switched off.` });
    return out;
  }
  if (!st.hit) out.push({ lvl: 'bad', t: `${p.name}: the beam centre hits nothing. Aim it at a surface.` });
  const ww = wallWarning(p, 'proj');
  if (ww) out.push({ lvl: 'warn', t: ww });
  const ls = p.lock && lockState(p),
    lsc = p.lock && lockScreen(p);
  if (ls && !ls.ok && lsc)
    out.push({
      lvl: 'bad',
      t: `${p.name} no longer fills ${lsc.name} (${reasonText(ls.reason, p.lock.maxOff)}). Try the lens suggestions below, or unlock it.`,
    });
  const kq = q.ks;
  if (kq && kq.on) {
    const sp = kq.spec;
    if (kq.state === 'none')
      out.push({
        lvl: 'bad',
        t: `${p.name}: the ${q.m.name} has ${ksSpecText(sp)}, so the picture stays a trapezoid.`,
      });
    else if (kq.state === 'capped')
      out.push({
        lvl: 'warn',
        t: `${p.name} needs ${kq.need.v.toFixed(0)}° vertical and ${kq.need.h.toFixed(0)}° horizontal keystone; the ${q.m.name} allows ${ksSpecText(sp)}. The picture stays partly keystoned.`,
      });
    else if (kq.state === 'curved')
      out.push({ lvl: 'warn', t: `${p.name}: keystone can't square a picture on a curved screen. Use warp mapping.` });
    else if (kq.state === 'ok' && kq.use < 0.8)
      out.push({
        lvl: 'warn',
        t: `${p.name}: keystone correction uses only ${pct(kq.use)} of the chip. Squaring the projector or using lens shift keeps more resolution.`,
      });
  } else if (st.keystone != null && st.keystone > 20)
    out.push({
      lvl: 'warn',
      t: `${p.name} meets its surface ${st.keystone.toFixed(0)}° off-axis. Expect keystone/warp correction and uneven brightness${kq && kq.spec ? ` (the ${q.m.name} has ${ksSpecText(kq.spec)})` : ''}.`,
    });
  const ss = shiftSpec(q.m, q.lens);
  if (ss) {
    if (shiftUse(ss, p.shiftV, p.shiftH).f > 1.005)
      out.push({
        lvl: ss.fixed ? 'bad' : 'warn',
        t: ss.fixed
          ? `${p.name}: the ${q.m.name} has a fixed lens offset and no lens shift. Set shift V to ${ss.base}% and H to 0%, or pick the model again.`
          : `${p.name}: lens shift V ${p.shiftV}% / H ${p.shiftH}% is outside this lens's range of V ${ss.v[0]}% to ${ss.v[1]}%, H ${hRange(ss)}${ss.env === 'diamond' || ss.circ ? ' (V and H share one range)' : ''}.`,
      });
  } else if (Math.abs(p.shiftV) > 60 || Math.abs(p.shiftH) > 30)
    out.push({
      lvl: 'warn',
      t: `${p.name}: lens shift V ${p.shiftV}% / H ${p.shiftH}% is beyond what many zoom lenses allow. Check the lens spec.`,
    });
  const o = orientOf(q.m),
    mk = mountOf(p);
  if (o) {
    if (mk === 'ceiling' && o.ceil === false)
      out.push({
        lvl: 'bad',
        t: `${p.name}: the ${q.m.name} can't be mounted upside down. Set Mounting to Table / floor or pick another projector.`,
      });
    if (isPortrait(mk) && o.port === false)
      out.push({
        lvl: 'bad',
        t: `${p.name}: the ${q.m.name} isn't rated for portrait (on its side). Set Mounting to landscape or pick another projector.`,
      });
    const trim = wrap180((+p.roll || 0) - MOUNTS.find((x) => x[0] === mk)[2]);
    if (o.roll != null && Math.abs(trim) > o.roll + 0.25)
      out.push({
        lvl: 'bad',
        t: `${p.name} is rolled ${Math.abs(trim).toFixed(1)}° off ${isPortrait(mk) ? 'its side' : 'level'}; the ${q.m.name} allows ±${o.roll}° side to side.`,
      });
    if (!o.free && o.tilt != null && Math.abs(p.pitch) > o.tilt + 0.25)
      out.push({
        lvl: 'bad',
        t: `${p.name} is tilted ${Math.abs(p.pitch).toFixed(1)}° ${p.pitch < 0 ? 'down' : 'up'}; the ${q.m.name} is only rated for ±${o.tilt}°.${o.note ? ' ' + o.note : ''}`,
      });
  }
  if (q.m.dis)
    out.push({
      lvl: 'warn',
      t: `${p.name}: the ${q.m.name} is discontinued (${q.m.dis}). Check availability with your rental house.`,
    });
  if (q.m.unc)
    out.push({
      lvl: 'warn',
      t: `${p.name}: specs for the ${q.m.name} come from a partial or dealer listing. Confirm them with the maker.`,
    });
  if (q.lens.no && q.lens.no.some((k) => bodyKeys(q.m).includes(k)))
    out.push({ lvl: 'bad', t: `${p.name}: this lens is not listed for the ${q.m.name}.` });
  if (q.lens.est)
    out.push({
      lvl: 'warn',
      t: `${p.name}: the ${q.lens.name} ratio on this chip is estimated from neighbouring lenses.`,
    });
  return out;
}
export function allWarnings() {
  const w = [];
  S.projectors.forEach((p) => w.push(...projWarnings(p)));
  S.screens.forEach((x) => {
    const ww = wallWarning(x, 'scr');
    if (ww) w.push({ lvl: 'warn', t: ww });
    const st = stats.scr[x.id];
    if (!st) return;
    shadowGroups(st).forEach((g) => w.push({ lvl: 'bad', t: shadowText(g, x, st.sf.N) }));
    if (st.cov > 0 && st.cov < 0.98)
      w.push({ lvl: 'warn', t: `${x.name} is only ${pct(st.cov)} covered by projection.` });
    if (st.cov === 0) w.push({ lvl: 'warn', t: `${x.name} receives no projection.` });
    if (st.cov > 0 && st.avg < S.target * 0.7)
      w.push({
        lvl: 'warn',
        t: `${x.name} averages ${fmtL(st.avg, x.gain)}, below the ${fmtL(S.target, x.gain)} target.`,
      });
  });
  w.push(...stats.warn);
  return w;
}
export function copyReport() {
  const lines = [
    `BEAMERBUDDY PLAN: ${S.name}`,
    `Venue: ${venueText()}`,
    `Ambient ${S.ambient} lx · derate ${S.derate}% · target ${S.target} nits`,
    '',
    'SCREENS',
  ];
  S.screens.forEach((x) => {
    const st = stats.scr[x.id];
    if (st)
      lines.push(
        `- ${x.name}: ${fmtLen(x.w, 2)} × ${fmtLen(x.h, 2)}${x.type === 'curved' ? ` ${x.convex ? 'convex' : 'curved'}${{ h: '', v: ' top–bottom', both: ' dish' }[bendOf(x)]} R ${fmtLen(x.R)}` : ''}, gain ${x.gain}; coverage ${pct(st.cov)}, avg ${fmtL(st.avg, x.gain)}, min ${fmtL(st.mn, x.gain)}, max ${fmtL(st.mx, x.gain)}, overlap ${pct(st.ov)}, shadowed ${pct(st.shd)}`,
      );
  });
  lines.push('', 'PROJECTORS');
  S.projectors.forEach((p) => {
    const st = stats.proj[p.id];
    if (!st) return;
    const q = st.q;
    lines.push(
      `- ${p.name}: ${q.m.mfr} ${q.m.name}, ${q.lens.name} at ${q.tr.toFixed(2)}:1; position X ${fmtLen(p.x)} Z ${fmtLen(p.z)} H ${fmtLen(p.h)} yaw ${p.yaw}° pitch ${p.pitch}°; throw ${fmtLen(st.dist)}; lands on ${st.tgt ? st.tgt.label : 'nothing'}`,
    );
  });
  if (S.guides.length) {
    lines.push('', 'GUIDES');
    S.guides.forEach((g) => lines.push(`- ${g.name}: ${RUN_NAME[g.run]}, ${guideText(g)}`));
  }
  if (S.measures.length) {
    lines.push('', 'MEASUREMENTS');
    S.measures.forEach((m) => {
      const a = endPos(m.a),
        b = endPos(m.b);
      if (a && b) {
        const q = measInfo(a, b);
        lines.push(
          `- ${endName(m.a)} to ${endName(m.b)}: ${fmtLen(q.tot)} (along floor ${fmtLen(q.plan)}, height ${fmtLen(q.rise)})`,
        );
      }
    });
  }
  lines.push('', 'WARNINGS');
  allWarnings().forEach((w) => lines.push('- ' + w.t));
  copyText(lines.join('\n'));
}
