// Dragging up or down on a number field slides its value: 4 px a step, Shift ten times faster, Alt a tenth step,
// held within the field's limits and free of floating-point dust.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scrubValue } from '../../src/core/scrub.js';

test('dragging up 8 px is two steps up', () => assert.equal(scrubValue(1, -8, 0.1), 1.2));
test('down decreases', () => assert.equal(scrubValue(1, 8, 0.1), 0.8));
test('under one step of movement changes nothing', () => assert.equal(scrubValue(5, -3, 1), 5));
test('shift is ten times faster', () => assert.equal(scrubValue(0, -4, 0.5, { shift: true }), 5));
test('alt is a tenth step', () => assert.equal(scrubValue(0, -4, 1, { alt: true }), 0.1));
test('limits apply', () => {
  assert.equal(scrubValue(89, -40, 1, { max: 90 }), 90);
  assert.equal(scrubValue(-89, 40, 1, { min: -90 }), -90);
});
test('no floating dust', () => assert.equal(scrubValue(0.1, -8, 0.1), 0.3));

test('a start with more decimals than the step keeps them, so each step is exactly one step (feet)', () =>
  assert.equal(scrubValue(9.843, -4, 0.5), 10.343));
