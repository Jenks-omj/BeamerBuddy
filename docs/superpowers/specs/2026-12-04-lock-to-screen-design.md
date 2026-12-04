# Auto-place and lock a projector to a screen: design

Date: 2026-12-04. Status: draft for approval.

## Intent

Users can pair a projector with a screen, starting from either one. The app then places that projector where its own body and lens fill the screen best. While the pair is **locked**, any change to the screen (moving, resizing, turning it) makes the projector adjust so it keeps filling that screen.

The adjustment disturbs the real rig as little as possible:

- first it uses what can be changed on the mount and lens;
- it moves the projector only when nothing else will do.

**Who it is for:** artists, curators, museums and production companies laying out a show. They want to try screen positions freely and see straight away whether their chosen projector still covers each screen, and what that costs in rigging. They should not have to re-run the fit buttons after every nudge.

**Brightness note behind the design.** In the app's model, a projector that fills a given screen gives the same brightness at any distance its zoom allows, because its lumens spread over the same area. Brightness drops only through:

- meeting the screen off-axis;
- keystone using up part of the chip;
- objects in the beam.

So "optimal" placement means square and centred, with room left to adjust.

## Goals

- **Auto-place on pairing.** The projector goes square to the screen and centred on it, at the **middle of its zoom range**, at the height its lens shift needs.
- **Follow while locked.** When the screen changes, the app refills it using the least disruptive change, in this order:
  1. zoom;
  2. lens shift, within the lens's published range;
  3. tilt and pan, each unless the user locked it;
  4. keystone, only if that projector has "Apply keystone correction" ticked;
  5. move the projector, as a last resort, to the **nearest spot that works**.
- **Pan lock**, per locked projector, with the same three settings as tilt (Free / Lock pan / Lock pan at a set angle), because some mounts can tilt but not turn sideways once rigged.
- **Tilt lock**, per locked projector, with three settings:
  - **Free** (default): tilt may change to keep the fill.
  - **Lock tilt**: tilt stays at its current angle.
  - **Lock tilt at a set angle**: the user types the degrees.
- **Unlock**, one click, from either the projector or the screen. The projector stays exactly where it is and stops following.
- Figures are shown as planning estimates, per CLAUDE.md. The copy tells users to confirm lens choice with the manufacturer's calculator.

## Non-goals

- No change to the brightness, keystone or occlusion maths itself.
- No new placement "for brightness" beyond square, centred and middle of the zoom range. The model gives no other brightness gain.
- No avoiding people or objects when choosing the nearest spot (see Left to the builder).
- No locking one projector to several screens. Several projectors may each lock to the same screen, but each fills the whole screen (stacking). Blending, where each covers part of a screen with an overlap, is out of scope for now (my call).

## Anti-goals: failure even if it technically works

- A projector jumping somewhere surprising when a small nudge to the screen could have been absorbed by zoom or shift.
- Opening a saved plan and finding projectors silently moved.
- The app fighting the user: they drag a locked projector and it snaps back.
- A projector quietly no longer filling its screen, with nothing telling the user.

## Constraints

- **Purity.** The calculation lives in the pure core (`src/core/`). The purity test enforces this: no DOM, no three.js, no live state. It works on plain numbers and `v3` from `src/core/vec3.js`.
- **No regressions.** Existing fit buttons (`fitProj` in `src/ui/panels/projectors.js`) keep working unchanged. The parity harness (29 + 2 golden snapshots) must stay identical. No existing plan has a lock, so nothing should move.
- **Published limits.** Lens throw range, shift range and keystone range come from the existing catalog helpers:
  - `lensRange(p)`;
  - `shiftSpec(model, lens)`;
  - `m.ks` with type and ±degrees.

  Where a shift range is unpublished, follow the app's existing meaning in `shiftSpec` (`null` = unknown, so any shift is allowed), so the lock agrees with the readouts and fit buttons (my call). An unpublished keystone range means keystone is unavailable to the follow.
- **Saving.** The lock is saved with the plan. `withDefaults` in `src/state/plan.js` fills old plans with "no lock".
- **Accessibility.** Ease of use and accessibility for artists and curators come first (CLAUDE.md). Controls are labelled form controls with help text in the existing `fld`/help style, and nothing is shown by colour alone.

## Approaches considered

1. **Dedicated follow calculator in the core, run when a screen changes (chosen).** A pure function takes:
   - the projector's pose and lens;
   - its limits and tilt lock;
   - the screen's geometry.

   It returns the smallest change that refills the screen. It is triggered from the redraw path whenever a locked projector's screen has changed, which catches every way a screen changes: dragging, typing, presets. (The app has no undo yet.) It is testable with exact numbers. Chosen because it is the only approach that does "nearest spot" properly and keeps the figures testable.
2. **Chain the existing fit buttons.** Rejected. "Place level" jumps to the ideal spot rather than the nearest, which breaks the "don't move it" priority. The buttons also live in UI code and are hard to test.
3. **Re-check every locked projector every frame.** Rejected:
   - it does work constantly;
   - it risks moving projectors on plan load;
   - it complicates the parity harness.

## Decided by the user

- Placement on pairing: middle of the zoom range, square and centred.
- Priority: don't move the projector. Use zoom, lens shift, tilt and the designated keystone before moving.
- When it must move: the nearest spot that works.
- Pan gets its own lock, with the same options as tilt.
- Off-square limit: a set limit per lock, 15° by default; past it the projector moves.
- Tilt keeps the lock where it can. There are options to lock tilt, or lock it at set degrees, because most mounts have tilt.
- There is an Unlock.
- Approach 1.

## Design

### Data

A projector gains `lock`. It is `null` when unlocked, otherwise:

```
{ screen: '<screen id>', tilt: 'free' | 'hold' | 'deg', tiltDeg: <number>,
  pan: 'free' | 'hold' | 'deg', panDeg: <number>, maxOff: 15 }
```

- For tilt, `hold` keeps the pitch the projector had when the lock or the setting was made, stored in `tiltDeg`; `deg` uses the typed `tiltDeg`.
- Pan works the same way on yaw, stored in `panDeg`. Its angle is the same as the projector's existing Yaw field (0° points toward the front, −Z).
- `maxOff` is the **off-square limit** in degrees (default 15, user-editable per lock): the angle between the projector's lens axis and the screen's normal at its centre may not exceed it. Past it, the follow moves the projector instead of tilting or panning further.
- Locking also sets `p.target` to that screen, so the existing readouts and lens suggestions agree.

### The calculation (`src/core/follow.js`)

`follow(input) → result`.

**Input** (plain data):

- projector lens position, yaw, pitch and roll;
- zoom (0–1) and throw range `[a, b]`;
- shift H/V and shift range;
- keystone allowed (the projector's ks box plus the model's `m.ks`);
- the content rectangle's fraction of the chip (what `prep()` gives as `Wc`, `Hc`, `cx`, `cy`);
- tilt lock;
- screen centre, normal, up, chord width and chord height;
- floor and ceiling height at the spot, and the room bounds, for moves.

**Result:**

- `{ kind: 'adjust', zoom, shiftH, shiftV, yaw, pitch }`: the projector stays put; or
- `{ kind: 'move', x, z, h, ...the same }`; or
- `{ kind: 'none', reason }`: nothing within the limits fills the screen.

**Steps, stopping at the first that fills the screen:**

1. **Zoom only.** Throw ratio needed = distance / picture width needed. In range? Done.
2. **Zoom + lens shift.** Express the screen centre's offset from the lens axis as shift; within range? Done.
3. **Zoom + shift + tilt/pan.** Only the free ones change: a held or set tilt fixes pitch, and a held or set pan fixes yaw. If both are locked, this step is skipped. Re-aim so the remaining offset is absorbed, keeping shift where it already sits if possible. The off-square angle must stay within `maxOff`.
4. **Keystone** (only if allowed): square the picture when the model's `m.ks` range covers the angle. Keystone never lifts the `maxOff` limit.
5. **Move.** Search for the nearest lens position (straight-line distance from where it is now) from which steps 1–4 fill the screen. **Headroom:** the result leaves at least 10% of the zoom range and 10% of the shift range spare where possible, so the next small nudge is absorbed in place (builder may tune the figure). Candidates must:
   - keep the lens at or above the floor, or below the ceiling when the mount allows it;
   - stay inside the venue;
   - keep the off-square angle within `maxOff`.
6. If no candidate works: `none`.

"Fills" uses the same criterion as "Zoom to fill": the picture covers the screen.

### When it runs

- On every change, before the redraw rebuilds surfaces, the redraw loop (`src/ui/loop.js`) runs `follow` for each locked projector whose screen's geometry changed since the projector last followed it. The check compares position, size, yaw, curvature and the other fields that shape the screen.
- A stored signature per lock (not saved with the plan) records what was last followed.
- **On plan load,** signatures are seeded from the loaded screens, so loading never moves anything.

### Mounting while locked

The mount (table or ceiling, roll) stays as it is while locked: a follow never flips the projector (my call — the rig stays the rig). Auto mounting applies only at **Place and lock**. Moves check floor and ceiling against the current mount.

### Other things that re-run the follow

Changing the locked projector's model, lens, content area or mounting also re-runs the follow, in the same order (in place first), because the projector's own spec changed (my call). These fields join the signature.

### When the user touches the projector

- Dragging a locked projector, or typing its X/Z/height, **unlocks** it with a toast: "Unlocked from <screen>. The projector stays where you put it."
- Typing zoom, shift, tilt or pan (yaw) by hand keeps the lock. The value stands until the screen next changes. Typing tilt while set to **Lock tilt** updates the held angle; typing yaw while set to **Lock pan** does the same for pan.
- Deleting the screen unlocks its projectors. This joins the existing reset of `p.target` in `src/ui/panels/screens.js`.

### Feedback

When a follow happens, a short note under the projector says what changed, e.g. "Following Screen 2: zoom and lens shift adjusted" or "Following Screen 2: moved 0.6 m to keep filling it".

- **Moves** also give a toast, since they change rigging.
- **`none`:** the projector stays where it is and stays locked. A persistent warning in its panel (and the existing problem readouts) says it no longer fills the screen and why: lens too short or too long, or shift, tilt and pan out of range. It suggests the lens suggestions or unlocking. Keystone use already shows its cost in the brightness and resolution readouts.

### Where the controls go

**Projectors panel, in the existing "Fit to target" section:**

- a **Lock to screen** choice (the screens list) with two buttons:
  - **Place and lock** runs the auto-place (middle zoom, square, centred), then locks;
  - **Lock here** locks without moving and applies only in-place adjustments now. If the projector is already past the off-square limit, Lock here still doesn't move it: it warns, and the limit applies from the next screen change (my call);
- once locked, the section shows:
  - "Locked to <screen>";
  - the **Tilt** setting (Free / Lock tilt / Lock at [°]);
  - the **Pan** setting (Free / Lock pan / Lock at [°]);
  - the **off-square limit** ("Move instead of tilting or panning past [15]° off-square");
  - **Unlock**.

**Screens panel:** a **Lock a projector to this screen** choice with the same two buttons, a list of projectors locked to it, and an Unlock per projector.

**Text sketch (Projectors → Fit to target, locked):**

```
Locked to: Screen 2                [Unlock]
Tilt:  (•) Free  ( ) Lock tilt  ( ) Lock at [ -8 ]°
Pan:   (•) Free  ( ) Lock pan   ( ) Lock at [ 12 ]°
Move instead of tilting or panning past: [ 15 ]° off-square
Following Screen 2: zoom and lens shift adjusted.
Planning estimate — confirm the lens with the manufacturer's calculator.
```

## Calls I made (check these)

- **"Lock here" alongside "Place and lock".** Real installs often have a fixed rigging point.
- **Moving or typing the projector's position unlocks it.** Typing zoom, shift or tilt doesn't.
- **10% headroom** after a move.
- **When nothing works** the projector stays put, stays locked and warns, rather than unlocking.
- **Shift with an unpublished range** counts as unlimited, matching the rest of the app.
- **Mount stays fixed while locked**; model, lens, content or mounting changes re-run the follow.
- **Blending is out of scope**; several locks on one screen means stacking. "Place and lock" on a screen that already has a locked projector warns that they would share a spot.
- **Tilting without keystone** (box unticked) leaves an uncorrected trapezoid that still covers the screen. The app allows it, as it does today, and the readouts show the spill.

## Left to the builder

- **The search method for "nearest spot".** Analytic, or a sampled search refined locally, as long as tests pin the results. It may ignore people and objects in the beam. The existing occlusion readouts still report shadows.
- **Screens facing straight up or down** (floor or ceiling projection): "Place and lock" may fall back to aiming at the centre, as "Aim at target" does.
- **Exact wording** of notes and toasts, in the app's existing plain voice.
- **How the redraw path reaches the screen geometry** for the signature, reusing `screenWorld`, `chordOf` and `chordHOf`.
