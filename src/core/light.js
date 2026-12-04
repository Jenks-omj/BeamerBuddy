// Brightness. For every sampled point on every surface: the light each projector puts there, after its lens, edge
// falloff, the angle it lands at and anything in the way (people, screens, an imported model). Then the screen
// figures people plan with. Lumens are planning estimates; real screens and lamps vary.
import { PI } from './units.js';
import { segCap, blockedByQuads } from './occlusion.js';

/**
 * Lights every surface: writes sf.E (lux), sf.cnt (projectors reaching it), sf.src (brightest projector), sf.sh
 * (in shadow), and the content-view weights sf.W0/W1. occ = {quads, caps, bvhTrace (or null)}; opts = {target nits,
 * peopleCount, slotOf (content slot per projector), contentView}. onSurfaceDone(sf) runs after each surface.
 * Returns pAcc[k][surfaceKey] = {sum, n} of each projector's light, and shadowBy[screenKey][person] counts.
 */
export function illuminate(surfaces, PJ, occ, opts, onSurfaceDone) {
  const { quads, caps, bvhTrace } = occ,
    { target, peopleCount, slotOf, contentView } = opts;
  const nP = PJ.length;
  const pAcc = PJ.map(() => ({}));
  const shadowBy = {};
  for (const sf of surfaces) {
    const P = sf.P,
      Nn = sf.N3,
      E = sf.E,
      cnt = sf.cnt,
      src = sf.src,
      sh = sf.sh;
    const isScr = sf.kind === 'screen';
    if (contentView) {
      if (!sf.W0) {
        sf.W0 = new Float32Array(sf.N * 4);
        sf.W1 = new Float32Array(sf.N * 4);
      } else {
        sf.W0.fill(0);
        sf.W1.fill(0);
      }
    }
    // nits = lux × gain / π; wg also scales to the target for the content preview
    const wg = sf.gain / PI / Math.max(1, target);
    const acc = PJ.map(() => ({ sum: 0, n: 0 }));
    const shp = isScr ? (shadowBy[sf.key] = new Uint32Array(peopleCount)) : null;
    for (let i = 0; i < sf.N; i++) {
      const px = P[i * 3],
        py = P[i * 3 + 1],
        pz = P[i * 3 + 2],
        nx = Nn[i * 3],
        ny = Nn[i * 3 + 1],
        nz = Nn[i * 3 + 2];
      let e = 0,
        c = 0,
        best = -1,
        bestE = 0,
        s = 0;
      for (let k = 0; k < nP; k++) {
        const q = PJ[k];
        if (!q.on) continue;
        const dx = px - q.L.x,
          dy = py - q.L.y,
          dz = pz - q.L.z;
        // z: distance along the lens axis; xn, yn: where the point falls in the picture, per metre of throw
        const z = dx * q.f.x + dy * q.f.y + dz * q.f.z;
        if (z < 1e-3) continue;
        const xn = (dx * q.r.x + dy * q.r.y + dz * q.r.z) / z - q.cx,
          yn = (dx * q.u.x + dy * q.u.y + dz * q.u.z) / z - q.cy;
        // hw, hh: half the content area at 1 m; outside it the point gets no light from this projector
        const hw = q.Wc / 2,
          hh = q.Hc / 2;
        let out = xn < -hw || xn > hw || yn < -hh || yn > hh;
        const sl = slotOf[k];
        if (q.H && !out) {
          const H = q.H,
            w = H[6] * xn + H[7] * yn + H[8],
            X = (H[0] * xn + H[1] * yn + H[2]) / w,
            Y = (H[3] * xn + H[4] * yn + H[5]) / w;
          out = !(w > 0) || X < -hw || X > hw || Y < -hh || Y > hh;
        }
        if (out && (sl < 0 || Math.abs(xn) > hw * 1.25 || Math.abs(yn) > hh * 1.25)) continue;
        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
        // ci: cosine of the angle the light meets the surface at (rear-projection screens are lit from behind)
        let ci = -(dx * nx + dy * ny + dz * nz) / dist;
        if (ci <= 0) {
          if (sf.rear) ci = -ci;
          else continue;
        }
        if (quads.length && blockedByQuads(quads, q.L.x, q.L.y, q.L.z, dx, dy, dz, sf.owner)) continue;
        if (bvhTrace && bvhTrace(q.L.x, q.L.y, q.L.z, dx, dy, dz, 1e-3, 1 - 0.02 / dist, true)) continue;
        let hit = -1;
        for (let j = 0; j < caps.length; j++) {
          if (segCap(q.L.x, q.L.y, q.L.z, dx, dy, dz, caps[j])) {
            hit = j;
            break;
          }
        }
        if (hit >= 0) {
          if (!out) {
            s = 1;
            if (shp) shp[hit]++;
          }
          continue;
        }
        // ca: cosine of the angle off the lens axis; rr: how far from the picture centre (0 centre, 1 at an edge)
        const ca = z / dist;
        const rr = 0.5 * (xn / hw) * (xn / hw) + 0.5 * (yn / hh) * (yn / hh);
        // vig: edge falloff from the uniformity %, normalised so the picture's average is unchanged
        const vig = (1 - (1 - q.un) * rr) * q.vn;
        // ek: lux on this point = lumens per m² of picture at 1 m × incidence ÷ distance² (inverse square), with falloff
        const ek = ((q.sigma * ci) / (ca * z * z)) * vig;
        if (sl >= 0) (sl < 4 ? sf.W0 : sf.W1)[i * 4 + (sl & 3)] = ek * wg;
        if (out) continue;
        e += ek;
        c++;
        if (ek > bestE) {
          bestE = ek;
          best = k;
        }
        acc[k].sum += ek;
        acc[k].n++;
      }
      E[i] = e;
      cnt[i] = c;
      src[i] = best;
      sh[i] = s;
    }
    PJ.forEach((q, k) => {
      pAcc[k][sf.key] = acc[k];
    });
    if (onSurfaceDone) onSurfaceDone(sf);
  }
  return { pAcc, shadowBy };
}

/** The figures a screen is judged by, in nits: average, darkest and brightest lit point, share lit (cov), share
 *  lit by more than one projector (ov), share in shadow (shd), and contrast against the ambient light (lux). */
export function screenStats(sf, amb, shadowBy) {
  let cov = 0,
    sum = 0,
    mn = Infinity,
    mx = 0,
    ov = 0,
    shd = 0;
  const g = sf.gain / PI;
  for (let i = 0; i < sf.N; i++) {
    if (sf.cnt[i] > 0) {
      cov++;
      const Lv = sf.E[i] * g;
      sum += Lv;
      if (Lv < mn) mn = Lv;
      if (Lv > mx) mx = Lv;
      if (sf.cnt[i] > 1) ov++;
    }
    if (sf.sh[i]) shd++;
  }
  const avg = cov ? sum / cov : 0;
  const Lamb = amb * g;
  return {
    sf,
    cov: cov / sf.N,
    avg,
    mn: cov ? mn : 0,
    mx,
    ov: cov ? ov / sf.N : 0,
    shd: shd / sf.N,
    contrast: Lamb > 0 ? (avg + Lamb) / Lamb : Infinity,
    shadowBy,
  };
}

/** A projector's average on its target surface, in nits. */
export function projectorAverage(a, tgt) {
  return a && a.n ? (a.sum / a.n) * (tgt.gain / PI) : 0;
}
