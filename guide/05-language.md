# The language

Bintana's syntax is JavaScript, curated; its model is Visual Basic's. This
chapter is the syntax. Classes, template literals, destructuring, spread,
generators, `for...of`, arrow functions, optional chaining, getters and setters,
`Map`, `Set`, `Date`, `Math`, `JSON` and every ordinary object and array are
all there and mean what they mean everywhere.

What follows is the whole of the difference. Read it once; the rest of your
JavaScript knowledge transfers unchanged.

## Every file sees every other

Every class and function declared at the top level of any `.js` in the project
is visible from every other one. No `import` needed, no `require`, no bundler.

```js
/* Util.js */
function money(n) { return Locale.Currency(n, 2); }

/* MainForm.js — no import of any kind */
class MainForm extends Form {
    Form_Open() { Lbl.Text = money(19.9); }
}
```

### A file can keep its own names: `export`

A file that says `export` keeps everything it does not export to itself, and
what it exports still reaches every other file **with no `import`**:

```js
/* Prices.js */
const IVA = 0.21;                       // this file's own
export function withIva(n) {            // every file's
    return n * (1 + IVA);
}

/* Invoice.js — no import */
withIva(100);                           // 121
typeof IVA;                             // "undefined"
```

Use it for helpers and constants that are nobody else's business: a file
without `export` puts every top-level name in the one scope the whole program
shares, so a `slug` or a `GAP` of yours can collide with one of a library's.
A file that never says `export` works exactly as before.

Two things to know when a file becomes a module:

- **Whatever another file uses has to be exported**, and that includes the
  names the runtime looks up for you: the class `startup` names, a form's class,
  the function `main` names, a `Task` class. `export class MainForm extends
  Form`, `export function Main()`.
- `export {}` makes a module that exports nothing: every name stays in its file.

What the loader refuses, so a collision is never silent:

- Two files exporting one name both load, and the name then answers neither:
  a file that uses it with no `import` stops the program at load, naming the
  file and the line -- `Use.js:12: 'Parser' is exported by Csv.js and Ini.js`.
- A name a module keeps to itself, used by another file, stops the program
  at load, listing every such use -- `Main.js:6: 'C' is declared in
  Sched.js, which keeps it to itself: export it there`. So a forgotten
  `export` is found by running the program once, not on the day the line runs.
  (`typeof C` is not a use: it asks whether the name exists.)
- Exporting a name the runtime already has (`Timer`, `File` …), or one a
  script declares at its top level, stops the program at load, naming the
  files -- in either order.
- An export is assigned only by its own file: `export let n` is live
  everywhere and read-only outside it.
- `export default` reaches nobody by name; it is there for an `import`.

`export` is standard JavaScript; reaching other files without an `import` is
this runtime's rule.

### Choosing with `import`

When two files export one name, the file that needs one of them says which,
with a standard `import` -- and only that file is affected:

```js
/* Importer.js */
import { Parser } from "./Csv.js";               // here, Parser is Csv's
import { Parser as IniParser } from "./Ini.js";  // and this one, renamed
```

- A path starting with `./` or `../` is a file of the project. A bare name is a
  library the project names in `uses`, and brings what its files export:
  `import { Markdown } from "markdown"`.
  Inside a library, one file imports another by its path, never by the
  library's own name -- and two libraries cannot import each other.
- An imported file does not have to be in `sources`, is evaluated before the
  file that imports it, and only once.
- A file with no `export` cannot be imported -- its names reach every file
  already.
- A `Task` runs in a worker that loads the task's own file and **what it
  imports**, so a task keeps its helpers in another file and imports them. Its
  message carries objects, arrays, strings, numbers, booleans, null, `Decimal`,
  `Bytes` and `Date`; a function, a class instance or a cycle is refused.

`import()` and a top-level `await` are refused (there is no `Promise` here).

Order matters in exactly one case: when a class extends another class of the
same project, the parent must be evaluated first. `sources` in `project.btp`
fixes the order. See [forms.md](https://github.com/getbintana/bintana-docs/blob/main/docs/llm/forms.md#projectbtp).

A folder of classes can share a namespace, which is what lets two folders each
have a `Stepper`:

```js
/* widgets/Stepper.js */
Namespace("Widgets");
Widgets.Stepper = class Stepper extends Component { … };
```

A namespace is an ordinary object. `Namespace("A.B")` creates both levels.

## The form's controls are names

In the class a `.form` names, the controls declared in it are in scope in every
instance method, at any depth:

```js
class MainForm extends Form {
    Form_Open() {
        TxtName.SetFocus();
        Ok.Enabled = TxtName.Text.trim() !== "";
    }

    Ok_Click() { this.greet(TxtName.Text); }

    greet(who) { Hello.Text = `Hello, ${who}`; }
}
```

- A control in `children` and a part in `components` are names. `TxtName` and
  `this.TxtName` are the same control, and so are `Clock` and `this.Clock`;
  `this.` reaches it too, and is the way around a local of that name. It is
  also how the form itself, its fields and methods, a menu item and a control
  made in code are reached -- those are not in the bare scope.
- **A control's name is read-only.** `TxtName = …`, `TxtName++`,
  `delete TxtName` and `for (TxtName of …)` are refused when the file is
  compiled -- the name is the form's, not the method's. Its properties are
  ordinary: `TxtName.Text = …`, `delete TxtName.Tag`.
- **It is a scope, not a rewrite.** A parameter, a local or a nested function
  of the same name wins, as in any JavaScript; write `this.TxtName` to reach
  the control when one does.
- Not in scope: the constructor, `static` methods and class field
  initializers, where there is no instance or no form yet; a **menu item**
  (`this.MnuSave`); and a control the code makes.
- A control may not take a name the program already has -- a class, a
  function, an `import`, an export or a top-level variable of the project, or
  a runtime global. A form that declares one refuses to load and the project
  check reports it; rename the control.

## What is not installed

Not present at all, and referencing one is a `ReferenceError`:

`Promise`, `Proxy`, `Reflect`, `ArrayBuffer` and the typed arrays, `WeakRef`,
`atob`/`btoa`, `performance`, `window`, `document`, `fetch`, `require`,
`console`, `process`.

**`async` and `await` are refused where they are written**, with a `SyntaxError`
naming the line and the column — a declaration, an expression, an arrow, a class
or object method and an async generator alike. They used to parse and do
nothing, which was worse than either answer: the engine registers its async
classes only alongside `Promise`, so the object the parser built for one could
never be collected and a program that merely *declared* an async function
aborted on the way out, after its own work was done and it had asked to quit
with 0. `Source.Check` reports the refusal like any other syntax
error, so an editor underlines it as it is typed. **`import()` is refused the
same way**, because what it answers is a promise: it compiled, and a program
that called it aborted on its way out for the same reason.

**An error for a name that was taken away says what to write instead**, and the
sentence is in the `ReferenceError`'s `message` — so a `catch` that shows it to
the person gets the hint, not only the terminal:

```js
try { setTimeout(tick, 0); }
catch (e) { Status.Text = e.message; }
// setTimeout is not defined: use Timer.After(delay, tick) — the delay comes first
```

**Bytes can be sealed with a key**, which is the one thing `Hash` cannot do:
`Cipher.Encrypt(data, key)` is AES-256-GCM and `Cipher.Decrypt` is the way back.
The key is text or `Bytes` and is hashed to the 32 bytes the cipher takes; a
wrong key or a changed byte throws, never a plausible-looking plaintext. It
needs GnuTLS and says so when the build has none.

Two of those have a word here instead: bytes are
[`Bytes`](https://github.com/getbintana/bintana-docs/blob/main/docs/llm/library.md#bytes) — one class, immutable, with `Slice`, `Concat` and
`Equals` — and base64 is `Bytes.FromBase64` / `ToBase64`, which is `atob`/`btoa`
without the string that is secretly bytes.

Removed once the runtime has booted, so they are gone before your code runs:

`eval`, `Function` (and `Function.prototype.constructor`, and the generator
function constructor), `globalThis`, `Symbol`, `RegExp` (and
`RegExp.prototype.constructor`), `setTimeout`, `setInterval`, `clearTimeout`,
`clearInterval`, `queueMicrotask`, `escape`, `unescape`, `monotonic`,
`Array.fromAsync`, `DisposableStack`, `AsyncDisposableStack`,
`SuppressedError`, the global number readers `isNaN`, `isFinite`,
`parseInt` and `parseFloat`, and `encodeURIComponent`, `decodeURIComponent`,
`encodeURI` and `decodeURI`.

**Use `Number.isNaN`, `Number.isFinite`, `Number.parseInt` and
`Number.parseFloat`.** The global `isNaN("x")` and `isFinite(" ")` answered
`true` — they converted the text first — while the `Number` versions answer
about the value they are given. `Number.parseInt` is the same function the
global was (`Number.parseInt("12px")` is still `12`), so that pair lost a
spelling, not a behaviour.

**Percent-encoding is `Uri.Encode(text)` and `Uri.Decode(text)`**, for one part
of an address: `Desktop.OpenUri("mailto:ana@example.com?subject=" +
Uri.Encode(subject))`. `Http` encodes its own `{ Query }`, so a request never
needs it.

`Array.fromAsync` is an async function, and there are no promises here: the
engine built it the first time it was read, never collected it, and a program
that only asked `typeof Array.fromAsync` aborted when it exited.

`queueMicrotask` goes with the timer pair and for the same sentence — it is
scheduling with no name of ours, no switch and no handle. It worked; that is
why it went, rather than a reason to keep it. `Timer.After(0, fn)` is the word
for *do this on the next turn*. `escape`/`unescape` are an Annex B URL encoding
no standard recommends: `Text.EscapeMarkup` is markup, and `Http` builds its
own query strings.

**A regular expression literal is a pattern for `Regex`, and nothing else.**
`/\d+/` is still syntax, and `new Regex(/\d+/)` takes it with no backslash
doubled; its `i`, `m`, `s` and `u` become the options. But the literal runs
nothing on its own: `/x/.test(s)`, `.exec`, and `s.replace(/x/g, y)`, `split`,
`match`, `matchAll` and `search` with one throw, saying the `Regex` call to
write, and `bintana check` marks them first. One contract instead of two:
`IsMatch`, `Match` (groups as `m.Group(1)`), `Matches`, `Split`, and `Replace`,
which replaces **every** match unless given a count -- a `replace` without `/g`
did one, so that is `Replace(s, y, 1)`. `new RegExp(p, flags)`, the engine
reached from a string, went earlier; a pattern built at run time is
`new Regex(text)`, and
[`Regex`](https://github.com/getbintana/bintana-docs/blob/main/docs/llm/library.md#regex) is also where the two flags only the constructor could give you are:
`{ Unicode: true }` is `u`, and `{ IgnorePatternWhitespace: true }` is free
spacing, which `RegExp` never had at all.

**Installed and worth knowing about**, though nothing here needs them: `BigInt`,
`WeakMap`, `WeakSet` and `Iterator`. `WeakMap` is the one to
know: it is how `forms.js` keeps a note *about* a widget without putting a
property *on* it, which is the pattern to copy when you need per-object state
that no serialiser, `for...in` or `Dictionary.Keys` should ever see.
`Error.captureStackTrace`, `Error.stackTraceLimit` (10) and
`Error.prepareStackTrace` are there too, and changing the last two no longer
affects `Source.Check`, which takes its own reading.

**`Object` is empty.** Every static is gone: `keys`, `values`, `entries`,
`assign`, `create`, `freeze`, `defineProperty`, `getPrototypeOf`, `hasOwn`,
`fromEntries`, `is`, `groupBy` — all of them. So is `__proto__` and the four
`__defineGetter__`-family hatches. `Object.prototype` stays, with `toString`,
`valueOf` and `constructor`; `hasOwnProperty`, `isPrototypeOf` and
`propertyIsEnumerable` are gone — `Dictionary.Has(bag, key)` and
`value instanceof Class` are the words — and a plain object's
`toLocaleString` is refused with its family. **`Object.prototype` is closed to
new names before your code runs**: `Object.prototype.x = 1` throws.

**`==` and `!=` are `===` and `!==`**: they do not convert before comparing.
`0 == ""`, `1 == "1"` and `null == undefined` are all `false` — so `x == null`
does **not** catch `undefined`; write `x === null || x === undefined`.

**Refused by the compiler**, a `SyntaxError` on the word, beside `async`,
`await` and `import()`:

- **`__proto__`**, as a literal's key (`{ __proto__: p }` set the object's
  prototype) and as a member (`o.__proto__`). There is no prototype to choose:
  a class declares it with `extends`. `JSON.parse` and a computed
  `["__proto__"]` key make an ordinary key.
- **`using`**, the declaration. Nothing the runtime hands out is disposable;
  close a resource with its `Close()`, in a `finally` when it must close on a
  throw. `using` as a variable name is still a name.
- **`var`**: write `let`, or `const` for a name that does not change. `var`
  is scoped to the function rather than the block, is usable before its line,
  and can be declared twice -- the classic `for (var i …)` whose callbacks all
  see the last `i`. A property called `var` is still a name.

`String.prototype.localeCompare` **is refused**, and the refusal says why and
what to use. It was installed and was a trap: with no `Intl` it compares code
units, puts `Álvarez` after `Zapata`, and answers exactly what sorting with no
comparator at all answers — so it read like the fix and changed nothing. Use
[`Locale.Compare`](https://github.com/getbintana/bintana-docs/blob/main/docs/llm/library.md#locale). A `Task` worker has `Locale` too, with its own catalogue
pinned to the language at `Start`, so the answer is the same on both sides.

This is curation, not a sandbox: the application still holds every capability
the runtime gave it. It is a smaller language to learn, and a smaller one to
get wrong.

## Instead of, write

| instead of | write |
|---|---|
| `JSON.parse(File.Load(p))` | `File.LoadJson(p)` |
| `File.Save(p, JSON.stringify(v, null, 2))` | `File.SaveJson(p, v)` |
| `setTimeout(fn, ms)` | `Timer.After(ms, fn)` |
| `setInterval(fn, ms)` | `Timer.Every(ms, fn)` |
| `Object.keys(o)` | `Dictionary.Keys(o)` |
| `Object.keys(o).length` | `Dictionary.Count(o)` |
| `Object.entries(o)` | `Dictionary.Entries(o)` |
| `Object.values(o)` | `Dictionary.Values(o)` |
| `Object.assign(a, b)` | `{ ...a, ...b }` |
| `console.log` | `Console.WriteLine` for the program's output, `Logger.Info` for what it did |
| `print(x)` | `Console.WriteLine(x)` -- the bare `print` is gone |
| `console.error` | `Console.Error` for a line a person reads, `Logger.Error` for a diagnosis |
| `new RegExp(p, "gi")` | `new Regex(p, { IgnoreCase: true })` |
| `new RegExp(p, "u")` | `new Regex(p, { Unicode: true })` |
| `s.replace(/x/g, y)` | `new Regex(/x/).Replace(s, y)` |
| `s.replace(/x/, y)` | `new Regex(/x/).Replace(s, y, 1)` |
| `/x/.test(s)` | `new Regex(/x/).IsMatch(s)` |
| `m = /(\d+)/.exec(s); m[1]` | `m = new Regex(/(\d+)/).Match(s); m.Group(1)` |
| `[...s.matchAll(re)]` | `re.Matches(s)` |
| `new Function(src)` | `Source.Check(src)` |
| `Date.now()` deltas | `new Stopwatch()` |
| a date with no time | `Day` and `"YYYY-MM-DD"` — see [library.md](https://github.com/getbintana/bintana-docs/blob/main/docs/llm/library.md#day) |
| a time with no date | `Time` and `"HH:MM"` — see [library.md](https://github.com/getbintana/bintana-docs/blob/main/docs/llm/library.md#time) |
| `d.toLocaleString("…", { timeZone })`, the time in another city | `Zone.Day(id, d)`, `Zone.Time(id, d)`, `Zone.At(id, d)` — see [library.md](https://github.com/getbintana/bintana-docs/blob/main/docs/llm/library.md#zone); `toLocaleString` is refused, and its option went with it |
| `new Uint8Array(...)` | `Bytes`, and `File.LoadBytes` — see [library.md](https://github.com/getbintana/bintana-docs/blob/main/docs/llm/library.md#bytes) |
| `atob` / `btoa` | `Bytes.FromBase64(t)` / `bytes.ToBase64()` |
| `a.localeCompare(b)` | `Locale.Compare(a, b)` — the first is refused |
| `names.sort()`, or `a < b`, over text a person reads | `names.sort(Locale.Compare)` |
| `numbers.sort()` | `numbers.sort((a, b) => a - b)` — the bare one compares text, `10` before `9` |
| `n.toLocaleString()`, `d.toLocaleDateString()` | `Locale.Number(n)`, `Locale.Currency(n)`, `Locale.Date(d)` — the first are refused: with no `Intl` they wrote the engine's format whatever the desktop |
| money in a `Number` | `new Decimal("19.99")` — see [library.md](https://github.com/getbintana/bintana-docs/blob/main/docs/llm/library.md#decimal) |
| a bag of unchecked keys | a `Record` — see [library.md](https://github.com/getbintana/bintana-docs/blob/main/docs/llm/library.md#record-and-field) |
| `element.style.color = …` | `Style`, and `app.css` — see [forms.md](https://github.com/getbintana/bintana-docs/blob/main/docs/llm/forms.md#styles) |

**And the names that were taken are a table the runtime holds, not a list on this
page.** `Runtime.Replacements()` answers with the same sentences, built out of
the very rows the runtime deletes the names with — so a name and its replacement
cannot drift apart — and the IDE asks it of every call whose name it cannot find,
so a beginner meets `Timer` **at the token** rather than a `ReferenceError` at the
next run. This table is for the guidance that has no name to be taken (`a date
with no time`, `a bag of unchecked keys`) and for the calls worth seeing written
out; where the two overlap, **the runtime's is the one that is checked**, and a
row here that stops matching it is this page being wrong. `""` in that table is
not a gap: it means this language has no word for that thing, which is more use
than being pointed at a neighbour that does another job.

The runtime's own release is `Runtime.Version` (it was the bare
global `BTA_VERSION`), which is **not** `Application.Version` -- that one is
what the project calls itself. There is no `print`: it was this runtime's first line writer, and a call to it
stops with `ReferenceError: print is not defined: use Console.WriteLine(...)`.

**The terminal is `Console`.** `Console.WriteLine(...)` writes a line to
stdout, joining its arguments with a space -- what a console tool answers with
and what a test reports with. `Console.ReadLine()` and
`Console.ReadAll()` read stdin (a filter, a question), `Console.Error(...)` is a
line on stderr with no level in front of it (a command's usage, *no such
file*), `Console.Write(...)` is stdout without a newline, and
`Console.Status(...)` is a progress line on stderr, rewritten in place and drawn
only when somebody is looking. `Console.OutputIsTerminal` says whether the output is a
person or a pipe. Inside a `Task`, `Console` has its writing half (`WriteLine`,
`Write`, `Error`); reading and the status line are the main thread's. So: the
program talking to the terminal is `Console`, and the diagnosis -- at a level,
to a journal or a file -- is `Logger`.

**`Logger` has a destination.** `Logger.Target` is `"Terminal"` by default,
a **file path** for a log of the application's own, or the platform's log:
`"Journal"` on Linux and `"EventLog"` on Windows, where it appears in
`eventvwr.exe` under *Windows Logs → Application* with `Debug`/`Info` as
Information, `Warning` as Warning and `Error` as Error. Writing to the Event Log
needs no administrator; `bintana --register-event-source`, once from an elevated
prompt, gives the viewer a message table so it describes the event instead of
showing only its data. A handler assigned on `Logger` takes over from all of
them, and `null` gives the target back.

## Reading a bag of properties

`for...in` recites, `Dictionary` counts:

```js
for (const key in settings) applyOne(key, settings[key]);
Dictionary.Keys(bag).sort()     /* keys are identifiers, so a bare sort is right */
Dictionary.Count(bag)
```

**A bare `sort()` is right there and wrong for names.** With no comparator it
compares code units, which is the same wrong order `localeCompare` used to
give — `["Zapata", "Álvarez", "acosta"].sort()` answers *Zapata, acosta,
Álvarez*. It is fine for what a bag's keys are, and for paths, extensions and
class names; the moment the list is text a person reads, it wants
`sort(Locale.Compare)`. `localeCompare` refuses and says so, and a plain `<` and
a bare `sort()` are the two that stay silent.

**A bare `sort()` over numbers is the same trap, and the commonest one.** The
comparator it has is *text*: `[10, 9, 1, 100].sort()` answers `1, 10, 100, 9`. Numbers
want `sort((a, b) => a - b)`. And `Locale.Compare` is a collator, not a *natural*
order: `["a10", "a9", "a1"]` comes out `a1, a10, a9`, so a list of names with
numbers in them needs a comparator of your own.

**`toLocaleString()` is refused, like `localeCompare`, and the refusal names what
to use.** There is no `Intl`, so it wrote the engine's format whatever the
desktop: `(1234567.891).toLocaleString()` was `1234567.891` where
[`Locale.Number`](https://github.com/getbintana/bintana-docs/blob/main/docs/llm/library.md#locale)
writes `1.234.567,891` on a Spanish desktop, and `new Date(0).toLocaleString()` was
always the US spelling (`12/31/1969, 09:00:00 PM`) where `Locale.Date` follows the
desktop. The same goes for `toLocaleDateString` and `toLocaleTimeString`, and for
an array's or a BigInt's. Use `Locale.Number`, `Locale.Currency` and
`Locale.Date`; money is a `Decimal`. `toLocaleUpperCase` and `toLocaleLowerCase`
stay: they answer right.
**Its `timeZone` option went with it**: `toLocaleString("en-US", { timeZone:
"Asia/Tokyo" })` used to answer the local time without a word. The time in another place
is [`Zone`](https://github.com/getbintana/bintana-docs/blob/main/docs/llm/library.md#zone):
`Zone.Time("Asia/Tokyo", d)`, and `Locale.Date(Zone.Day("Asia/Tokyo", d), "Weekday")`
for the day there in the reader's language.

`for...in` forgives an absent bag: reciting `undefined` is zero turns.

**And it does not recite what an object inherits — for two reasons.** What
every object inherits is non-enumerable, which is the engine's doing:
`toString`, `valueOf` and `constructor` are reachable on any plain object
(`"toString" in {}` is `true`, so ask `Dictionary.Has`, never `in`), and
`for...in` walks past them. And nothing can be added to what it inherits:
`Object.prototype` is closed before your code runs, so
`Object.prototype.x = 1` — which used to work, after which `for...in` recited
`x` over every bag in the program — throws a `TypeError` where it is written.
Nothing chooses a plain object's prototype either: `Object.create` and
`setPrototypeOf` are gone and the compiler refuses `__proto__`.

**`Dictionary` is immune either way**, and that is the better reason to reach
for it: `Dictionary.Keys({ a: 1 })` answers `["a"]` whatever is on the
prototype, because it is `Object.keys` — own and enumerable — captured before
the name was taken away.

When the bag is going onto a control, do not write the loop at all:

```js
this.Btn.Apply({ Text: "Save", Width: 90, Enabled: false });
```

## There is no `await`, and what to write instead

This is a language of events. Every asynchronous thing in the runtime takes a
callback, and the callback runs on the main loop with the application fully
alive.

```js
/* wrong — a SyntaxError, on the word `async` */
async Btn_Click() { const path = await Dialog.OpenFile("Open"); }

/* right */
Btn_Click() {
    Dialog.OpenFile("Open", { Filters: [["Notes", "*.txt"]] },
        (path) => { Editor.Text = File.Load(path); this.path = path; });
}
```

A sequence is a chain, and the state it carries lives on the form:

```js
BtnBuild_Click() {
    BtnBuild.Enabled = false;
    Exec.Run(["make", "-j4"], { Directory: this.dir },
             (line) => Log.Append(line + "\n"),
             (code) => {
                 BtnBuild.Enabled = true;
                 if (code === 0) this.deploy();      /* then this */
                 else Message.Error("Build failed ({0})", code);
             });
}
```

Two exceptions worth knowing, both in [library.md](https://github.com/getbintana/bintana-docs/blob/main/docs/llm/library.md):

- `Exec.Wait(argv)` runs a child to the end and returns a record. **It freezes
  the window.** Use it only for a tool you know ends quickly.
- A question that needs an answer is a form you write, with a static `ask`
  method taking a callback. See [forms.md](https://github.com/getbintana/bintana-docs/blob/main/docs/llm/forms.md#a-dialog-that-asks-something).

## Uncaught errors are shown

A handler that throws does not stop the application: the error goes to stderr
*and* to a dialog with the stack. `Application.OnError = (message, stack) => …`
takes that over.

This means a throw is a legitimate way to refuse a bad value, and it is what
every setter in the runtime does. It also means you should not wrap every
handler in a `try` that swallows: a swallowed error is a button that silently
stopped working.

The one place to catch on purpose is a `Form_Open` in a **test** project: an
uncaught throw there aborts before `Application.Quit` is reached and the run
hangs instead of failing. See [validation.md](10-validation.md).

## Strict mode

`"use strict";` at the top of a `.js` is the habit in this repository, and it is
**redundant**: the runtime evaluates every source with `JS_EVAL_FLAG_STRICT`, so
your code is strict whether it says so or not. Measured with a file that carries
no pragma and assigns to an undeclared name -- it throws
`noDeclarada is not defined` rather than making a global. The habit is worth
keeping anyway, because it says out loud what the file is and it survives being
read outside this runtime.

**And it is what makes `bintana --strict` possible.** Under that switch a control
or a `Record` is non-extensible, so `Lbl.Txt = "x"` -- a property no `Label`
has -- or `row.Nmae = "x"` -- a field the shape does not declare -- throws where
it is written instead of creating an own property and doing nothing forever. In
sloppy mode that refusal would be silent, which would make the whole switch
pointless for any file without the pragma; it is not sloppy.

It is off unless asked for and is meant for development: an application that
keeps state of its own on a control will throw under it. A **form** is never
sealed, so `this.anything = …` in `Form_Open` is unaffected; a **plain object**
is a bag and takes any name; a **record** is sealed once its fields exist.
