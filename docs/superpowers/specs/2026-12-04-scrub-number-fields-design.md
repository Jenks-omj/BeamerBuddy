# Drag to change number fields: design (short)

Date: 2026-12-04. Status: approved in conversation.

## Intent

Placing and calibrating projectors means nudging many numbers: position, height, yaw, pitch, lens shift, zoom and screen sizes. Today the only ways to nudge are typing, or holding the tiny spinner arrows. Artists and curators should instead be able to click a field and drag up or down to slide the value, watching the 3D view follow. This makes placement quick and easy to use, which is the project's focus (CLAUDE.md).

## Goals

- **Drag on any number field to change it.** Press on the field and drag up to increase, down to decrease. Each few pixels of movement is one of the field's own steps (0.1 m / 0.5 ft for lengths; 1° or 0.5° for angles, as set today).
- **Modifier keys while dragging:** Shift moves 10× faster; Alt moves in tenth steps.
- **Live update:**
  - the 3D view and readouts follow the drag in the lighter draft display;
  - full quality returns when the user lets go;
  - releasing counts as finishing the edit, the same as Enter or leaving the field, so the lock fields (which act only on commit) react.
- **Existing limits still apply** (each field's min/max).
- **A plain click without movement focuses the field for typing**, as today. Arrow keys and the spinner keep working.
- **Discoverable:**
  - an up-down cursor over the fields;
  - a hover hint: "Drag up or down to change · Shift: faster · Alt: finer".
- **The pointer is held in place while dragging** (pointer lock), so you never run out of screen. Where the browser refuses, dragging still works on raw movement.

## Non-goals and anti-goals

- **Touchscreens keep today's behaviour.** Dragging scrolls the panel, and tapping opens the field for typing. Scrubbing must never stop the panel from scrolling.
- **No sliders replacing fields, and no new handles beside them.** Rejected: sliders lose precision and many fields have no natural range; handles crowd about 85 fields.
- **Failure even if it works:**
  - a click that used to start typing now nudges the value;
  - the view stutters while dragging;
  - a dragged value lands outside its limits.

## Approaches

1. **Scrub on the field itself, built once into the shared `num` helper (chosen).** It covers every number field at once and needs no new layout.
2. **A drag handle beside each field.** Clearer to see, but crowds the panels.
3. **Sliders.** Imprecise, and they need ranges most fields don't have.

## Design notes

- **One change, in `src/ui/panel.js` `num`.** The other number input, in `src/ui/panels/options.js`, is left as it is. It is the cost field (my call: nobody nudges a price).
- **The value maths is pure and testable** in `src/core/scrub.js`: `scrubValue(start, dy, step, opts)`. It applies the steps per pixel, the modifiers, snapping to the step, the limits and rounding.
- **The drag starts only after the pointer moves about 3 px**, so a plain click still types.
- **Draft display** uses the existing `setDraft(true/false)` from `src/state/live.js`, as dragging an object in 3D does.

## Calls I made

- Pixels per step: 4.
- Shift multiplies by 10; Alt divides by 10.
- Up increases.
- Touch and pen-on-touch are excluded via `pointerType === 'touch'`.
- The cost field is left as it is.
