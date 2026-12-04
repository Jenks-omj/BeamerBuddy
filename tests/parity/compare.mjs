// node tests/parity/compare.mjs <goldenDir> <newDir> [--tol 1e-9]
// Compares every snapshot in goldenDir with the same file in newDir. Exit 0 only when all match.
// Numbers must match exactly, except brightness sums, which may differ by --tol relative (default 0: exact).
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const [a, b] = process.argv.slice(2).filter((x) => !x.startsWith('--'));
const ti = process.argv.indexOf('--tol');
const TOL = ti > 0 ? +process.argv[ti + 1] : 0;
if (!a || !b) {
  console.error('usage: compare.mjs <goldenDir> <newDir> [--tol x]');
  process.exit(2);
}

const diffs = [];
function cmp(x, y, path) {
  if (typeof x === 'number' && typeof y === 'number') {
    if (x === y) return;
    const rel = Math.abs(x - y) / Math.max(Math.abs(x), Math.abs(y), 1e-300);
    if (rel > TOL) diffs.push(`${path}: ${x} → ${y}`);
    return;
  }
  if (x && y && typeof x === 'object' && typeof y === 'object') {
    for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) cmp(x[k], y[k], `${path}.${k}`);
    return;
  }
  if (x !== y) diffs.push(`${path}: ${JSON.stringify(x)?.slice(0, 200)} → ${JSON.stringify(y)?.slice(0, 200)}`);
}

const files = readdirSync(a).filter((f) => f.endsWith('.json') && !f.startsWith('_'));
if (!files.length) {
  console.error(`no snapshots in ${a}`);
  process.exit(2);
}
for (const f of files) {
  const nb = join(b, f);
  if (!existsSync(nb)) {
    diffs.push(`${f}: missing in ${b}`);
    continue;
  }
  const ga = readFileSync(join(a, f), 'utf8'),
    gb = readFileSync(nb, 'utf8');
  if (ga.includes('\uFFFD') || gb.includes('\uFFFD')) diffs.push(`${f}: contains a garbled character (U+FFFD)`);
  cmp(JSON.parse(ga), JSON.parse(gb), f);
}
for (const d of diffs.slice(0, 60)) console.log(d);
if (diffs.length > 60) console.log(`… ${diffs.length - 60} more`);
console.log(
  diffs.length
    ? `${diffs.length} difference(s) across ${files.length} snapshots`
    : `parity OK: ${files.length} snapshots identical`,
);
process.exit(diffs.length ? 1 : 0);
