// Fails if the committed ./index.html is not what src/ builds to (someone edited src/ and forgot npm run build,
// or edited index.html directly).
import { readFile } from 'node:fs/promises';
import { build } from './build.mjs';

const want = await build({ debug: false, write: false });
const have = await readFile(new URL('../index.html', import.meta.url), 'utf8');
if (want !== have) {
  console.error('index.html is out of date with src/. Run: npm run build');
  process.exit(1);
}
console.log('index.html matches src/');
