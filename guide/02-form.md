# 02. The `.form` file

A window is a JSON file. The class that answers it is the `class` key; the
controls are `children`, each with a `type`, a `name` and its `properties`.
**Give every control a name, a `Separator` too**: a nameless one is built but
nothing reaches it, and `bintana check` warns.

```json
{
  "format": "bintana-form/1",
  "class": "MainForm",
  "properties": { "Text": "Hello", "Width": 420, "Height": 220 },
  "children": [
    { "type": "Label",  "name": "Label1", "properties": {
        "Text": "Your name:", "X": 20, "Y": 20, "Width": 100, "Height": 24 } },
    { "type": "TextBox", "name": "TextBox1", "properties": {
        "X": 20, "Y": 48, "Width": 380, "Height": 34, "HAlign": "Fill" } },
    { "type": "Button", "name": "Button1", "properties": {
        "Text": "Greet", "X": 20, "Y": 96, "Width": 120, "Height": 36 } }
  ]
}
```

**The layout is declared, not built.** Position, size, caption, alignment and
style belong here. Build from code only what is not known until it runs -- the
rows of a table, the entries of a list -- and then usually by assigning
`Items`, not by making controls.

Two rules the loader keeps, and they are the whole of the format's character:

- **Every property is an ordinary assignment.** The loader calls the same
  setter a program would, so a value the runtime refuses throws while the form
  is loading, naming the control and the property.
- **What was declared is what is saved.** The serialiser writes a property
  only when it differs from a fresh control's, and prose that was translated
  keeps its declared spelling: a form opened in Spanish and saved comes back
  with the msgids.

Every control has `Name`, `X`, `Y`, `Width`, `Height`, `MinWidth`, `MinHeight`,
`Visible`, `Enabled`, `Margins`, `Padding`, `Font`, `Foreground`,
`Background`, `Style`, `Tooltip`, `Anchored`, `HAlign`, `VAlign`, `Expand`,
`Focusable`, `TabIndex`, `Cursor`, `DragData`, `AcceptDrop`, `Menu` and
`Shortcut`. What each one means is a row in `docs/llm/controls.md` in
[bintana-docs](https://github.com/getbintana/bintana-docs), and `Widget`
inherits them all.

A control named `TextBox1` is `TextBox1` in the class beside the file, and
`TextBox1_Change` is its change handler -- see [03-events.md](03-events.md).
What that scope is, and what is not in it, is in
[05-language.md](05-language.md#the-forms-controls-are-names).
Naming a control `Actions`, `Menus`, `Controls`, `DefaultButton` or
`CancelButton` is refused, with a sentence: those are the form's own. So is a
name the project or the runtime declares at top level.

### Parts: what has no rectangle

A `Timer` is not a control and has no `X`/`Y`; it goes in `components`, beside
the form's own keys. So do the two that talk to the outside world, a
`Connection` and an `HttpClient`:

```json
"components": [
  { "type": "Timer", "name": "Clock",
    "properties": { "Delay": 1000, "Enabled": true } },
  { "type": "Connection", "name": "Db",
    "properties": { "Path": "data/pulse.db" } },
  { "type": "Model", "name": "Checks",
    "properties": { "Connection": "Db", "Record": "Check",
                    "TableName": "checks" } },
  { "type": "HttpClient", "name": "Api",
    "properties": { "BaseUrl": "https://example.com", "Timeout": 5000 } }
]
```

```js
Clock_Tick() { LblTime.Text = Time.Now; }
Checks.Insert(new Check({ At: Time.Now, Site: "api", Url: "/health" }));
Api.Get("/status", {}, (res) => Lbl.Text = res.Body.ToText());
```

The form reaches each as `Clock`, `Db`, `Checks` and `Api` in its methods
(`this.Clock` anywhere else) -- a part is not a control, but it is in the
bare-name scope too -- and a Timer's event is the same `<Name>_<Event>` a
control uses.
`Enabled: true` starts a Timer when the form loads, a form that closes stops
its timers, closes its connection and drops its client. **One `Connection` is
one database; a `Model` is one record over one table**, so a form with two
tables has two models and still one connection. `Record` names the `.record`
and `TableName` the table; `Model.Table` creates the table from the shape on
first use. A `Connection` is a sqlite file (`Path`, relative to the project or
absolute for one outside it; a database the application writes belongs in
`Application.DataDirectory`, so set
`this.Db.Path = Path.Join(Application.DataDirectory, "pulse.db")` in `Form_Open`,
before the first use) unless it says
`"Driver": "Odbc"`, and then it is a server (`ConnectionString`, `User`) -- whose
**password is set in `Form_Open`** (`this.Db.Password = Environment.Get("…")`),
never in the `.form`. A part is a `FormPart` and declares `static Properties` and
`static Events`; `Timer`, `Connection`, `Model`, `HttpClient`, `Socket`,
`ServerSocket`, `UdpSocket`, `WebSocket` and `SmtpClient` are the built-ins.
The designer puts them in a component tray, not on the canvas.

**The record binding is a separate ladder**: `examples/bound` is the smallest
(a `.record`, a control per field with `DataField`, and `Record` + `Source` in
the form), `examples/clients` is the same over a table with the loop written
by hand, and `examples/uptime` is the `Connection`/`Model` version. Read the
one that looks like the screen you are writing.

The `format` key is checked, and an unknown control `type` is refused by name;
a type of the project or of a library it declares is found the same way.
