// The card over the 3D view: the everyday settings of the selected screen (and, later, projector) right beside it.
// Its fields are the panel's own num/sel builders with ids of their own (c-…), so refreshBound keeps both in step.
import { cardPos, clampCard } from '../core/cardpos.js';
import { aspectVal, bendOf, lensPos, screenWorld } from '../scene/geometry.js';
import { renderer, view } from '../scene/three.js';
import { S, camera, tab } from '../state/live.js';
import { camMode, povId } from './camera.js';
import { $, el } from './dom.js';
import { helpFor, screenVerdict } from './help.js';
import { btn, fld, num, refreshBound, select, setTab } from './panel.js';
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
/* the projector card's fields: filled in by the projector card. Until then a selected projector shows no card */
export function projCard() {
  return null;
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
  const v = cardAnchor().project(camera);
  /* behind the camera: keep the last position, still inside the view */
  const p =
    v.z > 1
      ? last && clampCard(last.x, last.y, card._w, card._h, r.width, r.height)
      : cardPos(((v.x + 1) / 2) * r.width, ((1 - v.y) / 2) * r.height, card._w, card._h, r.width, r.height);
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
