// Builds ./index.html (or build/debug.html with debug: true) from src/:
// esbuild bundles src/main.js into one IIFE, then the CSS and the bundle are inlined into src/index.html,
// so the result is a single file that opens straight from disk (file://) as well as on GitHub Pages.
import * as esbuild from 'esbuild';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { DEBUG_HANDLE_MODULE as DEBUG_HANDLE } from '../tests/parity/debug-handle.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const BANNER = '<!-- Built from src/. Edit src/, then run npm run build. -->';

export async function build({ debug = false, write = true, outFile, template } = {}) {
  const entry = join(ROOT, 'src/main.js');
  const debugPlugin = {
    name: 'debug-handle',
    setup(b) {
      b.onLoad({ filter: /src[\\/]main\.js$/ }, async (args) => ({
        contents: (await readFile(args.path, 'utf8')) + (debug ? '\n' + DEBUG_HANDLE + '\n' : ''),
        loader: 'js',
      }));
    },
  };
  const res = await esbuild.build({
    entryPoints: [entry],
    bundle: true,
    format: 'iife',
    target: 'es2020',
    minify: false,
    charset: 'utf8',
    legalComments: 'inline',
    write: false,
    plugins: [debugPlugin],
    logLevel: 'silent',
    // the original single-file script ran in strict mode; esbuild's IIFE output doesn't add it
    banner: { js: "'use strict';" },
  });
  const js = res.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
  const css = await readFile(join(ROOT, 'src/styles.css'), 'utf8');
  // a Windows checkout may have CRLF line endings; the markers below expect LF
  const tpl = (template ?? (await readFile(join(ROOT, 'src/index.html'), 'utf8'))).replace(/\r\n/g, '\n');
  if (!tpl.includes('<!--STYLES-->') || !tpl.includes('<!--SCRIPT-->'))
    throw new Error('src/index.html markers missing');
  const html = tpl
    .replace(/^(<!doctype html>\n)/i, `$1${BANNER}\n`)
    .replace('<!--STYLES-->\n', () => css)
    .replace('<!--SCRIPT-->\n', () => js);
  if (write) {
    const out = outFile || join(ROOT, debug ? 'build/debug.html' : 'index.html');
    await mkdir(dirname(out), { recursive: true });
    await writeFile(out, html);
  }
  return html;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const debug = process.argv.includes('--debug');
  const outIdx = process.argv.indexOf('--out');
  const html = await build({ debug, outFile: outIdx > 0 ? process.argv[outIdx + 1] : undefined });
  console.log(`built ${debug ? 'build/debug.html' : 'index.html'} (${Buffer.byteLength(html)} bytes)`);
}
