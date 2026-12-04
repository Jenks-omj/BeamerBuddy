// Parity cases. Each runs in the page against window.__bb and leaves the app showing the plan to capture.
// Plans that go through the Save / load text path use loadPlanText(), exactly like the "Load from text above" button.

const loadPlanText = (bb, txt) => {
  bb.S = Object.assign(bb.baseState(), JSON.parse(txt));
  bb.afterLoad();
};
const fromPreset = (bb, name) => {
  bb.preset(name);
  bb.afterLoad();
};
const settled = async (bb) => {
  for (let i = 0; i < 600; i++) {
    await new Promise((r) => requestAnimationFrame(r));
    const d = bb.dirty;
    if (!d.surf && !d.objs && !d.compute && !bb.draft) return;
  }
  throw new Error('app did not settle');
};
const presetPlan = (bb, name) => {
  fromPreset(bb, name);
  return JSON.parse(JSON.stringify(bb.S));
};

export const PRESETS = ['basic', 'theatre', 'concert', 'gallery', 'field', 'round', 'curve'];

export const CASES = {
  ...Object.fromEntries(PRESETS.map((n) => [n, (bb) => fromPreset(bb, n)])),
  // a fresh visit: the page was reloaded with storage cleared before capture; nothing to do
  boot: () => {},
  oldPlan: (bb) => loadPlanText(bb, JSON.stringify(presetPlan(bb, 'gallery'))),
  noDefaults: (bb) => {
    const o = presetPlan(bb, 'gallery');
    delete o.th;
    delete o.model;
    delete o.look;
    delete o.risers;
    loadPlanText(bb, JSON.stringify(o));
  },
  renamedId: (bb) => {
    const o = presetPlan(bb, 'basic');
    o.projectors[0].model = 'barco-qdx-n4k-native-4k-40k-class-';
    loadPlanText(bb, JSON.stringify(o));
  },
  myEquipment: (bb) => {
    const o = presetPlan(bb, 'basic');
    o.lib = {
      projectors: [
        { id: 'u-parity1', name: 'Parity LU7000', mfr: 'Test', lm: 7000, rw: 1920, rh: 1200, tech: 'Test laser' },
      ],
      lenses: [{ id: 'ul-parity1', name: 'Parity zoom', min: 2.4, max: 1.2, lm: 90 }],
    };
    o.projectors[0].model = 'u-parity1';
    o.projectors[0].lens = 'ul-parity1';
    loadPlanText(bb, JSON.stringify(o));
  },
  // keystone correction switched on for every projector (wall pair and the floor projector), so the correction,
  // its limits and the homography are exercised
  keystoneOn: (bb) => {
    fromPreset(bb, 'gallery');
    bb.S.projectors.forEach((p, i) => {
      p.ks = true;
      if (i === 0) p.pitch -= 12;
    });
    bb.dirty.objs = true;
  },
  // the content-preview view: per-projector light slots and the keystone mapping in the content shader inputs
  contentView: (bb) => {
    fromPreset(bb, 'gallery');
    bb.S.projectors.forEach((p) => {
      p.ks = true;
    });
    bb.setView('content');
    bb.dirty.objs = true;
  },
  // two saved options, so the Options comparison table (and the figures behind it) is captured
  options: async (bb) => {
    fromPreset(bb, 'gallery');
    await settled(bb);
    bb.saveOption();
    bb.S.projectors[0].zoom = Math.min(1, bb.S.projectors[0].zoom + 0.2);
    bb.S.screens[0].gain = 1.3;
    bb.dirty.objs = true;
    await settled(bb);
    bb.saveOption();
  },
  // the user's own SketchUp export (git-ignored fixture)
  chapel: async (bb) => {
    fromPreset(bb, 'basic');
    const r = await fetch('/tests/parity/fixtures/TestChapel_Beamer.dae');
    if (!r.ok) throw new Error('chapel fixture missing');
    await bb.loadModelData('TestChapel_Beamer.dae', 'dae', await r.text(), true);
    // inside the chapel, clear of the walls, so the screen is lit and the model's own surfaces take light too
    Object.assign(bb.S.screens[0], { x: 8.4, z: 4, elev: 0.81, yaw: 0 });
    Object.assign(bb.S.projectors[0], { x: 8.4, z: 11, h: 2.5, yaw: 0, pitch: 0, roll: 0 });
    bb.dirty.objs = true;
    bb.dirty.surf = true;
  },
};

export const FIXTURE_CASES = ['chapel'];
