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
import { initDimensions } from './ui/dimensions.js';
import { initGuides } from './ui/guides.js';
import { afterLoad, initHeader, restoreModel, setView, syncHeader } from './ui/header.js';
import { initHelp } from './ui/help.js';
import { dirty, initLoop, loop } from './ui/loop.js';
import { initMeasure } from './ui/measure.js';
import { initPanel, render, setTab } from './ui/panel.js';
import { initCrowds } from './ui/panels/crowds.js';
import { initOptionsPanel, saveOption } from './ui/panels/options.js';
import { closeSheet, initProposal, openSheet } from './ui/panels/proposal.js';
import { initWizard, openWizard } from './ui/wizard.js';

/* ============================== CATALOG ============================== */

/* ============================== STATE ============================== */
/* S (the live plan) lives in state/live.js */

initThree();

initContent();
initLook();

/* ============================== FORMATTING ============================== */

initPanel();

initCrowds();

initOptionsPanel();
initProposal();

initCamera();

initDimensions();
initGuides();
initMeasure();

initLoop();

initZip();
initCollada();

initHelp();
initWizard();
/* ============================== SAVE / LOAD ============================== */

initHeader();
/* ============================== BOOT ============================== */
loadLib();setS(load());export const freshVisit=!S;if(S){mergeLib(S.lib);withDefaults(S);restoreModel();}else{preset('gallery');}
S.units='ft';/* the app always opens in feet; the m / ft switch still changes it for the session */
{const t=loadTab();if(t)setTabValue(t);}
resize();syncHeader();buildSurfaces();buildObjects();compute();loadContent();setCam('orbit');setTab(tab);dirty.surf=dirty.objs=false;dirty.compute=false;
loop();
if(freshVisit){if(!wizardSeen())openWizard();}
