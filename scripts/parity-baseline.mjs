// Builds build/baseline.html: the pre-refactor app (commit 043fa2a) with the window.__bb debug handle added,
// so the parity capture can read its numbers. The shipped file is never changed by this.
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { DEBUG_HANDLE } from '../tests/parity/debug-handle.js';

const BASE = process.argv[2] || '043fa2a';
const html = execFileSync('git', ['show', `${BASE}:index.html`], { encoding: 'utf8', maxBuffer: 64 << 20 });
const end = html.lastIndexOf('})();');
if (end < 0) throw new Error('main IIFE end not found');
const out = html.slice(0, end) + DEBUG_HANDLE + '\n' + html.slice(end);
mkdirSync('build', { recursive: true });
writeFileSync('build/baseline.html', out);
console.log(`build/baseline.html from ${BASE} (${out.length} bytes)`);
