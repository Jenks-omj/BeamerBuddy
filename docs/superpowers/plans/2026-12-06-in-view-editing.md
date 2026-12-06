# Change projectors and screens in the 3D view: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** a floating card beside the selected projector or screen holds its everyday settings, and two drag handles let you aim a projector and change its height, without going back and forth to the side panel.

**Architecture:**
- **The card** is an HTML element over the 3D view, positioned every frame from the selected object's projected position. It is built from the existing `num`, `sel` and `fld` helpers, with ids of its own.
- **Card and panel stay in step** through a small "bound field" refresh: every number or select field remembers how to read its value, and once a frame any field that isn't being edited is refreshed from the plan.
- **The handles** are HTML elements too: big, crisp and styled like the app. Their maths (aim angles, height along a vertical line) lives in a new pure core module.

**Tech stack:** plain ES modules bundled by esbuild into `index.html`, three.js (a global `THREE`), `node --test` for the core and state.

**Spec:** `docs/superpowers/specs/2026-12-06-in-view-editing-design.md`

## Global constraints

- Copy uses the side panel's wording and units. Labels: "Height above ground", "Turn (yaw) °", "Tilt (pitch) °", "Zoom (throw ratio)", "Lens shift V %", "Lens shift H %", "Target surface". Screen labels: "Width", "Height", "Bottom above ground", "Facing (yaw °)", "Tilt °".
- Figures are planning estimates. Any new copy about lenses tells users to confirm the lens with the manufacturer's calculator (CLAUDE.md).
- `src/core/` stays pure: no DOM, no three.js, no live state (`tests/core/purity.test.js`).
- Nothing saved in a plan changes. `npm run parity:compare` must stay identical to the golden files.
- No commit carries Claude attribution (no Co-Authored-By trailer).
- After each task: `npm run lint`, `npm test`, `npx prettier --check src tests`, `npm run build` and `npm run check` all pass, and the built `index.html` is committed with the source.
- Accessibility:
  - real labelled form controls;
  - selecting an object never moves keyboard focus;
  - Escape closes the card and puts focus back;
  - nothing is shown by colour alone;
  - handle hit targets are at least 28 × 28 px.

## Review focus

1. **Feet as the unit.** With `S.units === 'ft'`, card length fields show and take feet exactly as the panel does, and the height-handle label shows feet. *Tested in Task 2's browser check.*
2. **Deleting, Reset or loading a plan while the card is open.** The card disappears cleanly, with no errors in the console, when `S.sel` names an object that no longer exists. *Task 3's browser check.*
3. **Typing in the card while the frame loop refreshes.** The focused field is never overwritten mid-typing, and neither is the field being dragged to change. *Task 2's browser check.*
4. **The beam centre hits nothing** (outdoor sky, or aimed out of a model). The aim dot still shows, hollow, 10 m along the centre ray, and can be dragged back onto a surface. *Task 6.*
5. **Escape during a handle drag** puts the projector back exactly where it was. *Tasks 6 and 7.*

---

### Task 1: Aim and height maths in the core

**Files:**
- Create: `src/core/aim.js`
- Test: `tests/core/aim.test.js`

**Interfaces:**
- Produces: `aimAngles(d, { cx, cy, roll, pitch })`.
  - `d` is the world direction from the lens to the point to aim at, a `{x,y,z}` that need not be unit length.
  - `cx, cy` are the projector's picture-centre offsets from `projectorOptics` (`q.cx`, `q.cy`).
  - `roll` and `pitch` are in degrees. `pitch` is the current one, used to pick between two solutions.
  - Returns `{ yaw, pitch, reached }`: degrees rounded to 2 places, `yaw` in (−180, 180], `pitch` in [−90, 90]. `reached` is false when the picture centre can't land on `d` within ±90° of pitch; pitch is then clamped to the nearer limit.
- Produces: `heightOnVertical(o, dir, px, pz)`.
  - Returns the `y` of the point on the vertical line through (`px`, `pz`) closest to the ray `o + t·dir` (t ≥ 0).
  - Returns `null` when the ray is within 1° of vertical, or the closest point is behind the ray's origin.

**Maths for `aimAngles`** (the signature doesn't settle it). It matches `projBasis` in `src/scene/geometry.js`: Euler 'YXZ', and the centre ray is `f + cx·r + cy·u`.
- Local centre vector: `c0 = Rz(roll)·(cx, cy, −1)`.
- Pitch solves `c0y·cos P − c0z·sin P = |c0|·d̂y`. Write it as `A cos P + B sin P = k` with `A = c0y`, `B = −c0z`, `k = |c0|·dy/|d|`, `R = √(A²+B²)`.
  - If `|k| ≤ R`: `P = atan2(B, A) ± acos(k/R)`. Keep the candidates in [−90°, 90°] and take the one nearest the current `pitch`.
  - Otherwise, or if neither candidate is in range: clamp to ±90° on the side of `k`, with `reached: false`.
- Then `v = Rx(P)·c0` and `yaw = atan2(dx, dz) − atan2(vx, vz)`, wrapped to (−180, 180].

- [ ] **Step 1: Write the failing tests** in `tests/core/aim.test.js`, using `assert` with a ±0.01 tolerance:
  - `aimAngles({x:0,y:0,z:-1}, {cx:0,cy:0,roll:0,pitch:0})` gives `{yaw:0, pitch:0, reached:true}`
  - `aimAngles({x:1,y:0,z:0}, {cx:0,cy:0,roll:0,pitch:0}).yaw` is `-90` (agrees with `fitProj` 'aim': `atan2(-dx,-dz)`)
  - `aimAngles({x:0,y:1,z:-1}, {cx:0,cy:0,roll:0,pitch:0}).pitch` is `45`
  - shift up: `aimAngles({x:0,y:0,z:-1}, {cx:0,cy:0.5,roll:0,pitch:0}).pitch` is `-26.57`
  - ceiling mount: the same with `roll:180` gives pitch `26.57`
  - sideways shift: `aimAngles({x:0,y:0,z:-1}, {cx:0.2,cy:0,roll:0,pitch:0})` gives yaw `11.31` and pitch `0`
  - out of reach: `aimAngles({x:0,y:-1,z:0}, {cx:0,cy:0.5,roll:0,pitch:0})` gives `reached:false` and pitch `-90`
  - round trip: for yaw 30, pitch −12, roll 0, cx 0.1, cy 0.3, build the centre direction the same way `projBasis` does (Euler YXZ written out with plain trig, not three.js). `aimAngles` of that direction, with `pitch:-12`, returns yaw 30 and pitch −12.
  - `heightOnVertical({x:0,y:2,z:5}, {x:0,y:0,z:-1}, 0, 0)` is `2`
  - `heightOnVertical({x:0,y:2,z:5}, {x:0,y:0.2,z:-1}, 0, 0)` is `3`
  - `heightOnVertical({x:0,y:2,z:5}, {x:0,y:1,z:0}, 0, 0)` is `null` (vertical ray)
  - `heightOnVertical({x:0,y:2,z:5}, {x:0,y:0,z:1}, 0, 0)` is `null` (line behind the ray)
- [ ] **Step 2: Run them and check they fail.** Run `node --test tests/core/aim.test.js`. Expected: FAIL, because the module can't be found.
- [ ] **Step 3: Implement** `aimAngles` and `heightOnVertical` in `src/core/aim.js`, with a header comment in the style of the other core files. Use plain numbers or `v3` from `src/core/vec3.js`.
- [ ] **Step 4: Run all the tests.** Run `npm test`. Expected: all pass, including `purity.test.js`.
- [ ] **Step 5: Commit.** `git commit -m "feat(core): aim angles and vertical-line height for in-view handles"`

### Task 2: Fields that stay in step, and a shared zoom slider

**Files:**
- Modify: `src/ui/panel.js` (`num`, `sel`, and a new `refreshBound`)
- Modify: `src/ui/panels/projectors.js:239-250` (move the zoom slider into `zoomSlider`)
- Modify: `src/ui/loop.js:133` (call `refreshBound` after `updateReadouts`)

**Interfaces:**
- Produces: in `panel.js`, `refreshBound(root = document)`. For every element in `root` with an `_read` function, it sets `.value = el._read()` when it differs. It skips `document.activeElement`, and skips a field while it is being dragged to change (the scrub state). Run it every frame from the loop, while no drag is under way.
- Produces: `num` and `sel` set `i._read`, which returns the displayed value of `obj[key]`. For `num` that's `toV(obj[key])`, so units are respected. Both keep their existing signatures, plus the existing `id` option.
- Produces: `export function zoomSlider(p, id)` in `projectors.js`. It returns the range input (0 to 1, step 0.001) and sets `_read = () => p.zoom`. On input it sets `p.zoom` and calls `changed('obj')`. The panel calls it with `'f-' + p.id + '-zoom'`.

- [ ] **Step 1: Implement** `_read` on `num` and `sel`, `refreshBound` and `zoomSlider`. Use `zoomSlider` in the panel.
- [ ] **Step 2: Wire it into the loop.** Call `refreshBound()` in `loop.js` next to `updateReadouts()`.
- [ ] **Step 3: Check in the browser.** Run `npm run build` and open the app (see Task 8 for how). Drag a projector in the 3D view: the panel's X and Z follow live. Then switch the units to ft and type in X: the value isn't overwritten while you type, and shows feet. Also check *Review focus 1 and 3*.
- [ ] **Step 4: Run the checks** listed under Global constraints. All pass.
- [ ] **Step 5: Commit.** `git commit -m "feat(ui): bound fields stay in step with the plan; zoom slider is reusable"`

### Task 3: The card, with the screen card

**Files:**
- Create: `src/ui/card.js`
- Modify: `src/index.html` (add `<div id="card" role="group" hidden></div>` inside `#view`, right after `#labels`)
- Modify: `src/styles.css` (styles for `#card`, `#card.dock`, and the card's header and close button)
- Modify: `src/ui/loop.js` (call `placeCard()` after `updateLabels()`)
- Modify: `src/ui/panel.js` (call `buildCard()` at the end of `render()`)
- Modify: `src/main.js` (call `initCard()` at start-up, next to the other `init*` calls)

**Interfaces:**
- Consumes: `num`, `sel`, `fld`, `btn` and `select` from `panel.js`; `screenWorld` and `lensPos` from `scene/geometry.js`; `camera`, `S` and `renderer`.
- Produces from `card.js`:
  - `initCard()` adds the key handler.
  - `buildCard()` rebuilds the card's contents for `S.sel`, or hides it.
  - `placeCard()` positions the card each frame.
  - `cardAnchor()` returns the world point the card sits next to: the lens for a projector, the screen's middle right edge (`screenWorld(s, 1, 0.5)`) for a screen.
  - `projCard` is a slot that Task 4 fills.

**What the card does:**
- **When it shows:** when `S.sel` is a projector or screen that exists, and `camMode` is not 'person'. In Lens view (`camMode === 'pov'`) it shows only for the projector at `povId`. Otherwise it is hidden and empty.
- **Header:** the object's name (its `id` is used by `aria-labelledby`), then a "×" button labelled "Close (deselect)" that calls `select(kind, null)`.
- **Screen fields:** these card field ids start `c-` (e.g. `c-${x.id}-w`) so they don't clash with the panel's. Each passes `on: 'surf'` and uses the same min and max as `screens.js`.
  - Width `w`
  - Height `h`
  - Bottom above ground `elev`
  - Facing (yaw °) `yaw`
  - Tilt ° `tilt`
- **Footer:** a "More settings" link that opens the Screens tab if needed and focuses that screen's first field in the panel. Below it, a verdict line with `data-ro="sverdict"`.
- **Placing it:**
  - Project the anchor to the screen. Put the card 16 px to the right of that point, vertically centred on it.
  - If it would overflow the view on the right, flip it to the left side. Then clamp it inside the view with an 8 px margin.
  - If the anchor is behind the camera, keep the last position, clamped.
  - Round to whole pixels and write the style only when it changes, as `labels.js` does.
- **Narrow views:** when `#view` is under 640 px wide, add class `dock`. The card then sits along the bottom of the view at full width, and isn't placed from the anchor.
- **Escape:** when focus is inside the card, Escape calls `select(kind, null)` and focuses `renderer.domElement`. That element gets `tabindex="0"` if it has none.
- **Focus:** building the card never moves focus. If the field that had focus is rebuilt, focus is put back on the new field with the same id.

- [ ] **Step 1: Implement** `card.js` and the markup, styles and wiring above.
- [ ] **Step 2: Check in the browser.** Select the wall screen: the card shows beside it, its Width matches the panel, and changing Width in the card resizes the screen and updates the panel. Orbit: the card follows without jitter. Narrow the pane below 640 px: the card docks at the bottom. Press Escape in a card field: it deselects and the card closes. Delete the screen with the card open: the card disappears, and there are no console errors (*Review focus 2*).
- [ ] **Step 3: Run the checks.** All pass.
- [ ] **Step 4: Commit.** `git commit -m "feat(ui): floating card beside the selected screen"`

### Task 4: The projector card

**Files:**
- Modify: `src/ui/card.js`
- Modify: `src/ui/panels/projectors.js` (export `targetOptions(p)`, the option list the panel's `tsel` uses)

**Interfaces:**
- Consumes: `zoomSlider` (Task 2), `fitProj` and `targetOptions` from `projectors.js`, `shiftSpec` from `core/catalog/shift.js`, `modelOf` and `lensOf` from `state/bound.js`.

**What's on the card**, top to bottom:
- **Header:** the name, then the model name in a small line.
- **Height above ground** `h` (`num`, min −5, max 100).
- **Turn (yaw) °** `yaw` (`kind:'n'`, step 0.5, ±360) and **Tilt (pitch) °** `pitch` (`kind:'n'`, step 0.5, ±90).
- **Zoom (throw ratio):** `zoomSlider(p, 'c-' + p.id + '-zoom')` inside `fld(..., { wide: true, ro: 'tr' })`.
- **Lens shift V %** `shiftV`, and **Lens shift H %** `shiftH` only when `shiftSpec` reports a horizontal range. Use the same min and max as the panel.
- **Target surface:** `sel(p, 'target', targetOptions(p), { id: 'c-' + p.id + '-target' })`.
- **Buttons:** "Aim at target", "Zoom to fill" and "Place level for target", each calling `fitProj(p, 'aim' | 'fill' | 'place')`.
- **Verdict:** a line with `data-ro="pverdict"`.
- **More settings:** opens the Projectors tab and focuses `f-${p.id}-x`.

- [ ] **Step 1: Implement** the projector card.
- [ ] **Step 2: Check in the browser.**
  - Select P1. Change Tilt in the card: the beam moves, and the panel's Pitch follows.
  - Press "Zoom to fill" on the card: the card's zoom slider and verdict update.
  - Open Lens view on P1: the card shows.
  - Switch to ft: the card's Height is in feet.
- [ ] **Step 3: Run the checks.** All pass.
- [ ] **Step 4: Commit.** `git commit -m "feat(ui): projector card with height, aim, zoom, shift and fit buttons"`

### Task 5: Clicking empty space deselects

**Files:**
- Modify: `src/ui/camera.js` (the canvas `pointerdown` and `pointerup`)

**What changes:**
- On `pointerdown` with no pick hit, and no tool active (guide, measure or crowd), note `{ x, y, t }`.
- On `pointerup`: if the pointer moved under 4 px, and less than 400 ms passed, and `S.sel` is set, call `select(S.sel.kind, null)`.
- An orbit drag never deselects. A click on an object still selects it, as today.
- Update the hint in `setCam`: `'Click an object to change it · drag space to orbit · click empty space to deselect · WASD to walk, Q/E down/up, Shift for faster'`. Also update the same text in `src/index.html` and `guides.js:307`.

- [ ] **Step 1: Implement** the click detection and the new hint text.
- [ ] **Step 2: Check in the browser.** A click on empty floor deselects and closes the card. Orbiting keeps the selection.
- [ ] **Step 3: Run the checks.** All pass.
- [ ] **Step 4: Commit.** `git commit -m "feat(ui): a click on empty space deselects"`

### Task 6: The aim handle

**Files:**
- Create: `src/ui/handles.js`
- Modify: `src/index.html` (`<div id="handles"></div>` after `#card`)
- Modify: `src/styles.css` (styles for `.aimdot` and `.aimdot.miss`)
- Modify: `src/ui/loop.js` (call `placeHandles()` after `placeCard()`)
- Modify: `src/main.js` (call `initHandles()`)

**Interfaces:**
- Consumes: `aimAngles` (Task 1); `castRay`, `rayBegin` and `rayEnd` from `scene/beams.js`; `prep` from `scene/compute.js`; `lensPos` from `scene/geometry.js`; `ray` and `setMouse` from `camera.js`; `applyAutoMount` from `mounting.js`; `changed`, `render` and `toast`.
- Produces from `handles.js`: `initHandles()`, `placeHandles()`, and `handleDrag` (true while a handle is held). `camera.js` and `loop.js` read `handleDrag` to skip their own drag and redraw paths.

**What the aim dot does:**
- **When it shows:** a projector is selected, and `camMode` is 'orbit' or 'top'. It is never shown in Lens view or the person view.
- **Where it sits:** where the selected projector's picture-centre ray hits a surface. Cast from `q.L` along `normalize(q.f + q.cx·q.r + q.cy·q.u)` with `rayBegin()`/`rayEnd()` around it.
- **No hit:** put it 10 m along that ray with class `miss`, which draws a hollow ring (*Review focus 4*).
- **Look and label:** 28 px, with a visible focus and hover ring. It's a `<button>` labelled "Aim: drag where the picture's centre should land", and has `title` text to match.
- **Starting a drag:** `pointerdown` captures the pointer and stores `{yaw, pitch, target}` so Escape can undo it.
- **During the drag:** on each move, `setMouse(e)`, then `castRay(ray.ray.origin, ray.ray.direction, …)`. With no hit, use the point 10 m along the mouse ray.
  - Work out `d` = point − lens.
  - Call `aimAngles(d, { cx: q.cx, cy: q.cy, roll: p.roll, pitch: p.pitch })` with `q` from `prep()`, and write `yaw` and `pitch` to `p`.
  - Call `setDraft(true)`, and set `dirty.objs` and `dirty.compute`.
- **`reached: false`:** show the hint chip text "Can't aim that far with this lens shift". Restore the normal hint on release.
- **On release:**
  - `setDraft(false)`.
  - If `p.autoMount`, call `applyAutoMount(p)`, then aim once more with the new `q`, since roll or shift may have changed.
  - If the drop point's surface key starts with `scr:`, set `p.target` to that screen id and toast `"P1 now targets Wall screen."`. Otherwise set `p.target = 'auto'`, and toast only if it was a screen before: `"P1 now targets whatever the beam hits."`.
  - Call `changed('obj')` and `render()`.
- **Escape during a drag:** restore the stored `yaw`, `pitch` and `target`, then release (*Review focus 5*).

- **Keeping it clear of the card:** export `aimDotXY()` (the dot's screen position, or `null` when hidden). `placeCard()` flips the card to the other side of its anchor when the card's box would cover that point. This covers the design's anti-goal: "the card covers the very thing you are trying to aim at".

- [ ] **Step 1: Implement** `handles.js` (the aim dot only), the markup, the styles and the wiring.
- [ ] **Step 2: Check in the browser.**
  - Drag P1's aim dot across the back wall: the beam follows, and the projector's x, y and z don't change.
  - Drop it on the screen: Target becomes that screen, and "Zoom to fill" fills it.
  - Press Escape mid-drag: P1 is exactly as before.
  - Outdoor example: the dot shows as a ring in the sky and can be dragged onto the ground.
- [ ] **Step 3: Run the checks.** All pass.
- [ ] **Step 4: Commit.** `git commit -m "feat(ui): drag the beam's centre to aim a projector"`

### Task 7: The height handle

**Files:**
- Modify: `src/ui/handles.js`
- Modify: `src/styles.css` (styles for `.hhandle` and its label)
- Modify: `src/scene/collide.js` (export the existing `ceilH()` as `ceilAt()`)

**Interfaces:**
- Consumes: `heightOnVertical` (Task 1), `baseAt`, `ceilAt` and `fmtLen`.

**What the height handle does:**
- **When it shows:** same conditions as the aim dot. It's hidden in 'top' view, where up and down point at the camera.
- **Where it sits:** an up-and-down arrow button 0.6 m above the lens, labelled "Height: drag up or down".
- **Starting a drag:** capture the pointer and store `p.h`. Also store `grab`: the lens `y` minus the `heightOnVertical` reading at the start.
- **During the drag:**
  - `y = heightOnVertical(ray.ray.origin, ray.ray.direction, p.x, p.z) + grab`. Ignore moves where that returns `null`.
  - `p.h = clamp(y − base, 0, ceilAt() − base − 0.1)`, where `base = baseAt(p.x, p.z, p.lvl)`. Use the upper bound only when `ceilAt()` is finite.
  - Round to 3 decimal places.
  - A small label beside the arrow shows `fmtLen(p.h)` while dragging.
- **On release:** `applyAutoMount(p)` if `p.autoMount`, then `changed('obj')` and `render()`.
- **Escape during a drag** restores `p.h`.

- [ ] **Step 1: Implement** the height handle.
- [ ] **Step 2: Check in the browser.**
  - Drag the arrow up and down: the projector rises and falls with a live label in the current units.
  - It stops at the floor and just under the ceiling.
  - The card's Height follows.
  - Press Escape mid-drag: the height is restored.
- [ ] **Step 3: Run the checks.** All pass.
- [ ] **Step 4: Commit.** `git commit -m "feat(ui): drag an arrow to raise or lower a projector"`

### Task 8: Final check and docs

**Files:**
- Modify: `README.md` (one short paragraph on the card and the two handles)
- Modify: `src/ui/help.js`, if the in-app help lists 3D view actions: add the card, the handles and click-to-deselect.

- [ ] **Step 1: Update the docs.**
- [ ] **Step 2: Run the full checks**, then `npm run parity:serve` (in the background) and `npm run parity:compare`. Expected: identical to the golden files.
- [ ] **Step 3: Run through it in the browser** with `node tests/parity/server.mjs` on port 8765:
  - Every check in Tasks 2 to 7 once more.
  - Keyboard only: Tab into the card, change Height with the arrow keys, then press Escape.
  - Each example plan: the card shows and the handles sit in the right place.
  - No console errors.
- [ ] **Step 4: Commit.** `git commit -m "docs: card and handles in the 3D view"`
