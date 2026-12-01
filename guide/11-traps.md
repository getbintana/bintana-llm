# 11. What bites, and why

Each of these cost somebody an afternoon. None of them throws unless it says so.

**A `Width`/`Height` is a minimum.** A control whose natural size is larger
draws larger than the `.form` says. On an axis whose alignment is `Fill` the
size follows the container and `MinWidth`/`MinHeight` is the floor. A label with
`Ellipsize` or `Wrap` and no declared width has nothing to wrap into and comes
out as `...`.

**`MinWidth`/`MinHeight` mean nothing in a box.** There the floor is
`Width`/`Height`; `Expand` is what takes the extra room. A panel that claims
none has none to give, so everything inside asking to expand counts for nothing.

**A `.form` is applied alphabetically, and a property that configures what
another creates applies first.** `Sortable` before `Columns` builds no sorter.
Apply such a property where the thing is made, or set it from code after.

**A property setter must not raise an event, and the runtime's do not.** So
`DatePicker.Value = d` is silent, `Report.Page = n` is silent, and a `.form`
declaring one raises nothing: read the value back. **Nor does a `.form` raise
handlers while it loads**: GTK answers `ComboBox.Index` or `TextBox.Text` with a
signal, and the runtime keeps `Cmb_Select`/`Txt_Change` quiet until the form is
built -- so no guard against the load is needed, and the starting values are
read in `Form_Open`.

**JSON has no `NaN`, and `JSON.stringify` writes `null` for it without a
word** — and for `Infinity`, and for an `undefined` inside a list. A `0 / 0` in a
setting comes back from the file as a null nobody stored. `File.SaveJson`
refuses all of them, naming the path (`'window.ratio' is NaN`); a program that
wants the nulls writes `File.Save(p, JSON.stringify(v, null, 2))`.

**Windows editors write a BOM, and they save by rename.** `File.Load` drops a
UTF-8 BOM and decodes UTF-16LE/BE and UTF-32LE/BE with one, so a `project.btp`,
`.form` or `.js` saved by Notepad or by PowerShell 5.1 reads as the text it looks
like; `File.LoadBytes` still answers the bytes exactly. A save is a deletion and
a creation under the monitor, so `File.Watch` holds the deletion for a moment
and reports **one** `"Changed"` — and a path that is really gone gets its one
`"Deleted"` a moment later. A watcher that reloads on every callback would
otherwise close the file it was just told to read.

**Nothing blocks.** There is no `Promise`, no `await`, no modal call that
returns an answer. A question is a form and the answer is a callback; a
sequence is written as callbacks. `async` is refused at the word, on purpose.

**A `Message` returns at once, so what comes after it does not wait.**
`Message.Error("Cannot open {0}", path); Application.Quit(1);` quits before
the error is read. A function last is `done`, run once the message is closed:
`Message.Error("Cannot open {0}", path, () => Application.Quit(1))`.

**A `Task`'s `Stop()` reaches a blocking call only if `Run` handed it the
token.** `Exec.Wait`, `Http.*Wait`, the file verbs, `File.Hash`, `Gzip`,
`Zlib` and `ZipArchive.ExtractAll` take a `Cancellable` as their **last
argument**, and the
one to hand them is `this.Cancellable`:
`Http.GetWait(url, { Timeout: 0 }, this.Cancellable)`. Handed nothing, a call
goes on after `Stop()` asks -- so a `Run` that sees `this.Stopping` can still
read and run things while it winds down -- and ends only at `KillAfter` or the
`Timeout`. `{ Cancellable: t }` as an option is refused. Over HTTP/2 a cancel
lands when the server next sends something; `{ Http1: true }` makes it prompt.

**`Timer.After(ms, fn)` takes the delay first**, and `Timer.Every` the same —
the other way round from `setTimeout(fn, ms)`, which is the habit it meets.
`Timer.After(fn, 300)` is refused: *needs a function as its second argument*.

**A control that cannot say nothing answers something.** A `ComboBox` with
`Items` always has one selected and `Index = -1` moves nothing -- unless the
field is optional and says `AllowEmpty = true`, which is what lets it show
nothing chosen. A `DatePicker`
always holds a day, so an optional date cannot round-trip through one.

**Deleting a control leaves its handlers in the `.js`**, and the name is not
free: the next control called `Button1` is wired to `Button1_Click` without a
word. Rename or delete the method too.

**`MouseWheel(dx, dy)` carries the amounts and not the position.** A zoom about
the pointer has to remember the last `MouseMove`.

**`Locale.Text` takes a literal.** A template literal, or a constant holding
one, extracts nothing and matches no catalogue ever.

**`Object` is not there.** `Object.keys`, `Object.assign` and the rest were
taken away: `Dictionary.Keys`, `Dictionary.Values`, `Dictionary.Entries`. A
`sort()` with no comparator is UTF-16 code units -- text, so `[10, 9, 1].sort()`
is `1, 10, 9` -- and `localeCompare` is a `TypeError` naming `Locale.Compare`,
which is the one to use for text a person reads. **`toLocaleString()` is
refused too**, naming what to use: with no `Intl` it wrote the engine's format
(`1234567.891`, and the US date), so use `Locale.Number`, `Locale.Currency` and
`Locale.Date`; and its `timeZone` option went with it -- the time in another
place is `Zone.Time(id, when)`.

**`==` is `===` here, and `!=` is `!==`.** Nothing is converted before the
comparison, so `x == null` is false for `undefined` -- ask for both -- and
`new Decimal("1") == 1` is false: `Equals` compares decimals. **`__proto__` and
`using` do not compile**; close a resource with `Close()`. A library cannot
change every `for...in` in the program either: `Object.prototype` is closed to
new names before any code runs, so a polyfill throws where it is written.
**`isNaN` and `isFinite` are `Number.isNaN` and `Number.isFinite`**, which do
not turn `"x"` or `" "` into a number before answering.

**`KeyPress` never hears an editor's Tab, Enter or letters.** It bubbles, and the
editor has taken them by then. A key an editor would take is `KeyPreview(key, ctrl,
shift, alt)` -- the same key before the editor acts, `true` takes it -- and a Tab
that becomes a snippet is `InsertSnippet(template)` called from there.

**An icon-only button, a field beside a caption and a picture have no name for a screen reader.** GTK names a button by its words and nothing else. Give an icon-only button a `Tooltip` of 60 characters or fewer (it is named by it) or an `AccessibleName`; give every text field its caption with `Label.For = "TxtName"`; give a picture an `AccessibleName`. `AccessibleInfo()` reads back what GTK holds, so a test can assert it. A logo or a divider that is only decoration is `AccessibleHidden = true`: a screen reader skips it. The IDE's project check says which controls of a `.form` cannot be named, at the severity `project.btp`'s `"accessibility"` chooses (`"warning"`, `"info"` or `"off"`; one word for all of it).

**`Form_Close` returning `true` keeps the window open**, and anything else lets
it go. `Close()` asks the same question, so Cancel, Escape and the frame's
button are one road -- do not call `Close()` from inside the handler that is
answering the question.

**A name has to be ASCII.** `A-Z`, `a-z`, `_`, `$`, then digits; a control, a
`type`, a `startup` or a class a record names is looked up by that spelling. A
control may not be called `Actions`, `Menus`, `Controls`, `DefaultButton` or
`CancelButton`, which are the form's own.

**A caption longer than the box drawn for it opens the window wider.** A form's
contents make it grow; `Resizable: false` takes the grip away and not the
growth. A translated label that comes out longer is the ordinary case.

**A database's error message is in the desktop's language.** A driver behind
`Database.Odbc` answers in Spanish on a Spanish desktop, so a program that tests
`e.message.includes("password")` works on the developer's machine and nowhere
else. Branch on `e.Code`, the SQLSTATE (`08001` cannot connect, `42P01` no such
table, `23505` a duplicate key), and show the message to the person.

**A password is never a property.** Not in a `.form`, not in a `.conn`, not in
the source: a `Connection` takes it in `Form_Open` and a `.conn` names the
environment variable that holds it (`password_env`). A connection string with a
`PWD=` in it is a password in version control.

The full trap list, including the ones about changing the runtime itself, is
[`AGENTS.md`](https://github.com/getbintana/bintana/blob/main/AGENTS.md).
