# 03. Events: the name is the wiring

A handler is a method of the form's class named after what raises it. Nothing
is registered, nothing is connected, there is no `addEventListener`.

```js
class MainForm extends Form {

    Form_Open() {
        TextBox1.SetFocus();            // the window is built; it is not shown yet
    }

    Button1_Click() {
        const name = TextBox1.Text.trim();
        if (name) Message.Info("Hello {0}!", name);
    }

    TextBox1_Change() {
        BtnOk.Enabled = TextBox1.Text.trim() !== "";
    }

    Form_KeyPress(key) {
        if (key === "Escape") { this.Close(); return true; }  // true consumes it
        return false;                                          // the focus keeps it
    }
}
```

`<Control>_<Event>` for a control, `Form_Open`, `Form_Show`, `Form_Close`,
`Form_KeyPress`, `Form_Resize` for the window itself. **`Form_Open` is the
first moment the controls exist**, and it runs before the window is on screen;
a control's declared `Width` there is its request, not its allocation.

Three things that are the whole of the event system:

- **The runtime dispatches by name** on the form object. A handler that returns
  `true` from `KeyPress` or `MouseWheel` consumes the event; a handler that
  returns `true` from `DragOver` refuses the drop.
- **`Emit(event, …args)` raises a component's own** event, and the host form
  hears it as `<Name>_<Event>`. A component declares its events as
  `static Events = ["Change"]` and documents them in a comment above that line:

  ```js
  class Stepper extends Component {
      /* Change(value)
       *   the value it now holds
       */
      static Events = ["Change"];
      set Value(v) { this._v = v; this.Emit("Change", v); }
  }
  ```

- **A `FormPart` raises its event the same way.** A `Timer` declared in
  `components` is `this.Clock`; `Clock_Tick` is its handler, and
  `this.Clock.On("Tick", fn)` is the handler installed on the part itself.

- **A control built in code is bound to its own handlers**, so
  `card.On("Changed", fn)` is how a caller hears one; `On` also works on a
  control of a form, and a control may not carry two handlers for one event --
  the pair is refused where the second is written.

`Form_Close` is asked whether the window may close: **returning `true` keeps
it open**, and returning anything else lets it go. `Close()` goes through the
same question, so Cancel, Escape and the frame's button are one road.

## Telling the person something

A handler's answer often needs to be seen without taking the window:

```js
Button1_Click() {
    this.save();
    Toast.New("Saved").Show();
    Toast.New("Card deleted")
         .Action(Locale.Text("Undo"), () => this.restore())
         .Show();
}
```

`Toast.New` takes a msgid with `{0}` holes and translates it; `Action`,
`Duration`, `AsError` and `Position` configure the toast, each answering it so
the calls chain; `Show()` shows it. **The form is implicit**: a toast shown in
a handler lands in that form, `Form_Open` included, because the runtime knows
which form is running (`Application.CurrentForm()`). A timer callback has no
handler, so `Show()` falls back to `Application.ActiveForm()`; `Show(form)`
names one for a background window.

A toast takes no focus, blocks nothing and leaves on its own — three seconds,
six after `Error()`, or `Duration(0)` until closed. A second toast in the same
form replaces the first. That is the right answer for *Saved* and *Copied*; a
`Message` is the window that waits to be read, and `Notification.Send` is the
one that leaves the window for the desktop.

The events every control raises, and what each one carries, are the
`**event**` rows of `docs/llm/controls.md` in
[bintana-docs](https://github.com/getbintana/bintana-docs).
