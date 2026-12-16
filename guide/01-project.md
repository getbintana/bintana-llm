# 01. The shape of a project

A Bintana application is a directory. Nothing is compiled, nothing is
generated, there is no package manager, and no file has to import another.

```
myapp/
  project.btp      what to run, and in which order to load the code
  MainForm.form     the window: a widget tree, in JSON
  MainForm.js       its behaviour: one class, methods named <Control>_<Event>
  app.css           optional: the application's own look
  icons/            optional: the application's own icons
  po/               optional: es.po, pt_BR.po -- the translations
```

`project.btp` is the only required file:

```json
{
  "name": "myapp",
  "id": "io.github.you.Myapp",
  "startup": "MainForm",
  "sources": ["MainForm.js"],
  "version": "1.0"
}
```

| key | meaning |
|---|---|
| `name` | what a dialog says it is |
| `id` | **required**: a reverse-DNS application id. It names the folders the application keeps its settings and data in, and it is the window's class (`StartupWMClass`, Wayland's app id). A project with `startup` or `main` and no `id` does not start; one that is not an application id is refused at load. A library needs none |
| `startup` | the class to open: the program draws |
| `main` | **instead of `startup`**: a function to call, and the program never initialises GTK -- no window, and it ends when nothing is owed an answer. For a build step or a tool |
| `singleInstance` | `true`: a second run hands its arguments to the first (`Application.OnSecondInstance(args, directory)`) and exits, and the first's window comes forward. The instances find each other by the `id` |
| `privileged` | project directories under this one that `Privilege.Run`/`Privilege.Wait` may run elevated. Each must be a `main` project; a window is refused |
| `sources` | the `.js` files, **in load order**: a class that another extends or uses in a `static` field has to come first |
| `uses` | libraries of shared classes, by name: `["charts"]`. See [08-libraries.md](08-libraries.md) |
| `version` | what the application calls itself, read back as `Application.Version` |
| `accessibility` | IDE only: `"warning"` (default), `"info"` or `"off"` -- how loudly the IDE says a control cannot be named to a screen reader. One word for every rule; the runtime ignores it |

**A source can choose its platform in its filename**: `Foo.linux.js`,
`Foo.windows.js` and `Foo.macos.js` are alternatives for the logical name
`Foo.js`. Only the running build's variant is read; the others are not compiled,
a plain `Foo.js` is the fallback and is skipped when its host variant exists
beside it. A `sources` list (and a library's `worker` list) may name the logical
file or the variants: the host's loads once and the others are skipped.
`Environment.Platform` answers the tag (`"linux"`, `"windows"`, `"macos"`). The
same suffix rule applies inside a library.

**Every application declares an `id`, and the runtime will not start one
without it**: the id is where its settings and its data are kept
(`Application.ConfigDirectory` is `~/.config/<id>`, `Application.DataDirectory`
is `~/.local/share/<id>`), and its window, its menu entry and its package are
named after it. Without one, `bintana` exits `2` and says what to add; `bintana
check` says it first.

**A library is not an application.** It declares neither `startup` nor `main`,
has no window, settings or package of its own, and needs no `id`; `bintana
check` warns when one declares it. Its tests still run: `bintana test <library>`
uses the test host's identity, `io.github.getbintana.Test`, with that id and
its directories, while `Application.Directory` stays the library's. A library
with a display half runs them in the graphical host; one without, in the
console.

**On Windows the same `id` is the process's AppUserModelID**, set with
`SetCurrentProcessExplicitAppUserModelID`: it is what groups the running window
with its Start Menu shortcut and makes its toasts belong to it, so an
application installed for the user does not show up as the runtime's own icon.
`singleInstance` works there too: a local mutex and a named pipe hand the second
run's arguments and directory to the first, instead of the session bus a Linux
desktop has.

```sh
bintana myapp              # run it
bintana myapp --strict     # refuse a property the class or a Record's shape lacks, at the line
```

A project with `main` is a console program: it may use `File`, `Exec`,
`Locale`, `Record`, `Database` and the rest, and it cannot make a control --
that is the display's, and there is none. `Application.Quit(code)` is how it
ends with a status.

The window's class, a form and its `.js`, and any class either names, must be
in the same project or in a library it declares; a missing entry in `sources`
is a class that silently never loads. The full grammar of `project.btp` is in
`docs/formats.md` in
[bintana-docs](https://github.com/getbintana/bintana-docs).
