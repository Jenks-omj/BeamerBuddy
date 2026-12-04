// The calculation core must stay pure: no three.js, no page, no storage. This is what keeps the
// brightness and lens numbers testable on their own.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve, dirname, relative } from 'node:path';

const CORE = resolve('src/core');
const files = (d) =>
  readdirSync(d).flatMap((f) =>
    statSync(join(d, f)).isDirectory() ? files(join(d, f)) : f.endsWith('.js') ? [join(d, f)] : [],
  );
const strip = (s) =>
  s
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/.*$/gm, '')
    .replace(/(['"`])(?:\\.|(?!\1).)*\1/g, '""');

test('src/core exists and has modules', () => {
  assert.ok(files(CORE).length > 0);
});

test('core imports only core', () => {
  for (const f of files(CORE)) {
    for (const [, spec] of readFileSync(f, 'utf8').matchAll(/\bfrom\s+['"]([^'"]+)['"]/g)) {
      const target = resolve(dirname(f), spec);
      assert.ok(spec.startsWith('.') && target.startsWith(CORE), `${relative('.', f)} imports ${spec}`);
    }
  }
});

test('core never touches THREE, the page or storage', () => {
  for (const f of files(CORE)) {
    const m = strip(readFileSync(f, 'utf8')).match(/\b(THREE|document|window|localStorage|indexedDB|performance)\b/);
    assert.equal(m, null, `${relative('.', f)} uses ${m && m[1]}`);
  }
});
