// Units and number formatting for the figures people read: lengths in metres or feet, brightness in nits,
// foot-lamberts or lux. Pure: no page, no three.js. The figures formatted here are planning estimates.

export const FT = 3.28084;
export const PI = Math.PI;
export const D2R = PI / 180;
export const NITS_PER_FL = 3.42626;

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** Luminance (nits, cd/m²) of a surface lit to `lux`, for a screen of this gain. */
export const nitsFromLux = (lux, gain) => (lux * gain) / PI;
/** Illuminance (lux) that gives `nits` on a screen of this gain (gain 0 counts as 1). */
export const luxFromNits = (nits, gain) => (nits * PI) / (gain || 1);
export const toFootLamberts = (nits) => nits / NITS_PER_FL;

/** A length in metres shown in the plan's units ('m' or 'ft'), or '—' when there isn't one. */
export function formatLength(m, units, d = 2) {
  return m == null || !isFinite(m) ? '—' : `${(units === 'ft' ? m * FT : m).toFixed(d)} ${units}`;
}

/** A brightness in the chosen unit: 'nits', 'fl' or 'lux' (lux is passed separately as it depends on gain). */
export function formatBrightness(nits, lux, lumUnit) {
  if (lumUnit === 'lux') return `${Math.round(lux)} lx`;
  if (lumUnit === 'fl') return `${(nits / NITS_PER_FL).toFixed(1)} fL`;
  return `${nits < 10 ? nits.toFixed(1) : Math.round(nits)} nits`;
}

export const pct = (v) => `${(v * 100).toFixed(v < 0.1 && v > 0 ? 1 : 0)}%`;
