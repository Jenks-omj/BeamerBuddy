// Dragging stops at walls and slides along them; a spot whose rays mostly hit the backs of faces is inside a solid.
// These pin the maths on a fake wall at x = 5 and a plain box room.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { boxHit, insideFromProbes, sweep } from '../../src/core/collide.js';

const P = (x, z) => ({ x, y: 1, z });
const r9 = (x) => Math.round(x * 1e9) / 1e9 + 0;
const pick = (r) => ({ x: r9(r.x), z: r9(r.z), blocked: r.blocked });
const wall = (a, b) => (a.x < 5 && b.x >= 5 ? (5 - a.x) / (b.x - a.x) : null);
const BOX = { x0: 0, x1: 10, y0: 0, y1: 3, z0: 0, z1: 10 };
const B = { hit: true, back: true },
  F = { hit: true, back: false },
  N = { hit: false, back: false };

test('free move goes all the way', () =>
  assert.deepEqual(pick(sweep(P(0, 0), P(2, 1), wall)), { x: 2, z: 1, blocked: false }));

test('stops at the wall', () => {
  const r = sweep(P(0, 0), P(10, 0), wall);
  assert.ok(r.blocked && r.x < 5 && r.x > 4.98);
});

test('slides along the wall', () => {
  const r = sweep(P(0, 0), P(10, 3), wall);
  assert.ok(r.x < 5 && Math.abs(r.z - 3) < 1e-9);
});

test('any sample point stops it', () =>
  assert.ok(
    sweep(P(0, 0), P(10, 0), wall, [
      { x: 0, y: 0, z: 0 },
      { x: 2, y: 0, z: 0 },
    ]).x < 3,
  ));

test('boxHit keeps clearance', () => {
  const h = boxHit(BOX, 0.3);
  assert.ok(Math.abs(h(P(5, 5), P(20, 5)) - 4.7 / 15) < 1e-9);
});

test('boxHit lets a start outside move', () => assert.equal(boxHit(BOX, 0.3)(P(12, 5), P(14, 5)), null));

test('boxHit: a move that stays inside is free', () => assert.equal(boxHit(BOX, 0.3)(P(2, 2), P(8, 8)), null));

test('inside a solid: most probes hit back faces', () => {
  assert.equal(insideFromProbes([B, B, B, F]), true);
  assert.equal(insideFromProbes([F, F, B, N]), false);
  assert.equal(insideFromProbes([B, B, N, N]), false);
});

test('boxHit: a start within 1 mm past a flush face still collides', () => {
  const h = boxHit(BOX, 0);
  assert.equal(h(P(-0.0004, 5), P(-2, 5)), 0);
});

test('boxHit: no movement on an axis never makes an exit there (no Infinity or NaN)', () => {
  const h = boxHit(BOX, 0.02);
  assert.equal(h({ x: 0.02 - 1e-16, y: 1, z: 5 }, { x: 0.02 - 1e-16, y: 1, z: 6 }), null);
  assert.equal(h({ x: 9.9804, y: 1, z: 5 }, { x: 9.9804, y: 1, z: 6 }), null);
});

test('sliding along a non-millimetre wall keeps moving and stays finite', () => {
  const h = boxHit({ x0: 0, x1: 16.2236, y0: -1e9, y1: 1e9, z0: 0, z1: 20 }, 0.3);
  let p = { x: 15.924, y: 1, z: 10 };
  for (let i = 0; i < 20; i++) {
    const r = sweep(p, { x: p.x + 0.5, y: 1, z: p.z + 0.1 }, h);
    assert.ok(Number.isFinite(r.x) && Number.isFinite(r.z));
    p = { x: +r.x.toFixed(3), y: 1, z: +r.z.toFixed(3) };
  }
  assert.ok(p.z > 11.9);
});

test('inside needs nearby back faces on both sides: a model with flipped faces is not "inside" everywhere', () => {
  const far = (t) => ({ hit: true, back: true, t });
  assert.equal(insideFromProbes([far(4), far(5), far(3), far(9)]), false);
  assert.equal(insideFromProbes([far(0.2), far(0.3), far(6), far(7)]), true);
});
