/*
 * Guide 07: a caption declared in the `.form` is translated with nothing
 * asked -- `Label1.Text` is prose, so the loader looks "Hello" up in
 * `po/<language>.po`. Prose the program builds goes through `Locale.Text`
 * with `{0}` holes, never a template literal.
 */
class MainForm extends Form {

    Form_Open() {
        Label2.Text = Locale.Text("Hello {0}!", "world");

        /* The two lines, so CI can read what the catalogue did. */
        Console.WriteLine("label1: " + Label1.Text);
        Console.WriteLine("label2: " + Label2.Text);

        if (Application.Arguments.includes("--selftest"))
            Timer.After(600, () => Application.Quit(0));
    }
}
