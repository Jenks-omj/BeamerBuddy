# Lock a Projector to a Screen: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Pair a projector with a screen. The app auto-places it, then keeps it filling that screen as the screen changes. It adjusts zoom, then lens shift, then the free tilt/pan, and moves the projector to the nearest working spot only as a last resort.

**Architecture:** A pure calculator, `src/core/follow.js`, takes plain numbers and returns either an in-place adjustment, a move, or "can't". A UI module, `src/ui/lock.js`, does the rest:

- builds that input from the live plan;
- keeps a per-lock signature of the screen and the projector's own spec;
- runs the follow from the redraw loop when the signature changes;
- handles lock and unlock.

The Projectors and Screens panels get the controls.

**Tech Stack:** Plain ES modules bundled by esbuild into one `index.html`, with three.js r128 as a global. Tests use `node:test`, plus the parity harness (`tests/parity/`) and checks in the in-app browser.

**Spec:** `docs/superpowers/specs/2026-12-04-lock-to-screen-design.md`

## Global Constraints

- `src/core/` stays pure: it imports only `src/core/`, with no three.js, DOM or live state. `tests/core/purity.test.js` enforces this.
- Throw ratios, lumens and lens choices are described as **planning estimates**. UI copy tells users to confirm the lens with the manufacturer's calculator (CLAUDE.md).
- Easy to use, clear and accessible for artists and curators:
  - every control is a labelled form control (`fld`/`chk`/`sel`/`num` from `src/ui/panel.js`);
  - state is never shown by colour alone.
- Existing fit buttons (`fitProj`) behave exactly as before.
- Parity stays identical: `npm run parity:compare` gives 29 + 2 snapshots identical.
- A plan with no locks must behave and save exactly as today.
- Off-square limit `maxOff` defaults to **15°**.
- Headroom after a move is **10%** of the zoom range and 10% of the shift range, where possible.
- Lock shape:
  ```
  { screen, tilt: 'free'|'hold'|'deg', tiltDeg, pan: 'free'|'hold'|'deg', panDeg, maxOff }
  ```
- Shift with no published range (`shiftSpec` → `null`) is unlimited. An unpublished keystone range never gates anything.
- The mount (roll) never changes during a follow. Auto mounting runs only in "Place and lock".
- Push nothing. Commit on the feature branch only.

## Review Focus

1. **A curved screen, concave or convex.** Coverage must use the sampled edge points, not just the corners, so the arc's bulge is still covered.
2. **A projector already past 15° when "Lock here" is used.** It must not move then. On the next screen change it may rotate back inside the cone, or move.
3. **Dragging a screen continuously.** Follows run live, but at most one "moved" toast per projector every 3 s. No frame may throw.
4. **Loading a saved plan with locks.** Nothing moves on load, and the first follow happens only after a real change.
5. **Fixed lens (a = b) or fixed shift (`ss.fixed`).** Zoom-only and shift steps must not divide by zero. Headroom is ignored where a range is zero.

---

## Rulings made while planning (from the spec)

- **Keystone does not change whether a pose covers the screen.** Correction only blacks out spill. So the calculator's feasibility test is coverage within `maxOff`. The existing per-projector `ks` box keeps doing the correction, and the follow's note mentions it ("keystone will square it") when `ks` is on and the angle is over 1°. The cost if wrong: step 4 of the spec reads as a separate gate. In practice it never could change coverage.
- **"Fills" means every sampled screen point** lands inside the content rectangle on the chip and in front of the lens. Among zooms that fill, the tightest is picked (largest throw ratio), which is the same as "Zoom to fill".
- **"No lock" is `p.lock` being absent or null.** No default field is added to new projectors or to `withDefaults`, so saved plans and parity are untouched.
- **The Target surface select is disabled while locked**, with the note "Unlock to change". Locking sets `p.target` to the screen.
- **Venue bounds for moves are `[0, W] × [0, L]` from `siteDims()`.** The ceiling is:
  - `S.room.H` in room mode;
  - `thG().H` in theatre mode;
  - `Infinity` otherwise.
- **A "moved" toast appears at most once per projector every 3 s**, so dragging a screen doesn't spam.
- **Changing the lock settings re-runs the follow.** The settings are tilt, tiltDeg, pan, panDeg and maxOff, and they are part of the signature.

---

### Task 1: Core geometry, coverage, and zoom + shift in place

**Files:**
- Create: `src/core/follow.js`
- Test: `tests/core/follow.test.js`

**Interfaces:**
- Produces:
  - `basisOf(yaw, pitch, roll) → { r, u, f }`: `Vec3`s; degrees in.
  - `aimOf(dir) → { yaw, pitch }`: degrees; `dir` is a `Vec3` forward direction.
  - `offSquare(f, n) → degrees`: the angle between forward `f` and `−n`.
  - `toChip(P, L, B) → { x, y, front }`: tangent-plane coordinates at 1 m (`x = d·r / d·f`, `y = d·u / d·f`, `front = d·f > 0`).
  - `fitInPlace(input, pose) → { ok, tr, shiftH, shiftV, reason }`: zoom and shift only, with pose position and aim fixed.

`input` is the shared shape used by every later task:

```
{
  L: Vec3, yaw, pitch, roll, zoom, shiftH, shiftV,         // current projector
  range: [a, b], asp, kw, kh,                              // throw range, chip aspect, content width/height as fractions of image width
  ss: shiftSpec result or null,                            // from src/core/catalog/shift.js
  pts: Vec3[], c: Vec3, n: Vec3,                           // screen sample points (corners, edge midpoints, centre), centre, facing normal
  lock: { tilt, tiltDeg, pan, panDeg, maxOff },
  floorAt(x, z), ceilAt(x, z), bounds: { x0, x1, z0, z1 },
}
```

`pose = { L, yaw, pitch, roll }`. `basisOf` mirrors three.js r128 `makeRotationFromEuler` with order `'YXZ'` (x = pitch, y = yaw, z = roll):

```
a=cos x, b=sin x, c=cos y, d=sin y, e=cos z, f=sin z
r = (c*e + d*f*b,  a*f,  c*f*b - d*e)
u = (d*e*b - c*f,  a*e,  d*f + c*e*b)
f = -(a*d,  -b,  a*c)
```

**Coverage maths for `fitInPlace`** (units of image width at 1 m). Write `X_i = x_i`, and `Y_i = y_i · asp`, which converts to image-height units relative to width. The picture centre sits at `(sH/100, sV/100/asp·asp)`; keep `sV` in % of image height, as optics does: `cy/W1 = sV/100/asp`.

At throw ratio `tr`, point `i` is covered when both of these hold:

- `|X_i·tr − sH/100| ≤ kw/2`
- `|y_i·tr − sV/(100·asp)| ≤ kh/2`

Steps:

1. **Shift free.** Then `tr ≤ kw / (Xmax − Xmin)` and `tr ≤ kh / (ymax − ymin)`. Take the tightest value `trT = min(b, those)`. It must satisfy `trT ≥ a`.
2. **Shift choice.** Use the current shift, clamped into the interval each axis allows at `trT`.
3. **Envelope.** If `shiftUse(ss, sV, sH).f > 1`, step `tr` down from `trT` to `a` in 50 even steps. At each step, try the clamp of the current shift, then the in-interval point nearest `ss.base` for V and 0 for H. Take the first that passes.
4. **Limits.** `ss === null` means no limit. `ss.fixed` means shift is pinned at `ss.base` and 0, so only `tr` varies.
5. **Failure.** Return `reason: 'behind' | 'throw' | 'shift'`.

The zoom value for a `tr` is `(tr − a)/(b − a)`, or 0 when `a = b`.

- [ ] **Step 1: Write the failing tests.** Helpers in the test build a flat screen 4 m × 2.25 m centred at (5, 2, 0), facing +z. Its 9 sample points are the corners, edge midpoints and centre. Use a 16:10 chip (`asp = 1.6`), `kw = 1`, `kh = 1/1.6`, range `[1.2, 2.0]`, `ss = { base: 0, v: [-50, 50], hr: [-20, 20], h: 20, env: 'rect', circ: null, fixed: false }`.

```js
test('basisOf matches three.js YXZ at the cardinal angles', () => {
  const B = basisOf(0, 0, 0);
  assert.deepEqual([B.f.x, B.f.y, B.f.z].map(Math.round), [0, 0, -1]);
  const Y = basisOf(90, 0, 0);
  assert.ok(Math.abs(Y.f.x + 1) < 1e-9); // yaw +90 faces −x
  const P = basisOf(0, 30, 0);
  assert.ok(Math.abs(P.f.y - Math.sin(30 * Math.PI / 180)) < 1e-9); // pitch up is positive
});
test('aimOf inverts basisOf forward', () => {
  const B = basisOf(-35, 12, 0), a = aimOf(B.f);
  assert.ok(Math.abs(a.yaw + 35) < 1e-9 && Math.abs(a.pitch - 12) < 1e-9);
});
test('square-on projector at 6 m fills by zoom alone, tightest fill', () => {
  const r = fitInPlace(inp(), { L: v(5, 2, 6), yaw: 0, pitch: 0, roll: 0 });
  assert.equal(r.ok, true);
  assert.ok(Math.abs(r.tr - 1.5) < 1e-6); // 6 m / 4 m wide
  assert.equal(r.shiftH, 0);
});
test('screen 0.5 m to the side is absorbed by horizontal shift', () => {
  const r = fitInPlace(inp({ dx: 0.5 }), { L: v(5, 2, 6), yaw: 0, pitch: 0, roll: 0 });
  assert.equal(r.ok, true);
  assert.ok(r.shiftH > 0 && r.shiftH <= 20);
});
test('too far for the lens fails with reason throw', () => {
  assert.equal(fitInPlace(inp(), { L: v(5, 2, 2), yaw: 0, pitch: 0, roll: 0 }).reason, 'throw');
});
test('fixed lens and fixed shift do not divide by zero', () => {
  const r = fitInPlace(inp({ range: [1.5, 1.5], ss: { base: 0, v: [0, 0], hr: [0, 0], h: 0, fixed: true, env: 'rect' } }),
    { L: v(5, 2, 6), yaw: 0, pitch: 0, roll: 0 });
  assert.equal(r.ok, true);
});
test('screen behind the lens fails with reason behind', () => {
  assert.equal(fitInPlace(inp(), { L: v(5, 2, 6), yaw: 180, pitch: 0, roll: 0 }).reason, 'behind');
});
```

- [ ] **Step 2: Run the tests and watch them fail.** Run: `node --test tests/core/follow.test.js`. Expected: FAIL, because the module can't be found.
- [ ] **Step 3: Implement.** Write `basisOf`, `aimOf`, `offSquare`, `toChip` and `fitInPlace` in `src/core/follow.js`, importing `Vec3`/`v3` from `./vec3.js`, `clamp`/`D2R` from `./units.js`, and `shiftUse` from `./catalog/shift.js`. Add the file header comment in the project's style, including the planning-estimate line.
- [ ] **Step 4: Run the tests and see them pass.** Run: `node --test tests/core/follow.test.js && node --test tests/core/purity.test.js`. Expected: PASS.
- [ ] **Step 5: Commit.**

```bash
git add src/core/follow.js tests/core/follow.test.js
git commit -m "feat(core): coverage and in-place zoom/shift fit for locked projectors"
```

### Task 2: Core in-place follow with tilt/pan locks and the off-square limit

**Files:**
- Modify: `src/core/follow.js`
- Test: `tests/core/follow.test.js`

**Interfaces:**
- Consumes: Task 1.
- Produces:
  - `aimAt(input, L) → { yaw, pitch }`: the aim that lands the current shifted picture centre on `c`. Held axes keep `tiltDeg`/`panDeg`.
  - `follow(input, opts = {}) → result`.

The result is one of:

- `{ kind: 'adjust', step: 'zoom'|'shift'|'aim', zoom, shiftH, shiftV, yaw, pitch, off }`
- `{ kind: 'move', ... }`, from Task 3
- `{ kind: 'none', reason }`

`opts`: `{ allowMove = true, ignoreMaxOff = false }`.

**Order:**

1. **Zoom only:** `fitInPlace` with the shift pinned at the current value. To pin it, pass `ss` as fixed at the current shift.
2. **Zoom + shift:** `fitInPlace` with the real `ss`.
3. **Aim:** this step runs only if at least one axis is free:
   - set `pose = aimAt(...)`, keeping held axes;
   - clamp the free axes so `offSquare ≤ maxOff`, by bisecting between the current aim and `aimAt`;
   - then run `fitInPlace`.

Every step requires `offSquare(f, n) ≤ maxOff`, unless `ignoreMaxOff` is set. The pose a step uses must pass the check. When the only aims that would fill exceed `maxOff`, the in-place reason is `'angle'`; otherwise it is the last `fitInPlace` reason.

`aimAt` iterates up to 8 times, until the picture centre's chip coordinates match those of `c` within 1e-6. This handles roll and lens offset the same way `fitProj` does with `atan(cy)`.

- [ ] **Step 1: Write the failing tests.**

```js
test('small screen nudge: projector stays put, zoom/shift only', () => {
  const r = follow(inp({ dx: 0.3, pose: { L: v(5, 2, 6) } }));
  assert.equal(r.kind, 'adjust');
  assert.ok(r.step === 'zoom' || r.step === 'shift');
});
test('shift exhausted, pan free: re-aims within 15°', () => {
  const r = follow(inp({ dx: 1.2, ssH: 5, pose: { L: v(5, 2, 6) } })); // ~11° pan, beyond ±5% shift
  assert.equal(r.kind, 'adjust');
  assert.equal(r.step, 'aim');
  assert.ok(r.off <= 15 + 1e-9);
});
test('pan locked: yaw never changes', () => {
  const r = follow(inp({ dx: 1.2, ssH: 5, lock: { pan: 'hold', panDeg: 0 }, pose: { L: v(5, 2, 6) } }), { allowMove: false });
  assert.ok(r.kind === 'none' || r.yaw === 0);
});
test('tilt at a set angle uses that pitch', () => {
  const r = follow(inp({ lock: { tilt: 'deg', tiltDeg: -5 }, pose: { L: v(5, 3, 6), pitch: -5 } }), { allowMove: false });
  assert.ok(r.kind === 'none' || Math.abs(r.pitch + 5) < 1e-9);
});
test('needing more than maxOff in place is refused when moves are off', () => {
  const r = follow(inp({ dx: 6, ssH: 0, lock: { maxOff: 15 }, pose: { L: v(5, 2, 6) } }), { allowMove: false });
  assert.equal(r.kind, 'none');
});
test('ignoreMaxOff lets Lock here accept a steep existing aim', () => {
  const r = follow(inp({ pose: { L: v(5, 6, 5), pitch: -38 } }), { allowMove: false, ignoreMaxOff: true });
  assert.equal(r.kind, 'adjust');
});
test('curved screen: edge midpoints are covered too', () => {
  const r = follow(inp({ curved: true, pose: { L: v(5, 2, 6) } }), { allowMove: false });
  assert.equal(r.kind, 'adjust');
  // every sample point inside the content rectangle at the returned zoom/shift
  assert.ok(allCovered(r));
});
```

(`inp(overrides)` and `allCovered(r)` are test helpers. `curved: true` bows the edge midpoints 0.3 m toward −z.)

- [ ] **Step 2: Run the tests and watch them fail.** Run: `node --test tests/core/follow.test.js`. Expected: the new tests FAIL, because `follow` isn't defined.
- [ ] **Step 3: Implement `aimAt` and `follow`'s in-place steps.** Have `follow` return `{ kind: 'none', reason }` when no in-place step works and `allowMove` is false. Leave the move branch returning `none` with reason `'space'` until Task 3.
- [ ] **Step 4: Run the tests and see them pass.** Run: `node --test tests/core/`. Expected: PASS.
- [ ] **Step 5: Commit.**

```bash
git add src/core/follow.js tests/core/follow.test.js
git commit -m "feat(core): in-place follow with tilt/pan locks and off-square limit"
```

### Task 3: Core move to the nearest spot, and the auto-place pose

**Files:**
- Modify: `src/core/follow.js`
- Test: `tests/core/follow.test.js`

**Interfaces:**
- Consumes: Tasks 1–2.
- Produces:
  - `follow` returns `{ kind: 'move', L: Vec3, step: 'move', moved: metres, zoom, shiftH, shiftV, yaw, pitch, off }`.
  - `placeFor(input) → { L, yaw, pitch, zoom: 0.5, shiftH: 0, shiftV, faceUp: bool }`, where `shiftV` is `ss ? clamp(ss.base, ss.v[0], ss.v[1]) : 0`. The pose is square to the horizontal screen normal and centred, at the middle of the zoom range. Distance is `D = max(chordW / Wc, chordH / Hc)` at `tr = (a+b)/2`, offset by `−cx·D` along `r` and `−cy·D` along `u`, as `fitProj('place')` does. `faceUp` is true when the screen faces within 5° of straight up or down. In that case it returns the aim-at-centre pose from the current position instead.

**Move search** (sampled, deterministic):

- Radii `r_k = 0.05·1.15^k` for `k = 0…`, until `r` exceeds the venue diagonal.
- At each radius, try 72 headings (5° steps) times 5 height offsets `{0, ±r/2, ±r}`. The headings are horizontal directions around the current lens.
- Reject any candidate outside `bounds`, below `floorAt(x, z)` or above `ceilAt(x, z)`, for any mount.
- At each candidate, run the in-place steps with `aimAt` from that position, respecting locks and `maxOff`.
- **First pass:** require headroom. With `a < b`, the zoom must be in `[0.1, 0.9]`. With `ss` and not fixed, `shiftUse(...).f ≤ 0.9`.
- The first radius with any passing candidate wins. Among its candidates, take the nearest in straight-line distance. Then bisect along that direction between `r_{k-1}` and `r_k` (10 steps) for the closest passing point.
- If no candidate passes with headroom, repeat without it.
- Nothing at all gives `{ kind: 'none', reason }`, where `reason` is the in-place failure reason at the current position.

- [ ] **Step 1: Write the failing tests.**

```js
test('screen pushed beyond the lens range: moves back, nearest and with headroom', () => {
  const r = follow(inp({ dz: -6, pose: { L: v(5, 2, 6) } })); // screen now 12 m away, lens tops out at 2.0 × 4 m = 8 m
  assert.equal(r.kind, 'move');
  assert.ok(r.zoom >= 0.1 - 1e-9 && r.zoom <= 0.9 + 1e-9);
  assert.ok(r.moved < 5); // needs ~4.3 m forward at zoom 0.9 (tr 1.92 → 7.68 m from a 12 m screen)
});
test('moves never leave the venue or go below the floor', () => {
  const r = follow(inp({ dz: -6, bounds: { x0: 0, x1: 10, z0: 0, z1: 9 }, pose: { L: v(5, 2, 6) } }));
  assert.ok(r.kind !== 'move' || (r.L.z <= 9 && r.L.y >= 0));
});
test('no spot works: none with a reason, projector untouched', () => {
  const r = follow(inp({ dz: -40, bounds: { x0: 0, x1: 10, z0: 0, z1: 9 }, pose: { L: v(5, 2, 6) } }));
  assert.equal(r.kind, 'none');
  assert.ok(['throw', 'shift', 'angle', 'space', 'behind'].includes(r.reason));
});
test('placeFor: level, square, middle zoom, at the fill distance for tr 1.6', () => {
  const P = placeFor(inp());
  assert.equal(P.pitch, 0);
  assert.equal(P.yaw, 0);
  assert.equal(P.zoom, 0.5);
  assert.ok(Math.abs(P.L.z - 6.4) < 1e-6); // 1.6 × 4 m
});
test('placeFor on a floor screen falls back to aiming', () => {
  assert.equal(placeFor(inp({ faceUp: true })).faceUp, true);
});
```

- [ ] **Step 2: Run the tests and watch them fail.** Run: `node --test tests/core/follow.test.js`. Expected: the new tests FAIL.
- [ ] **Step 3: Implement the move search and `placeFor`.**
- [ ] **Step 4: Run the tests and see them pass.** Run: `npm test`. Expected: all pass (72 existing tests plus the new ones).
- [ ] **Step 5: Commit.**

```bash
git add src/core/follow.js tests/core/follow.test.js
git commit -m "feat(core): nearest-spot move with headroom and auto-place pose"
```

### Task 4: UI glue: lock state, signatures, and running follows from the redraw loop

**Files:**
- Create: `src/ui/lock.js`
- Modify:
  - `src/ui/loop.js:116`: call `runFollows()` just before `if (dirty.surf)`;
  - `src/ui/camera.js` `endDrag`: unlock a dragged locked projector;
  - `src/ui/dimensions.js` `applyDim`: unlock when `kind === 'proj'`;
  - `src/ui/panels/screens.js:77`: unlock on delete;
  - `src/ui/header.js` `afterLoad`: call `resetFollowSigs()`;
  - `src/ui/panels/projectors.js` `projWarnings`: add the lock warning.

**Interfaces:**
- Consumes: `follow`, `placeFor` from `src/core/follow.js`. Also:
  - `prep()` for `kw = Wc/W1`, `kh = Hc/W1`, `asp`, `range`;
  - `shiftSpec(modelOf(p), lensOf(p))`;
  - `screenWorld(s, u, v)` for the 9 sample points at u, v ∈ {0, 0.5, 1}, plus the centre normal;
  - `baseAt`, `groundY`, `siteDims`, `thG`, `applyAutoMount`, `toast`, `changed`.
- Produces (exports of `src/ui/lock.js`):
  - `lockInput(p, s) → input`: the core shape. `floorAt = (x, z) => baseAt(x, z, p.lvl)`; `ceilAt` per the planning ruling; `bounds` from `siteDims()`.
  - `placeAndLock(p, screenId)`: auto mount, `placeFor`, write the pose, lock with defaults, seed the signature, then `changed('obj')` and `render()`. If another projector locked to the same screen has its lens within 0.3 m of the new spot, toast `${other.name} is already locked to ${s.name} at this spot; they would share it.` A negative `h` gives the same warning `fitProj('place')` shows.
  - `lockHere(p, screenId)`: lock with defaults (`tiltDeg = p.pitch`, `panDeg = p.yaw`, `maxOff = 15`, `tilt`/`pan` `'free'`). Run `follow(..., { allowMove: false, ignoreMaxOff: true })`, apply an `adjust`, warn on `none`, and seed the signature.
  - `unlock(p, why)`: set `p.lock = null`, clear the signature and note, and toast `why` if it is given.
  - `runFollows()`: for each projector with `p.lock`:
    - if its screen is missing, call `unlock(p)`;
    - otherwise compute `sigOf(p, s)`; with no stored signature, store it and skip;
    - if it differs, call `follow(lockInput(p, s))` and apply the result (below), then store the new signature.
  - `resetFollowSigs()`: clears the signature map.
  - `lockNote(p) → string`: the last note.
  - `lockState(p) → { ok: bool, reason }`: whether the projector still fills its screen.

`sigOf(p, s)` is a string built from:

- the rounded (1e-4) sample points and normal;
- `p.model`, `p.lens`, `p.content`, `p.roll`, `p.cMin`, `p.cMax`, `p.cRw`, `p.cRh`;
- `p.lock.tilt`, `p.lock.tiltDeg`, `p.lock.pan`, `p.lock.panDeg`, `p.lock.maxOff`.

**Applying a result:**

- For `adjust`:
  1. Write `zoom`, `shiftH`, `shiftV`, `yaw` and `pitch`, rounded as `fitProj` does (yaw/pitch to 2 decimal places, x/z/h to 3).
  2. Set the note `Following ${s.name}: ${'zoom adjusted' | 'zoom and lens shift adjusted' | 'zoom, lens shift and aim adjusted'}.`
  3. If `p.ks` is on and `off > 1`, append ` Keystone squares the picture.`
- For `move`: also write `p.x`, `p.z` and `p.h = L.y − baseAt(L.x, L.z, p.lvl)`. Set the note `Following ${s.name}: moved ${fmtLen(moved)} to keep filling it.` Toast the same text, at most once per projector every 3 s.
- For `none`: change nothing. Set `lockState` to `{ ok: false, reason }`.
- After `adjust` or `move`: set `dirty.objs = dirty.compute = true` and call `save()`. The loop must not call `changed()` itself, because that would recurse into the dirty flags. Call `save` directly instead.

**Unlocking:**

- **Drag:** in `endDrag`, when `was.moved && was.pk.kind === 'proj' && was.obj.lock`, call `unlock(was.obj, \`Unlocked from ${name}. The projector stays where you put it.\`)` before `changed`.
- **Dimension edit:** `applyDim` gives the same message.
- **Screen delete:** set `p.lock = null` silently, next to the existing `p.target = 'auto'` reset.

**Warning:** `projWarnings(p)` gets, when `p.lock && !lockState(p).ok`:

```
{ lvl: 'bad', t: `${p.name} no longer fills ${s.name} (${reasonText}). Try the lens suggestions below, or unlock it.` }
```

Use `reasonText` from this map:

| reason | text |
|---|---|
| throw | the lens can't zoom far enough |
| shift | lens shift is out of range |
| angle | it would have to point more than ${maxOff}° off-square |
| space | there's no spot in the venue that works |
| behind | the screen is behind it |

- [ ] **Step 1: Check what can be tested in node.** `lock.js` imports three.js-backed modules, so it can't run under `node:test`. Its pure parts (the `reasonText` map and the signature rounding) go in `src/core/follow.js` as `reasonText(reason, maxOff)`. Write a failing test for `reasonText` in `tests/core/follow.test.js` (each reason maps to the text above; an unknown reason gives `'unknown reason'`). Run: `node --test tests/core/follow.test.js`. Expected: FAIL.
- [ ] **Step 2: Implement `reasonText`, then `src/ui/lock.js` and the six hooks listed above.**
- [ ] **Step 3: Build and check.** Run: `npm test && npm run lint && npm run check`. Expected: all pass, with lint clean.
- [ ] **Step 4: Run parity.** Run `npm run build:debug`, then `npm run parity:serve` in the background, then `npm run parity:compare`. Expected: `parity OK: 29 snapshots identical` and `parity OK: 2 snapshots identical`.
- [ ] **Step 5: Do a scripted check in the browser.** Open the debug build over the parity server in the in-app browser. Then:
  1. Run `__bb.preset('basic'); __bb.afterLoad()`.
  2. Set `__bb.S.projectors[0].lock = { screen: __bb.S.screens[0].id, tilt: 'free', tiltDeg: 0, pan: 'free', panDeg: 0, maxOff: 15 }`, set `__bb.dirty.surf = true` and wait a frame. Expected: the first frame only seeds the signature, so the projector doesn't change.
  3. Set `__bb.S.screens[0].x += 0.3; __bb.dirty.surf = true`. Expected: the projector's `x`/`z` are unchanged, and its zoom or shift changed.
  4. Set `__bb.S.screens[0].z -= 8; __bb.dirty.surf = true`. Expected: the projector moved, and a toast appeared.
  5. Expected: no console errors throughout.
- [ ] **Step 6: Commit.**

```bash
git add src/core/follow.js tests/core/follow.test.js src/ui/lock.js src/ui/loop.js src/ui/camera.js src/ui/dimensions.js src/ui/panels/screens.js src/ui/header.js src/ui/panels/projectors.js
git commit -m "feat: locked projectors follow their screen from the redraw loop"
```

### Task 5: Panel controls: Projectors → Fit to target, and Screens

**Files:**
- Modify:
  - `src/ui/panels/projectors.js`: the "Fit to target" section, around lines 425–450, the Target surface select, and the position, yaw and pitch fields at lines 263–265 and 312–313;
  - `src/ui/panels/screens.js`: the screen editor;
  - `src/ui/readouts.js`: the new `plock` readout;
  - `src/ui/help.js`: if help keys live there, add help for "Lock to screen" and "Off-square limit".

**Interfaces:**
- Consumes: `placeAndLock`, `lockHere`, `unlock`, `lockNote`, `lockState` from Task 4.

**Projectors panel, Fit to target, when unlocked** (above the existing buttons):

- `fld('Lock to screen', <select of screens>)`;
- the buttons **Place and lock** and **Lock here**;
- the note: "Place and lock moves the projector square to the screen at the middle of its zoom range. Lock here keeps it where it is. While locked it follows the screen: zoom first, then lens shift, then tilt and pan, and it moves only when nothing else fills the screen."

**When locked:**

- a line `Locked to <b>${name}</b>`, with an **Unlock** button;
- `fld('Tilt', <select: Free | Lock tilt | Lock at set angle>)`, plus `fld('Tilt angle °', num(p.lock, 'tiltDeg', { kind: 'n', step: 0.5, min: -90, max: 90 }))`, shown only for "Lock at set angle";
- `fld('Pan', <select: Free | Lock pan | Lock at set angle>)`, plus `fld('Pan angle °', num(p.lock, 'panDeg', { kind: 'n', step: 0.5, min: -360, max: 360 }))`;
- `fld('Move instead of tilting or panning past (° off-square)', num(p.lock, 'maxOff', { kind: 'n', step: 1, min: 0, max: 60 }))`;
- `<p class="note" data-ro="plock">`, filled by `updateReadouts` with `lockNote(p)`;
- the note: "Planning estimate: confirm the lens with the manufacturer's calculator."

**Behaviour:**

- Choosing "Lock tilt" sets `tiltDeg = p.pitch`. Choosing "Lock at set angle" keeps `tiltDeg` and sets `p.pitch = tiltDeg`. Pan works the same way with yaw.
- The Target surface select gets `disabled` while locked, with the help text "Unlock to change".
- **X, Z, Height above ground:** pass `after: () => p.lock && unlock(p, 'Unlocked from … The projector stays where you put it.')`.
- **Yaw and Pitch:** pass `after`. When the matching lock axis is `'hold'`, update `panDeg`/`tiltDeg` to the typed value. When it's `'deg'`, update it too, so the field and the setting agree.
- Re-render the panel after lock and unlock, using the same refresh the panel already uses after the fit buttons.

**Screens panel** (in the screen's editor):

- section "Locked projectors":
  - `fld('Lock a projector to this screen', <select of projectors not locked to it>)`;
  - **Place and lock** and **Lock here**;
  - a list `name — Unlock` for each projector locked to this screen.

**Steps:**

- [ ] **Step 1: Add the controls in both panels and the `plock` readout.**
- [ ] **Step 2: Build and check.** Run: `npm test && npm run lint && npm run check && npm run build`. Expected: all pass.
- [ ] **Step 3: Run parity.** Run `npm run build:debug`, then `npm run parity:compare` (server running). Expected: 29 + 2 snapshots identical.
- [ ] **Step 4: Check in the browser by clicking, as a user would.** Using `read_page` / `find`:
  1. Select a projector, choose a screen and click **Place and lock**. Expected: the projector sits square to the screen, zoom is 50%, and the panel shows "Locked to …".
  2. Drag the screen a little. Expected: the note reads "zoom and lens shift adjusted", and the projector's X and Z are unchanged.
  3. Set Pan to "Lock pan" and drag the screen sideways past the shift range. Expected: yaw stays the same, and the projector moves (with a toast) or warns.
  4. Type a new X. Expected: an "Unlocked from …" toast, and the panel returns to the unlocked controls.
  5. On the Screens panel, use **Lock here** with a projector. Expected: it appears in the list, and **Unlock** removes it.
  6. Delete the screen. Expected: the projector is unlocked with no error.
  7. Expected: every control has a visible label, and the console shows no errors.
- [ ] **Step 5: Commit.**

```bash
git add src/ui/panels/projectors.js src/ui/panels/screens.js src/ui/readouts.js src/ui/help.js
git commit -m "feat(ui): lock-to-screen controls on the Projectors and Screens panels"
```

### Task 6: Final check

- [ ] Run: `npm test && npm run lint && npm run check && npm run build`. Expected: all pass.
- [ ] Rebuild the debug build and run parity. Expected: 29 + 2 snapshots identical.
- [ ] Run the review-focus checks in the browser:
  - a curved screen locked and dragged;
  - "Lock here" on a projector pitched −38°, which must not move on lock;
  - a continuous screen drag, giving at most one move toast per 3 s;
  - save the plan, reload the page and load it, then confirm no projector moved before you touch anything;
  - a fixed-lens model locked and nudged.
