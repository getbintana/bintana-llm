# 09. Putting it in a menu, and in a package

Three files make an application something a desktop can start: an **id**, the
**icon** it draws, and a **menu entry**. The `package` library writes them:

```json
{ "uses": ["package"] }
```

```js
const meta = Metainfo.create(this, {
    Summary: "Counts things",
    Description: "A small application that counts things, one click at a time.",
});

Package.Write(this, {
    Out: "dist",
    Metainfo: meta,
    Icon: "icons/myapp.svg",
});
```

`Package.Write` lays down the AppStream metainfo, the `.desktop` entry, a
Flatpak manifest and the tarball in `dist/`. `Metainfo.problems(file)` answers
what AppStream would refuse, before a tool does:

- the **id** has to be a reverse-DNS application id, and it is the window's
  class -- `gtk_application_new` for Wayland and the program name for X11, so a
  window classed by something else is one no dock recognises;
- the **icon** is `icons/<id>.svg` or `.png`, and it has to exist: AppStream
  will not compose an application with none;
- the **summary** is one line, the **description** is prose from which a
  paragraph is built; an empty `<p/>` and a multi-line summary are refused.

The long form -- the Flatpak manifest, finish-args, a base application, and
what each of the four artefacts is -- is `docs/llm/package.md` in
[bintana-docs](https://github.com/getbintana/bintana-docs), and the packaging
step of this repository's own runtime is in
[`docs/installing.md`](https://github.com/getbintana/bintana/blob/main/docs/installing.md).

Two things a packaged application changes, and both are the desktop's:

- **The file dialog is the portal.** A sandboxed application has no chooser of
  its own; it asks `org.freedesktop.portal.Desktop`. Its `finish-args` declare
  what it may reach, and `--filesystem=home` is wanted even with a working
  portal because the portal hands over one file at a time at a path that dies
  with the session.
- **The application's own directories are named by its id.** Settings go in
  `Application.ConfigDirectory`, `~/.config/<id>` -- `Settings.Get`/`Set` write
  there; what the application makes and keeps -- a database, a saved document,
  a download -- goes in `Application.DataDirectory`, `~/.local/share/<id>`; and
  what can be thrown away and made again -- thumbnails, a cached download --
  in `Application.CacheDirectory`, `~/.cache/<id>`. All three are created at
  startup; on Windows the first two are `%LOCALAPPDATA%\<id>` and the cache is
  `Cache` inside it, and in a Flatpak all are the sandbox's own. A new id starts
  with none of what the old one kept: nothing moves the folders. Nothing in the application's own
  directory is written at runtime.
- **Everything in the project folder travels**, hidden entries aside -- a
  database included. The packagers name each one they carry (`carries:` from
  `tools/pack`, a line in the IDE's installer message), since one may ship on
  purpose and one a Run left there looks the same. How to ship one is in
  [06-data.md](06-data.md).

## Windows: a Start Menu entry, and a setup

The same three things have a Windows shape, and the runtime and `package` have
the Windows halves:

- **The menu entry is a `.lnk` in the user's Start Menu.** `Desktop.Shortcut`
  writes it — `Available` is false on Linux, where `Desktop.Entries` is the
  road: `Write(id, { Name, Project, Target, Arguments, Icon, AppId })` puts
  `%APPDATA%\Microsoft\Windows\Start Menu\Programs\Bintana\<id>.lnk` and records
  the target, arguments, icon and `System.AppUserModel.ID`. The id is the one
  from `project.btp`; it is what ties the shortcut, the process and its toasts
  together. `Installed()`, `Read(id)` and `Remove(id)` are the other half.
- **The installer is per-user.** `Nsis.Script(project, out)` writes the script
  from the metainfo, `Nsis.Stage` copies the payload, `Nsis.Build(script, exe)`
  compiles it with `makensis`, and `Nsis.Ico(png)` turns the project's PNG into
  the `.ico` Windows wants. The result needs no administrator and installs into
  the user's own directory. It is named after the application,
  `<Name>-<version>-setup.exe` (`Setup` in what `Nsis.Script` answers), so a new
  project's -- which starts at `version` 0.1.0 -- is `MyApp-0.1.0-setup.exe`.
- **`Application.Id` is the AppUserModelID** on Windows — see
  [01-project.md](01-project.md) — so the taskbar groups the running window with
  the shortcut rather than showing the runtime's own icon.

The long form is `docs/llm/package.md` in
[bintana-docs](https://github.com/getbintana/bintana-docs), beside the
freedesktop half above.

## A task that needs administrator rights

Some installations write outside the user's own directory: `/usr/share`, a
system package, `HKLM`. The application's window never elevates. What elevates
is a **helper project** — a `main` project with no window — that the OS starts
with its own consent dialog.

Declare it in `project.btp`:

```json
{ "privileged": ["tools/install"] }
```

```js
// the window
Privilege.Run("tools/install", ["--all-users"], {},
    (line) => this.Log(line),
    (code) => { if (code === 0) Message.Info("Installed."); });
```

```js
// tools/install/Main.js
export function Main() {
    if (!Privilege.Elevated)
        throw new Error("this helper must be elevated");

    const who = Privilege.Invoker;   // the person at the desktop, not root
    // ... write /usr/share/... or HKLM ...
    Console.WriteLine(JSON.stringify({ Ok: true, User: who.Name }));
}
```

`Privilege.Run` answers the same job handle `Exec` does (`Stop`, `Kill`,
`onLine`, `onExit`); `Privilege.Wait` is the blocking spelling for a console
project. On Linux the launcher is `pkexec` and polkit's agent asks; on Windows
it is UAC, and the helper's output arrives when it exits because the unelevated
launcher forwards it. `Privilege.CanElevate` is false in a Flatpak and in a
`Task`; a worker cannot show the dialog. The helper is a `main` project: a
`startup` one is refused before anything runs, since a window would be root.
On Linux it runs in the console runtime `bintana`, so nothing running as root
loads GTK, and `Privilege` is a global there too: a `main` may ask for a helper
the same way a window does.

**The password never reaches the runtime**, and `Privilege.Invoker` is the fact
the helper needs: on Linux `HOME` is `/root`, so it is the person's own home
that says where their files are. The helper is **its own project** under
`tools/`: the application's `sources` does not load it, and it is checked on
its own (`bintana check tools/install`).
