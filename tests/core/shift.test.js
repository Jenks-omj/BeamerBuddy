import { test } from 'node:test';
import assert from 'node:assert/strict';
import { shiftSpec, shiftUse, clampShift, circFrac, restShift, hRange } from '../../src/core/catalog/shift.js';

const body = { id: 't', name: 'T' };
const diamondLens = { sv: [-50, 50], sh: 30, env: 'diamond' };

test('a known offset with no range is fixed', () => {
  const ss = shiftSpec({ ...body, off: 100 }, null);
  assert.equal(ss.fixed, true);
  assert.deepEqual(ss.v, [50, 50]);
  assert.equal(restShift({ ...body, off: 100 }, null), 50);
});

test('unknown shift means anything goes', () => assert.equal(shiftSpec(body, {}), null));

test('a diamond envelope shares one budget between vertical and horizontal', () => {
  const u = shiftUse(shiftSpec(body, diamondLens), 30, 15);
  assert.equal(u.fv, 0.6);
  assert.equal(u.fh, 0.5);
  assert.equal(u.f, 1.1);
  assert.equal(hRange(shiftSpec(body, diamondLens)), '±30%');
});

test('clampShift pulls horizontal back inside a diamond, leaving vertical alone', () => {
  const p = { shiftV: 30, shiftH: 25 };
  assert.equal(clampShift(p, 'h', body, diamondLens), true);
  assert.equal(p.shiftH, 12);
  assert.equal(p.shiftV, 30);
  assert.equal(clampShift(p, 'h', body, diamondLens), false);
});

test('image circle: no use at zero shift; chip that cannot fit is infinitely over', () => {
  assert.equal(circFrac({ R: 20, W: 21, H: 13 }, 0, 0), 0);
  assert.equal(circFrac({ R: 5, W: 21, H: 13 }, 10, 0), Infinity);
});
