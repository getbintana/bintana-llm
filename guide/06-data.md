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

**A `Table` is a record's rows in sqlite**, and it is a row *as a file is*: a
shape with `Naming = "snake"` maps onto columns directly. `Table` declares its
standard types and invents no format; what sqlite cannot do it says as a
limitation, and the program filters and orders.

```js
class Client extends Record {
    static Naming = "snake";
    static Fields = { Id: Field.Int({ key: true }), Name: Field.Text() };
}

const db = Database.Sqlite("clients.db");
const clients = db.Table("clients", Client);
clients.All();                     // every row, or clients.Where("balance > ?", 0)
clients.Insert(client);
clients.Update(client);
clients.Delete(client);
db.Close();
```

`Connection` is the base class; `Database.Sqlite(path)` is the driver in C.
A `Query` runs SQL when a shape is the wrong tool, and `Transaction(fn)` makes a
group of statements atomic. **A `Decimal` column is `TEXT`**, so `SUM` over it
comes back a `REAL` and loses the scale: a total is computed in the program, or
with the opt-in `database` extension. `ORDER BY` in sqlite compares bytes --
which puts `Ñ` last -- so text a person sorts is sorted by the program with
`Locale.Compare`.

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
