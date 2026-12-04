// The colour legend under the 3D view for the current Show mode.
import { NITS_PER_FL } from '../core/units.js';
import { CMAX, OVC } from '../scene/content.js';
import { ramp, scaleRange, tFor } from '../scene/look.js';
import { lumUnitLabel } from '../state/bound.js';
import { CEXPN, S } from '../state/live.js';
import { $, el } from './dom.js';
import { help } from './help.js';
/* ============================== LEGEND ============================== */
export function drawLegend() {
  const lg = $('#legend');
  lg.innerHTML = '';
  if (S.view === 'lum') {
    const [a, b] = scaleRange();
    const lt = el(
      'div',
      'lbl',
      S.lumUnit === 'lux' ? 'Illuminance on surface (lux)' : `Surface luminance (${lumUnitLabel()})`,
    );
    lt.append(' ', help('heat'));
    lg.append(lt);
    const c = el('canvas');
    c.width = 260;
    c.height = 12;
    const x = c.getContext('2d');
    for (let i = 0; i < 260; i++) {
      const cc = ramp(i / 259);
      x.fillStyle = `rgb(${cc.map((v) => (v * 255) | 0)})`;
      x.fillRect(i, 0, 1, 12);
    }
    lg.append(c);
    const tk = el('div', 'ticks');
    const vals = S.lumUnit === 'lux' ? [3, 10, 30, 100, 300, 1000, 3000] : [1, 3, 10, 30, 100, 300, 1000];
    vals.forEach((v) => {
      const s = el('span');
      s.style.left = tFor(v) * 100 + '%';
      s.textContent = S.lumUnit === 'fl' ? (v / NITS_PER_FL).toFixed(v < 10 ? 1 : 0) : v;
      tk.append(s);
    });
    if (S.lumUnit !== 'lux') {
      const s = el('span');
      s.style.left = tFor(S.target) * 100 + '%';
      s.style.top = '-17px';
      s.style.color = 'var(--accent)';
      s.textContent = '▼';
      s.title = 'Target';
      tk.append(s);
    }
    lg.append(tk);
  } else if (S.view === 'overlap') {
    lg.append(el('div', 'lbl', 'Projectors overlapping'));
    const w = el('div', 'swatches');
    [1, 2, 3, 4].forEach((n) => {
      const s = el('span');
      const i = el('i');
      i.style.background = `rgb(${OVC[n].map((v) => (v * 255) | 0)})`;
      s.append(i, n === 4 ? '4+' : String(n) + (n === 2 ? ' (blend)' : ''));
      w.append(s);
    });
    lg.append(w);
  } else if (S.view === 'edges') {
    lg.append(el('div', 'lbl', 'Image edges · line = edge of each picture, tint = covered, deeper tint = overlap'));
    const w = el('div', 'swatches');
    S.projectors
      .filter((p) => p.on)
      .forEach((p) => {
        const s = el('span');
        const i = el('i');
        i.style.background = p.color;
        s.append(i, p.name);
        w.append(s);
      });
    lg.append(w);
  } else if (S.view === 'content') {
    lg.append(
      el(
        'div',
        'lbl',
        `Content preview · full white = ${Math.round(CEXPN || S.target)} nits${CEXPN > S.target + 0.5 ? ' (brightest screen; target ' + S.target + ')' : ' (target)'}` +
          (S.projectors.filter((p) => p.on).length > CMAX ? ` · first ${CMAX} projectors shown` : ''),
      ),
    );
    lg.append(
      el(
        'div',
        'note',
        'Projectors without an image show plain white. Brightness follows falloff, overlap and shadows.',
      ),
    );
  } else if (S.view === 'source') {
    lg.append(el('div', 'lbl', 'Brightest projector on each point'));
    const w = el('div', 'swatches');
    S.projectors.forEach((p) => {
      const s = el('span');
      const i = el('i');
      i.style.background = p.color;
      s.append(i, p.name);
      w.append(s);
    });
    lg.append(w);
  } else {
    lg.append(el('div', 'lbl', 'Realistic glow · includes ambient light'));
  }
  const sh = el('div', 'note');
  sh.style.marginTop = '4px';
  sh.textContent = 'Darkened patches = people shadows';
  lg.append(sh);
}
