// The pure core's functions bound to the live plan, under the names the rest of the app has always used.
import { S } from './live.js';
import { FT, formatLength, formatBrightness, luxFromNits } from '../core/units.js';

export const toD = (m) => (S.units === 'ft' ? m * FT : m);
export const fromD = (v) => (S.units === 'ft' ? v / FT : v);
export const fmtLen = (m, d = 2) => formatLength(m, S.units, d);
export const fmtLum = (nits, E) => formatBrightness(nits, E, S.lumUnit);
export const lumUnitLabel = () => (S.lumUnit === 'fl' ? 'fL' : S.lumUnit === 'lux' ? 'lx' : 'nits');
export const fmtL = (nits, gain) => fmtLum(nits, luxFromNits(nits, gain));


// ---- catalog, bound to My equipment
import { LIB, setLIB } from './live.js';
import * as lib from '../core/catalog/library.js';
import { clampShift as clampShiftCore } from '../core/catalog/shift.js';

export const modelOf = (p) => lib.modelOf(p, LIB);
export const lensesFor = (m) => lib.lensesFor(m, LIB);
export const lensOf = (p) => lib.lensOf(p, LIB);
export const lensRange = (p) => lib.lensRange(p, LIB);
export const defaultLens = (m) => lib.defaultLens(m, LIB);
export const clampShift = (p, axis) => clampShiftCore(p, axis, modelOf(p), lensOf(p));

export function loadLib() { try { const j = localStorage.getItem('throwline:lib'); if (j) { setLIB(lib.parseLib(j)); } } catch (e) {} }
export function saveLib() { try { localStorage.setItem('throwline:lib', JSON.stringify(LIB)); } catch (e) {} }
export function mergeLib(o) { if (!o) return 0; const n = lib.mergeLib(LIB, o); saveLib(); return n; }
