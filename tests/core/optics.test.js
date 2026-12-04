// Throw, zoom, image size, shift and lumens for one projector: the numbers that say whether a lens works from
// where the projector can go, and how bright it is before it reaches a surface.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { projectorOptics } from '../../src/core/optics.js';

const near = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) <= eps * Math.max(1, Math.abs(b)), `${a} ≈ ${b}`);
const model = { lm: 10000, rw: 1920, rh: 1200 };
const basis = { r: { x: 1, y: 0, z: 0 }, u: { x: 0, y: 1, z: 0 }, f: { x: 0, y: 0, z: -1 } };
const L = { x: 0, y: 2, z: 8 };
const proj = (over = {}) => ({ id: 'p1', zoom: 1 / 3, out: 100, shiftV: 0, shiftH: 0, content: 'native', ...over });
const ctx = (over = {}) => ({
  model,
  lens: { id: 'z' },
  range: [1.5, 3.0],
  contentAspect: null,
  L,
  basis,
  derate: 85,
  uniformity: 90,
  ...over,
});

test('zoom one third of the way through 1.5–3.0:1 is 2.0:1; image is 0.5 × 0.3125 per metre of throw', () => {
  const q = projectorOptics(proj(), 0, ctx());
  near(q.tr, 2.0);
  near(q.W1, 0.5);
  near(q.H1, 0.3125);
  near(q.asp, 1.6);
  assert.equal(q.a, 1.5);
  assert.equal(q.b, 3.0);
  assert.equal(q.k, 0);
});

test('lumens after the 85% derate, spread over the image area at 1 m', () => {
  const q = projectorOptics(proj(), 0, ctx());
  near(q.lm, 8500);
  near(q.sigma, 8500 / 0.15625);
  near(q.sigma, 54400);
});

test('16:9 content on a 16:10 chip is letterboxed and uses 90% of the light', () => {
  const q = projectorOptics(proj({ content: '16:9' }), 0, ctx({ contentAspect: 16 / 9 }));
  near(q.Wc, 0.5);
  near(q.Hc, 0.28125);
  near(q.lmContent, 8500 * 0.9);
});

test('4:3 content is pillarboxed', () => {
  const q = projectorOptics(proj({ content: '4:3' }), 0, ctx({ contentAspect: 4 / 3 }));
  near(q.Hc, 0.3125);
  near(q.Wc, (0.3125 * 4) / 3);
});

test('lens shift moves the picture centre off the lens axis, in image fractions', () => {
  const q = projectorOptics(proj({ shiftV: 50, shiftH: -10 }), 0, ctx());
  near(q.cy, 0.15625);
  near(q.cx, -0.05);
});

test('a lens with its own light loss, and zoom past the ends of its range', () => {
  near(projectorOptics(proj(), 0, ctx({ lens: { lm: 0.9 } })).lm, 8500 * 0.9);
  near(projectorOptics(proj({ zoom: 2 }), 0, ctx()).tr, 3.0);
  near(projectorOptics(proj({ zoom: -1 }), 0, ctx()).tr, 1.5);
  near(projectorOptics(proj({ out: 50 }), 0, ctx()).lm, 4250);
});

test('uniformity sets the edge falloff and its normalising factor', () => {
  const q = projectorOptics(proj(), 0, ctx());
  near(q.un, 0.9);
  near(q.vn, 1 / (1 - 0.1 / 3));
});

test('carries the plan projector, body, lens, position and basis through, and whether it is on', () => {
  const p = proj(),
    c = ctx(),
    q = projectorOptics(p, 2, c);
  assert.equal(q.p, p);
  assert.equal(q.m, model);
  assert.equal(q.lens, c.lens);
  assert.equal(q.L, L);
  assert.equal(q.r, basis.r);
  assert.equal(q.u, basis.u);
  assert.equal(q.f, basis.f);
  assert.equal(q.on, true);
  assert.equal(projectorOptics(proj({ on: false }), 0, ctx()).on, false);
});
