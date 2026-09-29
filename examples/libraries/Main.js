/*
 * Guide 08: a library is found by name, from the runtime's own six places, and
 * `uses: ["dialog"]` loads its `.js` before this file. `Application.Libraries`
 * is what a machine offers; this project needs a window to use `Confirm` or
 * `AskText`, and a console project has none -- so what it proves is the
 * lookup.
 */
function Main() {
    const all = Application.Libraries();
    print("libraries: " + all.join(", "));

    const dialog = Application.LibraryPath("dialog");
    print("dialog at: " + dialog);

    const ok = all.includes("dialog") && dialog !== "";
    Application.Quit(ok ? 0 : 1);
}
