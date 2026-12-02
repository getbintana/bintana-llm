/*
 * Guide 08: a library is found by name, from the runtime's own six places, and
 * `uses: ["package"]` loads its classes before this file. `Runtime.Libraries`
 * is what a machine offers. A console project names a library the console host
 * can load -- `dialog` and the other display libraries need a window -- so what
 * this proves is the lookup and the load, not a dialog.
 */
function Main() {
    const all = Runtime.Libraries();
    Console.WriteLine("libraries: " + all.join(", "));

    const pkg = Runtime.LibraryPath("package");
    Console.WriteLine("package at: " + pkg);

    const ok = all.includes("package") && pkg !== "" && typeof Package === "function";
    Application.Quit(ok ? 0 : 1);
}
