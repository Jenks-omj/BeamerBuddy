// The card over the 3D view: the everyday settings of the selected screen (and, later, projector) right beside it.
// Its fields are the panel's own num/sel builders with ids of their own (c-…), so refreshBound keeps both in step.
import { boxOf, cardPos, clampCard } from '../core/cardpos.js';
import { aspectVal, bendOf, lensPos, screenWorld } from '../scene/geometry.js';
import { renderer, view } from '../scene/three.js';
import { S, camera, tab } from '../state/live.js';
import { camMode, povId } from './camera.js';
import { aimDotXY, arrowXY } from './handles.js';
import { shiftFields, fitProj, targetOptions, zoomSlider } from './panels/projectors.js';
import { lensOf, modelOf } from '../state/bound.js';
import { $, el } from './dom.js';
import { helpFor, screenVerdict } from './help.js';
import { btn, fld, num, refreshBound, sel, select, setTab } from './panel.js';
/* the view is narrower than this: the card docks along its bottom instead of floating beside the object */
const DOCK_W = 640;
let card,
  built = '',
  last = null;
/* runs where this section ran before, in start-up order (called from main.js) */
export function initCard() {
  card = $('#card');
  /* Escape returns focus to the 3D view, so the view needs to be focusable */
  if (!renderer.domElement.hasAttribute('tabindex')) renderer.domElement.tabIndex = 0;
  card.addEventListener('keydown', (e) => {
    /* an open ⓘ pop-up takes this Escape for itself */
    if (e.key !== 'Escape' || helpFor || !S.sel) return;
    e.preventDefault();
    e.stopPropagation();
    close();
  });
}
function close() {
  if (S.sel) select(S.sel.kind, null);
  renderer.domElement.focus();
}
/* the selected projector or screen the card is for, or null when it has none: nothing selected, the object is gone,
   eye-level view, or Lens view of anything but the projector being looked through */
function target() {
  if (!S.sel || camMode === 'person') return null;
  const { kind, id } = S.sel;
  if (kind !== 'proj' && kind !== 'scr') return null;
  if (camMode === 'pov' && !(kind === 'proj' && id === povId)) return null;
  const obj = (kind === 'proj' ? S.projectors : S.screens).find((o) => o.id === id);
  return obj ? { kind, obj } : null;
}
/* the world point the card sits next to */
export function cardAnchor() {
  const t = target();
  if (!t) return null;
  return t.kind === 'proj' ? lensPos(t.obj) : screenWorld(t.obj, 1, 0.5).p;
}
/* a projector's on-screen box: this square around its lens, in pixels */
const LENS_BOX = 24;
/* the selected object's box on screen, in view pixels: a screen's four corners, or a small square around a projector's
   lens. Corners behind the camera are left out; null when all of them are */
function cardBox(t, W, H) {
  const pts = (
    t.kind === 'proj' ? [lensPos(t.obj)] : [0, 1].flatMap((u) => [0, 1].map((v) => screenWorld(t.obj, u, v).p))
  )
    .map((p) => p.clone().project(camera))
    .filter((v) => v.z <= 1)
    .map((v) => ({ x: ((v.x + 1) / 2) * W, y: ((1 - v.y) / 2) * H }));
  if (!pts.length) return null;
  const b = boxOf(pts);
  if (t.kind === 'proj') {
    const r = LENS_BOX / 2;
    return { x0: b.x0 - r, y0: b.y0 - r, x1: b.x1 + r, y1: b.y1 + r };
  }
  return b;
}
/* the projector card: the everyday aim and zoom settings, with the panel's own labels' wording */
function projCard(p) {
  const m = modelOf(p),
    id = (k) => `c-${p.id}-${k}`;
  const { ss, vr, hr, shV, shH } = shiftFields(p, m, lensOf(p), { v: id('shiftV'), h: id('shiftH') });
  if (ss) {
    shV.disabled = !!ss.fixed;
    shH.disabled = !ss.h;
  }
  const model = el('p', 'note');
  model.textContent = m ? m.name : '';
  const g = el('div', 'grid2');
  g.append(
    fld('Height above ground', num(p, 'h', { id: id('h'), min: -5, max: 100 })),
    fld('Turn (yaw) °', num(p, 'yaw', { id: id('yaw'), kind: 'n', step: 0.5, min: -360, max: 360 })),
    fld('Tilt (pitch) °', num(p, 'pitch', { id: id('pitch'), kind: 'n', step: 0.5, min: -90, max: 90 })),
    fld('Zoom (throw ratio)', zoomSlider(p, id('zoom')), { wide: true, ro: 'tr' }),
    fld('Lens shift V %' + (ss && ss.fixed ? ' (fixed)' : ` (${+vr[0].toFixed(1)} to ${+vr[1].toFixed(1)})`), shV),
  );
  if (ss && ss.h) g.append(fld(`Lens shift H % (${+hr[0].toFixed(1)} to ${+hr[1].toFixed(1)})`, shH));
  g.append(fld('Target surface', sel(p, 'target', targetOptions(p), { id: id('target') }), { wide: true }));
  const r = el('div', 'row');
  r.append(
    btn('Aim at target', () => fitProj(p, 'aim')),
    btn('Zoom to fill', () => fitProj(p, 'fill')),
    btn('Place level for target', () => fitProj(p, 'place')),
  );
  const more = btn(
    'More settings',
    () => {
      if (tab !== 'proj') setTab('proj');
      $(`#f-${p.id}-x`)?.focus();
    },
    'linkbtn',
  );
  const pv = el('p', 'verdict');
  pv.dataset.ro = 'pverdict';
  return [model, g, r, more, pv];
}
function screenCard(x) {
  const g = el('div', 'grid2');
  /* the same aspect lock as the panel: a new width keeps the aspect ratio, a new height makes it custom. The card's
     Height shows the new value at once, before the next frame's refresh, so tabbing straight to it never shows a stale one */
  const syncH = () => {
    const a = aspectVal(x.aspect);
    if (a) x.h = +(x.w / a).toFixed(3);
    refreshBound(card);
  };
  const bd = bendOf(x);
  g.append(
    fld(
      bd === 'h' || bd === 'both' ? 'Width (along arc)' : 'Width',
      num(x, 'w', { id: `c-${x.id}-w`, min: 0.1, max: 2000, on: 'surf', after: syncH }),
    ),
    fld(
      bd === 'v' || bd === 'both' ? 'Height (along arc)' : 'Height',
      num(x, 'h', { id: `c-${x.id}-h`, min: 0.1, max: 300, on: 'surf', after: () => (x.aspect = 'custom') }),
    ),
    fld('Bottom above ground', num(x, 'elev', { id: `c-${x.id}-elev`, min: -10, max: 200, on: 'surf' })),
    fld('Facing (yaw °)', num(x, 'yaw', { id: `c-${x.id}-yaw`, kind: 'n', step: 1, min: -360, max: 360, on: 'surf' })),
    fld('Tilt °', num(x, 'tilt', { id: `c-${x.id}-tilt`, kind: 'n', step: 1, min: -90, max: 90, on: 'surf' })),
  );
  const more = btn(
    'More settings',
    () => {
      if (tab !== 'scr') setTab('scr');
      $(`#f-${x.id}-w`)?.focus();
    },
    'linkbtn',
  );
  const sv = el('p', 'verdict');
  sv.dataset.ro = 'sverdict';
  sv.innerHTML = screenVerdict(x);
  return [g, more, sv];
}
/* rebuild the card for the current selection, or hide it. Never moves focus: a card field that had it gets it back */
export function buildCard() {
  if (!card) return;
  const t = target();
  const a = document.activeElement;
  const focusId = a && card.contains(a) ? a.id : null;
  const body = t && (t.kind === 'proj' ? projCard(t.obj) : screenCard(t.obj));
  built = t ? t.kind + ':' + t.obj.id : '';
  /* a new card never starts from the previous object's spot */
  last = null;
  card.innerHTML = '';
  card._w = 0;
  if (!body) {
    card.hidden = true;
    card.removeAttribute('aria-labelledby');
    return;
  }
  const head = el('div', 'cardhead');
  const h = el('h3');
  h.id = 'card-title';
  h.textContent = t.obj.name;
  const x = btn('×', close, 'btn sm ghost cardx');
  x.setAttribute('aria-label', 'Close (deselect)');
  x.title = 'Close (deselect)';
  head.append(h, x);
  card.append(head, ...body);
  card.setAttribute('aria-labelledby', 'card-title');
  card.hidden = false;
  if (focusId) document.getElementById(focusId)?.focus();
}
/* each frame: follow the anchor, dock in a narrow view, and catch selection changes made without a panel redraw
   (a camera mode change, say). Writes the style only when the whole-pixel position changes */
export function placeCard() {
  if (!card) return;
  const t = target();
  if ((t ? t.kind + ':' + t.obj.id : '') !== built) buildCard();
  if (card.hidden) return;
  const title = $('#card-title', card);
  if (title && title.textContent !== t.obj.name) title.textContent = t.obj.name;
  const r = view.getBoundingClientRect();
  const dock = r.width < DOCK_W;
  if (card.classList.contains('dock') !== dock) {
    card.classList.toggle('dock', dock);
    card._w = 0;
    card.style.left = card.style.top = '';
    card._x = card._y = null;
  }
  if (dock) return;
  if (!card._w) {
    card._w = card.offsetWidth;
    card._h = card.offsetHeight;
  }
  const b = cardBox(t, r.width, r.height);
  /* wholly behind the camera: keep the last position, still inside the view */
  const p = b
    ? cardPos(b, card._w, card._h, r.width, r.height, { avoid: [aimDotXY(), arrowXY()] })
    : last && clampCard(last.x, last.y, card._w, card._h, r.width, r.height);
  if (!p) return;
  last = p;
  if (card._x !== p.x) {
    card.style.left = p.x + 'px';
    card._x = p.x;
  }
  if (card._y !== p.y) {
    card.style.top = p.y + 'px';
    card._y = p.y;
  }
}
