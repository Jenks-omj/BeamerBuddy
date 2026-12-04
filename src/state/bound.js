// The pure core's functions bound to the live plan, under the names the rest of the app has always used.
import { S } from './live.js';
import { FT, formatLength, formatBrightness, luxFromNits } from '../core/units.js';

export const toD = (m) => (S.units === 'ft' ? m * FT : m);
export const fromD = (v) => (S.units === 'ft' ? v / FT : v);
export const fmtLen = (m, d = 2) => formatLength(m, S.units, d);
export const fmtLum = (nits, E) => formatBrightness(nits, E, S.lumUnit);
export const lumUnitLabel = () => (S.lumUnit === 'fl' ? 'fL' : S.lumUnit === 'lux' ? 'lx' : 'nits');
export const fmtL = (nits, gain) => fmtLum(nits, luxFromNits(nits, gain));

