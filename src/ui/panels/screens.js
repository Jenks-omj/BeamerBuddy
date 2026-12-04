// Screens panel.
import { PI } from '../../core/units.js';
import { aspectVal, bendOf, siteDims } from '../../scene/geometry.js';
import { fmtLen, toD } from '../../state/bound.js';
import { newScreen, uid } from '../../state/plan.js';
import { S } from '../../state/live.js';
import { $, el, esc } from '../dom.js';
import { btn, changed, chk, fld, num, panel, render, sec, sel, select } from '../panel.js';
import { costIn } from './options.js';
import { lockHere, placeAndLock, unlock } from '../lock.js';
/* ---------- Screens ---------- */
export const ASPECTS = [
  ['16:9', '16:9'],
  ['16:10', '16:10'],
  ['4:3', '4:3'],
  ['1.85:1', '1.85:1'],
  ['2.39:1', '2.39:1'],
  ['1:1', '1:1'],
  ['9:16', '9:16'],
  ['32:9', '32:9'],
  ['3:1', '3:1'],
  ['2:1', '2:1'],
  ['custom', 'Custom (free)'],
];
export function renderScr() {
  const s = sec('Screens & surfaces', [
    btn('+ Flat', () => addScreen('flat')),
    btn('+ Curved', () => addScreen('curved')),
  ]);
  const list = el('div', 'list');
  S.screens.forEach((x) => {
    const it = el('button', 'item');
    it.type = 'button';
    it.setAttribute('aria-current', S.sel && S.sel.id === x.id ? 'true' : 'false');
    const d = el('span', 'dot');
    d.style.background = 'var(--screen-base)';
    d.style.border = '1px solid var(--edge)';
    const mid = el('div');
    mid.style.minWidth = '0';
    mid.append(
      el('div', 'nm', esc(x.name)),
      el(
        'div',
        'sub',
        `${x.type === 'curved' ? (x.convex ? 'Convex' : 'Curved') + { h: '', v: ' top–bottom', both: ' dish' }[bendOf(x)] + ' R ' + fmtLen(x.R, 1) + ' · ' : ''}${fmtLen(x.w, 1)} × ${fmtLen(x.h, 1)} · gain ${x.gain}`,
      ),
    );
    const ro = el('div', 'ro');
    ro.dataset.ro = 'slist-' + x.id;
    it.append(d, mid, ro);
    it.addEventListener('click', () => select('scr', x.id));
    list.append(it);
  });
  if (!S.screens.length)
    list.append(
      el('p', 'note', 'No screens. Room walls and floor still receive light; add a screen to get per-screen readings.'),
    );
  s.append(list);
  panel.append(s);
  const x = S.sel && S.sel.kind === 'scr' && S.screens.find((a) => a.id === S.sel.id);
  if (!x) return;
  const e = sec(x.name, [
    btn('Duplicate', () => {
      const c = JSON.parse(JSON.stringify(x));
      c.id = uid('s');
      c.name = x.name + ' copy';
      c.x += 1;
      S.screens.push(c);
      S.sel = { kind: 'scr', id: c.id };
      changed('surf');
      render();
    }),
    btn(
      'Delete',
      () => {
        S.screens = S.screens.filter((a) => a !== x);
        S.projectors.forEach((p) => {
          if (p.target === x.id) p.target = 'auto';
          if (p.lock && p.lock.screen === x.id) p.lock = null;
        });
        S.sel = null;
        changed('surf');
        render();
      },
      'btn sm danger',
    ),
  ]);
  const g = el('div', 'grid2');
  const nm = el('input');
  nm.type = 'text';
  nm.id = 'f-' + x.id + '-name';
  nm.value = x.name;
  nm.addEventListener('input', () => {
    x.name = nm.value;
    changed();
  });
  g.append(
    fld('Name', nm),
    fld(
      'Shape',
      sel(
        x,
        'type',
        [
          ['flat', 'Flat'],
          ['curved', 'Curved'],
        ],
        { on: 'surf', after: () => render() },
      ),
    ),
  );
  const syncH = () => {
    const a = aspectVal(x.aspect);
    if (a) x.h = +(x.w / a).toFixed(3);
  };
  const hIn = num(x, 'h', {
    min: 0.1,
    max: 300,
    on: 'surf',
    after: () => {
      x.aspect = 'custom';
      const sl = $('#f-' + x.id + '-aspect');
      if (sl) sl.value = 'custom';
    },
  });
  const bd = bendOf(x);
  g.append(
    fld(
      bd === 'h' || bd === 'both' ? 'Width (along arc)' : 'Width',
      num(x, 'w', {
        min: 0.1,
        max: 2000,
        on: 'surf',
        after: () => {
          syncH();
          hIn.value = +toD(x.h).toFixed(3);
        },
      }),
    ),
    fld(bd === 'v' || bd === 'both' ? 'Height (along arc)' : 'Height', hIn),
  );
  g.append(
    fld(
      'Aspect ratio',
      sel(x, 'aspect', ASPECTS, {
        on: 'surf',
        after: () => {
          syncH();
          render();
        },
      }),
    ),
    fld('Screen gain', num(x, 'gain', { kind: 'n', step: 0.05, min: 0.05, max: 5, on: 'surf' })),
  );
  g.append(fld(`Cost (${S.currency || '$'}, optional)`, costIn(x)));
  if (x.type === 'curved') {
    if (!x.bend) x.bend = 'h';
    g.append(
      fld(
        'Curves',
        sel(
          x,
          'bend',
          [
            ['h', 'Left to right'],
            ['v', 'Top to bottom'],
            ['both', 'Both ways (dish)'],
          ],
          { on: 'surf', after: () => render() },
        ),
      ),
      fld('Radius', num(x, 'R', { min: 0.3, max: 500, on: 'surf' }), { ro: 'arc' }),
      fld(
        'Curve',
        sel(
          x,
          'convex',
          [
            ['false', 'Concave (wraps viewer)'],
            ['true', 'Convex (bulges out)'],
          ],
          {
            on: 'surf',
            after: () => {
              x.convex = x.convex === 'true' || x.convex === true;
            },
          },
        ),
      ),
    );
    if (bd !== 'v') {
      /* toggle: going full remembers the width and aspect so switching back restores them */
      const isFull = x.w >= 2 * PI * x.R - 1e-3;
      const full = btn(isFull ? 'Full 360° (click to undo)' : 'Make full 360°', () => {
        if (isFull) {
          x.w = x.prevW && x.prevW < 2 * PI * x.R - 1e-3 ? x.prevW : +((PI * x.R) / 2).toFixed(3);
          x.aspect = x.prevAspect || 'custom';
          delete x.prevW;
          delete x.prevAspect;
        } else {
          x.prevW = x.w;
          x.prevAspect = x.aspect;
          x.w = +(2 * PI * x.R).toFixed(3);
          x.aspect = 'custom';
        }
        changed('surf');
        render();
      });
      full.setAttribute('aria-pressed', isFull ? 'true' : 'false');
      const fw = el('div', 'fld wide');
      fw.append(full);
      g.append(fw);
    }
  }
  e.append(g);
  const pos = sec('Placement');
  const g2 = el('div', 'grid3');
  g2.append(
    fld('X (centre)', num(x, 'x', { min: -500, max: 1500, on: 'surf' })),
    fld('Z', num(x, 'z', { min: -500, max: 1500, on: 'surf' })),
    fld('Bottom above ground', num(x, 'elev', { min: -10, max: 200, on: 'surf' })),
  );
  g2.append(
    fld('Facing (yaw °)', num(x, 'yaw', { kind: 'n', step: 1, min: -360, max: 360, on: 'surf' })),
    fld('Tilt °', num(x, 'tilt', { kind: 'n', step: 1, min: -90, max: 90, on: 'surf' })),
  );
  pos.append(g2);
  pos.append(chk(x, 'pastWalls', 'Can sit past walls (booth or window)', { on: 'surf' }));
  pos.append(chk(x, 'rear', 'Rear-projection screen (lit from behind counts)', { on: 'surf' }));
  const r = el('div', 'row');
  const W = siteDims();
  r.append(
    btn('On front wall', () => {
      x.z = 0.05;
      x.yaw = 0;
      x.tilt = 0;
      changed('surf');
      render();
    }),
    btn('On left wall', () => {
      x.x = 0.05;
      x.yaw = 90;
      x.tilt = 0;
      changed('surf');
      render();
    }),
    btn('On right wall', () => {
      x.x = W.W - 0.05;
      x.yaw = -90;
      x.tilt = 0;
      changed('surf');
      render();
    }),
    btn('Lay flat on floor', () => {
      x.tilt = -90;
      x.elev = 0.01;
      changed('surf');
      render();
    }),
  );
  pos.append(r);
  pos.append(
    el(
      'p',
      'note',
      'Yaw 0° faces +Z (toward the audience from the front wall). Tilt rotates about the bottom edge; −90° lays the surface on the floor. Concave curves wrap toward the side the screen faces. Curves sets the direction: left to right, top to bottom (the top and bottom edges come toward you), or both ways as a dish. Widen a left-to-right curve to 2πR for a full panorama.',
    ),
  );
  const sv = el('p', 'verdict');
  sv.dataset.ro = 'sverdict';
  pos.append(sv);
  const out = el('dl', 'readout');
  out.dataset.ro = 'sread';
  pos.append(out);
  const w = el('ul', 'msgs');
  w.dataset.ro = 'swarn';
  pos.append(w);
  panel.append(e, pos, lockSec(x));
}
/* projectors locked to this screen, and locking another one to it */
function lockSec(x) {
  const lk = sec('Locked projectors');
  const mine = S.projectors.filter((p) => p.lock && p.lock.screen === x.id);
  if (!mine.length) lk.append(el('p', 'note', 'No projector is locked to this screen yet.'));
  mine.forEach((p) => {
    const r = el('div', 'row', `<span>${esc(p.name)}</span>`);
    const b = btn('Unlock', () => {
      unlock(p);
      changed('obj');
      render();
    });
    b.setAttribute('aria-label', `Unlock ${p.name}`);
    r.append(b);
    lk.append(r);
  });
  const others = S.projectors.filter((p) => !(p.lock && p.lock.screen === x.id));
  if (others.length) {
    const ps = el('select');
    ps.id = `f-${x.id}-lockproj`;
    others.forEach((p) => {
      const o = el('option');
      o.value = p.id;
      o.textContent = p.name;
      ps.append(o);
    });
    const pick = () => S.projectors.find((p) => p.id === ps.value);
    const r = el('div', 'row');
    r.append(
      btn('Place and lock', () => placeAndLock(pick(), x.id)),
      btn('Lock here', () => lockHere(pick(), x.id)),
    );
    lk.append(
      fld('Lock a projector to this screen', ps, { wide: true }),
      r,
      el(
        'p',
        'note',
        'A locked projector follows this screen when you move, resize or turn it: zoom first, then lens shift, then tilt and pan, and it moves only when nothing else fills the screen. Planning estimate: confirm the lens with the manufacturer’s calculator.',
      ),
    );
  }
  return lk;
}
export function addScreen(type) {
  const { W } = siteDims();
  const sc = newScreen(
    type === 'curved' ? { type: 'curved', w: 10, h: 3.5, aspect: 'custom', R: 7, x: W / 2, z: 0.6 } : { x: W / 2 },
  );
  S.screens.push(sc);
  S.sel = { kind: 'scr', id: sc.id };
  changed('surf');
  render();
}
