// The in-view card sits 16 px beside the selected object's on-screen box, never over it: right, else left, else
// below, else above, held 8 px inside the view in whole pixels.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  areaBox,
  boxOf,
  cardPos,
  clampCard,
  cornerPos,
  dockHeight,
  dockInset,
  dockTop,
} from '../../src/core/cardpos.js';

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
test('dockTop: no handles in view: the object decides; at the top when it is in the bottom half', () => {
  assert.equal(dockTop(600, box(100, 100, 200, 200), []), false);
  assert.equal(dockTop(600, box(100, 350, 200, 450), [null, null]), true);
  assert.equal(dockTop(600, null, [null, null]), false);
  assert.equal(dockTop(600, null), false);
});
test('dockTop: a handle in the bottom half and none in the top: at the top', () =>
  assert.equal(dockTop(600, box(100, 100, 200, 200), [{ x: 300, y: 450, r: 14 }, null]), true));

/* ---------- residuals: the dock takes the half with fewer handles; a card that can only cover a handle docks ---------- */

test('dockTop: the dot high and the arrow just above the middle, the lens low: at the bottom, clear of both handles', () =>
  /* the Gallery at about 450 × 656: docking at the top (where the lens is low) would cover the dot and the arrow */
  assert.equal(
    dockTop(656, box(208, 330, 232, 354), [
      { x: 240, y: 120, r: 14 },
      { x: 220, y: 310, r: 14 },
    ]),
    false,
  ));
test('dockTop: both handles in the bottom half, the object high: at the top', () =>
  assert.equal(
    dockTop(600, box(100, 100, 200, 200), [
      { x: 300, y: 420, r: 14 },
      { x: 150, y: 500, r: 14 },
    ]),
    true,
  ));
test('dockTop: as many handles in each half: the object breaks the tie', () => {
  const hs = [
    { x: 300, y: 100, r: 14 },
    { x: 300, y: 500, r: 14 },
  ];
  assert.equal(dockTop(600, box(100, 400, 200, 450), hs), true);
  assert.equal(dockTop(600, box(100, 100, 200, 150), hs), false);
});
/* a tight view: only the right of the box has room; the toolbar fills the left, so every other spot covers it */
const tight = { W: 520, H: 200, b: box(100, 50, 150, 150), hard: [box(0, 0, 160, 200)] };
test('cardPos: a clear spot says it covers nothing', () => {
  const p = cardPos(tight.b, w, h, tight.W, tight.H, { hard: tight.hard, avoid: { x: 380, y: 100 } });
  assert.deepEqual(p, { x: 166, y: 50, side: 'right' });
  assert.equal(p.covers, undefined);
});
test('cardPos: the only spot covers a handle: it says so, for the card to dock instead', () => {
  const p = cardPos(tight.b, w, h, tight.W, tight.H, { hard: tight.hard, avoid: { x: 300, y: 100, r: 14 } });
  assert.equal(p.covers, 'avoid');
  assert.equal(cardPos(box(450, 250, 550, 350), 900, 500, W, H, { avoid: { x: 500, y: 300 } }).covers, 'avoid');
});
test('cardPos: covering the object or the target only is not covering a handle', () => {
  assert.equal(
    cardPos(box(480, 280, 504, 304), 600, 500, W, H, { avoid: { x: 700, y: 300, r: 14 } }).covers,
    undefined,
  );
  assert.equal(cardPos(box(400, 200, 500, 300), w, h, W, H, { soft: [box(0, 0, W, H)] }).covers, undefined);
});
test('cardPos: every spot covers one of the view controls: it says so', () =>
  assert.equal(cardPos(box(400, 200, 500, 300), w, h, W, H, { hard: [box(0, 0, W, H)] }).covers, 'hard'));
test('cardPos: pad keeps that much more room around the handles, so a docked card waits for a clear margin', () => {
  /* the right-hand spot ends at x 366, 14 px short of the dot: clear with no pad, not with a 24 px pad */
  const o = { hard: tight.hard, avoid: { x: 380, y: 100 } };
  assert.equal(cardPos(tight.b, w, h, tight.W, tight.H, o).covers, undefined);
  assert.equal(cardPos(tight.b, w, h, tight.W, tight.H, { ...o, pad: 24 }).covers, 'avoid');
  /* far enough off, the pad changes nothing */
  const far = { hard: tight.hard, avoid: { x: 420, y: 100 } };
  assert.deepEqual(
    cardPos(tight.b, w, h, tight.W, tight.H, { ...far, pad: 24 }),
    cardPos(tight.b, w, h, tight.W, tight.H, far),
  );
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
test('dockHeight: the docked card takes its half, less the inset', () => {
  assert.equal(dockHeight(656, false, 103, []), 225);
  assert.equal(dockHeight(656, true, 120, [null]), 208);
});
test('dockHeight: it stops short of a handle just over the middle, in the other half', () => {
  /* the Gallery at 640 × 656: docked at the bottom above the legend, the arrow centred at y 324 reaches 338 */
  assert.equal(
    dockHeight(656, false, 103, [
      { x: 145, y: 324, r: 14 },
      { x: 371, y: 172, r: 14 },
    ]),
    207,
  );
  /* docked at the top below the toolbar, a handle at y 340 (top edge 326) */
  assert.equal(dockHeight(656, true, 111, [{ x: 100, y: 340, r: 14 }]), 207);
  /* a handle in its own half too close to its edge to clear at its least height is given up */
  assert.equal(dockHeight(656, false, 103, [{ x: 145, y: 500, r: 14 }], { min: 120 }), 225);
});
test('dockHeight: a handle it could clear only by going under its least height is given up: it takes its half', () =>
  assert.equal(dockHeight(300, false, 0, [{ x: 1, y: 149, r: 30 }], { min: 120 }), 150));
test('dockHeight: it stops short of a handle in its own half when it can stay at least min tall', () =>
  /* docked at the bottom above the legend, a handle at y 380 (bottom edge 394): 656 - 103 - 394 - 8 */
  assert.equal(dockHeight(656, false, 103, [{ x: 145, y: 380, r: 14 }], { min: 120 }), 151));
test('dockTop: the dot high and the arrow just below the middle, the lens low: at the bottom, short of the arrow', () =>
  /* the Gallery at 640 × 656 while orbiting: one handle in each half and the lens low, so the tie-break said top, where
     the card (at least 120 tall below the toolbar) covers the dot; at the bottom it stops short of the arrow */
  assert.equal(
    dockTop(
      656,
      box(300, 360, 324, 384),
      [
        { x: 334, y: 164, r: 14 },
        { x: 330, y: 340, r: 14 },
      ],
      { inset: [111, 103], min: 120 },
    ),
    false,
  ));
test('dockTop: each side covers a handle: back to the half with fewer handles, then the object', () => {
  const hs = [
    { x: 100, y: 150, r: 14 },
    { x: 100, y: 500, r: 14 },
  ];
  assert.equal(dockTop(656, box(100, 400, 124, 424), hs, { inset: [111, 103], min: 120 }), true);
  assert.equal(dockTop(656, box(100, 200, 124, 224), hs, { inset: [111, 103], min: 120 }), false);
});
