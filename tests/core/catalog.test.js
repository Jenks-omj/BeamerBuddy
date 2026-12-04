import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MODELS, MODEL, FAM, orientOf } from '../../src/core/catalog/projectors.js';
import {
  userLenses,
  userModel,
  modelOf,
  lensesFor,
  lensOf,
  lensRangeFor,
  defaultLens,
  mergeLib,
} from '../../src/core/catalog/library.js';

const emptyLib = () => ({ projectors: [], lenses: [] });

test('every catalog projector has the basics, and ids are unique', () => {
  const ids = new Set();
  for (const m of MODELS) {
    assert.ok(m.id && m.mfr && m.name, JSON.stringify(m).slice(0, 80));
    assert.ok(m.lm > 0 && m.rw > 0 && m.rh > 0, m.id);
    assert.ok(!ids.has(m.id), 'duplicate ' + m.id);
    ids.add(m.id);
  }
});

test('a renamed catalog id in an old plan maps to the real model', () => {
  assert.equal(MODEL['barco-qdx-n4k-native-4k-40k-class-'], MODEL['barco-qdx-n4k45']);
});

test('fixed-lens models carry their own one-lens family', () => {
  assert.equal(FAM['FX:benq-w1700-ht2550'].fixed, true);
  assert.equal(MODEL['benq-w1700-ht2550'].fam, 'FX:benq-w1700-ht2550');
});

test('a lens with throw tables but none for this chip class falls back to WU × 0.95', () => {
  assert.deepEqual(lensRangeFor({ tr: { WU: [2, 3] } }, { tc: 'XX' }, {}), [1.9, 2.85]);
  assert.deepEqual(lensRangeFor({ min: 1.2, max: 2.4 }, {}, {}), [1.2, 2.4]);
  assert.deepEqual(lensRangeFor({ custom: true }, {}, { cMin: 3, cMax: 1.5 }), [1.5, 3]);
});

test('my lenses: range sorted, brightness % becomes a factor', () => {
  const lib = { projectors: [], lenses: [{ id: 'ul-1', name: 'X', min: 2, max: 1, lm: 90 }] };
  const [l] = userLenses(lib);
  assert.equal(l.min, 1);
  assert.equal(l.max, 2);
  assert.equal(l.lm, 0.9);
  assert.equal(l.name, 'My lens: X');
});

test('my projectors are found by id; an unknown id falls back to the first catalog model', () => {
  const lib = { projectors: [{ id: 'u-1', name: 'Mine', lm: 7000, rw: 1920, rh: 1200 }], lenses: [] };
  assert.equal(userModel(lib, 'u-1').lm, 7000);
  assert.equal(modelOf({ model: 'u-1' }, lib).name, 'Mine');
  assert.equal(modelOf({ model: 'u-zz' }, emptyLib()), MODELS[0]);
});

test('lens lists end with my lenses and the custom lens; defaultLens picks a catalog lens', () => {
  const lib = { projectors: [], lenses: [{ id: 'ul-1', name: 'X', min: 1, max: 2 }] };
  const m = MODELS[0],
    ls = lensesFor(m, lib);
  assert.equal(ls.at(-1).custom, true);
  assert.equal(ls.at(-2).id, 'ul-1');
  const d = defaultLens(m, lib);
  assert.ok(!ls.find((l) => l.id === d).custom);
  assert.equal(lensOf({ model: m.id, lens: 'nope' }, lib).id, d);
});

test('mergeLib adds new items once and gives missing ids', () => {
  const lib = emptyLib();
  assert.equal(
    mergeLib(lib, { projectors: [{ name: 'A' }], lenses: [{ id: 'ul-x', name: 'L' }] }, () => 0.5),
    2,
  );
  assert.match(lib.projectors[0].id, /^u-/);
  assert.equal(mergeLib(lib, { lenses: [{ id: 'ul-x', name: 'L' }] }), 0);
  assert.equal(mergeLib(lib, null), 0);
});

test('orientOf: a model’s own mounting info wins over its series', () => {
  assert.equal(orientOf(null), null);
  assert.equal(orientOf({ mfr: 'Barco', series: 'UDX' }).free, true);
  assert.equal(orientOf({ orient: { ceil: false }, mfr: 'Barco', series: 'UDX' }).ceil, false);
});
