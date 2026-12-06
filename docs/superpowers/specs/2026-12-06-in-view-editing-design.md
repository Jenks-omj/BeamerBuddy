# Change projectors and screens in the 3D view: design

Date: 2026-12-06. Status: draft for approval.

## Intent

Today, changing a projector or screen means going back and forth: you click it in the 3D view, then go to the side panel to change its height, angle or zoom, then look back at the view to see what happened. Artists and curators should be able to do the everyday work where they are already looking.

This comes in two parts, built in this order:

1. **A floating card** beside the selected projector or screen in the 3D view. It holds the handful of settings people change most, so they don't need the side panel for everyday changes.
2. **Two handles on a selected projector** for the moves that feel best done by hand:
   - **Aim:** drag the beam's centre across the walls to point the projector.
   - **Height:** drag an arrow up or down to raise or lower it.

The side panel stays exactly as it is, for the full detail.

**Who it is for:** artists, curators, museums and production companies laying out a show, many of them working on a laptop trackpad. CLAUDE.md puts ease of use, clarity and accessibility first.

## Goals

- **One place to work.** Selecting a projector or screen opens its card next to it. Everyday changes need no trip to the side panel.
- **The card follows the object** as the camera moves, and stays inside the 3D view.
- **Projector card**, top to bottom:
  - name and model, and a close button;
  - Height, Turn (yaw), Tilt (pitch);
  - Zoom (throw ratio);
  - Lens shift up/down, plus left/right if the lens has it;
  - Target surface;
  - buttons: Aim at target, Zoom to fill, Place level for target (the same actions as the panel);
  - a one-line verdict: does it fill the target, and how bright is it (the same text as the panel's verdict);
  - a "More settings" link that moves focus to that projector's side panel.
- **Screen card:** name, close button, Width, Height, Bottom above ground, Facing (yaw), Tilt, and "More settings".
- **The number fields work like the panel's.** You can type, use the arrow keys or drag up and down on the number, and they use the same limits and units.
- **The card and panel always agree.** Change one and the other updates straight away.
- **Aim handle (part 2):** a dot where the beam's centre lands. Drag it and the projector turns and tilts so the centre of the picture follows the cursor across walls, floor and screens. The projector itself stays put. Lens shift is taken into account, so the dot is the centre of the picture, not the lens axis.
- **Height handle (part 2):** an arrow above the projector. Drag it to raise or lower the projector, with a live height label. It stops at the floor and the ceiling.
- **Plain words** with the existing ⓘ help for jargon, e.g. "Turn (yaw)", "Tilt (pitch)", "Lens shift". Figures are planning estimates, per CLAUDE.md.

## Non-goals

- No change to the side panel, the maths for brightness, keystone or shadows, or what a plan saves.
- No cards for risers, people, crowds or guides in this round (my call: projectors and screens are where the back-and-forth hurts).
- No handles for screens (resize, turn) in this round. Their card covers it.
- No handles for moving across the floor. Dragging an object already does that.
- No undo. The app has none yet; this does not add one.

## Anti-goals: failure even if it technically works

- The card covers the very thing you are trying to aim at.
- The card jitters or lags as the camera moves, or jumps around.
- The card and the panel show different values.
- A handle grabs when the user meant to orbit the camera, or the projector moves when they only meant to aim.
- Anything that can only be done with a mouse. Each handle has a card field that does the same thing.
- The 3D view feels more cluttered than before when nothing is selected.

## Constraints

- **Building on what exists:**
  - The labels over the 3D view (`src/ui/labels.js`, `labelsEl` in `src/scene/three.js`) already place HTML over 3D points. The card uses the same layer.
  - The fields come from the existing `num`, `sel` and `fld` helpers in `src/ui/panel.js`, which already support drag-to-change. Card fields need ids of their own so they don't clash with the panel's.
  - The card buttons call the existing `fitProj` in `src/ui/panels/projectors.js`.
  - Dragging and picking live in `src/ui/camera.js`. The handles join that picking and pointer-capture flow.
- **Purity.** The aim dot's maths lives in the pure core (`src/core/`) with exact-number tests, as the purity test requires: given the lens position, the current lens shift (up/down and left/right), roll and mounting, and a point to aim at, find the turn and tilt that put the picture centre on that point.
- **No regressions.** The parity harness (golden snapshots) must stay identical, since nothing saved changes. Existing dragging, wall stops, guide snapping, measuring and the guide tool keep working.
- **Auto mounting** re-checks after aiming or a height change, as it does after a drag today (`applyAutoMount`).
- **Accessibility.**
  - The card is a labelled group of real form controls, in a sensible tab order.
  - Selecting an object does not steal keyboard focus. The card has a visible keyboard way in, and Escape closes it and returns focus to where it came from.
  - Nothing is shown by colour alone.
  - The handles have visible hover and drag states, and big enough targets for a trackpad.

## Approaches considered

1. **A floating card beside the selected object.** The clearest option, accessible, good on a trackpad, and it reuses the existing controls. But you are still changing numbers, just closer to the object.
2. **Handles on the object** (height arrow, turn ring, aim dot, screen corners). The most direct, but fiddly on a trackpad, hard for keyboard users, no way to type an exact value, and the most code.
3. **Both, card first (chosen).** The card fixes the back-and-forth on its own. Then only the two handles that matter most for projectors (aim and height) are added for the hands-on feel. Accessibility stays solid because everything a handle does is also in the card.

The user chose 3.

## Decided

- Card first, then the aim and height handles.
- The side panel stays as it is.
- Everything in the card follows the panel's behaviour and wording.

## My calls (please check)

- Exactly which settings are on each card, as listed in Goals.
- Dropping the aim dot on a screen also sets that projector's Target surface to that screen, with a short message saying so. This makes "Zoom to fill" work on it straight away.
- Dropping the aim dot on a wall, the floor or anything else that isn't a screen sets Target surface to "Whatever the beam hits". That way "Zoom to fill" and "Aim at target" don't snap the projector back to a screen it was aimed away from.
- **Lens view:** the card shows for the projector being looked through, since that is a natural place to fine-tune from. Today Lens view hides the label layer, so the card needs an exception. There are **no handles in Lens view**, because dragging the aim dot there would turn the view itself.
- **Closing and deselecting:**
  - The card's close button deselects the object, so there's no hidden "selected but no card" state.
  - A click on empty space in the 3D view also deselects, if the pointer barely moved. A drag still orbits as before. Today such a click does nothing.
- **Zoom on the card** is the same slider with its throw-ratio readout as the panel, so the two match. It moves with the arrow keys.
- **The "Aim at target" button keeps working exactly as today**, including resetting lens shift. The aim dot uses new exact maths in the core that keeps the current shift, left/right included, and lands the picture centre under the cursor. The button is not switched over to it, so existing users see no change.
- **Touch:** the handles are for mouse and trackpad. On a touch screen the card is the way to change things: typing, the slider, the dropdowns and the buttons all work by touch, though drag-to-change on numbers stays mouse and trackpad only, as it is today.
- On a narrow window the card docks along the bottom of the 3D view instead of floating beside the object.

## Left to the builder

- Exact placement rules for the card: which side of the object, how it avoids the screen edges, and how it avoids sitting over the aim dot and beam.
- The look of the handles, within the app's existing style.
- How the card updates as the camera moves (every frame, or only when it moves), as long as it doesn't jitter.
- The narrow-window breakpoint.
- How to split the commits.
