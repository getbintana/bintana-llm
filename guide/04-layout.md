# 04. Layout: two models

**One dense grid of labelled fields is coordinates; a window with regions is
boxes.** That is the rule, and it decides the rest.

## Coordinates

A `Panel`, a `Frame` or a `Form` lays its children out by `X`, `Y`, `Width` and
`Height`, and each child keeps its distance to the edges its alignments name:

| `HAlign` | what happens when the container grows |
|---|---|
| `Start` (default) | the child keeps its `X`, and its width |
| `Center` | the child stays centred |
| `End` | the distance to the right edge is kept |
| `Fill` | the child grows; `X` is the left distance and `Width` is its floor |

`Anchored: false` turns that off entirely, so the child sits at its coordinates
whatever happens. `Resize(w, h)` sets both at once and `Move(x, y)` both
coordinates; `Bounds()` answers what GTK *really* allocated -- the face the control
draws, border and padding included -- so a label declared 120 wide that stretched
its window reads 433. `ClientBounds()` is the room *inside* a container, where its
children's `X`/`Y` are measured.

**A `Width` is a minimum**, except on an axis whose alignment is `Fill`, where
it is the floor of a size that follows. A control whose natural size exceeds
the request draws larger than the `.form` says.

## Boxes

A `Panel` or a `Frame` may be `Arrangement: "Horizontal"` or `"Vertical"`
instead, and then it is a GTK box: children ask for the least they can live
with, `Expand` gives one the extra room, and `Spacing` is the gap between them.
`MinWidth`/`MinHeight` mean nothing there -- the floor is `Width`/`Height`
itself.

A column of labelled fields is a `Grid` (`Columns`, `RowSpacing`), a wrapped
row of chips is a `Flow`, a scrolling list of rows is a `RowList`. A
`Scroller`'s slot is a `Fixed` by default, so a big thing inside scrolls; with
`Arrangement: "Vertical"` it stretches what is inside, and `Scrollbars` says
which axis may scroll at all -- an axis that may not scroll takes the window's
minimum instead.

A `Split` divides two children with a divider the user can drag (`Position`,
`Grows`). `Overlay` stacks (`Add(child, { Layer })`, and the first child fills),
`Notebook` and `Switcher` are pages (`Append(child, label)`). What floats over a
control -- a list of suggestions, the options a button drops -- is not in the
layout at all: `Popover.Show(content, anchor)` opens any control, usually a
component with a `.form` of its own, over another, and `Popover.Close(content)`
puts it away.

**Tab order follows the child order** on a coordinates surface, and `TabIndex`
overrides it per child. Moving a control with `Raise`/`Lower` changes the
order.

A `Fixed` inside a hidden page has no allocation yet, so a design size read
before it is shown is the wrong one; a box has no design size to get wrong,
which is why a region is better off as a box. The whole of `docs/widgets.md` in
[bintana-docs](https://github.com/getbintana/bintana-docs) is about which
container a given shape wants.
