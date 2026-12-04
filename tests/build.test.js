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
