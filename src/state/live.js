// The app's live shared state. Modules import these bindings and always see the current object
// (ES modules export live bindings). Reassign only through the setters.

/** The plan on screen: projectors, screens, people, venue and display settings. Saved as the plan code. */
export let S;
export function setS(v) { S = v; }

/** My equipment: { projectors, lenses }, kept in this browser and inside saved plans. */
export let LIB = { projectors: [], lenses: [] };
export function setLIB(v) { LIB = v; }
