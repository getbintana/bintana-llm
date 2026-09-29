#!/usr/bin/env bash
# Writes `api.md` from `api.json`, and checks what the guide cites.
#
#   tools/apigen.sh            rewrite api.md, reporting what the guide got wrong
#   tools/apigen.sh --check    fail when api.md is stale or a citation is unknown
set -uo pipefail
cd "$(dirname "$0")/.."

BINTANA=${BINTANA:-}
if [[ -z $BINTANA ]]; then
    for c in ../bintana/build/bintana /usr/bin/bintana /usr/local/bin/bintana; do
        if [[ -x $c ]]; then BINTANA=$c; break; fi
    done
fi

if [[ -z ${BINTANA_API:-} && ! -f api.json ]]; then
    tools/fetch-api.sh
fi

if [[ -z $BINTANA || ! -x $BINTANA ]]; then
    echo "no runtime: set BINTANA=<path to bintana>" >&2
    exit 2
fi

exec "$BINTANA" tools/apigen "$PWD" "$@"
