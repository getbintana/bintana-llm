/*
 * Guide 06: a `Record` is a shape declared once, `Decimal` is exact money, and
 * a JSON file is where it round-trips. A project with `main` has no display,
 * so this is also guide 10's shape: the whole application is proved by running
 * it and reading what it says.
 */
class Client extends Record {
    static Fields = {
        Name:    Field.Text({ required: true, max: 40 }),
        Balance: Field.Decimal({ min: 0 }),
        Tags:    Field.List(Field.Text()),
    };
}

function Main() {
    const c = Client.Load({ Name: "Ana", Balance: "19.90", Tags: ["a", "b"] });
    c.Name = "Ana María";

    const text = JSON.stringify(c.Serialize());
    Console.WriteLine(text);

    const again = Client.Load(JSON.parse(text));
    const problems = again.Problems.concat(again.Validate());
    Console.WriteLine("problems: " + JSON.stringify(problems));

    const total   = new Decimal("19.90") * 3 + new Decimal("0.30");
    const rounded = total.Round(2);
    Console.WriteLine("total: " + total + ", rounded: " + rounded);

    const ok = again.Name === "Ana María" && problems.length === 0 &&
               rounded.ToNumber() === 60;
    Application.Quit(ok ? 0 : 1);
}
