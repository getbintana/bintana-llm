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
- **The settings directory is per project**, `Application.ConfigDirectory`:
  `~/.config/bintana/<name>`. `Settings.Get`/`Set` write there; nothing in the
  application's own directory is written at runtime.
