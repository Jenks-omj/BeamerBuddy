import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from '../scripts/build.mjs';

test('release build is one self-contained file without the debug handle', async () => {
  const html = await build({ debug: false, write: false });
  assert.ok(!html.includes('__bb'), 'no debug handle');
  assert.ok(!/<script[^>]*type="module"/.test(html), 'no module scripts');
  assert.ok(!/^\s*import\s/m.test(html), 'no import statements left');
  assert.ok(html.includes('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js'), 'three r128 from CDN');
  assert.ok(html.includes('<!-- Built from src/. Edit src/, then run npm run build. -->'), 'banner');
  assert.ok(!html.includes('<!--STYLES-->') && !html.includes('<!--SCRIPT-->'), 'markers replaced');
});

test('debug build exposes window.__bb', async () => {
  const html = await build({ debug: true, write: false });
  assert.ok(html.includes('window.__bb'));
});

test('the bundle runs in strict mode, as the original script did', async () => {
  const html = await build({ debug: false, write: false });
  const script = html.slice(html.lastIndexOf('<script>') + '<script>'.length);
  assert.match(script, /^\s*(\/\/[^\n]*\n\s*)*['"]use strict['"];/, 'inline script starts with "use strict"');
});

test('a template checked out with Windows line endings still gets the CSS and the code', async () => {
  const { readFile } = await import('node:fs/promises');
  const tpl = (await readFile(new URL('../src/index.html', import.meta.url), 'utf8')).replace(/\r?\n/g, '\r\n');
  const html = await build({ debug: false, write: false, template: tpl });
  assert.ok(!html.includes('<!--STYLES-->') && !html.includes('<!--SCRIPT-->'), 'markers replaced');
  assert.ok(html.includes('<!-- Built from src/. Edit src/, then run npm run build. -->'), 'banner');
  assert.ok(html.includes('initThree'), 'bundle inlined');
});
