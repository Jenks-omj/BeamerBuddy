// The card over the 3D view: the everyday settings of the selected projector or screen, right beside it.
// Its fields are the panel's own num/sel builders with ids of their own (c-…), so refreshBound keeps both in step.
import { boxOf, cardPos, clampCard, cornerPos, dockHeight, dockInset, dockTop } from '../core/cardpos.js';
import { aspectVal, bendOf, lensPos, screenWorld } from '../scene/geometry.js';
import { renderer, view } from '../scene/three.js';
import { S, camera, tab } from '../state/live.js';
import { camMode, povId } from './camera.js';
import { aimDotXY, arrowXY, handleDrag } from './handles.js';
import { shiftFields, fitProj, targetOptions, zoomSlider } from './panels/projectors.js';
import { lensOf, modelOf } from '../state/bound.js';
import { $, el } from './dom.js';
import { helpFor, screenVerdict } from './help.js';
import { btn, fld, num, refreshBound, sel, select, setTab } from './panel.js';
/* the view is narrower than this: the card docks along its top or bottom instead of floating beside the object */
const DOCK_W = 640;
/* a card docked because every floating spot would cover a handle floats again only once a spot keeps this much more
   room (px) around the handles, so it doesn't flicker between the two as the camera moves */
const UNDOCK_PAD = 24;
/* docked, the card's least height (its header and a row of fields) however short the view is */
const DOCK_MIN_H = 120;
/* the view's controls the card must leave usable: the toolbar, the HUD chips and the legend */
const CHROME = ['.viewbtns', '.hud', '#legend'];
let card,
  built = '',
  last = null,
  /* the view's size and its controls' boxes, in view pixels; measured again when any of them changes size */
  vw = 0,
  vh = 0,
  chrome = [],
  stale = true,
  /* docked and folded down to its header (view only, never saved) */
  folded = false,
  /* docked though the view is wide enough, because floating it would cover the aim dot or height arrow (view only) */
  crowded = false,
  /* where focus was before it came into the card, for Escape to send it back */
  returnTo = null;
/* runs where this section ran before, in start-up order (called from main.js) */
export function initCard() {
  card = $('#card');
  /* Escape returns focus to the 3D view when it came from nowhere else, so the view needs to be focusable */
  const cv = renderer.domElement;
  if (!cv.hasAttribute('tabindex')) cv.tabIndex = 0;
  cv.setAttribute('role', 'img');
  cv.setAttribute('aria-label', '3D view');
  /* remember where focus came from; a move within the card (or a rebuild, which has no relatedTarget) keeps it */
  card.addEventListener('focusin', (e) => {
    const r = e.relatedTarget;
    if (r && !card.contains(r)) returnTo = r;
  });
  /* the card's size changes with its verdict and warnings, and the view's controls with their text: measure again */
  const ro = new ResizeObserver((es) => {
    for (const e of es) {
      if (e.target === card) card._w = 0;
      else stale = true;
    }
  });
  ro.observe(card);
  ro.observe(view);
  for (const q of CHROME) {
    const c = $(q, view);
    if (c) ro.observe(c);
  }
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
  /* deselecting redraws the panel: a panel field focus came from is found again by its id */
  let r = returnTo;
  returnTo = null;
  if (r && !r.isConnected && r.id) r = document.getElementById(r.id);
  (r && r.isConnected && !card.contains(r) && r !== document.body ? r : renderer.domElement).focus();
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
/* a projector's on-screen box: this square around its lens, in pixels */
const LENS_BOX = 24;
/* a screen's box on screen, in view pixels, from its four corners. Corners behind the camera are left out; null when
   all of them are */
function screenBox(x, W, H) {
  const pts = [0, 1]
    .flatMap((u) => [0, 1].map((v) => screenWorld(x, u, v).p))
    .map((p) => p.clone().project(camera))
    .filter((v) => v.z <= 1)
    .map((v) => ({ x: ((v.x + 1) / 2) * W, y: ((1 - v.y) / 2) * H }));
  return pts.length ? boxOf(pts) : null;
}
/* the selected object's box on screen, in view pixels: a screen's four corners, or a small square around a projector's
   lens. Null when it is wholly behind the camera */
function cardBox(t, W, H) {
  if (t.kind === 'scr') return screenBox(t.obj, W, H);
  const v = lensPos(t.obj).project(camera);
  if (v.z > 1) return null;
  const x = ((v.x + 1) / 2) * W,
    y = ((1 - v.y) / 2) * H,
    r = LENS_BOX / 2;
  return { x0: x - r, y0: y - r, x1: x + r, y1: y + r };
}
/* a projector's target screen, as a box to keep in sight where the card can; null for "whatever the beam hits" */
function targetBox(t, W, H) {
  if (t.kind !== 'proj' || t.obj.target === 'auto') return null;
  const x = S.screens.find((s) => s.id === t.obj.target);
  return x ? screenBox(x, W, H) : null;
}
/* the projector card: the everyday aim and zoom settings, with the panel's own labels' wording */
function projCard(p) {
  const m = modelOf(p),
    id = (k) => `c-${p.id}-${k}`;
  const { shV, shH, vLabel, hLabel, hasH } = shiftFields(p, m, lensOf(p), { v: id('shiftV'), h: id('shiftH') });
  const model = el('p', 'note');
  model.textContent = m ? m.name : '';
  const g = el('div', 'grid2');
  g.append(
    fld('Height above ground', num(p, 'h', { id: id('h'), min: -5, max: 100 })),
    fld('Turn (yaw) °', num(p, 'yaw', { id: id('yaw'), kind: 'n', step: 0.5, min: -360, max: 360 })),
    fld('Tilt (pitch) °', num(p, 'pitch', { id: id('pitch'), kind: 'n', step: 0.5, min: -90, max: 90 })),
    fld('Zoom (throw ratio)', zoomSlider(p, id('zoom')), { wide: true, ro: 'tr' }),
    fld(vLabel, shV),
  );
  /* the same label as the panel's; shown when the panel's H field is in use (a lens with no H shift leaves it out) */
  if (hasH) g.append(fld(hLabel, shH));
  g.append(fld('Target surface', sel(p, 'target', targetOptions(p), { id: id('target') }), { wide: true }));
  const r = el('div', 'row');
  /* ids of their own, so a button that redraws the card gets focus back */
  r.append(
    idd(
      btn('Aim at target', () => fitProj(p, 'aim')),
      id('aim'),
    ),
    idd(
      btn('Zoom to fill', () => fitProj(p, 'fill')),
      id('fill'),
    ),
    idd(
      btn('Place level for target', () => fitProj(p, 'place')),
      id('place'),
    ),
  );
  const more = btn(
    'More settings',
    () => {
      if (tab !== 'proj') setTab('proj');
      $(`#f-${p.id}-x`)?.focus();
    },
    'linkbtn',
  );
  more.id = id('more');
  const pv = el('p', 'verdict');
  pv.dataset.ro = 'pverdict';
  return [model, g, r, more, pv];
}
const idd = (b, id) => {
  b.id = id;
  return b;
};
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
  more.id = `c-${x.id}-more`;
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
  const key = t ? t.kind + ':' + t.obj.id : '';
  /* a new card never starts from the previous object's spot or side; the same card redrawn keeps them */
  if (key !== built) last = null;
  built = key;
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
  const oid = t.obj.id;
  /* docked, the card can fold down to this header row to show more of the view */
  const fold = btn('', () => setFolded(!folded), 'btn sm ghost cardfold');
  fold.id = `c-${oid}-fold`;
  fold.setAttribute('aria-controls', 'card-body');
  const x = btn('×', close, 'btn sm ghost cardx');
  x.id = `c-${oid}-close`;
  x.setAttribute('aria-label', 'Close (deselect)');
  x.title = 'Close (deselect)';
  head.append(h, fold, x);
  const main = el('div', 'cardbody');
  main.id = 'card-body';
  main.append(...body);
  card.append(head, main);
  setFolded(folded);
  card.setAttribute('aria-labelledby', 'card-title');
  card.hidden = false;
  if (focusId) document.getElementById(focusId)?.focus();
}
/* fold the docked card down to its header, or open it again */
function setFolded(on) {
  folded = on;
  card.classList.toggle('folded', on);
  const b = card.querySelector('.cardfold');
  if (!b) return;
  b.textContent = on ? 'Show settings' : 'Hide settings';
  b.setAttribute('aria-expanded', on ? 'false' : 'true');
}
/* the view's size and its controls' boxes in view pixels (hidden ones left out) */
function measure() {
  const r = view.getBoundingClientRect();
  vw = r.width;
  vh = r.height;
  chrome = [];
  for (const q of CHROME) {
    const c = $(q, view);
    const b = c && c.getBoundingClientRect();
    if (b && b.width && b.height)
      chrome.push({ x0: b.left - r.left, y0: b.top - r.top, x1: b.right - r.left, y1: b.bottom - r.top });
  }
  stale = false;
}
/* write a style only when it changes */
function put(k, v) {
  if (card.style[k] !== v) card.style[k] = v;
}
/* the floating card's size, card._w and card._h, measured at most cap tall. Docked, the card is put back to floating
   for the measure and straight back again, within this frame, so nothing is drawn in between */
function floatSize(cap) {
  const docked = card.classList.contains('dock'),
    mh = card.style.maxHeight;
  if (docked) card.classList.remove('dock');
  card.style.maxHeight = cap;
  card._w = card.offsetWidth;
  card._h = card.offsetHeight;
  if (docked) {
    card.classList.add('dock');
    card.style.maxHeight = mh;
  }
}
/* each frame: follow the object, dock in a narrow view (or when floating would cover a handle), and catch selection
   changes made without a panel redraw (a camera mode change, say). Writes the style only when the whole-pixel position
   changes */
export function placeCard() {
  if (!card) return;
  const t = target();
  if ((t ? t.kind + ':' + t.obj.id : '') !== built) buildCard();
  if (card.hidden) return;
  const title = $('#card-title', card);
  if (title && title.textContent !== t.obj.name) title.textContent = t.obj.name;
  if (stale) measure();
  /* Lens view: the camera sits at the lens, so the card has no spot beside it on screen */
  const lens = camMode === 'pov';
  const b = lens ? null : cardBox(t, vw, vh);
  const handles = lens ? [] : [aimDotXY(), arrowXY()];
  /* floating, never taller than the view below its toolbar and HUD (it scrolls if it must), so there is always a spot
     clear of them */
  const cap = Math.round(Math.max(DOCK_MIN_H, vh - dockInset(vh, chrome, true) - 8)) + 'px';
  let dock = vw < DOCK_W,
    p = null;
  if (!dock) {
    if (!card._w) floatSize(cap);
    const w = card._w,
      h = card._h;
    /* Lens view: the top-right corner. Otherwise beside the object, on the side it is on now while that is still clear,
       and held still through a handle drag unless a handle moves under it. Wholly behind the camera: the last
       position, still inside the view */
    p = lens
      ? cornerPos(w, h, vw, vh, { hard: chrome })
      : b
        ? cardPos(b, w, h, vw, vh, {
            avoid: handles,
            hard: chrome,
            soft: targetBox(t, vw, vh),
            prefer: last && last.side,
            hold: handleDrag && last,
            pad: crowded ? UNDOCK_PAD : 0,
          })
        : last && { ...clampCard(last.x, last.y, w, h, vw, vh), side: last.side };
    /* no spot clear of the handles: dock rather than cover them. Docked for that, it floats again only once a spot
       is well clear, and never in the middle of a handle drag */
    if (lens) crowded = false;
    else if (b && !(crowded && handleDrag)) crowded = !!(p && p.covers);
    dock = crowded;
  }
  if (card.classList.contains('dock') !== dock) {
    card.classList.toggle('dock', dock);
    card.style.left = card.style.top = card.style.bottom = card.style.maxHeight = '';
    card._x = card._y = null;
  }
  if (dock) {
    /* on the side where it covers fewer handles (then the half with fewer, then the object's); clear of the controls */
    const top =
      !lens &&
      dockTop(vh, b, handles, { inset: [dockInset(vh, chrome, true), dockInset(vh, chrome, false)], min: DOCK_MIN_H });
    card.classList.toggle('docktop', top);
    const inset = dockInset(vh, chrome, top),
      d = inset + 'px';
    put('top', top ? d : 'auto');
    put('bottom', top ? 'auto' : d);
    /* it stays in its own half of the view (it scrolls if it must) and short of the handles where it can, so they and
       the object stay in sight */
    put('maxHeight', dockHeight(vh, top, inset, handles, { min: DOCK_MIN_H }) + 'px');
    return;
  }
  card.classList.remove('docktop');
  put('maxHeight', cap);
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
