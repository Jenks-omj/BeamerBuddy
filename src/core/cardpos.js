// Where the in-view card sits: beside the selected object's box on screen, never over it. It tries the right of the
// box, then the left, then below, then above (the side it is on now first, so it doesn't jump), and takes the first
// spot that fits in the view and keeps clear of the areas it must not cover. If no side is clear where it is centred,
// each side slides along its edge to clear them. If nothing is clear at all, it takes the spot that covers the least:
// the view's own controls (hard) count most, then the handles (avoid), then the object, then the target (soft).
// A spot that covers a control or a handle says so (covers), for the card to dock instead.
// Plain pixels, top-left origin.

/* scores for the last resort: covering one of these costs this much */
const COST = { hard: 1000, avoid: 100, box: 10, soft: 1 };
const SIDES = ['right', 'left', 'below', 'above'];

/* box: the object's on-screen box { x0, y0, x1, y1 }; w, h: the card's size; W, H: the view's size.
   avoid: areas the card must stay clear of, such as the aim dot and height arrow; hard: the view's toolbar, HUD and
   legend, which must stay usable; soft: the target screen, kept in sight where a side allows it. Each is an area
   (a box, or a point { x, y, r } with r its radius, 0 by default), a list of them, or null.
   prefer: the side the card is on now, tried first. hold: a spot { x, y, side } kept as it is while it is still in the
   view and clear (a handle drag, say). pad: extra room kept around each area to avoid, so a card that has docked
   comes back only once the handles are well clear (no flicker between the two).
   Returns whole-pixel { x, y, side } for the card's top-left corner. When nothing is clear and the least-bad spot
   covers one of the view's controls or a handle, it also has covers: 'hard' or 'avoid' */
export function cardPos(
  box,
  w,
  h,
  W,
  H,
  { gap = 16, margin = 8, avoid = null, soft = null, hard = null, prefer = null, hold = null, pad = 0 } = {},
) {
  const A = areas(avoid).map((a) => grow(a, pad)),
    K = areas(hard),
    F = areas(soft);
  const hits = (p, list) => list.filter((a) => overlaps(p, w, h, a)).length;
  const clear = (p, keepSoft) => !overlaps(p, w, h, box) && !hits(p, K) && !hits(p, A) && !(keepSoft && hits(p, F));
  if (hold) {
    const p = clampCard(hold.x, hold.y, w, h, W, H, margin);
    if (p.x === hold.x && p.y === hold.y && clear(p, false)) return { ...p, side: hold.side ?? null };
  }
  const cx = (box.x0 + box.x1) / 2,
    cy = (box.y0 + box.y1) / 2;
  /* each side: the spot, and the axis that keeps it off the box (it slides along the other) */
  const at = {
    right: [box.x1 + gap, cy - h / 2, 'x'],
    left: [box.x0 - gap - w, cy - h / 2, 'x'],
    below: [cx - w / 2, box.y1 + gap, 'y'],
    above: [cx - w / 2, box.y0 - gap - h, 'y'],
  };
  const order = SIDES.includes(prefer) ? [prefer, ...SIDES.filter((s) => s !== prefer)] : SIDES;
  const fits = (s) => {
    const [x, y, ax] = at[s];
    return ax === 'x' ? x >= margin && x + w <= W - margin : y >= margin && y + h <= H - margin;
  };
  /* a side's spots: where it is centred, then slid along its edge to just past each area, nearest first */
  const spots = (s) => {
    const [x, y, ax] = at[s];
    const p0 = { ...clampCard(x, y, w, h, W, H, margin), side: s };
    const k = ax === 'x' ? 'y' : 'x',
      size = ax === 'x' ? h : w;
    const lo = ax === 'x' ? 'y0' : 'x0',
      hi = ax === 'x' ? 'y1' : 'x1';
    const out = [p0];
    for (const a of [box, ...K, ...A, ...F])
      for (const v of [a[lo] - margin - size, a[hi] + margin]) {
        const p = { ...clampCard(k === 'x' ? v : p0.x, k === 'y' ? v : p0.y, w, h, W, H, margin), side: s };
        if (!out.some((q) => q.x === p.x && q.y === p.y)) out.push(p);
      }
    const d = (p) => Math.abs(p[k] - p0[k]);
    return [p0, ...out.slice(1).sort((a, b) => d(a) - d(b))];
  };
  /* clear of everything where centred, then slid; then the same letting the soft areas go */
  for (const keepSoft of [true, false]) {
    for (const s of order) if (fits(s) && clear(spots(s)[0], keepSoft)) return spots(s)[0];
    for (const s of order) {
      if (!fits(s)) continue;
      const p = spots(s).find((q) => clear(q, keepSoft));
      if (p) return p;
    }
  }
  /* nothing is clear: the spot (fitting or not) that covers the least */
  let best = null,
    bestCost = Infinity;
  for (const s of order)
    for (const p of spots(s)) {
      const c =
        COST.hard * hits(p, K) + COST.avoid * hits(p, A) + COST.box * overlaps(p, w, h, box) + COST.soft * hits(p, F);
      if (c < bestCost) {
        best = p;
        bestCost = c;
      }
    }
  if (hits(best, K)) return { ...best, covers: 'hard' };
  if (hits(best, A)) return { ...best, covers: 'avoid' };
  return best;
}

/* hold a card's top-left corner inside the view with a margin; a card bigger than the view keeps its top-left edge in */
export function clampCard(x, y, w, h, W, H, margin = 8) {
  const cl = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  return {
    x: Math.round(cl(x, margin, Math.max(margin, W - margin - w))),
    y: Math.round(cl(y, margin, Math.max(margin, H - margin - h))),
  };
}

/* the on-screen box around some projected points { x, y } */
export function boxOf(pts) {
  const xs = pts.map((p) => p.x),
    ys = pts.map((p) => p.y);
  return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
}

/* an area as a box: a box as it is, a point { x, y, r } as the box r around it */
export function areaBox(a) {
  if ('x0' in a) return a;
  const r = a.r || 0;
  return { x0: a.x - r, y0: a.y - r, x1: a.x + r, y1: a.y + r };
}

/* Docked: on the side where it covers fewer handles, at the height dockHeight gives it there; then in the half of the
   view with fewer handles in it; then, with as many in each, at the top when the object is in the bottom half, else
   at the bottom. box: the object's box (or null); handles: the aim dot and height arrow, as areas; nulls are skipped.
   inset: how far in the card sits at the [top, bottom]; min: its least height */
export function dockTop(H, box, handles = [], { inset = [0, 0], min = 0, margin = 8 } = {}) {
  const low = (a) => (a.y0 + a.y1) / 2 > H / 2;
  const hs = areas(handles);
  const covered = (top) => {
    const d = inset[top ? 0 : 1],
      ht = dockHeight(H, top, d, hs, { margin, min });
    const y0 = top ? d : H - d - ht,
      y1 = y0 + ht;
    return hs.filter((a) => a.y0 < y1 && y0 < a.y1).length;
  };
  const ct = covered(true),
    cb = covered(false);
  if (ct !== cb) return ct < cb;
  const down = hs.filter(low).length,
    up = hs.length - down;
  if (up !== down) return down > up;
  return areas(box).some(low);
}

/* how far in from its edge (top or bottom) the docked card sits, to keep clear of the view's controls on that half */
export function dockInset(H, hard, top, margin = 8) {
  let d = 0;
  for (const a of areas(hard)) {
    const upper = (a.y0 + a.y1) / 2 < H / 2;
    if (top && upper) d = Math.max(d, a.y1 + margin);
    if (!top && !upper) d = Math.max(d, H - a.y0 + margin);
  }
  return Math.round(d);
}

/* how tall the docked card may be: its own half of the view less its inset, and short of each handle (by margin) that
   it can stop short of while staying at least min tall; a handle closer to its edge than that is given up */
export function dockHeight(H, top, inset, handles = [], { margin = 8, min = 0 } = {}) {
  let room = H / 2 - inset;
  for (const a of areas(handles)) {
    const r = top ? a.y0 - margin - inset : H - inset - a.y1 - margin;
    if (r >= min) room = Math.min(room, r);
  }
  return Math.round(Math.max(min, room));
}

/* Lens view: the camera is at the lens, so the card has nothing to sit beside. It takes the top-right corner, moved
   down past any of the view's controls there */
export function cornerPos(w, h, W, H, { margin = 8, hard = null } = {}) {
  const K = areas(hard).sort((a, b) => a.y0 - b.y0);
  const x = W - margin - w;
  let y = margin;
  for (const a of K) if (overlaps({ x, y }, w, h, a)) y = a.y1 + margin;
  return clampCard(x, y, w, h, W, H, margin);
}

const grow = (a, d) => (d ? { x0: a.x0 - d, y0: a.y0 - d, x1: a.x1 + d, y1: a.y1 + d } : a);
const areas = (a) => (Array.isArray(a) ? a : [a]).filter(Boolean).map(areaBox);
const overlaps = (p, w, h, b) => p.x < b.x1 && b.x0 < p.x + w && p.y < b.y1 && b.y0 < p.y + h;
