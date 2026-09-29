/*
 * Guide 04: a window of regions is boxes. The row is a `Panel` arranged
 * `Horizontal`, the sidebar keeps a width, and the view is a `Scroller` that
 * expands into the rest -- so resizing the window moves one edge and nothing
 * else. `Spacing` and `Padding` are the gaps.
 */
class MainForm extends Form {

    Form_Open() {
        if (Application.Arguments.includes("--selftest"))
            Timer.After(600, () => Application.Quit(0));
    }
}
