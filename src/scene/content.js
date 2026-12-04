// Content preview: each projector's artwork image projected onto every surface. Images stay in this browser.
import { D2R, PI } from '../core/units.js';
import { PJ } from './compute.js';
import { V } from './geometry.js';
import { CMAT, VMAT, applyLook, isVenueSurf, ramp, tFor } from './look.js';
import { TC, renderer } from './three.js';
import { uid } from '../state/plan.js';
import { idbDel, idbGet, idbPut } from '../state/storage.js';
import { CSLOT, S, surfaces, tab } from '../state/live.js';
import { toast } from '../ui/dom.js';
import { setView } from '../ui/header.js';
import { drawLegend } from '../ui/legend.js';
import { dirty } from '../ui/loop.js';
import { changed, render } from '../ui/panel.js';
export let WHITE, CUNI;
/* runs where this section ran before, in start-up order (called from main.js) */
export function initContent() {
  WHITE = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1, THREE.RGBAFormat);
  WHITE.needsUpdate = true;
  CUNI = {
    EXP: { value: 1 },
    T: { value: Array(CMAX).fill(WHITE) },
    PL: { value: [] },
    PR: { value: [] },
    PU: { value: [] },
    PF: { value: [] },
    PG: { value: [] },
    PA: { value: [] },
    PH: { value: [] },
  };
  for (let k = 0; k < CMAX; k++) {
    ['PL', 'PR', 'PU', 'PF'].forEach((n) => CUNI[n].value.push(V(0, 0, 1)));
    CUNI.PH.value.push(new THREE.Matrix3());
    CUNI.PG.value.push(new THREE.Vector4(0, 0, 1, 1));
    CUNI.PA.value.push(new THREE.Vector4(1, 1, 1, 0));
  }
}
/* ---------- content preview: one JPG per projector, projected onto every surface ---------- */
/* compute() gives each surface vertex the light it receives from up to CMAX projectors (cw0 / cw1, as a fraction of the target
   luminance, zero where blocked; EXP rescales so the brightest screen's average shows as white); the fragment shader projects each picture through its projector's frustum so it stays sharp */
export const CMAX = 8,
  IMGS = {};
/* per-slot projector frustum; the picture is fitted inside the content area without stretching, and turned for ceiling hangs */
export function contentUniforms() {
  CSLOT.forEach((k, j) => {
    const q = PJ[k],
      im = q.p.img,
      ci = im && IMGS[im.key];
    CUNI.PL.value[j].copy(q.L);
    CUNI.PR.value[j].copy(q.r);
    CUNI.PU.value[j].copy(q.u);
    CUNI.PF.value[j].copy(q.f);
    CUNI.PG.value[j].set(q.cx, q.cy, q.Wc, q.Hc);
    if (q.H) CUNI.PH.value[j].set(...q.H);
    else CUNI.PH.value[j].identity();
    const ia = ci ? ci.w / ci.h : q.Wc / q.Hc,
      ca = q.Wc / q.Hc;
    CUNI.T.value[j] = ci ? ci.tex : WHITE;
    CUNI.PA.value[j].set(ia > ca ? 1 : ca / ia, ia > ca ? ia / ca : 1, Math.cos(q.p.roll * D2R) < 0 ? -1 : 1, 0);
  });
}
export function contentAttrs(sf) {
  const g = sf.mesh.geometry;
  for (const [n, a] of [
    ['cw0', sf.W0],
    ['cw1', sf.W1],
  ]) {
    const at = g.attributes[n];
    if (at && at.array === a) at.needsUpdate = true;
    else g.setAttribute(n, new THREE.BufferAttribute(a, 4));
  }
}
export const IMG_ACCEPT = 'image/*,.jpg,.jpeg,.png,.webp,.gif,.avif,.bmp';
export async function readImg(file) {
  if (!/^image\//.test(file.type) && !/\.(jpe?g|png|webp|gif|avif|bmp)$/i.test(file.name))
    throw new Error('not an image');
  const bmp = await createImageBitmap(file);
  const cv = fitCanvas(bmp, 2048, '#000');
  const blob = await new Promise((r) => cv.toBlob(r, 'image/jpeg', 0.9));
  return { cv, blob };
}
export function fitCanvas(src, max, bg) {
  const sc = Math.min(1, max / Math.max(src.width, src.height));
  const cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.round(src.width * sc));
  cv.height = Math.max(1, Math.round(src.height * sc));
  const x = cv.getContext('2d');
  if (bg) {
    x.fillStyle = bg;
    x.fillRect(0, 0, cv.width, cv.height);
  }
  x.drawImage(src, 0, 0, cv.width, cv.height);
  return cv;
}
export function imgEntry(cv) {
  const t = new THREE.CanvasTexture(cv);
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return { tex: t, w: cv.width, h: cv.height, thumb: fitCanvas(cv, 240).toDataURL('image/jpeg', 0.8) };
}
export async function setContent(p, file) {
  try {
    const { cv, blob } = await readImg(file);
    const key = uid('img');
    IMGS[key] = imgEntry(cv);
    idbPut({ name: file.name, blob }, 'img:' + key).catch(() => {});
    const old = p.img;
    p.img = { key, name: file.name, w: cv.width, h: cv.height };
    dropImg(old);
    changed();
    if (S.view !== 'content') setView('content');
    render();
  } catch (e) {
    toast('Could not read that file. Choose a JPG, PNG or WebP image.');
  }
}
/* forget an image once no projector uses it */
export function dropImg(im) {
  const uses = (ps) => (ps || []).some((p) => p.img && p.img.key === im.key);
  if (!im || uses(S.projectors) || (S.options || []).some((o) => uses(o.plan.projectors))) return;
  const c = IMGS[im.key];
  if (c) c.tex.dispose();
  delete IMGS[im.key];
  idbDel('img:' + im.key).catch(() => {});
}
/* IMGS[key]: entry when loaded, null while loading, false when this browser doesn't have it */
export async function loadContent() {
  for (const p of S.projectors) {
    const im = p.img;
    if (!im || im.key in IMGS) continue;
    IMGS[im.key] = null;
    try {
      const v = await idbGet('img:' + im.key);
      if (!v) {
        IMGS[im.key] = false;
      } else {
        IMGS[im.key] = imgEntry(fitCanvas(await createImageBitmap(v.blob), 2048));
      }
    } catch (e) {
      IMGS[im.key] = false;
    }
    dirty.compute = true;
    if (tab === 'proj') render();
  }
}
export let PCOL = [];
export const LCOL = new THREE.Color();
export const OVC = [null, [0.36, 0.52, 0.72], [0.95, 0.62, 0.2], [0.88, 0.28, 0.25], [0.75, 0.3, 0.8]];
export function paint() {
  PCOL = S.projectors.map((p) => new THREE.Color(p.color));
  for (const sf of surfaces) {
    const base =
      sf.kind === 'screen'
        ? TC['--screen-base']
        : sf.kind === 'riser' || sf.kind === 'stage'
          ? TC['--riser-base']
          : S.look.col !== 'theme'
            ? LCOL.set(S.look.col)
            : TC['--wall-base'];
    const br = base.r,
      bg = base.g,
      bb = base.b;
    const col = sf.col;
    const g = sf.gain / PI;
    for (let i = 0; i < sf.N; i++) {
      let r = br,
        gg = bg,
        b = bb;
      const c = sf.cnt[i];
      if (S.view === 'lum') {
        if (c > 0) {
          const val = S.lumUnit === 'lux' ? sf.E[i] : sf.E[i] * g;
          const t = tFor(val);
          const cc = ramp(t);
          r = cc[0];
          gg = cc[1];
          b = cc[2];
        }
      } else if (S.view === 'real') {
        const Lv = sf.E[i] * g + S.ambient * g;
        const k = 1 - Math.exp(-Lv / 120);
        r = br * 0.35 + (1 - br * 0.35) * k;
        gg = bg * 0.35 + (1 - bg * 0.35) * k;
        b = bb * 0.35 + (0.97 - bb * 0.35) * k;
      } else if (S.view === 'overlap') {
        if (c > 0) {
          const o = OVC[Math.min(c, 4)];
          r = o[0];
          gg = o[1];
          b = o[2];
        }
      } else if (S.view === 'edges') {
        if (c > 0 && sf.src[i] >= 0) {
          const pc = PCOL[sf.src[i]];
          const k = c > 1 ? 0.5 : 0.26;
          r = br + (pc.r - br) * k;
          gg = bg + (pc.g - bg) * k;
          b = bb + (pc.b - bb) * k;
        }
      } else if (S.view === 'content') {
        r = br * 0.3;
        gg = bg * 0.3;
        b = bb * 0.3;
      } else if (S.view === 'source') {
        if (c > 0 && sf.src[i] >= 0) {
          const pc = new THREE.Color(S.projectors[sf.src[i]].color);
          const k = c > 1 ? 1 : 0.8;
          r = pc.r * k;
          gg = pc.g * k;
          b = pc.b * k;
        }
      }
      if (sf.sh[i] && S.view !== 'real' && S.view !== 'content') {
        r = r * 0.55 + 0.0;
        gg = gg * 0.55;
        b = b * 0.55;
        if (c === 0) {
          r = br * 0.5;
          gg = bg * 0.5;
          b = bb * 0.5;
        }
      }
      col[i * 3] = r;
      col[i * 3 + 1] = gg;
      col[i * 3 + 2] = b;
    }
    sf.mesh.geometry.attributes.color.needsUpdate = true;
    const mesh = sf.mesh;
    if (!mesh.userData.mat0) mesh.userData.mat0 = mesh.material;
    const two = mesh.userData.mat0.side === THREE.DoubleSide,
      cv = S.view === 'content' && sf.W0;
    mesh.material = isVenueSurf(sf)
      ? VMAT[(cv ? 'c' : '') + (two ? 'double' : 'front')]
      : cv
        ? two
          ? CMAT.double
          : CMAT.front
        : mesh.userData.mat0;
  }
  applyLook();
  drawLegend();
}
