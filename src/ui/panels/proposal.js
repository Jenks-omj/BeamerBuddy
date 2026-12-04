// The proposal sheet: a printable page for a curator, venue or funder.
import { kitName } from '../../core/stats.js';
import { NITS_PER_FL, pct } from '../../core/units.js';
import { stats } from '../../scene/compute.js';
import { IMGS, fitCanvas } from '../../scene/content.js';
import { RAMP, scaleRange, tFor } from '../../scene/look.js';
import { fmtL, fmtLen, lumUnitLabel } from '../../state/bound.js';
import { S } from '../../state/live.js';
import { $, esc } from '../dom.js';
import { compareCols, compareHTML, contentPx, fmtPix, money, planSummary, shot, venueText } from './options.js';
import { allWarnings } from './report.js';
/* runs where this section ran before, in start-up order (called from main.js) */
export function initProposal() {
  $('#sheet').addEventListener('click', (e) => {
    const b = e.target.closest('[data-sh]');
    if (!b) return;
    if (b.dataset.sh === 'print') window.print();
    else closeSheet();
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !$('#sheet').hidden) closeSheet();
  });
  $('#sheetBtn').addEventListener('click', openSheet);
}
/* ---------- proposal sheet: a printable page over the app ---------- */
export const VIEW_CAP = {
  content: 'The artwork in the space. Brightness follows the light that actually lands.',
  lum: 'Brightness on every surface',
  edges: 'Where each projector’s image lands',
  real: 'Realistic glow, including room light',
  overlap: 'Blend overlap',
  source: 'Which projector lights each area',
};
export function lumBar() {
  const [a, b] = scaleRange(),
    vals = [];
  for (let v = a; v <= b; v *= 10) vals.push(v);
  const stops = RAMP.map(([t, c]) => `rgb(${c.join(',')}) ${t * 100}%`).join(',');
  return `<div class="sh-legend"><span>${S.lumUnit === 'lux' ? 'Light falling on surfaces (lux)' : `Brightness (${lumUnitLabel()})`}</span><div class="sh-ramp" style="background:linear-gradient(90deg,${stops})"></div><div class="sh-ticks">${vals.map((v) => `<span style="left:${tFor(v) * 100}%">${S.lumUnit === 'fl' ? (v / NITS_PER_FL).toFixed(v < 10 ? 1 : 0) : v}</span>`).join('')}</div></div>`;
}
export function sheetHTML() {
  const P = S.proposal,
    hasArt = S.projectors.some((p) => p.on !== false && p.img && IMGS[p.img.key]);
  const v1 = hasArt ? 'content' : S.view,
    v2 = v1 === 'lum' ? 'edges' : 'lum';
  const hero = shot(1800, 1013, { view: v1 }),
    img2 = shot(1000, 750, { view: v2 }),
    img3 = shot(1000, 750, { view: 'lum', top: true });
  const sum = planSummary(),
    date = new Date().toLocaleDateString([], { year: 'numeric', month: 'long', day: 'numeric' });
  const meta = [P.for && `For ${esc(P.for)}`, P.by && `Prepared by ${esc(P.by)}`, date].filter(Boolean).join(' · ');
  /* artwork */
  const art = S.projectors
    .map((p) => {
      const st = stats.proj[p.id],
        ci = p.img && IMGS[p.img.key];
      const q = st && st.q,
        d = st && st.dist;
      const pic = ci
        ? `<img src="${fitCanvas(ci.tex.image, 700).toDataURL('image/jpeg', 0.85)}" alt="${esc(p.img.name)}">`
        : `<div class="sh-noart">${p.img ? 'Image not in this browser' : 'No artwork yet'}</div>`;
      return `<figure class="sh-card">${pic}<figcaption><b><span class="dot" style="background:${esc(p.color)}"></span>${esc(p.name)}</b>${p.on === false ? ' (off)' : ''}<br>${p.img ? esc(p.img.name) + '<br>' : ''}${st && st.tgt ? `On ${esc(st.tgt.label)}` : 'Not aimed at a surface'}${q && d ? ` · ${fmtLen(q.Wc * d, 1)} × ${fmtLen(q.Hc * d, 1)} image, ${contentPx(q)} px wide` : ''}</figcaption></figure>`;
    })
    .join('');
  /* equipment */
  const groups = {};
  S.projectors.forEach((p) => {
    const st = stats.proj[p.id];
    if (!st) return;
    const q = st.q;
    const k = kitName(q) + '|' + q.lens.name;
    const g = groups[k] || (groups[k] = { n: 0, q, cost: 0, costN: 0, names: [] });
    g.n++;
    g.names.push(p.name);
    if (p.cost != null) {
      g.cost += +p.cost;
      g.costN++;
    }
  });
  let eq = Object.values(groups)
    .map(
      (g) =>
        `<tr><td class="n">${g.n}</td><td>${esc(kitName(g.q))}<div class="muted">${esc(g.names.join(', '))}</div></td><td>${esc(g.q.lens.name.split(' (')[0])} · ${Math.round(g.q.m.lm).toLocaleString()} lm rated · ${g.q.m.rw} × ${g.q.m.rh}</td><td class="n">${g.costN ? money(g.cost) : '—'}</td></tr>`,
    )
    .join('');
  eq += S.screens
    .map(
      (x) =>
        `<tr><td class="n">1</td><td>${esc(x.name)}</td><td>${fmtLen(x.w, 1)} × ${fmtLen(x.h, 1)} ${x.type === 'curved' ? (x.convex ? 'convex' : 'curved') + ' screen, R ' + fmtLen(x.R, 1) : 'flat screen'} · gain ${x.gain}</td><td class="n">${money(x.cost)}</td></tr>`,
    )
    .join('');
  if (sum.cost != null)
    eq += `<tr class="tot"><td></td><td>Total of the costs entered</td><td></td><td class="n">${money(sum.cost)}</td></tr>`;
  /* performance */
  const perf = S.screens
    .map((x) => {
      const st = stats.scr[x.id];
      if (!st) return '';
      const v = !st.cov
        ? '<span class="pill bad">Unlit</span>'
        : st.avg >= S.target
          ? '<span class="pill ok">Meets target</span>'
          : st.avg >= S.target * 0.7
            ? '<span class="pill warn">Close to target</span>'
            : '<span class="pill bad">Too dim</span>';
      return `<tr><td>${esc(x.name)}</td><td class="n">${fmtL(st.avg, x.gain)}</td><td>${v}</td><td class="n">${pct(st.cov)}</td><td class="n">${st.mx > 0 ? pct(st.mn / st.mx) : '—'}</td><td class="n">${isFinite(st.contrast) ? st.contrast.toFixed(0) + ':1' : '∞'}</td></tr>`;
    })
    .join('');
  const ws = allWarnings().sort((a, b) => (a.lvl === 'bad' ? 0 : 1) - (b.lvl === 'bad' ? 0 : 1));
  const cmp =
    S.options.length && P.compare
      ? `<section><h2>Options compared</h2><div class="sh-tbl">${compareHTML(compareCols())}</div><p class="sh-small">Best value in each row is highlighted.</p></section>`
      : '';
  return `<div class="sh-bar"><b>Proposal sheet</b><span>Print it, or choose “Save as PDF” in the print dialog.</span><span class="sp"></span><button class="btn pri" type="button" data-sh="print">Print / save PDF</button><button class="btn" type="button" data-sh="close">Close</button></div>
<article class="sh-page">
<header class="sh-head"><div><div class="sh-kicker">Projection proposal</div><h1>${esc(S.name || 'Untitled plan')}</h1><div class="sh-meta">${meta}</div></div></header>
<figure class="sh-hero"><img src="${hero}" alt="3D view of the plan"><figcaption>${VIEW_CAP[v1] || ''}</figcaption></figure>
<div class="sh-two"><figure><img src="${img2}" alt=""><figcaption>${VIEW_CAP[v2]}</figcaption></figure><figure><img src="${img3}" alt=""><figcaption>Plan view from above, brightness</figcaption></figure></div>
${lumBar()}
<section><h2>The space</h2><p>${esc(venueText())}. Room light about ${S.ambient} lux; brightness target ${fmtL(S.target, 1)}.</p></section>
${S.projectors.length ? `<section><h2>Artwork</h2><div class="sh-art">${art}</div></section>` : ''}
<section><h2>Equipment</h2><div class="sh-tbl"><table><thead><tr><th>Qty</th><th>Item</th><th>Detail</th><th>Cost</th></tr></thead><tbody>${eq || '<tr><td colspan="4">No equipment in this plan.</td></tr>'}</tbody></table></div></section>
${S.screens.length ? `<section><h2>How it performs</h2><div class="sh-tbl"><table><thead><tr><th>Screen</th><th>Average</th><th>Against target</th><th>Covered</th><th>Uniformity</th><th>Contrast</th></tr></thead><tbody>${perf}</tbody></table></div>${sum.pix ? `<p class="sh-small">Largest projected pixel about ${fmtPix(sum.pix)} across (measured on the lens axis).</p>` : ''}</section>` : ''}
${cmp}
<section><h2>To resolve before ordering</h2>${
    ws.length
      ? `<ul class="sh-warn">${ws
          .slice(0, 14)
          .map((w) => `<li class="${w.lvl}">${esc(w.t)}</li>`)
          .join('')}${ws.length > 14 ? `<li>and ${ws.length - 14} more in the Report tab</li>` : ''}</ul>`
      : '<p>Nothing flagged: no shadows, out-of-range lenses or people in beams.</p>'
  }</section>
${P.notes && P.notes.trim() ? `<section><h2>Notes</h2><p class="sh-notes">${esc(P.notes.trim())}</p></section>` : ''}
<footer class="sh-foot">Planning estimates made with BeamerBuddy. Lumens are rated values derated ${S.derate}% for calibration and ageing. Confirm lens choice and shift range with the manufacturers’ lens calculators before ordering.</footer>
</article>`;
}
export function openSheet() {
  const sh = $('#sheet');
  sh.innerHTML = sheetHTML();
  sh.hidden = false;
  sh.scrollTop = 0;
  document.body.classList.add('printing');
  $('#modal').hidden = true;
  sh.querySelector('[data-sh="close"]').focus();
}
export function closeSheet() {
  const sh = $('#sheet');
  sh.hidden = true;
  sh.innerHTML = '';
  document.body.classList.remove('printing');
}
