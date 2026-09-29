#!/usr/bin/env bash
# Does this repository still say what the runtime says?
#
#   ./check.sh
#
# Three questions, all against `api.json` -- the runtime's public surface as
# data, fetched for the ref in `bintana-ref.txt`:
#
#   api.md         is it what `tools/apigen` would write from the manifest?
#   citations      does every `Class.Member` the guide names exist in it?
#   llms-full.txt  is it the concatenation of the files it claims to be?
#
# The examples are CI's half: they need a built runtime and, most of them, a
# virtual display.
#
#   BINTANA=<path>      the runtime to run the tools with
#   BINTANA_API=<path>  the manifest (else `api.json`, fetched if missing)
set -uo pipefail
cd "$(dirname "$0")"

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

status=0
"$BINTANA" tools/apigen "$PWD" --check || status=1
"$BINTANA" tools/llms   "$PWD" --check || status=1
exit $status
