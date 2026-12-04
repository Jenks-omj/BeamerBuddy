# Collision with walls: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dragging a projector or screen stops at walls. Typed positions that land in a wall get a warning. A per-object
"Can sit past walls (booth or window)" switch, off by default, turns both off.

**Architecture:**
- The pure sweep, slide and "inside a wall" maths lives in `src/core/collide.js`. It works on an abstract
  `firstHit(a, b) → t | null` segment test, so it can be tested with fake walls.
- `src/scene/collide.js` builds that test for the live venue:
  - an axis-aligned box for indoor rooms and theatres;
  - the model's BVH (`bvhTrace`) for imported models.
  It also answers the warnings.
- Drags in `src/ui/camera.js` call it.
- Warnings go through `src/ui/panels/report.js`.
- Lock-to-screen gets an optional `clear(L)` in its input.

**Tech Stack:** Plain ES modules and esbuild, tested with `node:test`, the parity harness and the in-app browser.

**Spec:** `docs/superpowers/specs/2026-12-04-collision-design.md`

## Global Constraints

- `src/core/` stays pure (`tests/core/purity.test.js`).
- **Projector clearance:** 0.3 m from the lens point to any surface. **Screens:** may sit flush, with a 0.01 m stop gap
  in models.
- **Colliders:**
  - Indoor: the room box `[0, W] × [0, H] × [0, L]`.
  - Theatre: the box `[0, thG().W] × [0, thG().H] × [0, thG().L]`. The proscenium isn't a collider.
  - Model: the BVH plus `[0, size]` bounds.
  - Outdoor: unchanged (today's ±50 m pad, no walls).
- **Field name:** `pastWalls: false` on projectors (`newProjector`) and screens (`newScreen`) in `src/state/plan.js`.
  Missing on old plans means false.
- **Switch label:** `Can sit past walls (booth or window)`.
- **Warning copy, verbatim:**
  - projector `${name} is inside a wall or behind one.`; screen `${name} is inside a wall or behind one.`
  - `${name} is outside the room.`
  - `${name}'s lens is below the floor.` / `${name}'s lens is above the ceiling.` (projectors only)
  - each followed by ` If that's intended (a booth or window), turn on "Can sit past walls".`
- Typed values are never clamped by collision. Saved plans are never moved on load.
- **Parity:** every figure identical. Panel text may differ only by added warning lines.
- Push nothing. Commit on a feature branch.

## Review Focus

1. **A screen hung flush on a wall** (preset "Wall screen" at z = 0.04) must drag along the wall freely and raise no
   warning.
2. **Drag speed in a large model:** a drag frame must stay smooth. The sweep is a handful of BVH segment casts, never a
   grid search.
3. **A projector already inside a wall when the drag starts** (an old plan): the drag must not freeze it. Allow moves
   that don't go deeper; simplest is to allow any move whose start is already blocked.
4. **The `pastWalls` switch on:** no stop, no warning, and lock-to-screen may use spots past walls.
5. **Lock-to-screen in a model:** an automatic move must not land in the next room. `clear(L)` also requires a clear
   line from the lens to the screen centre.

---

### Task 1: Pure sweep, slide and inside test

**Files:** Create `src/core/collide.js`. Test `tests/core/collide.test.js`.

**Interfaces:** Produces:

- `boxHit(box, clr) → firstHit`, where `box = {x0, x1, y0, y1, z0, z1}`.
  - `firstHit(a, b)` takes 3D points `{x, y, z}` and returns the fraction t ∈ [0, 1] at which the segment first comes
    within `clr` of a face from inside, or null.
  - A start already outside the shrunk box returns null (Review Focus 3).
- `sweep(from, to, firstHit, pts = [{x: 0, y: 0, z: 0}]) → {x, z, blocked}`.
  - `from` and `to` are `{x, y, z}`. `pts` are offsets of the object's sample points from its reference point (a
    screen's corners and edge midpoints; one zero offset for a projector).
  - It moves the reference point as far toward `to` as all points allow. Use the minimum t over the points, and back
    off 1e-3 of the move.
  - If blocked, it tries the X-only move, then the Z-only move, from that stop point, keeping the farther one: this is
    the slide.
- `insideFromProbes(probes) → boolean`.
  - `probes` has one entry per horizontal direction: `{hit: boolean, back: boolean}`.
  - True when at least 3 of the 4 probes hit, and at least 3 of those first hits are back faces.

- [ ] **Step 1: Write the failing tests** (fake wall: the plane x = 5, blocking from x < 5):

```js
const wall = (a, b) => (a.x < 5 && b.x >= 5 ? (5 - a.x) / (b.x - a.x) : null);
test('free move goes all the way', () => assert.deepEqual(pick(sweep(P(0,0), P(2,1), wall)), { x: 2, z: 1, blocked: false }));
test('stops at the wall', () => { const r = sweep(P(0,0), P(10,0), wall); assert.ok(r.blocked && r.x < 5 && r.x > 4.98); });
test('slides along the wall', () => { const r = sweep(P(0,0), P(10,3), wall); assert.ok(r.x < 5 && Math.abs(r.z - 3) < 1e-9); });
test('any sample point stops it', () => assert.ok(sweep(P(0,0), P(10,0), wall, [{x:0,y:0,z:0},{x:2,y:0,z:0}]).x < 3));
test('boxHit keeps clearance', () => { const h = boxHit({x0:0,x1:10,y0:0,y1:3,z0:0,z1:10}, 0.3); assert.ok(Math.abs(h(P(5,5), P(20,5)) - 4.7/15) < 1e-9); });
test('boxHit lets a start outside move', () => assert.equal(boxHit({x0:0,x1:10,y0:0,y1:3,z0:0,z1:10}, 0.3)(P(12,5), P(14,5)), null));
test('inside a solid: most probes hit back faces', () => {
  assert.equal(insideFromProbes([B, B, B, F]), true);
  assert.equal(insideFromProbes([F, F, B, N]), false);
});
```

  The helpers are `P(x, z) = {x, y: 1, z}`, `pick` (which keeps x, z and blocked rounded to 1e-9), and
  `B = {hit: true, back: true}`, `F = {hit: true, back: false}`, `N = {hit: false, back: false}`.

- [ ] **Step 2:** Run `node --test tests/core/collide.test.js`. Expected: FAIL, because the module isn't found.
- [ ] **Step 3:** Implement the three exports, with a header comment in the project's style.
- [ ] **Step 4:** Run `node --test tests/core/collide.test.js tests/core/purity.test.js`. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(core): sweep, slide and inside-wall maths for collision`.

### Task 2: Venue colliders, the switch and warnings

**Files:**
- Create `src/scene/collide.js`.
- Modify:
  - `src/state/plan.js`: `pastWalls: false` in both factories;
  - `src/ui/panels/projectors.js`: a `chk` after "Projector on";
  - `src/ui/panels/screens.js`: a `chk` in the position block;
  - `src/ui/panels/report.js`: `projWarnings`, plus screen wall warnings added in `allWarnings`.

**Interfaces:** Consumes `boxHit` and `insideFromProbes` from Task 1, and `bvhTrace`, `BVH`, `MODELGEO` from
`src/scene/model.js`. Produces:

- `venueHit(clr) → firstHit | null`. Null for outdoor.
  - **Model:** cast `bvhTrace(a, b − a)` with `t1 = 1 + clr/len` (the clearance ahead). Return a hit as
    `max(0, t − clr/len)`. Combine with `boxHit` on the model bounds, taking the smaller t.
- `wallWarning(obj, kind) → string | null`, where `kind` is `'proj' | 'scr'`.
  - Returns null when `obj.pastWalls` is set, or for outdoor.
  - **Projector:** the lens is `lensPos(p)`.
    - Outside the plan box → outside the room.
    - Lens y below `baseAt` → below the floor. Above the ceiling height (indoor `S.room.H`, theatre `thG().H`) → above
      the ceiling.
    - **Model only:** inside a wall when `insideFromProbes` (4 horizontal BVH rays of up to 50 m; "back" means
      `dot(n, d) > 0`, using the triangle normal as `bvhRay` computes it) says so, or when a 6-direction probe hits
      within 0.3 m.
  - **Screen:** test its 9 `screenWorld` sample points.
    - Any point outside the box → outside the room.
    - **Model only:** `insideFromProbes` at the centre. There's no clearance probe, so flush is fine.
  - The returned string is the verbatim copy from Global Constraints.
- `projClear(L, c) → boolean`: L is 0.3 m clear of model surfaces (6 probes), and the segment L → c has no BVH hit before
  c (minus 0.05 m). True outside model mode.

- [ ] **Step 1:** Implement `src/scene/collide.js` and add `pastWalls` to both factories.
- [ ] **Step 2:** Add the switch to both panels:
  - `chk(p, 'pastWalls', 'Can sit past walls (booth or window)', { on: 'obj' })`;
  - the same for screens with `on: 'surf'`.
- [ ] **Step 3:** In `projWarnings`, push `{lvl: 'warn', t}` when `wallWarning(p, 'proj')` returns text. In
  `allWarnings`, do the same for each screen with `wallWarning(s, 'scr')`.
- [ ] **Step 4:** Run `npm test && npm run lint && npm run build && npm run check`. Expected: all pass.
- [ ] **Step 5:** Commit: `feat: past-walls switch and wall warnings`.

### Task 3: Drags stop at walls

**Files:** Modify `src/ui/camera.js` (the drag `pointermove` handler).

**Interfaces:** Consumes `venueHit` from Task 2 and `sweep` from Task 1.

- When the dragged object is a projector or screen, `!obj.pastWalls`, and `venueHit(...)` isn't null:
  - Projector: clearance 0.3, one sample point at the lens.
  - Screen: clearance 0 in a box and 0.01 in a model. Its sample points are the 9 `screenWorld` points as offsets from
    `(s.x, y, s.z)`.
  - Replace the clamp result with `sweep(from = current position, to = clamped target, ...)`. Here y is the lens height,
    or each point's own height.
- Keep `snapToGuides` after the sweep, and sweep the snapped result again so a snap can't jump a wall.
- Other kinds (risers, people) and outdoor are unchanged.

- [ ] **Step 1:** Implement.
- [ ] **Step 2:** Run `npm test && npm run lint && npm run build && npm run check`. Expected: all pass.
- [ ] **Step 3:** Commit: `feat(ui): dragging a projector or screen stops at walls`.

### Task 4: Lock-to-screen stays clear of walls

**Files:**
- Modify `src/core/follow.js` (`inVenue`).
- Modify `src/ui/lock.js` (`lockInput`).
- Test `tests/core/follow.test.js`.

**Interfaces:**
- `follow` input gains an optional `clear(L) → boolean`. `inVenue` returns false when `clear` is present and returns
  false.
- `lockInput` sets `clear: (L) => projClear(L, c)` unless `p.pastWalls`.

- [ ] **Step 1: Write the failing test:**

```js
test('moves never land where clear() says no', () => {
  const I = { ...inp({ dz: -6 }), clear: (L) => L.x <= 5 };
  const r = follow(I);
  assert.ok(r.kind !== 'move' || r.L.x <= 5 + 1e-9);
  assert.ok(r.kind === 'none' || allCovered(I, r));
});
test('placeFor respects clear()', () => {
  const P = placeFor({ ...inp(), clear: (L) => L.z <= 6 });
  assert.ok(P.L.z <= 6 + 1e-9);
});
```

- [ ] **Step 2:** Run `node --test tests/core/follow.test.js`. Expected: the new tests FAIL.
- [ ] **Step 3:** Implement the `inVenue` change and the `lockInput` field.
- [ ] **Step 4:** Run `npm test`. Expected: all pass.
- [ ] **Step 5:** Commit: `feat: lock-to-screen moves stay clear of walls`.

### Task 5: Verify

- [ ] **Step 1:** Run `npm test && npm run lint && npm run build && npm run check`. Expected: all pass.
- [ ] **Step 2:** Run parity (`npm run build:debug`, serve, capture, compare). Expected: no figure changes, and panel text
  differs only by added warning lines.
- [ ] **Step 3:** Check in the in-app browser:
  1. Gallery preset: drag a projector into the side wall. It stops 0.3 m short and slides along the wall.
  2. Drag "Wall screen" sideways: it moves freely along its wall with no warning. Drag it into the corner: it stops with
     its edge at the wall.
  3. Type a projector X of −2: the value is kept, and the "outside the room" warning shows on the report.
  4. Turn on "Can sit past walls": the warning goes, and dragging passes the wall.
  5. Load the chapel model (local fixture only, never committed):
     - a drag into a wall stops;
     - a typed spot inside a wall warns;
     - with the frame time checked, a drag stays smooth.
  6. A locked projector: drag its screen far back. The follow move doesn't put the projector in or past a wall.
  7. No console errors.
- [ ] **Step 4:** Commit any fixes found: `fix: collision review findings`.
