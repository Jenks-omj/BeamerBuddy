// A projector locked to a screen keeps filling it: zoom first, then lens shift, then the free tilt/pan, and a move to
// the nearest spot only when nothing else works. These pin the numbers on a plain flat screen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { v3 as v } from '../../src/core/vec3.js';
import { basisOf, aimOf, fitInPlace } from '../../src/core/follow.js';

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
        const bow = o.curved && (u === 0.5) !== (w === 0.5) ? -0.3 : 0;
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
    c: o.faceUp ? v(cx, 0, cz) : v(cx, cy, cz),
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
