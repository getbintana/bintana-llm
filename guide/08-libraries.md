# 08. Libraries, and code that is shared

A library is a directory of classes and their forms, found by name, and a
project says which ones it wants:

```json
{ "uses": ["charts", "dialog", "giac?"] }
```

Its `.js` loads before yours and its forms are found like yours, so a `.form`
may use its classes as if they were local:

```json
{ "type": "Chart", "name": "Chart1", "properties": { "Type": "Line", "X": 20, "Y": 20 } }
```

| library | what it is |
|---|---|
| `charts` | `Chart`: line, area, bar, pie and doughnut, and `Select`/`Hover`/`Range`. `ChartDocument` is the same chart with no control, for a `main` project or a page |
| `report` | `Report`: a banded document — headers, groups, totals, pages — to the screen, a PNG or paper. Its bands are data, so the IDE's report designer draws them on a page and saves them in the `.form`; the rows stay in code. `ReportDocument` is the same report with no control: a `main` project writes its PDF with no display |
| `markdown` | `Markdown`: a document viewer, links and selection, and `SavePdf` |
| `qr` | `QrCode` (the encoder) and `QrView` (the component that shows one) |
| `mcp` | `McpServer`: the application's own functions as tools an agent calls over MCP, on loopback, a token optional (guide 12) |
| `package` | `Package`, `Metainfo` and `Nsis`: the artefacts an installed application needs |
| `propertygrid` | `PropertyGrid`: an object's properties as rows that edit them, with the names, kinds and accepted values asked of the target |
| `dialog` | `Confirm` and `AskText`: the two questions every program asks. **A new form project declares it** |

`Runtime.Libraries()` answers which libraries are installed on a machine
and `Runtime.LibraryPath(name)` where one is, using the runtime's own six
places: the project's `lib/`, `BINTANA_LIB_PATH`, `~/.local/share/bintana/lib`,
and three beside the binary and the prefix. A library of your own is a
directory with a `.js` in it, dropped into the project's `lib/` or into any of
those places -- and **a project's own `lib/` is its files, not a library,
unless `uses` names it**.  A name ending in `?` is **optional**: if the library
is not installed it is skipped, while one that is there loads as usual -- the
way an application asks for a native capability it can do without.

A library may also carry native code: `<name>/<name>.so`, written against the
one header `bta_plugin.h` and loaded before its `.js`. The contract, the
callback table and the worked example are `docs/plugins.md` in
[bintana](https://github.com/getbintana/bintana/blob/main/docs/plugins.md).
A library whose `project.btp` says `"plugin": "lazy"` keeps the shared object
unmapped until `Runtime.LoadPlugin(name)` is called, which installs its globals
then and answers `true`; it is the main thread's, since a `Task` takes the
plugins loaded when it starts.

**A library is not an application.** It has no `id`, no window and no package;
a project loads it with `uses`. Its own tests still run: `bintana test <library>`
uses the test host's identity, `io.github.getbintana.Test`, so inside them
`Application.Id` and the config, data and cache directories are real, while
`Application.Directory` is the library's. A library with a display half runs
them in the graphical host; one without, in the console. An `id` in a library's
`project.btp` is a `bintana check` warning -- only an application uses one.

One rule the runtime does not enforce and a project must: **two libraries may
not declare the same top-level name.** They share the one global scope the
project runs in, so a `const DETAIL` in two of them is a `SyntaxError` at
startup, on line 1 of a file nobody wrote. `tests/api.sh` in the runtime is
what makes that a check for the libraries it ships.
