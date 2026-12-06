// The in-view card sits 16 px right of its anchor, centred on it, flips left when the right side has no room, and
// stays 8 px inside the view.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cardPos, clampCard } from '../../src/core/cardpos.js';

test('right of the anchor, vertically centred', () =>
  assert.deepEqual(cardPos(100, 300, 200, 100, 1000, 600), { x: 116, y: 250 }));
test('flips left when the right side would overflow', () =>
  assert.deepEqual(cardPos(900, 300, 200, 100, 1000, 600), { x: 684, y: 250 }));
test('just fits on the right: no flip', () =>
  assert.deepEqual(cardPos(776, 300, 200, 100, 1000, 600), { x: 792, y: 250 }));
test('clamped inside the view with an 8 px margin', () => {
  assert.deepEqual(cardPos(100, 10, 200, 100, 1000, 600), { x: 116, y: 8 });
  assert.deepEqual(cardPos(100, 590, 200, 100, 1000, 600), { x: 116, y: 492 });
  assert.deepEqual(cardPos(150, 300, 200, 100, 300, 600), { x: 8, y: 250 });
});
test('whole pixels', () => assert.deepEqual(cardPos(100.4, 300.6, 200, 101, 1000, 600), { x: 116, y: 250 }));
test('a card bigger than the view keeps its top-left inside', () =>
  assert.deepEqual(clampCard(-50, -50, 400, 400, 300, 300), { x: 8, y: 8 }));
