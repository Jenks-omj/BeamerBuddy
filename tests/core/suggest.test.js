// Suggestions: the throw ratio a screen needs from where the projector stands, which lenses reach it, similar
// projectors that would, and the lumens a body needs to hit the brightness target.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SUG_TOL, reaches, throwNeeded, lumensNeeded, lensFit, pickWithAlternatives } from '../../src/core/suggest.js';

const near = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) <= eps * Math.max(1, Math.abs(b)), `${a} ≈ ${b}`);
const body = { id: 'b1', mfr: 'Barco', series: 'G', name: 'G62-W9', lm: 9000, rw: 1920, rh: 1200 };

test('a lens reaches a throw ratio within 1% of either end of its range', () => {
  assert.equal(SUG_TOL, 0.01);
  assert.equal(reaches([1.5, 2], 1.49), true);
  assert.equal(reaches([1.5, 2], 1.48), false);
  assert.equal(reaches([1.5, 2], 2.02), true);
  assert.equal(reaches([1.5, 2], 2.03), false);
});

test('filling a 4 × 2.5 m screen from 8 m needs 2.0:1 on a 16:10 chip, 1.8:1 for 16:9 content', () => {
  near(throwNeeded(body, null, 4, 2.5, 8), 2.0);
  near(throwNeeded(body, 16 / 9, 4, 2.5, 8), 1.8);
});

test('lumens needed: 100 nits on a 4 × 2.5 m gain-1.0 screen is 1000π lm, more after the derate', () => {
  near(lumensNeeded(100, 4, 2.5, 1, 100, body, null), 1000 * Math.PI);
  near(lumensNeeded(100, 4, 2.5, 1, 85, body, null), (1000 * Math.PI) / 0.85);
  near(lumensNeeded(100, 4, 2.5, 0, 100, body, 16 / 9), (1000 * Math.PI) / (1.6 / (16 / 9)));
});

const zoom = { l: { id: 'z', name: 'Zoom' }, r: [1.5, 3] },
  wide = { l: { id: 'w', name: 'Wide' }, r: [0.8, 1.2] };
const noAlt = { models: [], needForBody: () => 0, lensesForBody: () => [], rangeFor: (l) => [l.min, l.max] };

test('lensFit lists the body’s lenses that reach it', () => {
  const r = lensFit({ m: body, own: [zoom, wide], need: 2, dist: 8, ...noAlt });
  assert.deepEqual(r.fits, [zoom]);
});

test('with none reaching, lensFit names the nearest lens and the distance scale', () => {
  const r = lensFit({ m: body, own: [zoom, wide], need: 4, dist: 8, ...noAlt });
  assert.deepEqual(r.fits, []);
  assert.equal(r.near, zoom);
  near(r.k, 2);
});

test('lensFit offers similar-brightness bodies with a catalog lens that reaches from here', () => {
  const other = { id: 'c1', mfr: 'Christie', series: 'X', name: 'X9', lm: 10000, rw: 1920, rh: 1200 };
  const dim = { id: 'c2', mfr: 'Christie', series: 'X', name: 'X2', lm: 2000, rw: 1920, rh: 1200 };
  const r = lensFit({
    m: body,
    own: [wide],
    need: 2,
    dist: 8,
    models: [body, other, dim, { custom: true }],
    needForBody: () => 2,
    lensesForBody: () => [
      { id: 'x', min: 1.8, max: 2.4 },
      { id: 'c', custom: true },
    ],
    rangeFor: (l) => [l.min, l.max],
  });
  assert.equal(r.alt.length, 1);
  assert.equal(r.alt[0].c, other);
  assert.equal(r.alt[0].l.id, 'x');
});

test('the wizard keeps the best pick plus up to three from other makers', () => {
  const c = (mfr, series) => ({ m: { mfr, series } });
  const list = [c('A', '1'), c('A', '2'), c('B', '1'), c('C', '1'), c('D', '1'), c('E', '1')];
  assert.deepEqual(
    pickWithAlternatives(list).map((x) => x.m.mfr),
    ['A', 'B', 'C', 'D'],
  );
  assert.deepEqual(pickWithAlternatives([]), []);
  assert.deepEqual(
    pickWithAlternatives([c('A', '1'), c('A', '1'), c('A', '2')]).map((x) => x.m.series),
    ['1', '2'],
  );
});
