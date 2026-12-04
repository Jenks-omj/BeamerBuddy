# Drag to change number fields: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Click a number field and drag up or down to change its value, live in the 3D view.

**Architecture:**
- The pure value maths lives in `src/core/scrub.js`.
- The shared `num()` helper in `src/ui/panel.js` gets pointer handlers that scrub, using pointer lock where allowed. While scrubbing, the app uses the draft display.
- Releasing the pointer fires the field's `change` event, so the lock fields commit.

**Tech Stack:** Plain ES modules and esbuild, tested with `node:test`, the parity harness and the in-app browser.

**Spec:** `docs/superpowers/specs/2026-12-04-scrub-number-fields-design.md`

## Global Constraints

- `src/core/` stays pure (`tests/core/purity.test.js`).
- 4 px per step. Shift gives ×10, Alt gives ×0.1. Up increases.
- A drag starts only after 3 px of movement. A plain click still focuses the field for typing.
- Touch (`pointerType === 'touch'`) keeps today's behaviour.
- Field limits always apply.
- Parity: every figure is identical. Panel text may differ only by added lines, and this change should add none.
- Push nothing. Commit on a feature branch.

## Review Focus

1. **A click with tiny jitter (under 3 px).** It must focus for typing and never change the value.
2. **Feet units.** The step is 0.5 ft in display units, and the stored value stays in metres (`fromD`).
3. **Lock fields** (maxOff, tilt/pan angle). A scrub must commit once on release, not on every step.
4. **Pointer lock refused or unavailable** (e.g. iframe). Scrubbing still works from movementY or clientY deltas.
5. **Releasing outside the window, or pressing Escape.** The draft display must end and the value must stay at its last good number.

---

### Task 1: Pure scrub maths

**Files:** Create `src/core/scrub.js`. Test `tests/core/scrub.test.js`.

**Interfaces:** Produces `scrubValue(start, dy, step, { shift = false, alt = false, min, max, px = 4 }) → number`.

- `dy` is pixels moved, with up negative, as in screen coordinates.
- The result is `start + round(−dy / px) × step × (shift ? 10 : alt ? 0.1 : 1)`.
- Clamp the result to `[min, max]` where given.
- Round to the step's decimal places, plus 1 more when alt is held. This avoids results like 0.30000000000000004.
- All values are in display units, as the input holds them.

- [ ] **Step 1: Write the failing tests.**

```js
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
```

- [ ] **Step 2:** Run `node --test tests/core/scrub.test.js`. Expected: FAIL, because the module isn't found.
- [ ] **Step 3:** Implement `scrubValue` in `src/core/scrub.js`, with a header comment in the project's style.
- [ ] **Step 4:** Run `node --test tests/core/scrub.test.js tests/core/purity.test.js`. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(core): scrub maths for drag-to-change number fields`.

### Task 2: Scrubbing in the shared number field

**Files:**
- Modify `src/ui/panel.js` (`num`).
- Modify `src/styles.css`: add `cursor: ns-resize` on `input[type='number']`, but not when the field has focus, where the text cursor stays.

**Interfaces:** Consumes `scrubValue` from Task 1, `setDraft` from `src/state/live.js` and `dirty` from `src/ui/loop.js`.

**Behaviour in `num()`:**
1. Set `i.title = 'Drag up or down to change · Shift: faster · Alt: finer'`.
2. **On `pointerdown`:**
   - Ignore it if `e.pointerType === 'touch'`, if the button isn't the main one, or if `document.activeElement === i`, since a focused field is for typing and selecting text.
   - Otherwise record `startY`, `start = parseFloat(i.value)` and `moved = false`. Call `preventDefault()` so the field doesn't focus yet.
3. **On `pointermove`** (listen on the input, with pointer capture via `i.setPointerCapture(e.pointerId)`):
   - Add up `dy` from `e.movementY`, which works with pointer lock, or else from the `clientY` delta.
   - When `|dy|` first exceeds 3: set `moved = true`, call `setDraft(true)` and `i.requestPointerLock?.()`. If it throws or is refused, carry on without it.
   - While moved: compute `v = scrubValue(start, dy, step, { shift: e.shiftKey, alt: e.altKey, min: i.min, max: i.max })`, using the numeric `min`/`max` attributes when set. Set `i.value = v` and dispatch an `input` event, so the existing input handler converts units, clamps, runs `after` and calls `changed`.
4. **On `pointerup`, `pointercancel`, or a pointer-lock change that ends the lock:**
   - Release capture and call `document.exitPointerLock?.()` if this field holds the lock.
   - If `moved`: call `setDraft(false)`, set `dirty.surf = dirty.compute = true`, and dispatch `change` once.
   - If not moved: focus the field (`i.focus()`) and select its text (`i.select()`), so a plain click still types.
5. **Escape during a drag** ends it the same way as a release. The value keeps the last scrubbed number.

- [ ] **Step 1:** Implement the handlers and the CSS.
- [ ] **Step 2:** Run `npm test && npm run lint && npm run build && npm run check`. Expected: all pass.
- [ ] **Step 3:** Run parity: `npm run build:debug`, serve, capture and compare. Expected: no figure changes, and no panel-text differences beyond the earlier lock-control additions. The hover hint is a `title` attribute, not text.
- [ ] **Step 4:** Check in the in-app browser, on the Projectors panel:
  1. A plain click on Pitch focuses it with the text selected. Typing works.
  2. Drag up about 40 px on Yaw: yaw rises about 10 steps, and the 3D view follows.
  3. Shift-drag moves 10× as far. Alt-drag moves in tenth steps.
  4. Scrubbing Pitch past 90 stops at 90.
  5. In feet units, a scrub on X steps 0.5 ft, and the stored `p.x` changes by 0.1524 m per step.
  6. On a locked projector, scrubbing maxOff commits once on release: the note updates once.
  7. No console errors.
- [ ] **Step 5:** Commit: `feat(ui): drag up or down on a number field to change it`.
