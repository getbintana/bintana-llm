#!/usr/bin/env bash
# Concatenates the guide and the API into `llms-full.txt`.
#
#   tools/llms.sh            rewrite it
#   tools/llms.sh --check    fail when it is not what the sources say
set -uo pipefail
cd "$(dirname "$0")/.."

BINTANA=${BINTANA:-}
if [[ -z $BINTANA ]]; then
    for c in ../bintana/build/bintana /usr/bin/bintana /usr/local/bin/bintana; do
        if [[ -x $c ]]; then BINTANA=$c; break; fi
    done
fi

if [[ -z $BINTANA || ! -x $BINTANA ]]; then
    echo "no runtime: set BINTANA=<path to bintana>" >&2
    exit 2
fi

exec "$BINTANA" tools/llms "$PWD" "$@"
