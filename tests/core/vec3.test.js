import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Vec3, v3 } from '../../src/core/vec3.js';

const xyz = (v) => [v.x, v.y, v.z];
test('normalize multiplies by 1/length, like three.js', () => {
  assert.deepEqual(xyz(v3(3, 4, 0).normalize()), [3 * (1 / 5), 4 * (1 / 5), 0]);
  assert.deepEqual(xyz(v3(0, 0, 0).normalize()), [0, 0, 0]);
});
test('cross', () => assert.deepEqual(xyz(v3(1, 0, 0).cross(v3(0, 1, 0))), [0, 0, 1]));
test('dot, length, lengthSq', () => {
  assert.equal(v3(1, 2, 3).dot(v3(4, 5, 6)), 32);
  assert.equal(v3(3, 4, 0).length(), 5);
  assert.equal(v3(1, 2, 2).lengthSq(), 9);
});
test('addScaledVector mutates and returns this', () => {
  const a = v3(1, 1, 1);
  assert.equal(a.addScaledVector(v3(1, 2, 3), 2), a);
  assert.deepEqual(xyz(a), [3, 5, 7]);
});
test('clone is independent; sub, add, multiplyScalar, negate, copy, set', () => {
  const a = v3(1, 2, 3),
    b = a.clone();
  b.x = 9;
  assert.equal(a.x, 1);
  assert.deepEqual(xyz(v3(5, 5, 5).sub(v3(1, 2, 3))), [4, 3, 2]);
  assert.deepEqual(xyz(v3(1, 1, 1).add(v3(1, 2, 3))), [2, 3, 4]);
  assert.deepEqual(xyz(v3(1, 2, 3).multiplyScalar(2)), [2, 4, 6]);
  assert.deepEqual(xyz(v3(1, -2, 3).negate()), [-1, 2, -3]);
  assert.deepEqual(xyz(new Vec3().copy({ x: 1, y: 2, z: 3 })), [1, 2, 3]);
  assert.deepEqual(xyz(new Vec3().set(4, 5, 6)), [4, 5, 6]);
});
