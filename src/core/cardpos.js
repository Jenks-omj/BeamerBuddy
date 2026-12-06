// Where the in-view card sits: beside the selected object's box on screen, never over it. It tries the right of the
// box, then the left, then below, then above, and takes the first that fits in the view; if none does, the right-hand
// spot held inside the view. A side whose card would cover an avoid point (the aim dot, say) counts as not fitting.
// Plain pixels, top-left origin.

/* box: the object's on-screen box { x0, y0, x1, y1 }; w, h: the card's size; W, H: the view's size. avoid: a point
   { x, y, r } the card must stay clear of (r, its radius, defaults to 0), a list of them, or null. Returns whole-pixel { x, y } for the
   card's top-left corner */
export function cardPos(box, w, h, W, H, { gap = 16, margin = 8, avoid = null } = {}) {
  const cx = (box.x0 + box.x1) / 2,
    cy = (box.y0 + box.y1) / 2;
  /* each side: the spot, and whether it fits along the axis that keeps it off the box (the other axis is clamped) */
  const sides = [
    [box.x1 + gap, cy - h / 2, 'x'],
    [box.x0 - gap - w, cy - h / 2, 'x'],
    [cx - w / 2, box.y1 + gap, 'y'],
    [cx - w / 2, box.y0 - gap - h, 'y'],
  ];
  for (const [x, y, ax] of sides) {
    const fits = ax === 'x' ? x >= margin && x + w <= W - margin : y >= margin && y + h <= H - margin;
    if (!fits) continue;
    const p = clampCard(x, y, w, h, W, H, margin);
    if (!overlaps(p, w, h, box) && !covers(p, w, h, avoid)) return p;
  }
  return clampCard(sides[0][0], sides[0][1], w, h, W, H, margin);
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

const overlaps = (p, w, h, b) => p.x < b.x1 && b.x0 < p.x + w && p.y < b.y1 && b.y0 < p.y + h;
const covers = (p, w, h, a) => {
  if (Array.isArray(a)) return a.some((x) => covers(p, w, h, x));
  if (!a) return false;
  const r = a.r || 0;
  return overlaps(p, w, h, { x0: a.x - r, y0: a.y - r, x1: a.x + r, y1: a.y + r });
};
