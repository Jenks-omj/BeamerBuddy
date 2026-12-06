// The in-view card sits 16 px beside the selected object's on-screen box, never over it: right, else left, else
// below, else above, held 8 px inside the view in whole pixels.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { boxOf, cardPos, clampCard } from '../../src/core/cardpos.js';

const W = 1000,
  H = 600,
  w = 200,
  h = 100;
const box = (x0, y0, x1, y1) => ({ x0, y0, x1, y1 });
const overlaps = (p, b) => p.x < b.x1 && b.x0 < p.x + w && p.y < b.y1 && b.y0 < p.y + h;

test('right of the box, vertically centred on it', () =>
  assert.deepEqual(cardPos(box(100, 200, 300, 400), w, h, W, H), { x: 316, y: 250 }));
test('flips to the left of the box when the right overflows', () =>
  assert.deepEqual(cardPos(box(600, 200, 800, 400), w, h, W, H), { x: 384, y: 250 }));
test('below the box when both sides overflow', () =>
  assert.deepEqual(cardPos(box(150, 100, 850, 300), w, h, W, H), { x: 400, y: 316 }));
test('above the box when both sides and below overflow', () =>
  assert.deepEqual(cardPos(box(150, 300, 850, 520), w, h, W, H), { x: 400, y: 184 }));
test('a side that fits is clamped along the other axis, still clear of the box', () =>
  assert.deepEqual(cardPos(box(100, 0, 300, 40), w, h, W, H), { x: 316, y: 8 }));
test('nothing fits: the right-hand spot, held inside the view', () =>
  assert.deepEqual(cardPos(box(50, 50, 950, 550), w, h, W, H), { x: 792, y: 250 }));
test('whole pixels', () => assert.deepEqual(cardPos(box(100.4, 200, 300.4, 401), w, h, W, H), { x: 316, y: 251 }));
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
        if (anyFits) assert.ok(!overlaps(cardPos(b, w, h, W, H), b), JSON.stringify(b));
      }
});
test('a point to avoid on the right: the card flips to the left', () =>
  assert.deepEqual(cardPos(box(400, 200, 500, 300), w, h, W, H, { avoid: { x: 600, y: 250 } }), { x: 184, y: 200 }));
test('a point to avoid on the right and no room on the left: the card goes below', () =>
  assert.deepEqual(cardPos(box(100, 200, 200, 300), w, h, W, H, { avoid: { x: 300, y: 250 } }), { x: 50, y: 316 }));
test('an avoid radius counts: a point just past the card edge with a radius that reaches it', () => {
  /* the right-hand card spans x 516 to 716; a point at 720 is clear, but not with a radius of 14 */
  assert.deepEqual(cardPos(box(400, 200, 500, 300), w, h, W, H, { avoid: { x: 720, y: 250 } }), { x: 516, y: 200 });
  assert.deepEqual(cardPos(box(400, 200, 500, 300), w, h, W, H, { avoid: { x: 720, y: 250, r: 14 } }), {
    x: 184,
    y: 200,
  });
});
test('a point to avoid away from the card changes nothing; null is no point', () => {
  const b = box(100, 200, 300, 400);
  assert.deepEqual(cardPos(b, w, h, W, H, { avoid: { x: 50, y: 50 } }), cardPos(b, w, h, W, H));
  assert.deepEqual(cardPos(b, w, h, W, H, { avoid: null }), cardPos(b, w, h, W, H));
});
test('the avoid point is covered wherever the card could go: the right-hand spot, held inside the view', () =>
  assert.deepEqual(cardPos(box(450, 250, 550, 350), 900, 500, W, H, { avoid: { x: 500, y: 300 } }), {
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
  assert.deepEqual(cardPos(b, w, h, W, H, { avoid: [null, { x: 600, y: 250 }] }), { x: 184, y: 200 });
  assert.deepEqual(cardPos(b, w, h, W, H, { avoid: [null, null] }), cardPos(b, w, h, W, H));
});
