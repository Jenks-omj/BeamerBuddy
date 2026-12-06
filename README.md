# BeamerBuddy

<p align="center"><a href="https://jenks-omj.github.io/BeamerBuddy/"><img src="assets/launch-banner.svg" alt="BeamerBuddy: click to launch" width="820"></a></p>

A browser-based 3D planner for projection in galleries, theatres and outdoor sites.

- Christie, Barco and BenQ projector and lens catalog (including BenQ short throw, ultra short throw and portable
  models with their built-in lens offsets), plus your own custom projectors and lenses
- Throw distance, zoom fitting, lens shift and content aspect
- Keystone correction per projector, limited to each model's published range (1D vertical, 2D, or built-in warp),
  with the source linked. Applying it squares the picture on flat surfaces in every view and shows how much of the
  chip (and so how much resolution) is left; the far side stays dimmer, as it does in reality
- Flat and curved screens: curved left to right (up to full 360°), top to bottom, or both ways as a dish;
  risers, rear-projection screens
- Indoor gallery, theatre (proscenium, stage, apron, raked house, balcony), outdoor sloped site, or an imported SketchUp export (.dae / .obj / .stl / .glb)
- Venue display: draw the room or imported model in a different colour, shaded by face direction, with a grid or
  checker pattern, see-through, or as lines only, so beams, screens and equipment stand out (display only; light
  readings don't change). Presets: Plain, Clay, Blueprint, See-through, Lines only
- Brightness heatmaps in nits, foot-lamberts or lux, image-edge coverage view, blend overlap
- Artwork preview: give each projector an image (JPG, PNG or WebP; drop it on the Artwork section) and see it
  projected on every surface, with falloff, overlap and shadows (images are kept in the browser, not in the plan code)
- Options: save versions of a plan (different projectors, screens or positions) and compare them side by side:
  brightness against target, coverage, uniformity, contrast, shadows, pixel size, problems and cost
- Proposal sheet: a printable page (or PDF) for a curator, venue or funder with renders of the space and the
  artwork, the equipment list with costs, how each screen performs, the options comparison and open issues
- Shadow checks for audience members, performers and instruments
- Crowd areas: drag a rectangle on the floor and it fills with standing or seated people at the occupant load in
  IBC Table 1004.5 (5 sq ft each standing, 7 on chairs, 15 at tables and chairs), with varied adult heights, facing
  the nearest screen, a compass direction or random directions (like visitors in an installation). Shadow and in-beam warnings are grouped per area
- Dimensions on the selected object: height, the nearest wall each way and its screen (square to the face and off
  centre). Click a number and type a distance (12, 12' 6", 3.8 m) to move the object exactly there. Projector
  measurements are taken from the center of the projector body
- Measure tool: click any two points to get the distance, with the floor and height parts. Ends snap to lenses,
  screen corners and edges, people and risers, and measurements follow those objects when they move
- Top view is a true plan (no perspective), like a drafted floor plan
- Export to SketchUp as COLLADA (.dae): venue, screens, risers, projectors, beams and people as named groups,
  optionally with the brightness map painted on as textures. With an imported model, the export uses that
  model's own coordinates so it drops back into the original .skp in place
- WASD camera movement, lens view and eye-level view
- Edit right in the 3D view: click a projector or screen and a small card appears beside it with its everyday
  settings, plus buttons to aim it, fill the screen and place it at a good level. On a selected projector, drag the
  dot at the middle of the beam to point it at a screen (or anywhere else), and drag the arrow above it to raise or
  lower it. Press Escape to cancel a drag, and click empty space to deselect

## Running it

The live version is at **https://jenks-omj.github.io/BeamerBuddy/** (the banner above links there). GitHub Pages
rebuilds it from `main` on every push, so the link always opens the latest version.

It is a single file, so you can also open `index.html` straight from a copy of the repository, or a downloaded copy,
in a modern browser: double-click it. Nothing to install.

An internet connection is needed: three.js and fonts load from public CDNs.

`index.html` is built from the code in `src/`. To change the app, see [CONTRIBUTING.md](CONTRIBUTING.md).

## Notes

Plans, custom equipment and imported models are saved in the browser you use. Use **Save / load** and
**Catalog → My equipment → Import / export** to move them between browsers.

Throw ratios and lumen figures are planning estimates. Confirm lens choice and shift range with the
manufacturers' lens calculators before ordering.
