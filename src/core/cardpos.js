// Where the in-view card sits: beside a point on screen (the selected object's anchor), on its right unless that
// would run off the view, then flipped to its left, and always held inside the view. Plain pixels, top-left origin.

/* ax, ay: the anchor point; w, h: the card's size; W, H: the view's size. Returns whole-pixel { x, y } for the card's
   top-left corner */
export function cardPos(ax, ay, w, h, W, H, { gap = 16, margin = 8 } = {}) {
  let x = ax + gap;
  if (x + w > W - margin) x = ax - gap - w;
  return clampCard(x, ay - h / 2, w, h, W, H, margin);
}

/* hold a card's top-left corner inside the view with a margin; a card bigger than the view keeps its top-left edge in */
export function clampCard(x, y, w, h, W, H, margin = 8) {
  const cl = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  return {
    x: Math.round(cl(x, margin, Math.max(margin, W - margin - w))),
    y: Math.round(cl(y, margin, Math.max(margin, H - margin - h))),
  };
}
