import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  nitsFromLux,
  luxFromNits,
  toFootLamberts,
  formatLength,
  formatBrightness,
  pct,
  clamp,
  FT,
  NITS_PER_FL,
} from '../../src/core/units.js';

const near = (a, b, eps = 1e-4) => assert.ok(Math.abs(a - b) <= eps, `${a} ≈ ${b}`);

test('1000 lux on a gain-1.0 surface is about 318.31 nits', () => near(nitsFromLux(1000, 1), 318.3099));
test('luxFromNits undoes nitsFromLux, and treats gain 0 as 1', () => {
  near(luxFromNits(nitsFromLux(500, 1.3), 1.3), 500);
  near(luxFromNits(100, 0), 100 * Math.PI);
});
test('342.626 nits is 100 foot-lamberts', () => near(toFootLamberts(342.626), 100));
test('constants', () => {
  assert.equal(FT, 3.28084);
  assert.equal(NITS_PER_FL, 3.42626);
  assert.equal(clamp(5, 0, 1), 1);
});
test('formatLength', () => {
  assert.equal(formatLength(3.048, 'ft'), '10.00 ft');
  assert.equal(formatLength(2.5, 'm', 1), '2.5 m');
  assert.equal(formatLength(null, 'm'), '—');
  assert.equal(formatLength(Infinity, 'm'), '—');
});
test('formatBrightness', () => {
  assert.equal(formatBrightness(5, 0, 'nits'), '5.0 nits');
  assert.equal(formatBrightness(250, 0, 'nits'), '250 nits');
  assert.equal(formatBrightness(0, 812.4, 'lux'), '812 lx');
  assert.equal(formatBrightness(342.626, 0, 'fl'), '100.0 fL');
});
test('pct', () => {
  assert.equal(pct(0.05), '5.0%');
  assert.equal(pct(0.5), '50%');
  assert.equal(pct(0), '0%');
});
