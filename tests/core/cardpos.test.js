// The in-view card sits 16 px beside the selected object's on-screen box, never over it: right, else left, else
// below, else above, held 8 px inside the view in whole pixels.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { areaBox, boxOf, cardPos, clampCard, cornerPos, dockInset, dockTop } from '../../src/core/cardpos.js';

const W = 1000,
  H = 600,
  w = 200,
  h = 100;
const box = (x0, y0, x1, y1) => ({ x0, y0, x1, y1 });
/* the old tests check the spot only; the side it reports is tested below */
const pos = (...a) => {
  const { x, y } = cardPos(...a);
  return { x, y };
};
const overlaps = (p, b) => p.x < b.x1 && b.x0 < p.x + w && p.y < b.y1 && b.y0 < p.y + h;

test('right of the box, vertically centred on it', () =>
  assert.deepEqual(pos(box(100, 200, 300, 400), w, h, W, H), { x: 316, y: 250 }));
test('flips to the left of the box when the right overflows', () =>
  assert.deepEqual(pos(box(600, 200, 800, 400), w, h, W, H), { x: 384, y: 250 }));
test('below the box when both sides overflow', () =>
  assert.deepEqual(pos(box(150, 100, 850, 300), w, h, W, H), { x: 400, y: 316 }));
test('above the box when both sides and below overflow', () =>
  assert.deepEqual(pos(box(150, 300, 850, 520), w, h, W, H), { x: 400, y: 184 }));
test('a side that fits is clamped along the other axis, still clear of the box', () =>
  assert.deepEqual(pos(box(100, 0, 300, 40), w, h, W, H), { x: 316, y: 8 }));
test('nothing fits: the right-hand spot, held inside the view', () =>
  assert.deepEqual(pos(box(50, 50, 950, 550), w, h, W, H), { x: 792, y: 250 }));
test('whole pixels', () => assert.deepEqual(pos(box(100.4, 200, 300.4, 401), w, h, W, H), { x: 316, y: 251 }));
test('never overlaps the box when any side fits', () => {
  for (let x0 = -100; x0 < W; x0 += 37)
    for (let y0 = -100; y0 < H; y0 += 29)
      for (const [bw, bh] of [
        [24, 24],
        [300, 150],
        [650, 80],
        [120, 420],
      ]) {
        const b = box(x0, y0, x0 + bw, y0 + bh);
        const anyFits = b.x1 + 16 + w <= W - 8 || b.x0 - 16 - w >= 8 || b.y1 + 16 + h <= H - 8 || b.y0 - 16 - h >= 8;
        if (anyFits) assert.ok(!overlaps(pos(b, w, h, W, H), b), JSON.stringify(b));
      }
});
test('a point to avoid on the right: the card flips to the left', () =>
  assert.deepEqual(pos(box(400, 200, 500, 300), w, h, W, H, { avoid: { x: 600, y: 250 } }), { x: 184, y: 200 }));
test('a point to avoid on the right and no room on the left: the card goes below', () =>
  assert.deepEqual(pos(box(100, 200, 200, 300), w, h, W, H, { avoid: { x: 300, y: 250 } }), { x: 50, y: 316 }));
test('an avoid radius counts: a point just past the card edge with a radius that reaches it', () => {
  /* the right-hand card spans x 516 to 716; a point at 720 is clear, but not with a radius of 14 */
  assert.deepEqual(pos(box(400, 200, 500, 300), w, h, W, H, { avoid: { x: 720, y: 250 } }), { x: 516, y: 200 });
  assert.deepEqual(pos(box(400, 200, 500, 300), w, h, W, H, { avoid: { x: 720, y: 250, r: 14 } }), {
    x: 184,
    y: 200,
  });
});
test('a point to avoid away from the card changes nothing; null is no point', () => {
  const b = box(100, 200, 300, 400);
  assert.deepEqual(pos(b, w, h, W, H, { avoid: { x: 50, y: 50 } }), pos(b, w, h, W, H));
  assert.deepEqual(pos(b, w, h, W, H, { avoid: null }), pos(b, w, h, W, H));
});
test('the avoid point is covered wherever the card could go: the right-hand spot, held inside the view', () =>
  assert.deepEqual(pos(box(450, 250, 550, 350), 900, 500, W, H, { avoid: { x: 500, y: 300 } }), {
    x: 92,
    y: 50,
  }));
test('a card bigger than the view keeps its top-left inside', () =>
  assert.deepEqual(clampCard(-50, -50, 400, 400, 300, 300), { x: 8, y: 8 }));
test('boxOf spans the points', () =>
  assert.deepEqual(
    boxOf([
      { x: 5, y: 9 },
      { x: -2, y: 4 },
      { x: 3, y: 12 },
    ]),
    box(-2, 4, 5, 12),
  ));
test('a list of points to avoid: any one on the right flips the card; nulls are skipped', () => {
  const b = box(400, 200, 500, 300);
  assert.deepEqual(pos(b, w, h, W, H, { avoid: [null, { x: 600, y: 250 }] }), { x: 184, y: 200 });
  assert.deepEqual(pos(b, w, h, W, H, { avoid: [null, null] }), pos(b, w, h, W, H));
});

/* ---------- final review fixes: areas as boxes, sliding, hard and soft areas, fallback scoring, prefer, hold, dock,
   Lens view corner ---------- */

test('the side is reported with the spot', () => {
  assert.equal(cardPos(box(100, 200, 300, 400), w, h, W, H).side, 'right');
  assert.equal(cardPos(box(600, 200, 800, 400), w, h, W, H).side, 'left');
});
test('an area to avoid can be a box', () =>
  assert.deepEqual(pos(box(400, 200, 500, 300), w, h, W, H, { avoid: { x0: 700, y0: 240, x1: 760, y1: 260 } }), {
    x: 184,
    y: 200,
  }));
test('areaBox: a point with a radius becomes the box around it; a box stays as it is', () => {
  assert.deepEqual(areaBox({ x: 10, y: 20, r: 5 }), box(5, 15, 15, 25));
  assert.deepEqual(areaBox({ x: 10, y: 20 }), box(10, 20, 10, 20));
  assert.deepEqual(areaBox(box(1, 2, 3, 4)), box(1, 2, 3, 4));
});
test('no side is clear where it is centred: the card slides along a side column to clear the points', () => {
  /* the right is blocked at its centre, below and above by points, the left has no room: it slides down the right */
  const avoid = [
    { x: 300, y: 250 },
    { x: 150, y: 360 },
    { x: 150, y: 140 },
  ];
  assert.deepEqual(cardPos(box(100, 200, 200, 300), w, h, W, H, { avoid }), { x: 216, y: 252, side: 'right' });
});
test('a hard area (the view toolbar) beside the object: the card takes another side', () =>
  assert.deepEqual(pos(box(400, 10, 450, 40), w, h, W, H, { hard: [box(500, 0, 1000, 80)] }), { x: 184, y: 8 }));
test('a hard area the only fitting side runs into: the card slides clear of it', () =>
  /* right fits along x but its clamped spot meets the toolbar; left has no room, below and above are blocked */
  assert.deepEqual(
    cardPos(box(100, 10, 150, 40), w, h, W, H, {
      hard: [box(150, 0, 1000, 60)],
      avoid: [{ x: 125, y: 100 }],
    }),
    { x: 166, y: 68, side: 'right' },
  ));
test('a soft area (the target screen) is kept clear when a side allows it', () =>
  assert.deepEqual(pos(box(400, 200, 500, 300), w, h, W, H, { soft: [box(520, 150, 700, 350)] }), { x: 184, y: 200 }));
test('a soft area covering everything is let go: the card sits where it would without it', () =>
  assert.deepEqual(
    cardPos(box(400, 200, 500, 300), w, h, W, H, { soft: [box(0, 0, W, H)] }),
    cardPos(box(400, 200, 500, 300), w, h, W, H),
  ));
test('nothing is clear: the card covers the lens box rather than the aim dot', () => {
  /* a 600 × 500 card can't fit beside a 24 px lens box in a 1000 × 600 view; the right-hand spot would cover the dot */
  const p = cardPos(box(480, 280, 504, 304), 600, 500, W, H, { avoid: { x: 700, y: 300, r: 14 } });
  assert.deepEqual(p, { x: 8, y: 42, side: 'left' });
});
test('nothing is clear: covering the dot is better than covering a hard area', () => {
  /* the left spot would cover the toolbar on the left; the right covers the dot only */
  const p = cardPos(box(480, 280, 504, 304), 600, 500, W, H, {
    avoid: { x: 700, y: 300, r: 14 },
    hard: [box(0, 0, 300, 600)],
  });
  assert.equal(p.side, 'right');
});
test('prefer keeps the current side while it is still clear', () => {
  const b = box(400, 200, 500, 300);
  assert.deepEqual(cardPos(b, w, h, W, H, { prefer: 'left' }), { x: 184, y: 200, side: 'left' });
  assert.deepEqual(cardPos(b, w, h, W, H, { prefer: 'below' }), { x: 350, y: 316, side: 'below' });
  /* not clear any more: back to the usual order */
  assert.deepEqual(cardPos(b, w, h, W, H, { prefer: 'left', avoid: { x: 300, y: 250 } }).side, 'right');
});
test('hold keeps a spot that is still clear, whatever the usual order says', () => {
  const b = box(400, 200, 500, 300);
  const hold = { x: 600, y: 400, side: 'right' };
  assert.deepEqual(cardPos(b, w, h, W, H, { hold }), hold);
  /* the dot moves under it: placed afresh */
  assert.deepEqual(cardPos(b, w, h, W, H, { hold, avoid: { x: 650, y: 450, r: 14 } }), {
    x: 516,
    y: 200,
    side: 'right',
  });
  /* a held spot that has left the view is placed afresh too */
  assert.equal(cardPos(b, w, h, 700, H, { hold }).x, 184);
});
test('dockTop: dock at the top when the object or a handle is in the bottom half', () => {
  assert.equal(dockTop(600, [box(100, 100, 200, 200)]), false);
  assert.equal(dockTop(600, [box(100, 100, 200, 200), { x: 300, y: 450, r: 14 }]), true);
  assert.equal(dockTop(600, [box(100, 350, 200, 450)]), true);
  assert.equal(dockTop(600, [null, null]), false);
});
test('dockInset: the docked card stays clear of the toolbar at the top and the legend at the bottom', () => {
  const chrome = [box(10, 10, 300, 40), box(200, 10, 440, 90), box(10, 540, 290, 590)];
  assert.equal(dockInset(600, chrome, true), 98);
  assert.equal(dockInset(600, chrome, false), 68);
  assert.equal(dockInset(600, [], true), 0);
});
test('cornerPos: Lens view puts the card in the top-right corner, below the toolbar', () => {
  assert.deepEqual(cornerPos(w, h, W, H), { x: 792, y: 8 });
  assert.deepEqual(cornerPos(w, h, W, H, { hard: [box(500, 10, 990, 70)] }), { x: 792, y: 78 });
  /* a toolbar elsewhere changes nothing */
  assert.deepEqual(cornerPos(w, h, W, H, { hard: [box(10, 10, 300, 40)] }), { x: 792, y: 8 });
});
