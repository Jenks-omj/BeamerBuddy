/* BeamerBuddy app entry. Bundled by scripts/build.mjs into one index.html. */
import { initCollada } from './export/collada.js';
import { initZip } from './export/zip.js';
import { PJ, compute, stats } from './scene/compute.js';
import { initContent, loadContent } from './scene/content.js';
import { initLook } from './scene/look.js';
import { loadModelData } from './scene/model.js';
import { buildObjects } from './scene/objects.js';
import { buildSurfaces } from './scene/surfaces.js';
import { initThree, resize } from './scene/three.js';
import { baseState, freshState, withDefaults } from './state/plan.js';
import { preset } from './state/presets.js';
import { load, loadLib, loadTab, mergeLib, wizardSeen } from './state/storage.js';
import { LIB, S, draft, setS, setTabValue, surfaces, tab } from './state/live.js';
import { initCamera, setCam } from './ui/camera.js';
import { initCard } from './ui/card.js';
import { initDimensions } from './ui/dimensions.js';
import { initGuides } from './ui/guides.js';
import { initHandles } from './ui/handles.js';
import { afterLoad, initHeader, restoreModel, setView, syncHeader } from './ui/header.js';
import { initHelp } from './ui/help.js';
import { dirty, initLoop, loop } from './ui/loop.js';
import { initMeasure } from './ui/measure.js';
import { initPanel, render, setTab } from './ui/panel.js';
import { initCrowds } from './ui/panels/crowds.js';
import { initOptionsPanel, saveOption } from './ui/panels/options.js';
import { closeSheet, initProposal, openSheet } from './ui/panels/proposal.js';
import { initWizard, openWizard } from './ui/wizard.js';

/* Start-up. Each init*() sets up one part of the page (DOM listeners, three.js objects). They run in the order the
   original single-file app ran them, which some of them depend on: keep it. */
initThree(); // renderer, scene, cameras, orbit controls
initContent(); // content-preview textures and uniforms (before the look: its materials use them)
initLook(); // shared venue materials
initPanel(); // side panel and tabs
initCrowds();
initOptionsPanel();
initProposal();
initCamera(); // picking, dragging, view toolbar
initCard(); // the settings card beside the selected object (after the renderer: Escape focuses its canvas)
initHandles(); // the aim dot over the 3D view
initDimensions();
initGuides();
initMeasure();
initLoop(); // keyboard walking
initZip();
initCollada(); // Export to SketchUp button
initHelp(); // the ? pop-up
initWizard();
initHeader(); // top bar: Save / load, Reset, examples, units, Show mode

/* ============================== BOOT ============================== */
loadLib();
setS(load());
const freshVisit = !S;
if (S) {
  mergeLib(S.lib);
  withDefaults(S);
  restoreModel();
} else {
  preset('gallery');
}
S.units = 'ft'; /* the app always opens in feet; the m / ft switch still changes it for the session */
{
  const t = loadTab();
  if (t) setTabValue(t);
}
resize();
syncHeader();
buildSurfaces();
buildObjects();
compute();
loadContent();
setCam('orbit');
setTab(tab);
dirty.surf = dirty.objs = false;
dirty.compute = false;
loop();
if (freshVisit) {
  if (!wizardSeen()) openWizard();
}
