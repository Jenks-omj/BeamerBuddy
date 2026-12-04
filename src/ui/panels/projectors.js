// Projectors panel, with lens and projector suggestions for where the projector stands now. Readouts move verbatim.
import { FAM } from '../../core/catalog/lenses.js';
import { lensRangeFor } from '../../core/catalog/library.js';
import { MODELS, orientOf } from '../../core/catalog/projectors.js';
import { hRange, restShift, shiftSpec } from '../../core/catalog/shift.js';
import { lensFit, throwNeeded } from '../../core/suggest.js';
import { D2R, clamp } from '../../core/units.js';
import { prep, stats } from '../../scene/compute.js';
import { IMGS, IMG_ACCEPT, dropImg, setContent } from '../../scene/content.js';
import {
  V,
  aspectVal,
  baseAt,
  chordHOf,
  chordOf,
  groundY,
  lensPos,
  projBasis,
  screenWorld,
  siteDims,
} from '../../scene/geometry.js';
import { clampShift, defaultLens, fmtLen, lensOf, lensRange, lensesFor, modelOf } from '../../state/bound.js';
import { COLORS, newProjector, uid } from '../../state/plan.js';
import { saveLib } from '../../state/storage.js';
import { LIB, S } from '../../state/live.js';
import { el, esc, toast } from '../dom.js';
import { MOUNTS, applyAutoMount, mountOK, mountOf, setMount } from '../mounting.js';
import { btn, changed, chk, fld, num, panel, render, sec, sel, select } from '../panel.js';
import { costIn } from './options.js';
import { flashShift } from '../readouts.js';
import { lockHere, lockScreen, placeAndLock, refollow, unlock, unlockMoved } from '../lock.js';
/* ---------- Projectors ---------- */
export function modelOptions() {
  const groups = {};
  if (LIB.projectors.length)
    groups['My equipment'] = LIB.projectors.map((u) => [
      u.id,
      `${u.mfr ? u.mfr + ' ' : ''}${u.name} — ${(+u.lm / 1000).toFixed(1)}k lm`,
    ]);
  MODELS.forEach((m) => {
    const g = m.mfr + ' · ' + m.series;
    (groups[g] = groups[g] || []).push([
      m.id,
      m.custom
        ? m.name
        : `${m.name} — ${(m.lm / 1000).toFixed(m.lm % 1000 ? 1 : 0)}k lm${m.dis ? ' (discontinued)' : ''}`,
    ]);
  });
  return Object.entries(groups).map(([g, items]) => ({ group: g, items }));
}
export function renderProj() {
  const s = sec('Projectors', [
    btn('+ Add projector', () => {
      const p = newProjector({ x: siteDims().W / 2, z: siteDims().L * 0.8 });
      S.projectors.push(p);
      S.sel = { kind: 'proj', id: p.id };
      changed('obj');
      render();
    }),
  ]);
  const list = el('div', 'list');
  S.projectors.forEach((p) => {
    const m = modelOf(p);
    const it = el('button', 'item');
    it.type = 'button';
    it.setAttribute('aria-current', S.sel && S.sel.id === p.id ? 'true' : 'false');
    const d = el('span', 'dot');
    d.style.background = p.color;
    const mid = el('div');
    mid.style.minWidth = '0';
    mid.append(
      el('div', 'nm', esc(p.name) + (p.on ? '' : ' <span class="muted">(off)</span>')),
      el('div', 'sub', esc(m.name)),
    );
    const ro = el('div', 'ro');
    ro.dataset.ro = 'plist-' + p.id;
    it.append(d, mid, ro);
    it.addEventListener('click', () => select('proj', p.id));
    list.append(it);
  });
  if (!S.projectors.length)
    list.append(el('p', 'note', 'No projectors yet. Add one, then aim it at a screen with “Aim at target”.'));
  s.append(list);
  panel.append(s);
  const p = S.sel && S.sel.kind === 'proj' && S.projectors.find((x) => x.id === S.sel.id);
  if (!p) return;
  const m = modelOf(p),
    lens = lensOf(p);
  const e = sec(p.name, [
    btn('Duplicate', () => {
      const c = JSON.parse(JSON.stringify(p));
      c.id = uid('p');
      c.name = p.name + 'b';
      c.x += 1;
      c.color = COLORS[S.projectors.length % COLORS.length];
      S.projectors.push(c);
      S.sel = { kind: 'proj', id: c.id };
      changed('obj');
      render();
    }),
    btn(
      'Delete',
      () => {
        S.projectors = S.projectors.filter((x) => x !== p);
        dropImg(p.img);
        S.sel = null;
        changed('obj');
        render();
      },
      'btn sm danger',
    ),
  ]);
  const g = el('div', 'grid2');
  const nm = el('input');
  nm.type = 'text';
  nm.id = 'f-' + p.id + '-name';
  nm.value = p.name;
  nm.addEventListener('input', () => {
    p.name = nm.value;
    changed();
  });
  const cl = el('input');
  cl.type = 'color';
  cl.id = 'f-' + p.id + '-color';
  cl.value = p.color;
  cl.style.height = '28px';
  cl.addEventListener('input', () => {
    p.color = cl.value;
    changed('obj');
  });
  g.append(fld('Name', nm), fld('Colour', cl));
  g.append(fld(`Cost (${S.currency || '$'}, optional)`, costIn(p)));
  g.append(
    fld(
      'Make & model',
      sel(p, 'model', modelOptions(), {
        on: 'obj',
        after: () => {
          const mm = modelOf(p);
          p.lens = defaultLens(mm);
          p.shiftV = restShift(mm, lensOf(p));
          p.shiftH = 0;
          render();
        },
      }),
      { wide: true },
    ),
  );
  if (m.custom) {
    const cn = el('input');
    cn.type = 'text';
    cn.id = 'f-' + p.id + '-cName';
    cn.value = p.cName || '';
    cn.addEventListener('input', () => {
      p.cName = cn.value;
      changed();
    });
    g.append(fld('Model name', cn, { wide: true }));
    g.append(
      fld('Lumens', num(p, 'cLm', { kind: 'n', step: 500, min: 100, max: 200000, on: 'obj' })),
      fld(
        'Native W × H px',
        (() => {
          const r = el('div', 'row');
          r.style.flexWrap = 'nowrap';
          const a = num(p, 'cRw', { kind: 'n', min: 100, max: 20000 });
          const b = num(p, 'cRh', { kind: 'n', min: 100, max: 20000 });
          r.append(a, b);
          return r;
        })(),
      ),
    );
    const sv = el('div', 'fld wide');
    sv.append(
      btn('Save to my equipment', () => {
        const id = 'u-' + Math.random().toString(36).slice(2, 9);
        LIB.projectors.push({
          id,
          mfr: '',
          name: (p.cName || 'My projector').trim(),
          lm: p.cLm,
          rw: p.cRw,
          rh: p.cRh,
          tech: 'Custom specs',
          fam: '',
        });
        saveLib();
        p.model = id;
        changed('obj');
        render();
        toast('Saved. It now appears under “My equipment” in the model list.');
      }),
    );
    g.append(sv);
  }
  const lensOpts = lensesFor(m).map((l) => {
    const [a, b] = lensRangeFor(l, m, p);
    return [l.id, l.custom ? l.name : `${l.name}${l.tr ? ` → ${a === b ? a : a + '–' + b}:1 on this chip` : ''}`];
  });
  g.append(
    fld(
      'Lens',
      sel(p, 'lens', lensOpts, {
        after: () => {
          p.shiftV = restShift(modelOf(p), lensOf(p));
          p.shiftH = 0;
          render();
        },
      }),
      { wide: true },
    ),
  );
  if (lens.custom) {
    const ln = el('input');
    ln.type = 'text';
    ln.id = 'f-' + p.id + '-cLensName';
    ln.value = p.cLensName || '';
    ln.addEventListener('input', () => {
      p.cLensName = ln.value;
    });
    g.append(fld('Lens name', ln, { wide: true }));
    g.append(
      fld('Throw ratio min', num(p, 'cMin', { kind: 'n', step: 0.01, min: 0.1, max: 30 })),
      fld('Throw ratio max', num(p, 'cMax', { kind: 'n', step: 0.01, min: 0.1, max: 30 })),
    );
    const sv = el('div', 'fld wide');
    sv.append(
      btn('Save lens to my equipment', () => {
        const id = 'ul-' + Math.random().toString(36).slice(2, 9);
        LIB.lenses.push({ id, name: (p.cLensName || 'My lens').trim(), min: p.cMin, max: p.cMax, lm: 100, note: '' });
        saveLib();
        p.lens = id;
        changed('obj');
        render();
        toast('Saved. The lens is now offered for every projector.');
      }),
    );
    g.append(sv);
  }
  const zr = el('input');
  zr.type = 'range';
  zr.min = 0;
  zr.max = 1;
  zr.step = 0.001;
  zr.id = 'f-' + p.id + '-zoom';
  zr.value = p.zoom;
  zr.addEventListener('input', () => {
    p.zoom = +zr.value;
    changed();
  });
  g.append(fld('Zoom (throw ratio)', zr, { wide: true, ro: 'tr' }));
  e.append(g);
  if (lens.note) e.append(el('p', 'note', esc(lens.note)));
  e.append(
    el(
      'p',
      'note',
      `${esc(m.tech)} · ${(+m.lm).toLocaleString()} lm · ${m.rw}×${m.rh} (${(m.rw / m.rh).toFixed(2)}:1)${m.fam ? ' · ' + esc(FAM[m.fam].name) : ''}${m.user ? ' · from My equipment' : ''}${m.dis ? ` · <span class="warn">Discontinued: ${esc(m.dis)}</span>` : ''}${m.src ? ` · <a href="${esc(m.src)}" target="_blank" rel="noopener">spec source</a>` : ''}. Add or import your own projectors and lenses in Catalog → My equipment.`,
    ),
  );
  const tsel = sel(p, 'target', [['auto', 'Whatever the beam hits'], ...S.screens.map((s) => [s.id, s.name])], {});
  tsel.disabled = !!p.lock;
  if (p.lock) tsel.title = 'Unlock to change';
  /* typing a locked projector's position unlocks it: it stays where the user put it */
  const handMoved = () => {
    if (!p.lock) return;
    unlockMoved(p);
    drawLock();
    tsel.disabled = false;
  };
  const pos = sec('Position & aim');
  const g2 = el('div', 'grid3');
  g2.append(
    fld('X', num(p, 'x', { min: -500, max: 1500, after: handMoved })),
    fld('Z', num(p, 'z', { min: -500, max: 1500, after: handMoved })),
    fld('Height above ground', num(p, 'h', { min: -5, max: 100, after: handMoved })),
  );
  if (S.mode === 'theatre' && S.th.bal)
    g2.append(
      fld(
        'Level',
        sel(
          p,
          'lvl',
          [
            ['floor', 'House floor / stage'],
            ['balcony', 'Balcony'],
          ],
          { on: 'obj' },
        ),
      ),
    );
  const o = orientOf(m),
    ms = el('select');
  ms.id = 'f-' + p.id + '-mount';
  [['auto', 'Auto (pick for the target)'], ...MOUNTS].forEach(([v, t]) => {
    const op = el('option');
    op.value = v;
    op.disabled = !mountOK(o, v);
    op.textContent = t + (mountOK(o, v) ? '' : ' (not supported)');
    ms.append(op);
  });
  ms.value = p.autoMount ? 'auto' : mountOf(p);
  ms.addEventListener('change', () => {
    p.autoMount = ms.value === 'auto';
    if (p.autoMount) applyAutoMount(p);
    else setMount(p, ms.value);
    changed('obj');
    render();
  });
  g2.append(fld('Mounting', ms, { wide: true }));
  const roll = num(p, 'roll', {
    kind: 'n',
    step: 0.5,
    min: -180,
    max: 180,
    after: () => {
      p.autoMount = false;
      ms.value = mountOf(p);
    },
  });
  g2.append(
    fld(
      'Yaw °',
      num(p, 'yaw', {
        kind: 'n',
        step: 0.5,
        min: -360,
        max: 360,
        after: () => {
          if (p.lock && p.lock.pan !== 'free') p.lock.panDeg = p.yaw;
        },
      }),
    ),
    fld(
      'Pitch °',
      num(p, 'pitch', {
        kind: 'n',
        step: 0.5,
        min: -90,
        max: 90,
        after: () => {
          if (p.lock && p.lock.tilt !== 'free') p.lock.tiltDeg = p.pitch;
        },
      }),
    ),
    fld('Roll °', roll),
  );
  /* shift is limited to the published range for this body and lens where we know it; trying to go past it flashes the alert */
  const ss = shiftSpec(m, lens),
    vr = ss ? ss.v : [-150, 150],
    hr = ss ? ss.hr : [-100, 100];
  const shV = num(p, 'shiftV', {
      kind: 'n',
      step: 1,
      min: vr[0],
      max: vr[1],
      onClamp: () => flashShift(p),
      after: () => {
        if (clampShift(p, 'v')) {
          shV.value = p.shiftV;
          flashShift(p);
        }
      },
    }),
    shH = num(p, 'shiftH', {
      kind: 'n',
      step: 1,
      min: hr[0],
      max: hr[1],
      onClamp: () => flashShift(p),
      after: () => {
        if (clampShift(p, 'h')) {
          shH.value = p.shiftH;
          flashShift(p);
        }
      },
    });
  if (ss) {
    shV.disabled = !!ss.fixed;
    shH.disabled = !ss.h;
  }
  const rng = ss ? (ss.fixed ? ' (fixed)' : ` (${+vr[0].toFixed(1)} to ${+vr[1].toFixed(1)})`) : '';
  g2.append(
    fld('Lens shift V %' + rng, shV),
    fld('Lens shift H %' + (ss ? (ss.h ? ` (${hRange(ss).replace(/%/g, '')})` : ' (none)') : ''), shH),
    fld('Light output %', num(p, 'out', { kind: 'n', step: 1, min: 1, max: 100 })),
  );
  pos.append(g2);
  if (ss && ss.fixed)
    pos.append(
      el(
        'p',
        'note',
        `Fixed lens offset${m.off != null ? ` (${m.off}% projection offset)` : ''}: the image centre sits ${ss.base}% of the image height above the lens axis (below it when hung upside down). There is no lens shift: “Place level for target” positions it the way it would be installed, while “Aim at target” tilts it instead (which adds keystone).`,
      ),
    );
  else if (ss)
    pos.append(
      el(
        'p',
        'note',
        `Lens shift range: V ${ss.v[0]}% to ${ss.v[1]}%${ss.h ? `, H ${hRange(ss)}` : ', no horizontal shift'}${(ss.env === 'diamond' || ss.circ) && ss.h ? `. V and H share one range${ss.circ ? ' (the image corners must stay inside the lens’s image circle)' : ''}: using H reduces the V available, and the other way round` : ''}${m.mfr === 'Christie' && ss.h ? '. Christie lists each axis with the other centred, so using both at full stretch may not be possible' : ''}. V is where the image centre sits above the lens axis, in % of image height (0 = centred).`,
      ),
    );
  else
    pos.append(
      el('p', 'note', 'This lens’s shift range isn’t in the catalog, so shift isn’t limited. Check the lens spec.'),
    );
  const sm = el('div', 'shiftmeter');
  sm.dataset.ro = 'pshift';
  pos.append(sm);
  const yn = (v) => (v === false ? '<span class="bad">no</span>' : v ? '<span class="ok">yes</span>' : 'not listed');
  pos.append(
    el(
      'p',
      'note',
      o
        ? `Mounting for the ${esc(m.name)}: ceiling ${yn(o.ceil)} · portrait ${yn(o.port)} · ${o.free ? 'any tilt (360°)' : o.tilt === 0 ? 'no tilt' : o.tilt != null ? `tilt up to ±${o.tilt}°` : 'tilt limits not listed'}${o.roll != null ? ` · side tilt ±${o.roll}°` : ''}${o.note ? '. ' + esc(o.note) : ''}${o.est ? ' (estimated)' : ''}.`
        : `Mounting limits for the ${esc(m.name)} aren’t in the catalog; check the maker’s manual before hanging it upside down or on its side.`,
    ),
  );
  pos.append(
    el(
      'p',
      'note',
      'Auto mounting turns the projector portrait for a tall target and hangs it upside down when its lens is above the image, if this model allows it; it re-checks when you move the projector or use Fit to target. Yaw 0° points toward the front (−Z). Pitch is positive upward; −90° points straight down for floor projection. Roll fine-tunes the mount.',
    ),
  );
  const g3 = el('div', 'grid2');
  g3.append(
    fld(
      'Content aspect',
      sel(
        p,
        'content',
        [
          ['native', 'Native chip'],
          ['1.78', '16:9'],
          ['1.6', '16:10'],
          ['1.33', '4:3'],
          ['1.85', '1.85:1 flat'],
          ['2.39', '2.39:1 scope'],
          ['1', '1:1'],
          ['0.5625', '9:16 portrait'],
          ['3.56', '32:9'],
        ],
        {},
      ),
    ),
    fld('Target surface', tsel),
  );
  pos.append(g3);
  pos.append(chk(p, 'on', 'Projector on', { on: 'obj' }));
  pos.append(chk(p, 'pastWalls', 'Can sit past walls (booth or window)', { on: 'obj' }));
  const fit = sec('Fit to target');
  const lockBox = el('div', 'lockbox');
  fit.append(lockBox);
  drawLock();
  /* lock to a screen, or (when locked) the tilt / pan / off-square settings and Unlock */
  function drawLock() {
    lockBox.innerHTML = '';
    const s = lockScreen(p);
    if (!p.lock || !s) {
      if (!S.screens.length) {
        lockBox.append(el('p', 'note', 'Add a screen to lock this projector to it.'));
        return;
      }
      const ls = el('select');
      ls.id = `f-${p.id}-lockscr`;
      S.screens.forEach((x) => {
        const o = el('option');
        o.value = x.id;
        o.textContent = x.name;
        ls.append(o);
      });
      ls.value = S.screens.some((x) => x.id === p.target) ? p.target : S.screens[0].id;
      const r = el('div', 'row');
      r.append(
        btn('Place and lock', () => placeAndLock(p, ls.value)),
        btn('Lock here', () => lockHere(p, ls.value)),
      );
      lockBox.append(
        fld('Lock to screen', ls, { wide: true }),
        r,
        el(
          'p',
          'note',
          'Place and lock moves the projector square to the screen at the middle of its zoom range. Lock here keeps it where it is. While locked it follows the screen: zoom first, then lens shift, then tilt and pan, and it moves only when nothing else fills the screen.',
        ),
      );
      return;
    }
    const k = p.lock;
    /* lock settings take effect when committed (Enter or leaving the field), not on every keystroke */
    const onCommit = (i) => {
      i.addEventListener('change', () => {
        refollow(p);
        changed('obj');
      });
      return i;
    };
    const head = el('p', 'row', `<span>Locked to <b>${esc(s.name)}</b></span>`);
    head.append(
      btn('Unlock', () => {
        unlock(p);
        changed('obj');
        render();
      }),
    );
    const axis = (key, degKey, label, word, poseKey, lim) => {
      const sl = el('select');
      sl.id = `f-${p.id}-lock${key}`;
      [
        ['free', 'Free'],
        ['hold', `Lock ${word}`],
        ['deg', 'Lock at set angle'],
      ].forEach(([v, t]) => {
        const o = el('option');
        o.value = v;
        o.textContent = t;
        sl.append(o);
      });
      sl.value = k[key];
      sl.addEventListener('change', () => {
        k[key] = sl.value;
        /* both start from where the projector points now, so choosing one never swings it to an old angle */
        if (sl.value !== 'free') k[degKey] = p[poseKey];
        refollow(p);
        changed('obj');
        render();
      });
      const out = [fld(label, sl)];
      if (k[key] === 'deg')
        out.push(
          fld(
            `${label} angle °`,
            onCommit(
              num(k, degKey, {
                kind: 'n',
                step: 0.5,
                min: -lim,
                max: lim,
                id: `f-${p.id}-${degKey}`,
                after: () => (p[poseKey] = k[degKey]),
              }),
            ),
          ),
        );
      return out;
    };
    const g = el('div', 'grid3');
    g.append(
      ...axis('tilt', 'tiltDeg', 'Tilt', 'tilt', 'pitch', 90),
      ...axis('pan', 'panDeg', 'Pan', 'pan', 'yaw', 360),
    );
    const note = el('p', 'note');
    note.dataset.ro = 'plock';
    note.setAttribute('aria-live', 'polite');
    lockBox.append(
      head,
      g,
      fld(
        'Move instead of tilting or panning past (° off-square)',
        onCommit(num(k, 'maxOff', { kind: 'n', step: 1, min: 0, max: 60, id: `f-${p.id}-maxOff` })),
        { wide: true },
      ),
      note,
      el(
        'p',
        'note',
        'Target surface follows the lock: unlock to change it. Planning estimate: confirm the lens with the manufacturer’s calculator.',
      ),
    );
  }
  fit.append(
    el(
      'p',
      'note',
      'Uses the target surface, or the first screen if set to “whatever the beam hits”. “Place level for target” sets the projector level and square to the surface, at the distance that fills it and the height its lens offset needs, which is how short-throw and ultra-short-throw projectors are installed.',
    ),
  );
  const r = el('div', 'row');
  r.append(
    btn('Aim at target', () => {
      fitProj(p, 'aim');
    }),
    btn('Zoom to fill', () => {
      fitProj(p, 'fill');
    }),
    btn('Zoom to fit inside', () => {
      fitProj(p, 'fit');
    }),
    btn('Move to fill distance', () => {
      fitProj(p, 'move');
    }),
    btn('Place level for target', () => {
      fitProj(p, 'place');
    }),
  );
  fit.append(r);
  const out = el('dl', 'readout');
  out.dataset.ro = 'pread';
  fit.append(out);
  const pv = el('p', 'verdict');
  pv.dataset.ro = 'pverdict';
  e.append(pv);
  const lmn = el('p', 'note');
  lmn.dataset.ro = 'plm';
  fit.append(lmn);
  const w = el('ul', 'msgs');
  w.dataset.ro = 'pwarn';
  fit.append(w);
  const sug = el('div', 'sec');
  sug.dataset.ro = 'psug';
  fit.append(sug);
  sug.addEventListener('click', (e) => {
    const b = e.target.closest('[data-use-model]');
    if (!b) return;
    p.model = b.dataset.useModel;
    p.lens = b.dataset.useLens;
    p.shiftV = restShift(modelOf(p), lensOf(p));
    p.shiftH = 0;
    fitProj(p, 'fill');
    toast(`${p.name}: ${modelOf(p).name} with ${lensOf(p).name.split(' (')[0]}, aimed and zoomed to fill.`);
  });
  const dm = sec('Dimensions');
  dm.append(
    el(
      'p',
      'note',
      'All measurements are taken from the center of the projector body. Distances run along the floor plan: square to each screen face, and straight to the walls. Left and right of a screen centre are as seen facing the screen. Height is above the floor, not the stage deck.',
    ),
  );
  const dro = el('dl', 'readout');
  dro.dataset.ro = 'pdim';
  dm.append(dro);
  const ct = sec('Artwork');
  const im = p.img,
    ci = im && IMGS[im.key];
  if (im) {
    const r2 = el('div', 'row');
    r2.style.flexWrap = 'nowrap';
    if (ci) {
      const t = el('img');
      t.src = ci.thumb;
      t.alt = '';
      t.style.cssText = 'width:96px;height:auto;border:1px solid var(--line);border-radius:4px';
      r2.append(t);
    }
    r2.append(
      el(
        'div',
        'note',
        `${esc(im.name)} · ${im.w} × ${im.h} px${ci === false ? ' · <b>not in this browser</b>, choose it again' : ci === null ? ' · loading…' : ''}`,
      ),
    );
    ct.append(r2);
  }
  const fi = el('input');
  fi.type = 'file';
  fi.accept = IMG_ACCEPT;
  fi.id = 'f-' + p.id + '-img';
  fi.addEventListener('change', () => {
    const f = fi.files[0];
    if (f) setContent(p, f);
  });
  const fl = el('label', 'fld wide');
  fl.append(el('span', '', im ? 'Replace artwork' : 'Choose artwork (JPG, PNG, WebP)'), fi);
  ct.append(fl);
  /* drop an image anywhere on this section */
  ct.addEventListener('dragover', (e) => {
    if ([...e.dataTransfer.types].includes('Files')) {
      e.preventDefault();
      ct.classList.add('drop');
    }
  });
  ct.addEventListener('dragleave', (e) => {
    if (!ct.contains(e.relatedTarget)) ct.classList.remove('drop');
  });
  ct.addEventListener('drop', (e) => {
    e.preventDefault();
    ct.classList.remove('drop');
    const f = e.dataTransfer.files[0];
    if (f) setContent(p, f);
  });
  if (im)
    ct.append(
      btn('Remove image', () => {
        const o = p.img;
        p.img = null;
        dropImg(o);
        changed();
        render();
      }),
    );
  ct.append(
    el(
      'p',
      'note',
      'Drop an image here or choose a file. Show it with Show → Content preview; it also appears on the proposal sheet. The picture fills the projector’s content area without stretching (upside-down hangs are turned upright). Its brightness follows the light that actually lands, with the target luminance as full white. Transparent areas project as black. Images are kept in this browser, not in the plan code.',
    ),
  );
  const kss = sec('Keystone');
  kss.append(chk(p, 'ks', 'Apply keystone correction', { on: 'obj' }));
  const kro = el('dl', 'readout');
  kro.dataset.ro = 'ksro';
  kss.append(kro);
  kss.append(
    el(
      'p',
      'note',
      'Keystone correction is digital: it squeezes the picture on the chip so it lands square, which costs pixels, and it can’t fix the far side being dimmer. Lens shift moves the picture without losing anything, so level the projector and use shift first where the lens allows it.',
    ),
  );
  panel.append(e, pos, kss, ct, fit, dm);
}
/* ---------- lens and projector suggestions for where the projector stands now ---------- */
/* fill ratio for a body: content-area fraction of the raster (as in prep) sets how wide the image must be */
export function needFor(m, p, s, dist) {
  return throwNeeded(m, p.content === 'native' ? null : aspectVal(p.content), chordOf(s), chordHOf(s), dist);
}
export function lensSuggest(p, s) {
  const m = modelOf(p),
    dist = screenWorld(s, 0.5, 0.5).p.distanceTo(lensPos(p)),
    need = needFor(m, p, s, dist);
  const lname = (l, r) => {
    const n = esc(l.name.split(' (')[0]);
    return /:1/.test(n) ? n : `${n} (${r[0] === r[1] ? r[0] : r[0] + '–' + r[1]}:1)`;
  };
  const useBtn = (mid, lid, t) =>
    `<button type="button" class="btn sm" data-use-model="${esc(mid)}" data-use-lens="${esc(lid)}">${t}</button>`;
  let h = `<p class="note">At ${fmtLen(dist)} from ${esc(s.name)}, filling it needs <b class="mono">${need.toFixed(2)}:1</b>.</p>`;
  const own = lensesFor(m)
    .filter((l) => !l.custom)
    .map((l) => ({ l, r: lensRangeFor(l, m, p) }));
  const { fits, near, k, alt } = lensFit({
    m,
    own,
    need,
    dist,
    models: MODELS,
    needForBody: (c) => needFor(c, p, s, dist),
    lensesForBody: lensesFor,
    rangeFor: (l, c) => lensRangeFor(l, c, p),
  });
  if (fits.length)
    return (
      h +
      `<p class="note">Lenses for the ${esc(m.name)} that reach it from here:</p><div class="row">${fits.map((o) => useBtn(m.id, o.l.id, `${o.l.id === p.lens ? '✓ ' : ''}${esc(o.l.name.split(' (')[0])}`)).join('')}</div>`
    );
  h += `<p class="note">No lens for the ${esc(m.name)} reaches that.${near ? ` Closest: ${lname(near.l, near.r)}, which fills it from <b>${fmtLen(near.r[0] * k)}${near.r[0] === near.r[1] ? '' : ' – ' + fmtLen(near.r[1] * k)}</b> away.` : ''}</p>`;
  const lm0 = +m.lm || 1;
  if (!alt.length)
    return (
      h +
      `<p class="note">Nothing in the catalog with similar brightness reaches it from here. Move the projector${near ? ` to about ${fmtLen(((near.r[0] + near.r[1]) / 2) * k)} away` : ''} or add your own lens in Catalog → My equipment.</p>`
    );
  return (
    h +
    `<p class="note">Projectors of similar brightness (the ${esc(m.name)} is ${lm0.toLocaleString()} lm) that fill it from this spot:</p><div class="sugl">${alt
      .slice(0, 6)
      .map(
        (a) =>
          `<div class="row">${useBtn(a.c.id, a.l.id, 'Use')}<span><b>${esc(a.c.mfr)} ${esc(a.c.name)}</b> · ${a.c.lm.toLocaleString()} lm · ${lname(a.l, a.r)}</span></div>`,
      )
      .join('')}</div>`
  );
}
export function targetScreen(p) {
  if (p.target !== 'auto') {
    const s = S.screens.find((s) => s.id === p.target);
    if (s) return s;
  }
  const st = stats.proj[p.id];
  if (st && st.tgt && st.tgt.kind === 'screen') return st.tgt.ref;
  return S.screens[0] || null;
}
export function fitProj(p, mode) {
  const s = targetScreen(p);
  if (!s) {
    toast('Add a screen first');
    return;
  }
  if (p.autoMount) applyAutoMount(p, true);
  const c = screenWorld(s, 0.5, 0.5).p;
  /* place: level and square to the target, at the distance that fills it and the height its offset needs (how ST / UST units are installed) */
  if (mode === 'place') {
    const n = screenWorld(s, 0.5, 0.5).n;
    const nh = V(n.x, 0, n.z);
    if (nh.lengthSq() < 1e-6) {
      toast('The target faces up or down. Use “Aim at target” instead.');
      return;
    }
    nh.normalize();
    const L0 = lensPos(p);
    if (L0.clone().sub(c).dot(nh) < 0) nh.negate();
    p.yaw = +(Math.atan2(nh.x, nh.z) / D2R).toFixed(2);
    p.pitch = 0;
    p.shiftH = 0;
    p.shiftV = restShift(modelOf(p), lensOf(p));
    const q = prep().find((x) => x.p === p);
    const D = Math.max(chordOf(s) / q.Wc, chordHOf(s) / q.Hc);
    const B = projBasis(p);
    const L = c
      .clone()
      .addScaledVector(nh, D)
      .addScaledVector(B.r, -q.cx * D)
      .addScaledVector(B.u, -q.cy * D);
    p.x = +L.x.toFixed(3);
    p.z = +L.z.toFixed(3);
    p.h = +(L.y - baseAt(L.x, L.z, p.lvl)).toFixed(3);
    if (p.h < 0)
      toast(
        `Level, ${p.name} would need its lens ${fmtLen(-p.h)} below the floor. ${mountOK(orientOf(modelOf(p)), 'ceiling') ? 'Set Mounting to Ceiling' : 'Pick a projector that can hang upside down'} or use a smaller image.`,
      );
    changed('obj');
    render();
    return;
  }
  if (mode === 'aim' || mode === 'fill' || mode === 'fit' || mode === 'move') {
    const L = lensPos(p);
    const d = c.clone().sub(L);
    p.yaw = +(Math.atan2(-d.x, -d.z) / D2R).toFixed(2);
    p.pitch = +(Math.atan2(d.y, Math.hypot(d.x, d.z)) / D2R).toFixed(2);
    const ss = shiftSpec(modelOf(p), lensOf(p));
    p.shiftV = ss ? clamp(0, ss.v[0], ss.v[1]) : 0;
    p.shiftH = 0;
  }
  if (mode !== 'aim') {
    const q = prep().find((x) => x.p === p);
    const kw = q.Wc / q.W1,
      kh = q.Hc / q.W1;
    const sw = chordOf(s),
      sh = chordHOf(s);
    const L = lensPos(p);
    let dist = c.distanceTo(L);
    const qf = Math.max(sw / kw, sh / kh),
      qi = Math.min(sw / kw, sh / kh);
    if (mode === 'move') {
      const tr = q.tr;
      const need = tr * qf;
      const dir = L.clone().sub(c).normalize();
      const nl = c.clone().add(dir.multiplyScalar(need));
      p.x = +nl.x.toFixed(3);
      p.z = +nl.z.toFixed(3);
      p.h = +(nl.y - groundY(nl.x, nl.z)).toFixed(3);
    } else {
      const tr = dist / (mode === 'fill' ? qf : qi);
      const [a, b] = lensRange(p);
      if (b > a) p.zoom = clamp((tr - a) / (b - a), 0, 1);
      if (tr < a - 1e-3 || tr > b + 1e-3)
        toast(`Needs throw ratio ${tr.toFixed(2)}:1; this lens covers ${a}–${b}:1. See lens suggestions below.`);
    }
  }
  /* an offset the lens can't shift away throws the image centre off the lens axis: tilt so the centre, not the axis, lands on the target */
  if (p.shiftV && mode !== 'move') {
    const q = prep().find((x) => x.p === p),
      t = Math.atan(q.cy) / D2R;
    p.pitch = +(p.pitch - t * Math.cos(p.roll * D2R)).toFixed(2);
    p.yaw = +(p.yaw - t * Math.sin(p.roll * D2R)).toFixed(2);
  }
  changed('obj');
  render();
}
