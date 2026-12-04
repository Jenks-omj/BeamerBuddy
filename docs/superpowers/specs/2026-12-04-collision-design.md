# Collision for projectors and screens: design (short)

Date: 2026-12-04. Status: draft, awaiting approval.

## Intent

Today a projector or screen can be dragged or typed outside the room, below the floor, or into the walls of an imported
3D model. The plan then shows a setup that can't be built. Artists and curators should be able to move things freely and
trust that what they see is physically possible, while still being able to place a projector in a booth or outside a
window on purpose.

## Goals

- **Drags stop at walls.** Dragging a projector or screen into a wall, the room's edge or the model's surfaces stops it
  at the wall. It then slides along the wall rather than sticking.
- **Typed numbers are never refused.** A typed X, Z or height that lands in a wall, outside the room, below the floor or
  above the ceiling is kept, and a clear warning appears on the panel and in the report.
- **A per-object switch, "Can sit past walls (booth or window)", off by default.** When on, that projector or screen is
  never stopped and never warned about.
- **Lock-to-screen respects it.** An automatic move ("Place and lock", or following a moved screen) never puts a
  projector in or past a wall unless its switch is on.

## Non-goals and anti-goals

- **Out of scope:** risers and people; checking that the beam itself is clear of pillars (the lighting already shows
  shadows); outdoor sites, which keep today's site-edge behaviour.
- **Saved plans aren't changed on load.** Something already in a wall gets the warning, not a move.
- **Failure even if it works:**
  - a booth or window setup becomes impossible;
  - dragging feels sticky or jumpy near walls;
  - dragging slows down in a large model;
  - a screen can't be hung flush on a wall.

## Approaches

1. **Block drags, warn on typed values, per-object override (chosen).** Drags are where accidents happen; typed numbers
   are deliberate.
2. **Block everything.** Simplest to explain, but it fights deliberate typed placements and booth setups.
3. **Warn only.** Never in the way, but nothing stops a slip of the mouse.

## Design notes

- **What counts as a wall:**
  - Indoor rooms: the room box (walls, floor, ceiling).
  - Theatres: the outer house and stage box. The proscenium wall isn't a collider (my call: projectors often sit on stage
    or in the house close to it).
  - Imported models: the model's own surfaces, using the ray test the lighting already uses (`bvhTrace`), plus the
    model's outer bounds.
- **Clearance:**
  - Projectors keep 0.3 m between the lens point and any surface: a rough body size, since the catalogue has no body
    dimensions.
  - Screens may sit flush. Their four corners and edge midpoints are checked, so a wide screen can't poke through a side
    wall.
- **Drag:** sweep from the last good spot to the pointer. If blocked, try the X-only and Z-only parts of the move, to
  slide along the wall. Stop at the clearance.
- **"In a wall" test for typed values (models):**
  - short rays in six directions, within the clearance;
  - plus horizontal rays that mostly hit the back of a face first, which means it's inside a solid or behind a wall.
- **Warnings:**
  - `Inside a wall or behind one.`
  - `Outside the room.`
  - `Below the floor.` / `Above the ceiling.`
  - Each warning has a one-line hint to turn on "Can sit past walls" if that's intended.
- **Lock-to-screen:** `core/follow.js` gets an optional `clear(L)` check in its input, used wherever it checks the venue
  today, so it stays pure.

## Calls I made

- 0.3 m projector clearance; screens can sit flush.
- Slide along walls rather than stop dead.
- The proscenium isn't a wall.
- Outdoor, risers and people are left as they are.
- The switch exists on screens too, also off by default.
