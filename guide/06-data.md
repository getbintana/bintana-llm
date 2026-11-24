# 06. Data: records, money, tables

A **`Record`** is a shape declared once and then loaded, validated and saved.
Fields are declared as statics, and the declaration is the form the file has:

```js
class Client extends Record {
    static Fields = {
        Id:      Field.Int({ key: true }),
        Name:    Field.Text({ required: true, max: 80 }),
        Since:   Field.Date(),
        Balance: Field.Decimal({ min: 0 }),
        Tags:    Field.List(Field.Text()),
    };
}

const c = Client.Load(File.LoadJson("client.json"));  // lenient: one bad key does not cost the rest
c.Problems;                              // what the file got wrong, one sentence each
c.Validate();                            // the current state
c.Name = "Ana";
File.SaveJson("client.json", c.Serialize());
```

| field | holds |
|---|---|
| `Field.Text({ required, max, min })` | text |
| `Field.Int`, `Field.Number` | whole numbers, doubles |
| `Field.Bool` | a tick |
| `Field.Date`, `Field.Time`, `Field.DateTime` | a day, a moment, both — as text |
| `Field.Decimal({ min, max, decimals })` | exact money |
| `Field.Enum(["A", "B"])` | one of a fixed list |
| `Field.List(kind)`, `Field.Record(Class)` | a list, a nested shape |

`Problems` is the report of one `Load` — what was thrown away and replaced with
a default — and `Validate()` is the state now. A Save button checks
`rec.Problems.concat(rec.Validate())`: the first says a value was lost, the
second that one is wrong now. A
`Field.Decimal` rounds to its places, so a file's `19.999` in a two-place field
loads as `20.00` and `Problems` says so (`rounded to 20.00`); an assignment
rounds in silence.

**`Decimal` is exact.** `0.1 + 0.2` is `0.3`, `(10 / 3) * 3` is `10`, and
`JSON.stringify` writes it as text. A double cannot do that, so a price is a
`Decimal` and never a `Number`:

```js
const p = new Decimal("19.90");
p * 3 + new Decimal("0.30")   // 60.00, and `${p}` is exact too
p.Round(2)                    // when a rate has to land
p.Number()                    // when a double is what is wanted
```

**A `Table` is a record's rows in a database**, and it is a row *as a file is*: a
shape with `Naming = "snake"` maps onto columns directly. `Table` declares its
standard types and invents no format; what sqlite cannot do it says as a
limitation, and the program filters and orders.

```js
class Client extends Record {
    static Naming = "snake";
    static Fields = { Id: Field.Int({ key: true }), Name: Field.Text() };
}

const db = Database.Sqlite(File.Join(Application.DataDirectory, "clients.db"));
const clients = db.Table("clients", Client);
clients.All();                     // every row, or clients.Where("balance > ?", 0)
clients.Insert(client);
clients.Update(client);
clients.Delete(client);
db.Close();
```

`Connection` is the base class; `Database.Sqlite(path)` is the driver in C.
**A database the application keeps goes in `Application.DataDirectory`**
(`~/.local/share/<id>`, created at startup), never beside `project.btp`: the
project directory is something people hand to each other, and an installed
one is not writable.

**Never a bare relative path**: `Database.Sqlite("clients.db")` resolves
against the folder the program was started from -- the project folder under
the IDE's Run (so the file is then packaged with the program), the
installation folder from a Windows Start Menu entry (replaced by an update,
deleted by the uninstaller), usually the home folder from a Linux menu entry.

**A database the project ships on purpose** lives in the project, in a folder
of its own. Reference data the program only reads is opened in place, so an
update brings the new one; a starting copy the program changes is copied to
`DataDirectory` the first time, and the copy is what it writes:

```js
const prices = Database.Sqlite(File.Join(Application.Directory, "data", "prices.db"));

const mine = File.Join(Application.DataDirectory, "clients.db");
if (!File.Exists(mine))
    File.Copy(File.Join(Application.Directory, "data", "clients.db"), mine);
const db = Database.Sqlite(mine);
```

The Windows installer and `tools/pack` name every database they carry
(`Package.dataFiles`), which is how one a Run left in the project is seen
before it ships.

A `Query` runs SQL when a shape is the wrong tool, and `Transaction(fn)` makes a
group of statements atomic. **In sqlite a `Decimal` column is `TEXT`**, so `SUM` over it
comes back a `REAL` and loses the scale: a total is computed in the program, or
with the opt-in `database` extension. `ORDER BY` in sqlite compares bytes --
which puts `Ñ` last -- so text a person sorts is sorted by the program with
`Locale.Compare`.

**A server is `Database.Odbc`**, through the ODBC driver the machine has for it
-- SQL Server, MySQL, PostgreSQL, Firebird -- and it is a `Connection` too:
`Table`, `Cursor`, `Query`, `Transaction` and a form's `Model` work on it
unchanged.

```js
const db = Database.Odbc("DSN=Ventas", {
    User: "facturacion",
    Password: Environment.Get("VENTAS_DB_PASSWORD"),   // never in the source
});
db.Dbms;                                               // "PostgreSQL", "Microsoft SQL Server" …
const invoices = db.Table("invoices", Invoice);
```

The connection string is the driver's own, passed as written; the options are
`User`, `Password`, `Timeout` and `StatementTimeout` and nothing else. **A
failure carries `Code`, the SQLSTATE, and its message is in the desktop's
language**: a program branches on `e.Code`, never on the text. What differs per
engine is read off `db.Dialect` -- a new key comes back by `RETURNING`, `OUTPUT
INSERTED` or a query after the insert, and `Model` creates a table only where
the column types are known (PostgreSQL, SQLite); on SQL Server and MySQL create
it yourself and the `Model` uses it. A `NUMERIC` column there is exact both ways:
a `Decimal` goes in as its text and comes back the same. The driver is the machine's, installed with
`odbcinst` or the Windows ODBC administrator; a Flatpak sees none of the host's.

A form's `Source` of `ventas.clientes` reads a table through `ventas.conn`, a
file beside `project.btp`: `{ "kind": "sqlite", "path": "data/ventas.db" }` --
relative to the project, or an absolute path for a file outside it -- or
`{ "kind": "odbc", "connection": "DSN=Ventas", "user": "facturacion",
"password_env": "VENTAS_DB_PASSWORD" }` -- the variable's name, never the
password.

JSON files without a shape are `File.LoadJson(path)` and
`File.SaveJson(path, value)`; the error from `LoadJson` names the file, which
is the whole reason to use it over `JSON.parse(File.Load(…))`. `SaveJson`
refuses what JSON cannot hold — `NaN`, the infinities, `undefined` in a list —
naming where it is, where `JSON.stringify` would write `null` and say nothing;
`File.Save(path, JSON.stringify(value, null, 2))` is the way to write those
nulls on purpose. The full
reference for both halves is `docs/llm/library.md` in
[bintana-docs](https://github.com/getbintana/bintana-docs), and
`docs/plans/data-plan.md` in
[bintana](https://github.com/getbintana/bintana/blob/main/docs/plans/data-plan.md)
is what it is designed around.
