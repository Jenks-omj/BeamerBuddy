// Labels over the 3D view.
import { V, lensPos, screenWorld } from '../scene/geometry.js';
import { labelsEl, renderer } from '../scene/three.js';
import { S, camera } from '../state/live.js';
import { camMode } from './camera.js';
import { distLast } from './dimensions.js';
import { el, esc } from './dom.js';
import { guideLabels } from './guides.js';
import { measLabels } from './measure.js';
import { crowdLabels } from './panels/crowds.js';
/* ---------- labels ---------- */
export function updateLabels() {
  const items = [];
  S.projectors.forEach((p) => items.push({ id: p.id, t: p.name, c: p.color, pos: lensPos(p).add(V(0, 0.45, 0)) }));
  S.screens.forEach((s) =>
    items.push({ id: s.id, t: s.name, c: null, pos: screenWorld(s, 0.5, 1).p.add(V(0, 0.25, 0)) }),
  );
  guideLabels(items);
  measLabels(items);
  crowdLabels(items);
  distLast.forEach((d, i) =>
    items.push({
      id: 'd:' + d.id + ':' + i,
      dist: true,
      dh: d.k === 'y',
      pos: d.k === 'y' ? d.b : d.a.clone().lerp(d.b, d.k === 's' ? 0.62 : 0.38),
      h: d.tag,
    }),
  );
  const r = renderer.domElement.getBoundingClientRect();
  const seen = new Set(),
    placed = [];
  /* guide labels go last and step aside from labels already placed, so crossing guides never print on top of each other */
  items.sort((a, b) => (a.cls === 'gtag' || a.cls === 'mtag') - (b.cls === 'gtag' || b.cls === 'mtag'));
  items.forEach((it) => {
    let d = labelsEl.querySelector(`[data-id="${it.id}"]`);
    if (!d) {
      d = el('div', (it.dist ? 'tag dtag' : 'tag') + (it.cls ? ' ' + it.cls : ''));
      d.dataset.id = it.id;
      labelsEl.append(d);
    }
    seen.add(it.id);
    if (it.dist) d.classList.toggle('dh', !!it.dh);
    /* !! matters: toggle(x, undefined) flips the class every frame */ if (it.cls) d.classList.toggle('sel', !!it.sel);
    const html = it.h || (it.c ? `<b style="background:${it.c}"></b>` : '') + esc(it.t);
    if (d._h !== html && !d._edit) {
      d.innerHTML = html;
      d._h = html;
      d._bw = 0;
    }
    const v = it.pos.clone().project(camera);
    const vis = v.z < 1 && v.z > -1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1 && camMode !== 'pov';
    if (d.hidden !== !vis) d.hidden = !vis;
    if (!vis) return;
    /* whole pixels only: sub-pixel creep while the camera settles makes text shimmer */
    let x = Math.round(((v.x + 1) / 2) * r.width),
      y = Math.round(((1 - v.y) / 2) * r.height);
    if (!d._bw) {
      d._bw = d.offsetWidth;
      d._bh = d.offsetHeight;
    }
    const w = d._bw,
      h = d._bh;
    const box = (yy) =>
      it.dist ? (it.dh ? [x + 12, yy - h / 2, w, h] : [x - w / 2, yy - h / 2, w, h]) : [x - w / 2, yy - 1.3 * h, w, h];
    const hits = (b) =>
      placed.some((q) => b[0] < q[0] + q[2] && q[0] < b[0] + b[2] && b[1] < q[1] + q[3] && q[1] < b[1] + b[3]);
    if ((it.cls === 'gtag' || it.cls === 'mtag') && hits(box(y)))
      for (const k of [1, -1, 2, -2, 3, -3, 4, -4]) {
        const yy = y + k * (h + 3);
        if (!hits(box(yy))) {
          y = yy;
          break;
        }
      }
    placed.push(box(y));
    if (d._x !== x) {
      d.style.left = x + 'px';
      d._x = x;
    }
    if (d._y !== y) {
      d.style.top = y + 'px';
      d._y = y;
    }
  });
  labelsEl.querySelectorAll('.tag').forEach((d) => {
    if (!seen.has(d.dataset.id)) d.remove();
  });
}
