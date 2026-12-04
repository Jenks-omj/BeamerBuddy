#!/bin/sh
# Waits for a startSuite('build/parity') run to finish, prints failures from its log, then compares with the golden.
cd "$(dirname "$0")/../.."
until [ -f build/parity/_runlog.json ]; do sleep 3; done
grep -E 'FAILED|[1-9][0-9]* errors' build/parity/_runlog.json && echo "capture had failures"
node tests/parity/compare.mjs tests/parity/golden build/parity; a=$?
b=0; [ -d tests/parity/fixtures/golden ] && { node tests/parity/compare.mjs tests/parity/fixtures/golden build/parity-fixtures; b=$?; }
[ $a -eq 0 ] && [ $b -eq 0 ]
