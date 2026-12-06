// The side panel: tabs, render(), selection, and the form builders every panel uses (fld, num, sel, chk, sec, btn).
import { rebuildModel } from '../scene/model.js';
import { fromD, toD } from '../state/bound.js';
import { save, saveTab } from '../state/storage.js';
import { scrubValue } from '../core/scrub.js';
import { S, setDraft, setTabValue, tab } from '../state/live.js';
import { buildCard } from './card.js';
import { $, el } from './dom.js';
import { HELP_BY_LABEL, help } from './help.js';
import { dirty } from './loop.js';
import { renderCatalog } from './panels/catalog.js';
import { renderPpl } from './panels/crowds.js';
import { renderProj } from './panels/projectors.js';
import { renderReport } from './panels/report.js';
import { renderScr } from './panels/screens.js';
import { renderVenue } from './panels/venue.js';
import { updateReadouts } from './readouts.js';
export let panel;
/* runs where this section ran before, in start-up order (called from main.js) */
export function initPanel() {
  /* ============================== UI: FORM BUILDERS ============================== */

  panel = $('#panel');
  document.querySelectorAll('.tab').forEach((b) => b.addEventListener('click', () => setTab(b.dataset.t)));
}
export function changed(kind) {
  if (kind === 'look') {
    dirty.color = true;
    save();
    return;
  }
  if (kind === 'model') {
    rebuildModel();
    kind = 'surf';
  }
  if (kind === 'surf') {
    dirty.surf = true;
  }
  if (kind === 'obj' || kind === 'surf') {
    dirty.objs = true;
  }
  dirty.compute = true;
  save();
}
export function fld(label, input, opts = {}) {
  const w = el('label', 'fld' + (opts.wide ? ' wide' : ''));
  const s = el('span');
  s.textContent = label;
  const hk = opts.help || (HELP_BY_LABEL.find(([re]) => re.test(label)) || [])[1];
  if (hk) {
    const t = el('i', 'fldt');
    t.append(...s.childNodes, help(hk));
    s.append(t);
  }
  if (opts.ro) {
    const em = el('em');
    em.dataset.ro = opts.ro;
    s.append(em);
  }
  w.append(s, input);
  return w;
}
export function num(obj, key, { kind = 'len', step, min, max, id, on = 'obj', after, onClamp } = {}) {
  const i = el('input');
  i.type = 'number';
  i.id = id || 'f-' + (obj.id || 'g') + '-' + key;
  const toV = (v) => (kind === 'len' ? +toD(v).toFixed(3) : v);
  const fromV = (v) => (kind === 'len' ? fromD(v) : v);
  i._read = () => toV(obj[key]);
  i.value = i._read();
  i.step = step != null ? step : kind === 'len' ? (S.units === 'ft' ? 0.5 : 0.1) : 1;
  if (min != null) i.min = kind === 'len' ? toD(min) : min;
  if (max != null) i.max = kind === 'len' ? toD(max) : max;
  i.addEventListener('input', () => {
    const v = parseFloat(i.value);
    if (!isFinite(v)) return;
    let mv = fromV(v);
    const raw = mv;
    if (min != null) mv = Math.max(min, mv);
    if (max != null) mv = Math.min(max, mv);
    obj[key] = mv;
    if (mv !== raw && onClamp) onClamp();
    after && after();
    changed(on);
  });
  i.addEventListener('change', () => {
    i.value = i._read();
  }); /* show the clamped value once editing ends */
  scrubbable(i);
  return i;
}
/* keep bound fields (the side panel's and the in-view card's copies) showing the plan's current values. Skips the field
   being typed in and one being dragged to change; only writes when the value differs */
export function refreshBound(root = document) {
  for (const f of root.querySelectorAll('input,select')) {
    if (!f._read || f === document.activeElement || f._scrubbing) continue;
    const v = String(f._read());
    if (f.value !== v) f.value = v;
  }
}
const SCRUB_HINT = 'Drag up or down to change · Shift: faster · Alt: finer';
/* the spinner arrows at the field's right edge keep their own clicks */
const SPIN_W = 18;
const modOf = (e) => (e.shiftKey ? 'shift' : e.altKey ? 'alt' : '');
/* drag up or down on a number field to slide its value; a plain click still opens it for typing. Each step goes
   through the field's own input handler (units, limits, after, changed) in the draft display, and letting go commits
   it once with a change event, as Enter or leaving the field would */
function scrubbable(i) {
  i.title = SCRUB_HINT;
  let s = null;
  const lim = (a) => (a === '' ? undefined : parseFloat(a));
  const end = () => {
    if (!s) return;
    const was = s;
    s = null;
    i._scrubbing = false;
    removeEventListener('keydown', onKey, true);
    document.removeEventListener('pointerlockchange', onLock);
    document.removeEventListener('pointermove', onGone, true);
    document.removeEventListener('pointerup', end, true);
    if (document.pointerLockElement === i) document.exitPointerLock?.();
    else if (was.lockReq) {
      /* a quick flick can end before the lock it asked for arrives: give it straight back so the cursor never vanishes */
      const late = () => {
        document.removeEventListener('pointerlockchange', late);
        if (document.pointerLockElement === i && !s) document.exitPointerLock?.();
      };
      document.addEventListener('pointerlockchange', late);
    }
    if (i.hasPointerCapture?.(was.id)) i.releasePointerCapture(was.id);
    if (was.moved) {
      setDraft(false);
      dirty.surf = dirty.objs = dirty.compute = true;
      i.dispatchEvent(new Event('change'));
    } else {
      i.focus();
      i.select();
    }
  };
  const onKey = (e) => {
    if (e.key === 'Escape' && s) {
      e.preventDefault();
      e.stopPropagation();
      end();
    }
  };
  /* the field was taken out of the page mid-drag (the panel redrew): let go so the draft display ends */
  const onGone = () => {
    if (s && !i.isConnected) end();
  };
  /* the browser ends pointer lock on Escape (or when it is refused part-way): treat that as letting go */
  const onLock = () => {
    if (s && s.locked && document.pointerLockElement !== i) end();
    else if (s && document.pointerLockElement === i) s.locked = true;
  };
  i.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch' || e.button !== 0 || document.activeElement === i) return;
    if (i.disabled || i.readOnly) return;
    if (e.clientX > i.getBoundingClientRect().right - SPIN_W) return;
    const start = parseFloat(i.value);
    if (!isFinite(start)) return;
    e.preventDefault();
    i._scrubbing = true;
    s = { id: e.pointerId, start, dy: 0, y: e.clientY, moved: false, locked: false, lockReq: false, mod: modOf(e) };
    try {
      i.setPointerCapture(e.pointerId);
    } catch {
      /* the pointer is already gone (or was never a real one): the moves still reach the field directly */
    }
    addEventListener('keydown', onKey, true);
    document.addEventListener('pointerlockchange', onLock);
    document.addEventListener('pointermove', onGone, true);
    document.addEventListener('pointerup', end, true);
  });
  i.addEventListener('pointermove', (e) => {
    if (!s || e.pointerId !== s.id) return;
    /* Shift or Alt pressed or let go mid-drag: carry on from where the value is, so it never jumps */
    const mod = modOf(e);
    if (mod !== s.mod) {
      s.mod = mod;
      s.start = parseFloat(i.value);
      s.dy = 0;
    }
    s.dy += typeof e.movementY === 'number' ? e.movementY : e.clientY - s.y;
    s.y = e.clientY;
    if (!s.moved) {
      if (Math.abs(s.dy) <= 3) return;
      s.moved = true;
      setDraft(true);
      /* a field still open for typing elsewhere commits now, so arrow keys and its own change don't wait behind this one */
      const a = document.activeElement;
      if (a && a !== i && a !== document.body) a.blur?.();
      s.lockReq = true;
      try {
        i.requestPointerLock?.()?.catch?.(() => {});
      } catch {
        /* no pointer lock here (an embedded page, say): raw movement still scrubs */
      }
    }
    const v = scrubValue(s.start, s.dy, parseFloat(i.step) || 1, {
      shift: e.shiftKey,
      alt: e.altKey,
      min: lim(i.min),
      max: lim(i.max),
    });
    if (String(v) === i.value) return;
    i.value = v;
    i.dispatchEvent(new Event('input'));
  });
  /* some browsers still focus on the mouse press after a cancelled pointerdown: hold the field shut until it's known */
  i.addEventListener('mousedown', (e) => {
    if (s) e.preventDefault();
  });
  i.addEventListener('pointerup', end);
  i.addEventListener('pointercancel', end);
  i.addEventListener('lostpointercapture', () => {
    /* pointer lock takes the capture over: only a capture lost without the lock ends the drag */
    if (s && document.pointerLockElement !== i) end();
  });
}
export function sel(obj, key, options, { id, on = 'obj', after } = {}) {
  const s = el('select');
  s.id = id || 'f-' + (obj.id || 'g') + '-' + key;
  for (const o of options) {
    if (o.group) {
      const og = el('optgroup');
      og.label = o.group;
      o.items.forEach((it) => {
        const op = el('option');
        op.value = it[0];
        op.textContent = it[1];
        og.append(op);
      });
      s.append(og);
    } else {
      const op = el('option');
      op.value = o[0];
      op.textContent = o[1];
      s.append(op);
    }
  }
  s._read = () => obj[key];
  s.value = obj[key];
  s.addEventListener('change', () => {
    const v = s.value;
    obj[key] = isNaN(+v) || v === '' || typeof obj[key] === 'string' ? v : +v;
    after && after();
    changed(on);
  });
  return s;
}
export function chk(obj, key, label, { on = 'obj', after } = {}) {
  const l = el('label', 'check');
  const i = el('input');
  i.type = 'checkbox';
  i.id = 'f-' + (obj.id || 'g') + '-' + key;
  i.checked = !!obj[key];
  i.addEventListener('change', () => {
    obj[key] = i.checked;
    after && after();
    changed(on);
  });
  l.append(i, document.createTextNode(label));
  return l;
}
export function sec(title, actions) {
  const s = el('div', 'sec');
  const h = el('h3');
  h.append(document.createTextNode(title));
  if (actions) {
    const r = el('div', 'row');
    actions.forEach((a) => r.append(a));
    h.append(r);
  }
  s.append(h);
  return s;
}
export function btn(t, fn, cls = 'btn sm') {
  const b = el('button', cls);
  b.type = 'button';
  b.textContent = t;
  b.addEventListener('click', fn);
  return b;
}
export function select(kind, id) {
  S.sel = id ? { kind, id } : null;
  dirty.objs = true;
  /* selecting shows the object's tab; deselecting leaves the tab as it is */
  const t = id && { proj: 'proj', scr: 'scr', ppl: 'ppl', rsr: 'ppl' }[kind];
  if (t && tab !== t) setTab(t);
  else render();
}
export function setTab(t) {
  setTabValue(t);
  document
    .querySelectorAll('.tab')
    .forEach((b) => b.setAttribute('aria-selected', b.dataset.t === t ? 'true' : 'false'));
  render();
  saveTab(t);
}
export function render() {
  panel.innerHTML = '';
  ({ venue: renderVenue, proj: renderProj, scr: renderScr, ppl: renderPpl, rep: renderReport, cat: renderCatalog })[
    tab
  ]();
  updateReadouts();
  buildCard();
}
