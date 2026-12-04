// The top bar (plan name, units, Show mode, brightness unit, Save / load, Reset, examples) and loading a plan.
import { loadContent } from '../scene/content.js';
import { MODELFILE, RAWMODEL, loadModelData, rebuildModel } from '../scene/model.js';
import { baseState, freshState, newProjector, withDefaults } from '../state/plan.js';
import { preset } from '../state/presets.js';
import { idbGet, mergeLib, save } from '../state/storage.js';
import { S, setMODELMSG, setS } from '../state/live.js';
import { setCam } from './camera.js';
import { $, copyText, el, openModal, toast } from './dom.js';
import { help } from './help.js';
import { dirty } from './loop.js';
import { btn, render } from './panel.js';
import { openWizard } from './wizard.js';
import { resetFollowSigs } from './lock.js';
/* runs where this section ran before, in start-up order (called from main.js) */
export function initHeader() {
  $('#modal').addEventListener('click', (e) => {
    if (e.target.id === 'modal') e.target.hidden = true;
  });
  $('#wizBtn').addEventListener('click', () => openWizard());
  $('#viewMode').after(help('heat'));
  $('#lumUnit').after(help('nits'));
  $('#fileBtn').addEventListener('click', () =>
    openModal('Save or load a plan', (b) => {
      b.append(
        el(
          'p',
          'note',
          'Your plan is kept in this browser automatically. To move it elsewhere, copy the plan code below and paste it back in later, or load a .json plan file.',
        ),
      );
      const ta = el('textarea');
      ta.id = 'f-plan-json';
      ta.value = JSON.stringify(S, null, 1);
      b.append(ta);
      const r = el('div', 'row');
      r.append(
        btn('Copy plan code', () => {
          copyText(ta.value);
        }),
        btn(
          'Load from text above',
          () => {
            try {
              const o = JSON.parse(ta.value);
              setS(Object.assign(baseState(), o));
              $('#modal').hidden = true;
              afterLoad();
            } catch (e) {
              toast('That text isn’t a valid plan. Paste the full plan code, starting with {');
            }
          },
          'btn sm pri',
        ),
      );
      const fi = el('input');
      fi.type = 'file';
      fi.accept = '.json,application/json';
      fi.id = 'f-plan-file';
      fi.addEventListener('change', () => {
        const f = fi.files[0];
        if (!f) return;
        const rd = new FileReader();
        rd.onload = () => {
          ta.value = rd.result;
        };
        rd.readAsText(f);
      });
      const fl = el('label', 'fld');
      fl.append(el('span', '', 'Open a plan file'), fi);
      b.append(r, fl);
      const r2 = el('div', 'row');
      r2.append(
        btn(
          'Start empty room',
          () => {
            setS(freshState());
            S.name = 'New gallery';
            $('#modal').hidden = true;
            afterLoad();
          },
          'btn sm danger',
        ),
      );
      b.append(r2);
    }),
  );
  $('#resetBtn').addEventListener('click', () =>
    openModal('Reset the plan', (b) => {
      b.append(
        el(
          'p',
          'note',
          'This replaces the current plan with a basic interior gallery: a 12 × 9 × 4 m room, one 6 m 16:9 wall screen, one projector aimed and zoomed to fill it, and two visitors. Copy your plan code from Save / load first if you want to keep it.',
        ),
      );
      const r = el('div', 'row');
      r.append(
        btn(
          'Reset to basic gallery',
          () => {
            preset('basic');
            $('#modal').hidden = true;
            afterLoad();
          },
          'btn sm pri',
        ),
        btn('Cancel', () => {
          $('#modal').hidden = true;
        }),
      );
      b.append(r);
    }),
  );
  $('#presetSel').addEventListener('change', (e) => {
    const v = e.target.value;
    if (!v) return;
    preset(v);
    e.target.value = '';
    afterLoad();
  });
  $('#sceneName').addEventListener('input', (e) => {
    S.name = e.target.value;
    save();
  });
  document.querySelectorAll('#unitsSeg button').forEach((b) =>
    b.addEventListener('click', () => {
      S.units = b.dataset.v;
      syncHeader();
      save();
      render();
    }),
  );
  $('#viewMode').addEventListener('change', (e) => setView(e.target.value));
  document.querySelectorAll('#dispSeg button').forEach((b) => b.addEventListener('click', () => setView(b.dataset.v)));
  $('#lumUnit').addEventListener('change', (e) => {
    S.lumUnit = e.target.value;
    dirty.color = true;
    save();
    render();
  });
}
export function setView(v) {
  S.view = v;
  $('#viewMode').value = v;
  document
    .querySelectorAll('#dispSeg button')
    .forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === v ? 'true' : 'false'));
  dirty.compute = true;
  save();
}
export function syncHeader() {
  $('#dimBtn').setAttribute('aria-pressed', S.dist !== 'off' ? 'true' : 'false');
  $('#sceneName').value = S.name;
  document
    .querySelectorAll('#unitsSeg button')
    .forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === S.units ? 'true' : 'false'));
  $('#viewMode').value = S.view;
  document
    .querySelectorAll('#dispSeg button')
    .forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === S.view ? 'true' : 'false'));
  $('#lumUnit').value = S.lumUnit;
  $('#beamBtn').setAttribute('aria-pressed', S.beams ? 'true' : 'false');
}
export function afterLoad() {
  resetFollowSigs();
  setTimeout(loadContent, 0);
  mergeLib(S.lib);
  withDefaults(S);
  restoreModel();
  S.people.forEach((h) => {
    if (h.yaw == null) h.yaw = 0;
  });
  S.projectors.forEach((p) => {
    const d = newProjector();
    for (const k in d) if (p[k] === undefined) p[k] = d[k];
  });
  S.screens.forEach((s) => {
    if (typeof s.convex === 'string') s.convex = s.convex === 'true';
  });
  syncHeader();
  dirty.surf = dirty.objs = dirty.compute = true;
  setCam('orbit');
  save();
  render();
}
export function restoreModel() {
  if (S.mode !== 'model' || !S.model.name) return;
  if (MODELFILE && MODELFILE.name === S.model.name && RAWMODEL) {
    rebuildModel();
    return;
  }
  idbGet()
    .then((v) => {
      if (v && v.name === S.model.name) {
        loadModelData(v.name, v.ext, v.data, false);
      } else {
        setMODELMSG(`Import ${S.model.name} again to see the model on this device.`);
        render();
      }
    })
    .catch(() => {
      setMODELMSG('This browser blocked storage. Import the model file again.');
      render();
    });
}
