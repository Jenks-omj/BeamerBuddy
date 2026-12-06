// Aiming a projector at a point and raising it along a vertical line. aimAngles must agree with projBasis in the scene
// (Euler 'YXZ', picture centre ray f + cx·r + cy·u), so the round trip is written out here with plain trig.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aimAngles, heightOnVertical, turnAngle } from '../../src/core/aim.js';

const near = (a, b, msg) => assert.ok(Math.abs(a - b) <= 0.01, `${msg || ''} ${a} vs ${b}`);
const O = { cx: 0, cy: 0, roll: 0, pitch: 0 };
const D2R = Math.PI / 180;

/* the picture-centre direction for yaw, pitch, roll: Ry(yaw)·Rx(pitch)·Rz(roll)·(cx, cy, −1) */
function centreDir(yaw, pitch, roll, cx, cy) {
  const [y, p, r] = [yaw * D2R, pitch * D2R, roll * D2R];
  let v = { x: cx * Math.cos(r) - cy * Math.sin(r), y: cx * Math.sin(r) + cy * Math.cos(r), z: -1 };
  v = { x: v.x, y: v.y * Math.cos(p) - v.z * Math.sin(p), z: v.y * Math.sin(p) + v.z * Math.cos(p) };
  return { x: v.x * Math.cos(y) + v.z * Math.sin(y), y: v.y, z: -v.x * Math.sin(y) + v.z * Math.cos(y) };
}

test('straight ahead needs no turn', () => {
  const a = aimAngles({ x: 0, y: 0, z: -1 }, O);
  near(a.yaw, 0);
  near(a.pitch, 0);
  assert.equal(a.reached, true);
});

test('a point to the right is yaw -90', () => near(aimAngles({ x: 1, y: 0, z: 0 }, O).yaw, -90));
test('a point up and ahead is pitch 45', () => near(aimAngles({ x: 0, y: 1, z: -1 }, O).pitch, 45));
test('shift up tips the lens down', () => near(aimAngles({ x: 0, y: 0, z: -1 }, { ...O, cy: 0.5 }).pitch, -26.57));
test('ceiling mount flips that', () =>
  near(aimAngles({ x: 0, y: 0, z: -1 }, { ...O, cy: 0.5, roll: 180 }).pitch, 26.57));
test('sideways shift turns the yaw', () => {
  const a = aimAngles({ x: 0, y: 0, z: -1 }, { ...O, cx: 0.2 });
  near(a.yaw, 11.31);
  near(a.pitch, 0);
});
test('out of reach clamps pitch', () => {
  const a = aimAngles({ x: 0, y: -1, z: 0 }, { ...O, cy: 0.5 });
  assert.equal(a.reached, false);
  assert.equal(a.pitch, -90);
});
test('round trip matches the projector orientation', () => {
  const d = centreDir(30, -12, 0, 0.1, 0.3);
  const a = aimAngles(d, { cx: 0.1, cy: 0.3, roll: 0, pitch: -12 });
  near(a.yaw, 30);
  near(a.pitch, -12);
  assert.equal(a.reached, true);
});

test('height: level ray', () => near(heightOnVertical({ x: 0, y: 2, z: 5 }, { x: 0, y: 0, z: -1 }, 0, 0), 2));
test('height: rising ray', () => near(heightOnVertical({ x: 0, y: 2, z: 5 }, { x: 0, y: 0.2, z: -1 }, 0, 0), 3));
test('height: vertical ray is null', () =>
  assert.equal(heightOnVertical({ x: 0, y: 2, z: 5 }, { x: 0, y: 1, z: 0 }, 0, 0), null));
test('height: line behind the ray is null', () =>
  assert.equal(heightOnVertical({ x: 0, y: 2, z: 5 }, { x: 0, y: 0, z: 1 }, 0, 0), null));

/* Top view: the aim dot turns the projector only. turnAngle keeps the pitch and finds the yaw that points the picture
   centre's horizontal direction at the target's */
test('turn only: a point to the left is yaw 90, whatever its height; pitch is not touched', () => {
  const t = turnAngle({ x: -1, y: -5, z: 0 }, { ...O, pitch: -10, yaw: 3 });
  assert.deepEqual(t, { yaw: 90, reached: true });
});
test('turn only: the centre lands in the target direction for any pitch, shift and roll', () => {
  for (const [cx, cy, roll, pitch] of [
    [0, 0, 0, -20],
    [0.1, 0.4, 0, 15],
    [-0.2, 0.3, 180, -35],
    [0.05, -0.5, 90, 60],
  ]) {
    const d = { x: 2, y: -1, z: 3 };
    const { yaw } = turnAngle(d, { cx, cy, roll, pitch, yaw: 0 });
    const c = centreDir(yaw, pitch, roll, cx, cy);
    /* the centre's horizontal direction is d's */
    near(Math.atan2(c.x, c.z) / D2R, Math.atan2(d.x, d.z) / D2R, `${cx} ${cy} ${roll} ${pitch}`);
  }
});
test('turn only: agrees with aimAngles at the pitch aimAngles finds', () => {
  const d = { x: 1, y: -0.5, z: -2 },
    o = { cx: 0.1, cy: 0.3, roll: 0, pitch: 0 };
  const a = aimAngles(d, o);
  near(turnAngle(d, { ...o, pitch: a.pitch, yaw: 0 }).yaw, a.yaw);
});
test('turn only: a centre pointing straight down cannot be turned; the yaw is kept', () =>
  assert.deepEqual(turnAngle({ x: 1, y: 0, z: 0 }, { ...O, pitch: -90, yaw: 12 }), { yaw: 12, reached: false }));
test('turn only: a target straight below the lens keeps the yaw', () =>
  assert.deepEqual(turnAngle({ x: 0, y: -3, z: 0 }, { ...O, pitch: -10, yaw: 12 }), { yaw: 12, reached: false }));
