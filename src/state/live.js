// The app's live shared state. Modules import these bindings and always see the current object
// (ES modules export live bindings). Reassign only through the setters.

/** The plan on screen: projectors, screens, people, venue and display settings. Saved as the plan code. */
export let S;
export function setS(v) { S = v; }

/** My equipment: { projectors, lenses }, kept in this browser and inside saved plans. */
export let LIB = { projectors: [], lenses: [] };
export function setLIB(v) { LIB = v; }

export let camera;
export function setCamera(v) { return camera = v; }

export let surfaces=[];
export function setSurfaces(v) { return surfaces = v; }

export let pickables=[];
export function setPickables(v) { return pickables = v; }

export let quads=[];
export function setQuads(v) { return quads = v; }
