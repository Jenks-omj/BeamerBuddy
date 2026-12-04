// A projector locked to a screen keeps filling it: zoom first, then lens shift, then the free tilt/pan, and a move to
// the nearest spot only when nothing else works. These pin the numbers on a plain flat screen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { v3 as v } from '../../src/core/vec3.js';
import { basisOf, aimOf, fitInPlace, follow, placeFor, toChip } from '../../src/core/follow.js';

const SS = { base: 0, v: [-50, 50], hr: [-20, 20], h: 20, env: 'rect', circ: null, fixed: false };

/* a 4 m × 2.25 m screen centred at (5 + dx, 2, dz) facing +z, a 16:10 chip, throw 1.2–2.0:1, ±50% V / ±20% H shift */
function inp(o = {}) {
  const W = 4,
    H = 2.25,
    cx = 5 + (o.dx || 0),
    cy = 2,
    cz = o.dz || 0;
  const pts = [];
  let n = v(0, 0, 1);
  for (const u of [0, 0.5, 1])
    for (const w of [0, 0.5, 1]) {
      if (o.faceUp) pts.push(v(cx + (u - 0.5) * W, 0, cz - (w - 0.5) * H));
      else {
        const bow =
          o.curved && (u === 0.5) !== (w === 0.5) ? -0.3 : o.concave && u === 0.5 ? -o.concave : 0;
        pts.push(v(cx + (u - 0.5) * W, cy + (w - 0.5) * H, cz + bow));
      }
    }
  if (o.faceUp) n = v(0, 1, 0);
  const ss = o.ss !== undefined ? o.ss : o.ssH != null ? { ...SS, hr: [-o.ssH, o.ssH], h: o.ssH } : SS;
  const pose = { L: v(5, 2, 6), yaw: 0, pitch: 0, roll: 0, zoom: 0.5, shiftH: 0, shiftV: 0, ...(o.pose || {}) };
  return {
    ...pose,
    range: o.range || [1.2, 2.0],
    asp: 1.6,
    kw: 1,
    kh: 1 / 1.6,
    ss,
    pts,
    c: o.faceUp ? v(cx, 0, cz) : v(cx, cy, cz - (o.concave || 0)),
    sw: W,
    sh: H,
    n,
    lock: { tilt: 'free', tiltDeg: 0, pan: 'free', panDeg: 0, maxOff: 15, ...(o.lock || {}) },
    floorAt: () => 0,
    ceilAt: () => 20,
    bounds: o.bounds || { x0: -50, x1: 50, z0: -50, z1: 50 },
  };
}
const P0 = { L: v(5, 2, 6), yaw: 0, pitch: 0, roll: 0 };

test('basisOf matches three.js YXZ at the cardinal angles', () => {
  const B = basisOf(0, 0, 0);
  assert.deepEqual(
    [B.f.x, B.f.y, B.f.z].map((x) => Math.round(x) + 0),
    [0, 0, -1],
  );
  const Y = basisOf(90, 0, 0);
  assert.ok(Math.abs(Y.f.x + 1) < 1e-9); // yaw +90 faces −x
  const P = basisOf(0, 30, 0);
  assert.ok(Math.abs(P.f.y - Math.sin((30 * Math.PI) / 180)) < 1e-9); // pitch up is positive
});

test('aimOf inverts basisOf forward', () => {
  const B = basisOf(-35, 12, 0),
    a = aimOf(B.f);
  assert.ok(Math.abs(a.yaw + 35) < 1e-9 && Math.abs(a.pitch - 12) < 1e-9);
});

test('square-on projector at 6 m fills by zoom alone, tightest fill', () => {
  const r = fitInPlace(inp(), P0);
  assert.equal(r.ok, true);
  assert.ok(Math.abs(r.tr - 1.5) < 1e-6); // 6 m / 4 m wide
  assert.equal(r.shiftH, 0);
});

test('screen 0.5 m to the side is absorbed by horizontal shift', () => {
  const r = fitInPlace(inp({ dx: 0.5 }), P0);
  assert.equal(r.ok, true);
  assert.ok(r.shiftH > 0 && r.shiftH <= 20);
});

test('too far for the lens fails with reason throw', () => {
  assert.equal(fitInPlace(inp(), { ...P0, L: v(5, 2, 2) }).reason, 'throw');
});

test('fixed lens and fixed shift do not divide by zero', () => {
  const r = fitInPlace(
    inp({ range: [1.5, 1.5], ss: { base: 0, v: [0, 0], hr: [0, 0], h: 0, fixed: true, env: 'rect' } }),
    P0,
  );
  assert.equal(r.ok, true);
});

test('screen behind the lens fails with reason behind', () => {
  assert.equal(fitInPlace(inp(), { ...P0, yaw: 180 }).reason, 'behind');
});

/* every sample point inside the content rectangle at the result's pose, zoom and shift */
function allCovered(input, r) {
  const B = basisOf(r.yaw, r.pitch, input.roll),
    L = r.L || input.L,
    [a, b] = input.range,
    tr = a + (b - a) * r.zoom;
  return input.pts.every((P) => {
    const q = toChip(P, L, B);
    return (
      q.front &&
      Math.abs(q.x * tr - r.shiftH / 100) <= input.kw / 2 + 1e-6 &&
      Math.abs(q.y * tr - r.shiftV / (100 * input.asp)) <= input.kh / 2 + 1e-6
    );
  });
}

test('small screen nudge: projector stays put, zoom/shift only', () => {
  const r = follow(inp({ dx: 0.3 }));
  assert.equal(r.kind, 'adjust');
  assert.ok(r.step === 'zoom' || r.step === 'shift');
});

test('shift exhausted, pan free: re-aims within 15°', () => {
  const I = inp({ dx: 1.2, ssH: 5 }); // ~11° pan, beyond ±5% shift
  const r = follow(I);
  assert.equal(r.kind, 'adjust');
  assert.equal(r.step, 'aim');
  assert.ok(r.off <= 15 + 1e-9);
  assert.ok(allCovered(I, r));
});

test('pan locked: yaw never changes', () => {
  const r = follow(inp({ dx: 1.2, ssH: 5, lock: { pan: 'hold', panDeg: 0 } }), { allowMove: false });
  assert.ok(r.kind === 'none' || r.yaw === 0);
});

test('tilt at a set angle uses that pitch', () => {
  const r = follow(inp({ lock: { tilt: 'deg', tiltDeg: -5 }, pose: { L: v(5, 3, 6), pitch: -5 } }), {
    allowMove: false,
  });
  assert.equal(r.kind, 'adjust');
  assert.ok(Math.abs(r.pitch + 5) < 1e-9);
});

test('needing more than maxOff in place is refused when moves are off', () => {
  const r = follow(inp({ dx: 6, ssH: 0, lock: { maxOff: 15 } }), { allowMove: false });
  assert.equal(r.kind, 'none');
  assert.equal(r.reason, 'angle');
});

test('ignoreMaxOff lets Lock here accept a steep existing aim', () => {
  const r = follow(inp({ pose: { L: v(5, 6, 5), pitch: -38 } }), { allowMove: false, ignoreMaxOff: true });
  assert.equal(r.kind, 'adjust');
});

test('curved screen: edge midpoints are covered too', () => {
  const I = inp({ curved: true });
  const r = follow(I, { allowMove: false });
  assert.equal(r.kind, 'adjust');
  assert.ok(allCovered(I, r));
});

test('screen pushed beyond the lens range: moves, nearest and with headroom', () => {
  const I = inp({ dz: -6 }); // screen now 12 m away; the lens tops out at 2.0 × 4 m = 8 m
  const r = follow(I);
  assert.equal(r.kind, 'move');
  assert.ok(r.zoom >= 0.1 - 1e-9 && r.zoom <= 0.9 + 1e-9);
  assert.ok(r.moved < 5); // needs ~4.3 m forward at zoom 0.9 (tr 1.92 → 7.68 m from a 12 m screen)
  assert.ok(allCovered(I, r));
});

test('moves never leave the venue or go below the floor', () => {
  const r = follow(inp({ dz: -6, bounds: { x0: 0, x1: 10, z0: 0, z1: 9 } }));
  assert.ok(r.kind !== 'move' || (r.L.z <= 9 && r.L.z >= 0 && r.L.y >= 0));
});

test('no spot works: none with a reason, projector untouched', () => {
  const r = follow(inp({ dz: -40, bounds: { x0: 0, x1: 10, z0: 0, z1: 9 } }));
  assert.equal(r.kind, 'none');
  assert.ok(['throw', 'shift', 'angle', 'space', 'behind'].includes(r.reason));
});

test('moves are off for Lock here', () => {
  assert.equal(follow(inp({ dz: -6 }), { allowMove: false }).kind, 'none');
});

test('placeFor: level, square, middle zoom, at the fill distance for tr 1.6', () => {
  const P = placeFor(inp());
  assert.equal(P.pitch, 0);
  assert.equal(P.yaw, 0);
  assert.ok(Math.abs(P.zoom - 0.5) < 1e-9);
  assert.ok(Math.abs(P.L.z - 6.4) < 1e-6); // 1.6 × 4 m
  assert.ok(Math.abs(P.L.x - 5) < 1e-6 && Math.abs(P.L.y - 2) < 1e-6);
});

test('placeFor on a floor screen falls back to aiming', () => {
  assert.equal(placeFor(inp({ faceUp: true })).faceUp, true);
});

test('reasonText says why a locked projector no longer fills its screen', async () => {
  const { reasonText } = await import('../../src/core/follow.js');
  assert.equal(reasonText('throw', 15), "the lens can't zoom far enough");
  assert.equal(reasonText('shift', 15), 'lens shift is out of range');
  assert.equal(reasonText('angle', 12), 'it would have to point more than 12° off-square');
  assert.equal(reasonText('space', 15), "there's no spot in the venue that works");
  assert.equal(reasonText('behind', 15), 'the screen is behind it');
  assert.equal(reasonText('nope', 15), 'unknown reason');
});

test('placeFor stays inside the venue: nearest working spot when the ideal one is past a wall', () => {
  const I = inp({ bounds: { x0: 0, x1: 10, z0: -1, z1: 6 } }); // ideal is 6.4 m out; the back wall is at 6 m
  const P = placeFor(I);
  assert.ok(P.L.z <= 6 + 1e-9);
  assert.equal(P.inside, false);
  assert.ok(allCovered(I, P));
});

test('placeFor fills a concave screen: its nearer edges are covered too', () => {
  const I = inp({ concave: 0.8 }); // the middle column sits 0.8 m deeper than the side edges
  const P = placeFor(I);
  assert.ok(allCovered(I, P));
});

test('no spot in the venue works: the reason is space, not the lens', () => {
  const r = follow(inp({ dz: -40, bounds: { x0: 0, x1: 10, z0: 0, z1: 9 } }));
  assert.equal(r.kind, 'none');
  assert.equal(r.reason, 'space');
});

test('moves never land where clear() says no', () => {
  const I = { ...inp({ dz: -6 }), clear: (L) => L.x <= 5 };
  const r = follow(I);
  assert.ok(r.kind !== 'move' || r.L.x <= 5 + 1e-9);
  assert.ok(r.kind === 'none' || allCovered(I, r));
});

test('placeFor respects clear()', () => {
  const P = placeFor({ ...inp(), clear: (L) => L.z <= 6 });
  assert.ok(P.L.z <= 6 + 1e-9);
});
