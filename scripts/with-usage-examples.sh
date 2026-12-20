#!/usr/bin/env bash
# Run from the repository root. Never overwrite a local example collection.
set -euo pipefail
if [[ -n "${REAP_EXAMPLES:-}" || -d data/examples ]]; then
  exec node "${@:-scripts/check-usage-links.mjs}"
fi
revision=9c54fcc6e28f38dcea173bcfbe6f48d9b1f7a2d2
if ! git cat-file -e "$revision:data/examples" 2>/dev/null; then
  git fetch --no-tags origin "$revision"
fi
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
git archive "$revision" data/examples | tar -x -C "$tmp"
export REAP_EXAMPLES="$tmp/data/examples"
node "${@:-scripts/check-usage-links.mjs}"
