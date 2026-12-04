// Keystone correction: how far off square a projector meets a flat surface, what its published keystone range
// can correct, and how much of the chip (so how much resolution) is left once corrected.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { KS_CORNERS, solveLin, homog, rectInQuad, applyKeystone } from '../../src/core/keystone.js';
import { v3 } from '../../src/core/vec3.js';

const near = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) <= eps, `${a} ≈ ${b}`);
const D = Math.PI / 180;

function projector({ pitch = 0, spec = { m: '2D', v: 30, h: 30 }, ks = true } = {}) {
  const s = Math.sin(pitch * D),
    c = Math.cos(pitch * D);
  return {
    p: { ks },
    m: { ks: spec },
    L: v3(0, 0, 0),
    f: v3(0, -s, -c),
    u: v3(0, c, -s),
    r: v3(1, 0, 0),
    cx: 0,
    cy: 0,
    Wc: 0.5,
    Hc: 0.3125,
  };
}
const wallHit = (q) => {
  const t = 5 / -q.f.z;
  return { point: v3(q.f.x * t, q.f.y * t, -5), n: v3(0, 0, 1) };
};
const wall = { label: 'Wall', curved: false };

test('homography of the corners onto themselves is the identity', () => {
  const H = homog(KS_CORNERS, KS_CORNERS);
  [1, 0, 0, 0, 1, 0, 0, 0, 1].forEach((v, i) => near(H[i], v, 1e-12));
});

test('solveLin returns null for a singular system', () =>
  assert.equal(
    solveLin(
      [
        [1, 2],
        [2, 4],
      ],
      [1, 2],
    ),
    null,
  ));

test('largest axis-aligned rectangle of a given shape inside a square', () => {
  const sq = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ];
  const r1 = rectInQuad(sq, 1);
  near(r1[0], 0);
  near(r1[1], 0);
  near(r1[2], 2);
  near(rectInQuad(sq, 2)[2], 2);
});

test('square to a wall: nothing needed, corrected picture uses the whole chip', () => {
  const q = projector();
  applyKeystone(q, wallHit(q), wall);
  near(q.ks.need.v, 0);
  near(q.ks.need.h, 0);
  assert.equal(q.ks.state, 'ok');
  near(q.ks.use, 1, 1e-9);
  assert.equal(q.ks.surf, 'Wall');
});

test('pitched 20° at a wall with a 1D ±15° projector: partly corrected', () => {
  const q = projector({ pitch: 20, spec: { m: '1D', v: 15 } });
  applyKeystone(q, wallHit(q), wall);
  near(q.ks.need.v, 20, 1e-9);
  assert.equal(q.ks.state, 'capped');
  assert.equal(q.ks.got.v, 15);
  assert.equal(q.ks.got.h, 0);
  assert.ok(q.ks.use > 0 && q.ks.use < 1);
  assert.equal(q.K.length, 4);
  assert.equal(q.H.length, 9);
});

test('no keystone on the model, curved screens, keystone off, and missing the surfaces', () => {
  let q = projector({ pitch: 10, spec: { m: 'none' } });
  applyKeystone(q, wallHit(q), wall);
  assert.equal(q.ks.state, 'none');
  q = projector({ pitch: 10 });
  applyKeystone(q, wallHit(q), { label: 'Curve', curved: true });
  assert.equal(q.ks.state, 'curved');
  q = projector({ pitch: 10, ks: false });
  applyKeystone(q, wallHit(q), wall);
  assert.equal(q.ks.state, 'off');
  assert.equal(q.ks.on, false);
  q = projector();
  applyKeystone(q, null, null);
  assert.deepEqual(q.ks, { state: 'nohit' });
  q = projector();
  applyKeystone(q, wallHit(q), null);
  assert.equal(q.ks.surf, 'surface');
});
