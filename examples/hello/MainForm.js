/*
 * Guide 01-03: the window is the `.form` beside this file, and the only thing
 * here is what it does. A method named `<Control>_<Event>` is the wiring.
 */
class MainForm extends Form {

    Form_Open() {
        this.TextBox1.SetFocus();

        /* The examples are what CI runs: `--selftest` makes it quit instead of
         * waiting for a person. An application would not have this. */
        if (Application.Arguments.includes("--selftest"))
            Timer.After(600, () => Application.Quit(0));
    }

    Button1_Click() {
        const name = this.TextBox1.Text.trim();
        if (!name) {
            Message.Warning("Type a name first.");
            return;
        }
        this.Label1.Text = Locale.Text("Hello {0}!", name);
        this.TextBox1.Text = "";
        this.TextBox1.SetFocus();
    }

    TextBox1_Activate() {
        this.Button1_Click();
    }
}
