# Bintana, for whoever writes the application

Everything needed to write a complete Bintana application **with no IDE**, in
the order it is needed: [`llm.txt`](llm.txt) is the index, [`guide/`](guide/)
is the path, [`api.md`](api.md) is the surface, and [`examples/`](examples/)
are projects that run.

This repository is for the application author. The runtime is
[`bintana`](https://github.com/getbintana/bintana), and the long reference --
a page per control, per global, per library component -- is
[`bintana-docs`](https://github.com/getbintana/bintana-docs).

The guide is written for Linux and Windows. Where the two differ -- the menu
entry, the system log, the installer -- it says which half is which instead of
assuming a desktop.

## What is here

| | |
|---|---|
| [llm.txt](llm.txt) | the index, `llms.txt`-style |
| [llms-full.txt](llms-full.txt) | the whole guide and the API, one file, for one fetch |
| [guide/](guide/) | 01 project · 02 `.form` · 03 events · 04 layout · 05 language · 06 data · 07 i18n · 08 libraries · 09 packaging · 10 validation · 11 traps · 12 server |
| [api.md](api.md) | **generated**: every class, global and library component with its members, out of `api.json` |
| [examples/](examples/) | small applications that start and exit green, one per guide step that has code |

## The contract is a file

`api.json` is the runtime's public surface as data, built in `bintana` and
fetched here for the ref in [`bintana-ref.txt`](bintana-ref.txt):

```sh
tools/fetch-api.sh                 # api.json for the pinned ref
BINTANA=<path to bintana> ./check.sh
```

`check.sh` regenerates `api.md` and `llms-full.txt`, compares them with what is
committed -- so a member that moved cannot leave them behind -- and fails on a
symbol the guide cites that `api.json` does not know. CI clones and builds the
runtime at the pinned ref, runs every example against it, and runs the check.
The guide's own steps are numbered and each ends where the next begins; reading
them in order is the whole method.

## Running what is here

```sh
BINTANA=<path to bintana> ./check.sh
BINTANA=<path to bintana> xvfb-run -a $BINTANA examples/hello --selftest
```

Every example takes `--selftest`, which makes it quit on its own instead of
waiting for a person -- which is how CI runs them and how a change here is
verified without a screen.
