// My equipment: projectors and lenses people add themselves, and looking up the body and lens a projector uses
// (catalog or their own). `lib` is the My equipment library: { projectors: [], lenses: [] }. Throw ratios and
// lumens people enter are used as given: planning estimates, like the catalog's.
import { FAM } from './lenses.js';
import { MODEL, MODELS, bodyKeys, CUSTOM_LENS } from './projectors.js';

/** The library stored as JSON text, read defensively (null if there isn't a usable one). */
export function parseLib(json) {
  const o = JSON.parse(json);
  return {
    projectors: Array.isArray(o.projectors) ? o.projectors : [],
    lenses: Array.isArray(o.lenses) ? o.lenses : [],
  };
}

/** Add the named items in `o` that `lib` doesn't have yet (giving missing ids). Returns how many were added. */
export function mergeLib(lib, o, rand = () => Math.random()) {
  if (!o) return 0;
  let n = 0;
  ['projectors', 'lenses'].forEach((k) =>
    (Array.isArray(o[k]) ? o[k] : []).forEach((it) => {
      if (!it || !it.name) return;
      if (!it.id) it.id = (k === 'projectors' ? 'u-' : 'ul-') + rand().toString(36).slice(2, 9);
      if (!lib[k].some((x) => x.id === it.id)) {
        lib[k].push(it);
        n++;
      }
    }),
  );
  return n;
}

export function userModel(lib, id) {
  const u = lib.projectors.find((x) => x.id === id);
  return u
    ? {
        id: u.id,
        mfr: u.mfr || 'My equipment',
        series: 'My equipment',
        name: u.name,
        lm: +u.lm || 1000,
        rw: +u.rw || 1920,
        rh: +u.rh || 1080,
        tech: u.tech || 'Custom specs',
        fam: FAM[u.fam] ? u.fam : null,
        user: true,
      }
    : null;
}

export function userLenses(lib) {
  return lib.lenses.map((l) => ({
    id: l.id,
    name: 'My lens: ' + l.name,
    min: Math.min(+l.min, +l.max),
    max: Math.max(+l.min, +l.max),
    lm: l.lm != null && l.lm !== '' ? +l.lm / 100 : 1,
    note: l.note || '',
    user: true,
  }));
}

/** The projector body a plan projector uses: one of mine, a catalog model, or the custom entry with its own specs. */
export function modelOf(p, lib) {
  if (p.model && String(p.model).startsWith('u-')) {
    const u = userModel(lib, p.model);
    if (u) return u;
  }
  const m = MODEL[p.model] || MODELS[0];
  if (m.custom) return { ...m, lm: p.cLm, rw: p.cRw, rh: p.cRh, name: p.cName || m.name };
  return m;
}

/** Lenses offered for a body: its family's (filtered), then my lenses, then the custom lens. */
export function lensesFor(m, lib) {
  const F = m.fam ? FAM[m.fam] : null,
    ks = bodyKeys(m);
  let ls = F ? F.lenses : [];
  if (m.noBig) ls = ls.filter((l) => !l.big);
  /* strict families only offer a lens on bodies it has a throw ratio for */
  ls = ls.filter((l) => !(l.no && l.no.some((k) => ks.includes(k))) && !(F.strict && l.tr && !l.tr[m.tc || 'WU']));
  return [...ls, ...userLenses(lib), CUSTOM_LENS];
}

export function lensOf(p, lib) {
  const m = modelOf(p, lib);
  const ls = lensesFor(m, lib);
  return ls.find((l) => l.id === p.lens) || ls.find((l) => l.id === defaultLens(m, lib)) || ls[0];
}

/** [min, max] throw ratio of lens l on body m (p supplies the custom lens's range). */
export function lensRangeFor(l, m, p) {
  if (l.custom) return [Math.min(p.cMin, p.cMax), Math.max(p.cMin, p.cMax)];
  if (l.tr) {
    const c = m.tc || 'WU';
    let r = l.tr[c];
    if (!r) r = l.tr.WU.map((v) => +(v * 0.95).toFixed(2));
    return r;
  }
  return [l.min, l.max];
}

export function lensRange(p, lib) {
  return lensRangeFor(lensOf(p, lib), modelOf(p, lib), p);
}

/** The catalog lens whose zoom range is centred nearest 1.7:1. */
export function defaultLens(m, lib) {
  const ls = lensesFor(m, lib);
  let best = ls[0],
    bd = 1e9;
  for (const l of ls) {
    if (l.custom) continue;
    const [a, b] = lensRangeFor(l, m, {});
    const d = Math.abs((a + b) / 2 - 1.7);
    if (d < bd) {
      bd = d;
      best = l;
    }
  }
  return best.id;
}
