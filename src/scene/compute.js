// Runs the brightness calculation over the scene: builds the plain data core/light.js needs and stores the results.
import { applyKeystone, ksSpecText } from '../core/keystone.js';
import { illuminate, projectorAverage, screenStats } from '../core/light.js';
import { buildCapsules } from '../core/occlusion.js';
import { projectorOptics } from '../core/optics.js';
import { D2R, clamp, pct } from '../core/units.js';
import { buildBeams, buildOutlines, castRay, rayBegin, rayEnd } from './beams.js';
import { CMAX, CUNI, contentAttrs, contentUniforms, paint } from './content.js';
import { V, aspectVal, lensPos, personBase, projBasis } from './geometry.js';
import { BVH, bvhTrace } from './model.js';
import { personH } from './objects.js';
import { fmtLen, lensOf, lensRange, modelOf } from '../state/bound.js';
import { PT } from '../state/plan.js';
import { CSLOT, S, quads, setCEXPN, setCSLOT, surfaces } from '../state/live.js';
import { esc } from '../ui/dom.js';
import { crowdOf } from '../ui/panels/crowds.js';
import { contentPx } from '../ui/panels/options.js';
/* ============================== LIGHT COMPUTATION ============================== */
export let PJ = [],
  stats = { scr: {}, proj: {}, warn: [] };
export function prep() {
  return S.projectors.map((p, k) =>
    projectorOptics(p, k, {
      model: modelOf(p),
      lens: lensOf(p),
      range: lensRange(p),
      contentAspect: p.content === 'native' ? null : aspectVal(p.content),
      L: lensPos(p),
      basis: projBasis(p),
      derate: S.derate,
      uniformity: S.uniformity,
    }),
  );
}
export let CAPS = [];
/* every person (and their instrument) becomes capsules in world space (core/occlusion.js) */
export function buildCaps() {
  CAPS = buildCapsules(S.people, { PT, personH, personBase });
}
/* ---------- keystone correction: digital, so it reshapes the picture on the chip instead of moving the lens ---------- */
/* The picture is squeezed into a quad K on the chip so it lands as an upright rectangle on the flat surface under its centre. q.K holds
   K's corners (chip units, relative to the content centre, order (−,−) (+,−) (+,+) (−,+)) and q.H the homography K → content rectangle.
   Anything outside K is black. The correction is limited to what the projector's spec allows (m.ks: m = 'none' | '1D' | '2D' | 'warp',
   v / h = ± degrees or null when unpublished); 1D corrects only the vertical part. */
export function ksApply(q, meshes) {
  /* the scene part: cast the picture's centre ray; the correction itself is core/keystone.js */
  const hit = castRay(q.L, q.f.clone().addScaledVector(q.r, q.cx).addScaledVector(q.u, q.cy).normalize(), meshes);
  const sf = hit ? surfaces.find((s) => s.key === hit.key) : null;
  applyKeystone(
    q,
    hit,
    sf ? { label: sf.label, curved: !!(sf.kind === 'screen' && sf.ref && sf.ref.type === 'curved') } : null,
  );
}
export function ksReadout(q) {
  const k = q && q.ks;
  if (!k) return '';
  if (k.state === 'nohit') return '<dt>Keystone</dt><dd>The centre of the picture doesn’t land on a surface.</dd>';
  const sp = k.spec,
    sq = k.need.v < 1 && k.need.h < 1,
    rows = [];
  rows.push(
    `<dt>Needed</dt><dd>${sq ? 'none: square to the ' + esc(k.surf) : `${k.need.v.toFixed(1)}° vertical, ${k.need.h.toFixed(1)}° horizontal (on the ${esc(k.surf)})`}</dd>`,
  );
  const url = sp && sp.src && (sp.src.match(/https?:\/\/[^\s;,)]+/) || [])[0];
  rows.push(
    `<dt>This model</dt><dd>${esc(ksSpecText(sp))}${url ? ` · <a href="${esc(url)}" target="_blank" rel="noopener" title="${esc((sp.t || '') + (sp.src !== url ? ' — ' + sp.src : ''))}">source</a>` : sp && sp.src ? ` · <span class="muted" title="${esc(sp.t || '')}">${esc(sp.src)}</span>` : ''}</dd>`,
  );
  if (k.on) {
    const px = contentPx(q),
      py = Math.round((px * q.Hc) / q.Wc),
      sc = Math.sqrt(k.use || 0);
    const res =
      k.state === 'ok'
        ? `<span class="ok">Square</span> on the ${esc(k.surf)}. The picture uses ${pct(k.use)} of the chip, about ${Math.round(px * sc)} × ${Math.round(py * sc)} of ${px} × ${py} px.`
        : k.state === 'capped'
          ? `<span class="warn">Partly corrected</span>: the projector stops at ${k.got.v.toFixed(0)}° vertical${sp && sp.m === '1D' ? ' and can’t correct sideways' : `, ${k.got.h.toFixed(0)}° horizontal`}, so the picture is still a little keystoned. Uses ${pct(k.use)} of the chip.`
          : k.state === 'curved'
            ? '<span class="warn">Not applied</span>: keystone can only square a picture on a flat surface. A curved screen needs warp mapping from a media server or the projector’s warp tools.'
            : k.state === 'none'
              ? '<span class="bad">Not possible</span>: this projector has no keystone correction. Square it up or use lens shift.'
              : k.state === 'edge'
                ? '<span class="warn">Not applied</span>: the picture runs off the surface at this angle. Aim closer to square first.'
                : '';
    rows.push(`<dt>Result</dt><dd>${res}</dd>`);
  }
  return rows.join('');
}
export function ksText(q) {
  const k = q.ks;
  if (!k || k.state === 'nohit') return '';
  const sq = k.need.v < 1 && k.need.h < 1;
  const need = sq
    ? `Square to the ${esc(k.surf)}: no keystone needed.`
    : `Meets the ${esc(k.surf)} ${k.need.v.toFixed(1)}° off vertically and ${k.need.h.toFixed(1)}° sideways.`;
  return need;
}
export function compute() {
  const t0 = performance.now();
  PJ = prep();
  buildCaps();
  {
    const ms = rayBegin();
    PJ.forEach((q) => {
      if (q.on) ksApply(q, ms);
    });
    rayEnd(ms);
  }
  const cview = S.view === 'content';
  setCSLOT(
    cview
      ? PJ.map((q, k) => k)
          .filter((k) => PJ[k].on)
          .slice(0, CMAX)
      : [],
  );
  const slotOf = new Int8Array(PJ.length).fill(-1);
  CSLOT.forEach((k, j) => (slotOf[k] = j));
  const { pAcc, shadowBy } = illuminate(
    surfaces,
    PJ,
    { quads, caps: CAPS, bvhTrace: BVH && S.mode === 'model' ? bvhTrace : null },
    { target: S.target, peopleCount: S.people.length, slotOf, contentView: cview },
    cview ? contentAttrs : null,
  );

  // stats
  const amb = S.ambient;
  stats = { scr: {}, proj: {}, warn: [], ms: 0 };
  for (const sf of surfaces) {
    if (sf.kind !== 'screen') continue;
    stats.scr[sf.ref.id] = screenStats(sf, amb, shadowBy[sf.key]);
  }
  if (cview) {
    const top = Math.max(S.target, ...Object.values(stats.scr).map((x) => x.avg));
    CUNI.EXP.value = S.target / top;
    setCEXPN(top);
    contentUniforms();
  }
  const meshes = rayBegin();
  PJ.forEach((q, k) => {
    const hit = castRay(
      q.L,
      q.f.clone().add(q.r.clone().multiplyScalar(q.cx)).add(q.u.clone().multiplyScalar(q.cy)).normalize(),
      meshes,
    );
    let tgt = null,
      dist = null,
      key = null;
    if (hit) {
      key = hit.key;
      tgt = surfaces.find((s) => s.key === key);
      dist = hit.distance;
    }
    if (q.p.target !== 'auto') {
      const s2 = surfaces.find((s) => s.key === 'scr:' + q.p.target);
      if (s2) {
        tgt = s2;
        key = s2.key;
      }
    }
    const a = key ? pAcc[k][key] : null;
    let avg = projectorAverage(a, tgt);
    let key2 = null;
    if (hit) {
      const n = hit.n;
      key2 = Math.acos(clamp(Math.abs(n.dot(q.f)), 0, 1)) / D2R;
    }
    stats.proj[q.p.id] = { q, tgt, dist, avg, keystone: key2, hit, cov: tgt && a ? a.n / tgt.N : 0 };
  });
  rayEnd(meshes);
  // eye-in-beam
  const inBeam = {};
  S.people.forEach((h, i) => {
    const H = personH(h);
    const eye = V(h.x, personBase(h) + H - 0.11, h.z);
    const cr = crowdOf(h);
    PJ.forEach((q) => {
      if (!q.on) return;
      const d = eye.clone().sub(q.L);
      const z = d.dot(q.f);
      if (z < 0.05) return;
      const xn = d.dot(q.r) / z - q.cx,
        yn = d.dot(q.u) / z - q.cy;
      if (Math.abs(xn) <= q.Wc / 2 && Math.abs(yn) <= q.Hc / 2) {
        const sp = stats.proj[q.p.id];
        if (sp && sp.dist && z > sp.dist) return;
        if (cr) {
          const k = cr.id + '|' + q.p.id,
            g = inBeam[k] || (inBeam[k] = { c: cr, q, n: 0, near: Infinity });
          g.n++;
          g.near = Math.min(g.near, d.length());
          return;
        }
        stats.warn.push({
          lvl: 'bad',
          t: `${personLabel(h, i)} stands in the beam of ${q.p.name} with eyes ${fmtLen(d.length())} from the lens. They will see straight into the lens and cast a head shadow.`,
        });
      }
    });
  });
  Object.values(inBeam).forEach((g) =>
    stats.warn.push({
      lvl: 'bad',
      t: `${g.n} ${g.n === 1 ? 'person' : 'people'} in ${g.c.name} ${g.n === 1 ? 'has their' : 'have their'} eyes in the beam of ${g.q.p.name} (nearest ${fmtLen(g.near)} from the lens). They will see straight into the lens and cast head shadows.`,
    }),
  );
  stats.ms = performance.now() - t0;
  paint();
  buildBeams();
  buildOutlines();
}
export function personLabel(h, i) {
  return `${(PT[h.type] || PT.standing).label} #${i + 1}`;
}
