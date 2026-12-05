// Drag to change a number field: the value a field slides to as the pointer moves up or down over it. Every 4 px is
// one of the field's own steps, up increases, Shift is ten times faster and Alt a tenth step. The field's limits hold,
// and the result is rounded to the step so it never shows floating-point dust. Plain numbers in display units.

/* decimal places in a number: 0.1 → 1, 0.5 → 1, 1 → 0, 1e-7 → 7 */
function places(n) {
  const s = String(n);
  const e = s.match(/e-(\d+)$/);
  if (e) return +e[1];
  const dot = s.indexOf('.');
  return dot < 0 ? 0 : s.length - dot - 1;
}

/* the value after dragging dy px from start (screen pixels: up is negative) */
export function scrubValue(start, dy, step, { shift = false, alt = false, min, max, px = 4 } = {}) {
  const k = shift ? 10 : alt ? 0.1 : 1;
  /* whole steps only: a pixel or two of jitter is not a step */
  const steps = Math.trunc(-dy / px) + 0;
  let v = start + steps * step * k;
  if (Number.isFinite(min)) v = Math.max(min, v);
  if (Number.isFinite(max)) v = Math.min(max, v);
  /* keep the start's own decimals too, so a step from 9.843 ft is exactly 0.5 ft */
  const d = Math.min(12, Math.max(places(step) + (alt ? 1 : 0), places(start)));
  return +v.toFixed(d) + 0;
}
