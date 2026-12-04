// The figures a curator or producer compares between options, stored raw (metres, nits) so they reformat with the
// current units: kit list, total lumens, largest pixel, the dimmest screen, coverage, uniformity, contrast,
// shadows, problems and cost. Lumens and brightness are planning estimates.

/** Width in pixels of the content area on the chip. */
export function contentWidthPx(q) {
  const ca = q.Wc / q.Hc;
  return ca >= q.asp - 1e-6 ? q.m.rw : Math.round(q.m.rh * ca);
}

export function kitName(q) {
  return q.m.custom ? q.m.name : `${q.m.mfr} ${q.m.name}`;
}

/** plan = { projectors, screens, target }, stats = the computed stats, ws = all warnings ({lvl}). */
export function planMetrics(plan, stats, ws) {
  const kit = {};
  let lm = 0,
    pix = null,
    cost = 0,
    costN = 0;
  plan.projectors.forEach((p) => {
    if (p.cost != null) {
      cost += +p.cost;
      costN++;
    }
    const st = stats.proj[p.id];
    if (!st || !st.q.on) return;
    const q = st.q;
    kit[kitName(q)] = (kit[kitName(q)] || 0) + 1;
    lm += q.lm;
    if (st.dist && st.tgt) {
      const sz = (q.Wc * st.dist) / contentWidthPx(q);
      pix = Math.max(pix || 0, sz);
    }
  });
  plan.screens.forEach((x) => {
    if (x.cost != null) {
      cost += +x.cost;
      costN++;
    }
  });
  const scr = plan.screens.map((x) => ({ x, st: stats.scr[x.id] })).filter((o) => o.st),
    lit = scr.filter((o) => o.st.cov > 0);
  const dim = lit.length ? lit.reduce((a, b) => (b.st.avg < a.st.avg ? b : a)) : null;
  return {
    kit: Object.entries(kit).map(([k, n]) => `${n} × ${k}`),
    lm,
    pix,
    target: plan.target,
    dim: dim ? { avg: dim.st.avg, gain: dim.x.gain, name: dim.x.name } : null,
    cov: scr.length ? Math.min(...scr.map((o) => o.st.cov)) : null,
    uni: lit.length ? Math.min(...lit.map((o) => (o.st.mx > 0 ? o.st.mn / o.st.mx : 0))) : null,
    con: lit.length ? Math.min(1e6, ...lit.map((o) => o.st.contrast)) : null,
    shd: scr.length ? Math.max(...scr.map((o) => o.st.shd)) : null,
    bad: ws.filter((w) => w.lvl === 'bad').length,
    warn: ws.filter((w) => w.lvl === 'warn').length,
    cost: costN ? cost : null,
  };
}
