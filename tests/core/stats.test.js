// The figures a curator or producer compares between options: kit list, lumens, pixel size, the dimmest screen,
// coverage, uniformity, contrast, shadows, problems and cost.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { contentWidthPx, kitName, planMetrics } from '../../src/core/stats.js';

const m = { mfr: 'Barco', name: 'G62-W9', rw: 1920, rh: 1200 };

test('content width in pixels: full chip width for wide content, narrower for pillarboxed', () => {
  assert.equal(contentWidthPx({ Wc: 0.5, Hc: 0.28125, asp: 1.6, m }), 1920);
  assert.equal(contentWidthPx({ Wc: (0.3125 * 4) / 3, Hc: 0.3125, asp: 1.6, m }), 1600);
});

test('kit names: maker and model, or the custom name', () => {
  assert.equal(kitName({ m }), 'Barco G62-W9');
  assert.equal(kitName({ m: { custom: true, name: 'Mine' } }), 'Mine');
});

test('plan metrics from projector and screen figures', () => {
  const q = { on: true, lm: 8500, Wc: 0.5, Hc: 0.3125, asp: 1.6, m };
  const plan = {
    target: 120,
    projectors: [
      { id: 'p1', cost: 1000 },
      { id: 'p2', cost: null },
    ],
    screens: [{ id: 's1', gain: 1, name: 'Wall', cost: 500 }],
  };
  const stats = {
    proj: { p1: { q, dist: 8, tgt: {} } },
    scr: { s1: { cov: 1, avg: 300, mn: 250, mx: 320, contrast: 50, shd: 0.02 } },
  };
  const sum = planMetrics(plan, stats, [{ lvl: 'bad' }, { lvl: 'warn' }, { lvl: 'warn' }]);
  assert.deepEqual(sum.kit, ['1 × Barco G62-W9']);
  assert.equal(sum.lm, 8500);
  assert.equal(sum.pix, (0.5 * 8) / 1920);
  assert.equal(sum.target, 120);
  assert.deepEqual(sum.dim, { avg: 300, gain: 1, name: 'Wall' });
  assert.equal(sum.cov, 1);
  assert.equal(sum.uni, 250 / 320);
  assert.equal(sum.con, 50);
  assert.equal(sum.shd, 0.02);
  assert.equal(sum.bad, 1);
  assert.equal(sum.warn, 2);
  assert.equal(sum.cost, 1500);
});

test('an empty plan has no figures and no cost', () => {
  const sum = planMetrics({ target: 100, projectors: [], screens: [] }, { proj: {}, scr: {} }, []);
  assert.deepEqual(sum.kit, []);
  assert.equal(sum.pix, null);
  assert.equal(sum.dim, null);
  assert.equal(sum.cost, null);
  assert.equal(sum.cov, null);
});
