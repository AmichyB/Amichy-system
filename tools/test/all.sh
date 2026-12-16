#!/bin/sh
# runs every test; each prints PASS / FAIL lines and exits non-zero on a failure
cd "$(dirname "$0")/../.." || exit 1
fail=0
for t in playthrough speech claude packs admin; do echo "== $t"; node tools/test/$t.js || fail=1; done
node tools/lines.js bubbles --missing || fail=1
exit $fail
