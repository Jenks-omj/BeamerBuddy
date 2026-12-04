// Catalog panel: the projector and lens list, and My equipment.
import { FAM } from '../../core/catalog/lenses.js';
import { MODELS } from '../../core/catalog/projectors.js';
import { defaultLens, modelOf } from '../../state/bound.js';
import { mergeLib, saveLib } from '../../state/storage.js';
import { LIB, S } from '../../state/live.js';
import { $, copyText, el, esc, openModal, toast } from '../dom.js';
import { btn, changed, fld, num, panel, render, sec, sel, setTab } from '../panel.js';
/* ---------- Catalog ---------- */
export const NP = { mfr: '', name: '', lm: 10000, rw: 1920, rh: 1200, tech: '', fam: '' },
  NL = { name: '', min: 1.2, max: 1.8, lm: 100, note: '' };
export function txt(obj, key, id, ph) {
  const i = el('input');
  i.type = 'text';
  i.id = id;
  i.value = obj[key] || '';
  if (ph) i.placeholder = ph;
  i.addEventListener('input', () => {
    obj[key] = i.value;
  });
  return i;
}
export function curProj() {
  return S.sel && S.sel.kind === 'proj' && S.projectors.find((x) => x.id === S.sel.id);
}
export function renderEquipment() {
  const s = sec('My equipment', [btn('Import / export', equipModal)]);
  s.append(
    el(
      'p',
      'note',
      'Projectors and lenses you add here are kept in this browser, travel inside saved plans, and appear in every projector’s model and lens lists. Your own lenses are offered for every projector.',
    ),
  );
  const cp = curProj();
  const lp = el('div', 'list');
  LIB.projectors.forEach((u) => {
    const it = el('div', 'item');
    it.style.cursor = 'default';
    const d = el('span', 'dot');
    d.style.background = 'var(--accent)';
    const mid = el('div');
    mid.style.minWidth = '0';
    mid.append(
      el('div', 'nm', esc((u.mfr ? u.mfr + ' ' : '') + u.name)),
      el(
        'div',
        'sub',
        `${(+u.lm).toLocaleString()} lm · ${u.rw}×${u.rh}${u.fam && FAM[u.fam] ? ' · ' + esc(FAM[u.fam].name) : ''}`,
      ),
    );
    const r = el('div', 'row');
    if (cp)
      r.append(
        btn('Use on ' + cp.name, () => {
          cp.model = u.id;
          cp.lens = defaultLens(modelOf(cp));
          changed('obj');
          setTab('proj');
        }),
      );
    r.append(
      btn(
        'Remove',
        () => {
          LIB.projectors = LIB.projectors.filter((x) => x !== u);
          saveLib();
          changed('obj');
          render();
        },
        'btn sm danger',
      ),
    );
    it.append(d, mid, r);
    lp.append(it);
  });
  LIB.lenses.forEach((l) => {
    const it = el('div', 'item');
    it.style.cursor = 'default';
    const d = el('span', 'dot');
    d.style.background = 'var(--edge)';
    const mid = el('div');
    mid.style.minWidth = '0';
    mid.append(
      el('div', 'nm', 'Lens: ' + esc(l.name)),
      el(
        'div',
        'sub',
        `${(+l.min).toFixed(2)}–${(+l.max).toFixed(2)}:1 · ${l.lm || 100}% brightness${l.note ? ' · ' + esc(l.note) : ''}`,
      ),
    );
    const r = el('div', 'row');
    if (cp)
      r.append(
        btn('Use on ' + cp.name, () => {
          cp.lens = l.id;
          changed('obj');
          setTab('proj');
        }),
      );
    r.append(
      btn(
        'Remove',
        () => {
          LIB.lenses = LIB.lenses.filter((x) => x !== l);
          saveLib();
          changed('obj');
          render();
        },
        'btn sm danger',
      ),
    );
    it.append(d, mid, r);
    lp.append(it);
  });
  if (!LIB.projectors.length && !LIB.lenses.length)
    lp.append(el('p', 'note', 'Nothing saved yet. Add a projector or lens below, or import a list.'));
  s.append(lp);
  panel.append(s);
  const a = sec('Add a projector');
  const g = el('div', 'grid2');
  g.append(
    fld('Maker', txt(NP, 'mfr', 'f-np-mfr', 'e.g. Panasonic')),
    fld('Model', txt(NP, 'name', 'f-np-name', 'e.g. PT-RQ35K')),
  );
  g.append(
    fld('Lumens', num(NP, 'lm', { kind: 'n', step: 500, min: 100, max: 200000, id: 'f-np-lm', on: 'none' })),
    fld('Technology', txt(NP, 'tech', 'f-np-tech', 'e.g. 3DLP laser')),
  );
  g.append(
    fld('Native width px', num(NP, 'rw', { kind: 'n', min: 100, max: 20000, id: 'f-np-rw', on: 'none' })),
    fld('Native height px', num(NP, 'rh', { kind: 'n', min: 100, max: 20000, id: 'f-np-rh', on: 'none' })),
  );
  g.append(
    fld(
      'Lens family',
      sel(NP, 'fam', [['', 'Only my own lenses'], ...Object.entries(FAM).map(([k, f]) => [k, f.name])], {
        id: 'f-np-fam',
        on: 'none',
      }),
      { wide: true },
    ),
  );
  a.append(g);
  a.append(
    btn(
      'Add projector',
      () => {
        if (!NP.name.trim()) {
          toast('Give the projector a model name first.');
          return;
        }
        LIB.projectors.push({ id: 'u-' + Math.random().toString(36).slice(2, 9), ...NP, name: NP.name.trim() });
        saveLib();
        NP.name = '';
        render();
        toast('Projector added to My equipment.');
      },
      'btn sm pri',
    ),
  );
  panel.append(a);
  const b = sec('Add a lens');
  const g2 = el('div', 'grid2');
  g2.append(fld('Lens name', txt(NL, 'name', 'f-nl-name', 'e.g. ET-D3LEW300'), { wide: true }));
  g2.append(
    fld('Throw ratio min', num(NL, 'min', { kind: 'n', step: 0.01, min: 0.1, max: 30, id: 'f-nl-min', on: 'none' })),
    fld('Throw ratio max', num(NL, 'max', { kind: 'n', step: 0.01, min: 0.1, max: 30, id: 'f-nl-max', on: 'none' })),
  );
  g2.append(
    fld('Brightness %', num(NL, 'lm', { kind: 'n', step: 1, min: 10, max: 100, id: 'f-nl-lm', on: 'none' })),
    fld('Note', txt(NL, 'note', 'f-nl-note', 'optional')),
  );
  b.append(g2);
  b.append(
    el(
      'p',
      'note',
      'Use the same min and max for a fixed lens. Brightness % covers lenses that lose light (many ultra-short-throw lenses run 70–85%).',
    ),
  );
  b.append(
    btn(
      'Add lens',
      () => {
        if (!NL.name.trim()) {
          toast('Give the lens a name first.');
          return;
        }
        LIB.lenses.push({ id: 'ul-' + Math.random().toString(36).slice(2, 9), ...NL, name: NL.name.trim() });
        saveLib();
        NL.name = '';
        NL.note = '';
        changed('obj');
        render();
        toast('Lens added to My equipment.');
      },
      'btn sm pri',
    ),
  );
  panel.append(b);
}
export function equipModal() {
  openModal('Import or export equipment', (b) => {
    b.append(
      el(
        'p',
        'note',
        'Copy this list to move your equipment to another browser, or paste a list (or open a .json file) to add it. Format: {"projectors":[{"mfr":"Panasonic","name":"PT-RQ35K","lm":30500,"rw":3840,"rh":2160,"fam":""}],"lenses":[{"name":"ET-D75LE6","min":1.4,"max":2.0,"lm":100}]}',
      ),
    );
    const ta = el('textarea');
    ta.id = 'f-lib-json';
    ta.value = JSON.stringify(LIB, null, 1);
    b.append(ta);
    const r = el('div', 'row');
    r.append(
      btn('Copy list', () => copyText(ta.value)),
      btn(
        'Add from text above',
        () => {
          try {
            const n = mergeLib(JSON.parse(ta.value));
            $('#modal').hidden = true;
            changed('obj');
            render();
            toast(
              n
                ? `Added ${n} item${n > 1 ? 's' : ''} to My equipment.`
                : 'Nothing new to add. Those items are already saved.',
            );
          } catch (e) {
            toast('That text isn’t a valid equipment list. Paste the full list, starting with {');
          }
        },
        'btn sm pri',
      ),
    );
    const fi = el('input');
    fi.type = 'file';
    fi.accept = '.json,application/json';
    fi.id = 'f-lib-file';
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
    fl.append(el('span', '', 'Open an equipment file'), fi);
    b.append(r, fl);
  });
}
export function renderCatalog() {
  renderEquipment();
  const s = sec('Projector catalog');
  const q = el('input');
  q.type = 'text';
  q.id = 'f-cat-q';
  q.placeholder = 'Filter: e.g. Griffyn, UDX, BenQ, short throw, 4K';
  s.append(q);
  const w = el('div', 'tblwrap');
  w.style.maxHeight = '46vh';
  s.append(w);
  const draw = () => {
    const f = q.value.toLowerCase();
    let h =
      '<table><thead><tr><th>Maker</th><th>Model</th><th>Lumens</th><th>Native</th><th>Type</th><th>Lenses</th></tr></thead><tbody>';
    MODELS.filter(
      (m) =>
        !m.custom &&
        (m.mfr + ' ' + m.series + ' ' + m.name + ' ' + m.lm + ' ' + m.tech + ' ' + m.rw).toLowerCase().includes(f),
    ).forEach((m) => {
      h += `<tr><td>${m.mfr}</td><td>${esc(m.name)}${m.spec ? ' ✓' : ''}</td><td class="n">${m.lm.toLocaleString()}</td><td class="n">${m.rw}×${m.rh}</td><td>${esc(m.tech)}</td><td>${esc(FAM[m.fam].name)}${m.off ? ` · offset ${m.off}%` : ''}</td></tr>`;
    });
    w.innerHTML = h + '</tbody></table>';
  };
  q.addEventListener('input', draw);
  draw();
  s.append(
    el(
      'p',
      'note',
      'Lumen figures are the published class ratings as best known (✓ = checked against the current spec sheet). Christie and Barco quote ISO, ANSI and centre lumens differently; BenQ figures are ANSI lumens from BenQ’s spec pages. Most BenQ models have a built-in lens with a fixed projection offset, shown in the Lenses column. Model lists change. Choose “Custom projector…” for anything missing, such as cinema, legacy or rental-specific models.',
    ),
  );
  panel.append(s);
  Object.values(FAM)
    .filter((fm) => !fm.fixed)
    .forEach((fm) => {
      const s2 = sec(fm.name);
      s2.append(el('p', 'note', 'Source: ' + esc(fm.src)));
      const t = el('div', 'tblwrap');
      let h = '<table><thead><tr><th>Lens</th><th>Throw ratio</th><th>Notes</th></tr></thead><tbody>';
      const CLS_NAME = {
        LAMP: 'xenon D4K / Mirage 4K / Roadie',
        BOX: 'Boxer / Mirage 304K',
        RGB40: 'D4K40 / Mirage 4K40-RGB',
        HS13WU: 'D13WU-HS',
        HS13HD: 'D13HD-HS',
        GSO: 'DWU1075 / DWU850-GS',
        GSOHD: 'DHD1075 / DHD850-GS',
        GS599: 'DWU599-GS',
        GS599HD: 'DHD599-GS',
        CRHD: 'Crimson HD',
        CRWU: 'Crimson WU',
      };
      const TRK = {
        WU: 'WUXGA',
        WQ: 'WQXGA',
        N4K: 'native 4K',
        F4K: 'F70/F90 4K',
        FW: 'F70/F90 WUXGA',
        F80: 'F80',
        HS4K: '4K-HS',
      };
      const sht = (l) => {
        const sv = l.sv != null ? l.sv : fm.sv,
          sh = l.sh != null ? l.sh : fm.sh;
        if (!sv) return '—';
        const H = Array.isArray(sh) ? `${sh[0]} to +${sh[1]}` : `±${sh || 0}`;
        return `V ${sv[0]} to ${sv[1] > 0 ? '+' : ''}${sv[1]} · H ${H}` + (l.by || fm.by ? ' *' : '');
      };
      h = h.replace('<th>Notes</th>', '<th>Shift % (default)</th><th>Notes</th>');
      fm.lenses.forEach((l) => {
        const r = l.tr
          ? Object.entries(l.tr)
              .map(([k, v]) => `${TRK[k] || k} ${v[0] === v[1] ? v[0] : v[0] + '–' + v[1]}`)
              .join(' · ')
          : (l.min === l.max ? l.min : l.min + '–' + l.max) + ':1';
        h += `<tr><td>${esc(l.name)}</td><td class="mono">${r}</td><td class="mono">${sht(l)}</td><td>${esc([l.note, l.no ? 'Not for the ' + l.no.map((k) => CLS_NAME[k] || k).join(', ') : '', l.est ? 'estimated' : ''].filter(Boolean).join('; '))}</td></tr>`;
      });
      if (fm.lenses.some((l) => l.by) || fm.by)
        h += `<tr><td colspan="4" class="note">* differs on some bodies; the projector panel shows the range for the body you pick.</td></tr>`;
      t.innerHTML = h + '</tbody></table>';
      s2.append(t);
      panel.append(s2);
    });
}
