// What blocks light on its way from a lens to a surface: people (as capsules), screens and risers (as quads).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { segBox, segSeg, segCap, blockedByQuads, buildCapsules } from '../../src/core/occlusion.js';

test('segBox: a ray through a box hits it; one beside it misses', () => {
  assert.equal(segBox(0, 0, 0, 0, 0, -10, [-1, -1, -6, 1, 1, -4]), true);
  assert.equal(segBox(0, 0, 0, 0, 0, -10, [2, -1, -6, 3, 1, -4]), false);
  assert.equal(segBox(0, 0, 0, 0, 0, -10, [-1, -1, -20, 1, 1, -15]), false);
});

const cap = (ax, ay, az, bx, by, bz, r) => {
  const ex = bx - ax,
    ey = by - ay,
    ez = bz - az;
  return { ax, ay, az, ex, ey, ez, e: Math.max(ex * ex + ey * ey + ez * ez, 1e-6), r2: r * r };
};

test('segSeg: a capsule halfway blocks; one touching the receiving point does not', () => {
  assert.equal(segSeg(0, 0, 0, 0, 0, -1, cap(-0.05, 0, -0.5, 0.05, 0, -0.5, 0.1)), true);
  assert.equal(segSeg(0, 0, 0, 0, 0, -1, cap(-0.05, 0, -1, 0.05, 0, -1, 0.1)), false);
});

test('blockedByQuads ignores the surface’s own quad', () => {
  const quads = [
    {
      owner: 'scr:a',
      ox: -1,
      oy: -1,
      oz: -4,
      ax: 2,
      ay: 0,
      az: 0,
      bx: 0,
      by: 2,
      bz: 0,
      nx: 0,
      ny: 0,
      nz: 1,
      aa: 4,
      bb: 4,
    },
  ];
  assert.equal(blockedByQuads(quads, 0, 0, 0, 0, 0, -10, 'scr:b'), true);
  assert.equal(blockedByQuads(quads, 0, 0, 0, 0, 0, -10, 'scr:a'), false);
  assert.equal(blockedByQuads(quads, 0, 0, 0, 0, 0, -3, 'scr:b'), false);
});

test('buildCapsules: a standing person is a vertical capsule from their base, with a bounding box', () => {
  const PT = { standing: { r: 0.25, h: 1.7 } };
  const [c] = buildCapsules([{ x: 1, z: -4, type: 'standing' }], { PT, personH: () => 1.7, personBase: () => 0.5 });
  assert.equal(c.i, 0);
  assert.equal(c.parts.length, 1);
  assert.equal(c.parts[0].ay, 0.75);
  assert.ok(Math.abs(c.parts[0].ey - 1.2) < 1e-12);
  assert.deepEqual(c.box, [0.75, 0.5, -4.25, 1.25, 2.2, -3.75]);
  assert.equal(segCap(0, 1, 0, 2, 0, -8, c), true);
});
