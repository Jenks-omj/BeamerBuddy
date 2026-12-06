// Small DOM helpers: $, el, esc, toast, copy-to-clipboard, and the modal dialog.
import { view } from '../scene/three.js';
import { btn } from './panel.js';
/* the default hint under the 3D view (also written literally in index.html) */
export const VIEW_HINT =
  'Click an object to change it · drag space to orbit · click empty space to deselect · WASD to walk, Q/E down/up, Shift for faster';
export const $ = (s, r = document) => r.querySelector(s);
export const el = (t, c, h) => {
  const e = document.createElement(t);
  if (c) e.className = c;
  if (h != null) e.innerHTML = h;
  return e;
};
export const esc = (s) =>
  String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export function toast(t) {
  const d = el('div', 'chip');
  d.style.cssText =
    'position:absolute;left:50%;bottom:14px;transform:translateX(-50%);color:var(--ink);border-color:var(--accent);z-index:5;max-width:90%';
  d.textContent = t;
  view.append(d);
  setTimeout(() => d.remove(), 4200);
}
export function copyText(t) {
  const done = () => toast('Copied to clipboard');
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(t).then(done, () => showText(t));
  } else showText(t);
}
export function showText(t) {
  openModal('Copy this text', (b) => {
    const ta = el('textarea');
    ta.value = t;
    ta.readOnly = true;
    b.append(ta);
    setTimeout(() => {
      ta.focus();
      ta.select();
    }, 50);
  });
}
export function openModal(title, fill) {
  const m = $('#modal');
  m.innerHTML = '';
  const b = el('div', 'box');
  b.setAttribute('role', 'dialog');
  b.setAttribute('aria-label', title);
  const h = el('div', 'row');
  h.style.justifyContent = 'space-between';
  const ht = el('h3', '', esc(title));
  ht.style.cssText = 'margin:0;font-family:var(--f-disp);letter-spacing:.06em;text-transform:uppercase';
  h.append(
    ht,
    btn('Close', () => {
      m.hidden = true;
    }),
  );
  b.append(h);
  fill(b);
  m.append(b);
  m.hidden = false;
}
