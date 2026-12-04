// Page-side parity capture. In the browser pane, on a page built with the __bb debug handle:
//   const m = await import('/tests/parity/capture.js?' + Date.now()); await m.runAll({ out: 'tests/parity/golden' });
// Writes one JSON per case and quality through the local server (tests/parity/server.mjs).
import { CASES, FIXTURE_CASES } from './cases.js';

const TABS = ['venue', 'proj', 'scr', 'ppl', 'rep', 'cat'];
const TEXT_SETTINGS = [
  ['ft', 'nits'],
  ['m', 'lux'],
  ['ft', 'fl'],
];
const frame = () => new Promise((r) => requestAnimationFrame(() => r()));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// seeded Math.random so ids, crowds and library ids come out the same every run
function seedRandom(seed) {
  let s = seed >>> 0;
  Math.random = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

async function settle(bb) {
  let clean = 0;
  for (let i = 0; i < 600 && clean < 4; i++) {
    await frame();
    const d = bb.dirty;
    clean = !d.surf && !d.objs && !d.compute && !d.color && !bb.draft ? clean + 1 : 0;
  }
  if (clean < 4) throw new Error('app did not settle');
}

const num = (v) => (typeof v === 'number' && !isFinite(v) ? String(v) : v);
const pick = (o, keys) => (o ? Object.fromEntries(keys.map((k) => [k, num(o[k])])) : null);
const textOf = (sel) => (document.querySelector(sel)?.innerText || '').replace(/[ \t]+\n/g, '\n');

async function snapshot(bb, name, quality, errors) {
  const S = bb.S;
  const optics = bb.PJ.map((q) =>
    pick(q, ['tr', 'W1', 'H1', 'Wc', 'Hc', 'cx', 'cy', 'lm', 'lmContent', 'sigma', 'un', 'vn', 'on']),
  );
  const keystone = bb.PJ.map((q) =>
    q.ks
      ? {
          ...pick(q.ks, ['state', 'use', 'capped', 'on']),
          need: q.ks.need || null,
          got: q.ks.got || null,
          K: q.K || null,
          H: q.H || null,
        }
      : null,
  );
  const screens = S.screens.map((x) => {
    const st = bb.stats.scr[x.id];
    return st
      ? {
          ...pick(st, ['cov', 'avg', 'mn', 'mx', 'ov', 'shd', 'contrast']),
          shadowBy: st.shadowBy ? Array.from(st.shadowBy) : null,
        }
      : null;
  });
  const projectors = S.projectors.map((p) => {
    const st = bb.stats.proj[p.id];
    return st
      ? {
          ...pick(st, ['dist', 'avg', 'keystone', 'cov']),
          tgt: st.tgt ? st.tgt.key.replace(/:.*/, ':' + st.tgt.label) : null,
        }
      : null;
  });
  // light on every sampled surface (walls, floor, imported model groups), not only screens
  const surfaces = bb.surfaces.map((sf) => {
    let sumE = 0,
      lit = 0,
      shaded = 0;
    for (let i = 0; i < sf.N; i++) {
      sumE += sf.E[i];
      if (sf.cnt[i] > 0) lit++;
      if (sf.sh[i]) shaded++;
    }
    return { label: sf.label, kind: sf.kind, N: sf.N, sumE, lit, shaded };
  });
  const warnings = bb.stats.warn.map((w) => `${w.lvl}: ${w.t}`);
  const keepUnits = S.units,
    keepLum = S.lumUnit,
    keepTab = bb.tab;
  const text = {};
  for (const [units, lum] of TEXT_SETTINGS) {
    S.units = units;
    S.lumUnit = lum;
    bb.syncHeader();
    bb.dirty.color = true;
    for (const t of TABS) {
      bb.setTab(t);
      await frame();
      text[`${units}/${lum}/${t}`] = textOf('#panel');
    }
    bb.openSheet();
    await wait(50);
    text[`${units}/${lum}/proposal`] = textOf('#sheet');
    bb.closeSheet();
  }
  S.units = keepUnits;
  S.lumUnit = keepLum;
  bb.syncHeader();
  bb.setTab(keepTab);
  return {
    case: name,
    quality,
    optics,
    keystone,
    screens,
    projectors,
    surfaces,
    warnings,
    text,
    consoleErrors: errors.slice(),
  };
}

export async function runCase(name, quality, out) {
  const bb = window.__bb;
  const errors = [];
  const oe = console.error;
  console.error = (...a) => {
    errors.push(a.map(String).join(' '));
    oe.apply(console, a);
  };
  const onErr = (e) => errors.push(String(e.message || e.reason || e));
  addEventListener('error', onErr);
  addEventListener('unhandledrejection', onErr);
  // a fixed clock, so "saved at" times in the Options table read the same every run
  const RealDate = Date,
    T0 = 1764849600000;
  class FixedDate extends RealDate {
    constructor(...a) {
      if (a.length) super(...a);
      else super(T0);
    }
    static now() {
      return T0;
    }
  }
  window.Date = FixedDate;
  try {
    seedRandom(12345);
    bb.LIB.projectors.length = 0;
    bb.LIB.lenses.length = 0;
    await CASES[name](bb);
    bb.S.quality = quality;
    bb.dirty.surf = true;
    await settle(bb);
    const snap = await snapshot(bb, name, quality, errors);
    const dir = FIXTURE_CASES.includes(name)
      ? out
          .replace(/^tests\/parity\/golden$/, 'tests/parity/fixtures/golden')
          .replace(/^build\/parity$/, 'build/parity-fixtures')
      : out;
    const r = await fetch(`/parity-save/${dir}/${name}.${quality}.json`, {
      method: 'POST',
      body: JSON.stringify(snap, null, 1),
    });
    if (!r.ok) throw new Error('save failed: ' + (await r.text()));
    return `${name}.${quality}: ${snap.optics.length} projectors, ${snap.screens.length} screens, ${errors.length} errors`;
  } finally {
    window.Date = RealDate;
    console.error = oe;
    removeEventListener('error', onErr);
    removeEventListener('unhandledrejection', onErr);
  }
}

export async function runAll({
  out,
  cases = Object.keys(CASES).filter((c) => c !== 'boot'),
  qualities = ['fine', 'draft'],
}) {
  const log = [];
  for (const c of cases) for (const q of qualities) log.push(await runCase(c, q, out));
  return log;
}

// Full suite, run in the background so the browser tool call returns at once. Call right after a reload with storage
// cleared (that page state is the 'boot' case). Progress: window.__runLog; finished when window.__runDone is true.
export function startSuite(out) {
  window.__runLog = [];
  window.__runDone = false;
  (async () => {
    try {
      window.__runLog.push(await runCase('boot', 'fine', out));
    } catch (e) {
      window.__runLog.push('boot FAILED ' + e.message);
    }
    for (const c of Object.keys(CASES).filter((c) => c !== 'boot'))
      for (const q of ['fine', 'draft']) {
        try {
          window.__runLog.push(await runCase(c, q, out));
        } catch (e) {
          window.__runLog.push(`${c}.${q} FAILED ${e.message}`);
        }
      }
    window.__runDone = true;
    await fetch(`/parity-save/${out}/_runlog.json`, { method: 'POST', body: JSON.stringify(window.__runLog, null, 1) });
  })();
  return 'started';
}
