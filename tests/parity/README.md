# Parity harness

Proves a change didn't move any number or word users see, by comparing snapshots from the original app
(`tests/parity/golden/`, captured from commit 043fa2a) with snapshots from the current build.

1. `npm run parity:serve` (serves the repo on http://localhost:8765 and saves snapshots)
2. `npm run build:debug` (writes `build/debug.html` with the `window.__bb` debug handle)
3. In a browser at `http://localhost:8765/build/debug.html`, clear storage and reload, then run:
   `(await import('/tests/parity/capture.js?' + Date.now())).startSuite('build/parity')`
   and wait for `window.__runDone`.
4. `node tests/parity/compare.mjs tests/parity/golden build/parity` and, if you have the chapel fixture,
   `node tests/parity/compare.mjs tests/parity/fixtures/golden build/parity-fixtures`.

To re-create the golden: `npm run parity:baseline`, open `build/baseline.html` the same way, and use
`startSuite('tests/parity/golden')`. `tests/parity/fixtures/` holds the user's own files and is git-ignored.
