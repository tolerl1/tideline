# Using color

tideline's colors are semantic: each token names a job, not a hue. Components use these tokens
only, never raw values, and every palette sets the same tokens. Pick a token by what you mean,
and the palette decides what it looks like.

## Choosing a palette and mode

Set both attributes on the root element:

```html
<html data-palette="olympic-coast" data-theme="dark">
```

- `data-palette`: `olympic-coast` (the default) or `puget-sound`.
- `data-theme`: `light` (the default) or `dark`.

With no attributes you get Olympic Coast in light mode. A subtree can show a different palette
or mode by setting both attributes on its own element.

## Surfaces and text

| Token                | Use it for                                                                                                   |
| -------------------- | ------------------------------------------------------------------------------------------------------------ |
| `--background`       | The page behind everything.                                                                                  |
| `--card`             | Raised surfaces: cards, sheets, popovers, list containers. Also the fill of form controls.                   |
| `--secondary`        | Quiet fills: secondary buttons, badges, hover states.                                                        |
| `--foreground`       | Body text and icons, on any surface.                                                                         |
| `--muted-foreground` | Secondary text: hints, captions, timestamps, placeholder text. Also an outline button's border in dark mode. |
| `--border`           | Dividers, card outlines, meter tracks and skeletons. Decorative, so it has no contrast minimum.              |
| `--popover-border`   | The outline of pop-ups: menus, popovers and calendars. See Pop-ups below.                                    |
| `--input`            | Borders of form controls, which must be visible (3:1).                                                       |

## Accent

The accent marks what you can act on and where focus is. It doesn't mean good or bad, and it
doesn't mean selected, apart from the exceptions under Selection below.

| Token           | Use it for                                                                                                         |
| --------------- | ------------------------------------------------------------------------------------------------------------------ |
| `--accent`      | Fills and outlines: the submit button of a form or sheet, checked controls, the focus ring (`--ring`). Never text. |
| `--on-accent`   | Text, icons and marks on an `--accent` fill.                                                                       |
| `--accent-soft` | A tinted background for a highlighted item, such as a search match.                                                |
| `--accent-text` | Accent-colored text: links, an accent number.                                                                      |

`--accent` is never used for text. In dark mode it is too dark to read as text, so
`--accent-text` holds a lighter shade. In light mode the two are the same.

## Selection

Selected means the ink inversion: a `--foreground` fill with `--card` text (the same pair as
`--primary` and `--primary-foreground`). Pressed choice chips, the chosen option of a segmented
control, and any other "this one is chosen" state use it, in every palette and mode.

These are the only exceptions:

- **Checkboxes, radios and switches:** checked or on is an `--accent` fill with an `--on-accent` mark or
  knob, as people know them from most apps. Their tick, dash, dot or knob position shows the state too.
  See [Selection controls](selection.md).
- **A menu's items:** a checkbox item looks like a checkbox, and the chosen radio item has an
  `--accent-text` check mark. See the [menu guideline](menu.md).
- **Tabs:** the chosen tab has `--foreground` text over a 2px `--accent-text` line, and the rest are
  `--muted-foreground`. The thin `--border` line under the row is decorative. See the
  [tabs guideline](tabs.md).
- **The bottom bar's current tab:** see Navigation below.
- **A selected row in a [data table](data-table.md):** it has the `--accent-soft` tint beside its ticked
  checkbox, so selected rows stand out across a wide table. Its focus rings are `--foreground`, since
  `--ring` is too faint on the tint in some palettes.

Don't show any other selection with `--accent` or `--accent-soft`: those mark what's actionable and
what's highlighted, which can differ from what's chosen.

## Navigation

The current page in the sidebar and the More sheet is the ink inversion, like any selection. The
bottom bar is the exception: its current tab is `--accent-text` with a short line of the same
color above it, so color isn't the only signal. Other tabs are `--muted-foreground`. See
[Page navigation](nav.md).

## Meters

A meter's fill is ink (`--foreground`) on a `--border` track, not the accent: it shows an
amount, not something to act on. Over its limit the bar is full and the fill turns `--warning`.
The fill must reach 3:1 against the track and against `--card`; the over-limit fill is covered
by `--warning` on `--card`, already tested at 4.5:1. See the
[meter guideline](meter.md).

## Hover and pressed

**Hover shows only where the device can hover.** On a touch screen a hover look would stay on after a
tap, as if the control were selected, so component CSS uses `:hover` only inside
`@media (hover: hover)`. Selected, checked and open looks never depend on it.

**Every control with a hover look has a pressed look.** Most get the `--pressed` fill: `--foreground`
at 16%, see-through, so it works on any surface. Hover's `--muted` is too faint for a tap. Controls with
a fill of their own change that instead, and destructive ones get a `--danger` edge. Text stays at 4.5:1
on all of them. On `--pressed`, use `--foreground` text and focus rings: `--muted-foreground`,
`--accent-text`, `--danger` and `--ring` can be too faint there.

## Sheets and toasts

A sheet's backdrop is `--overlay`: the shadow color at 30%, so it dims the page in every palette
and mode. It is decorative and has no contrast minimum.

A toast is an ink bar: a `--foreground` fill with `--card` text, the same pair as selection.
Its action is outlined in `--card` at 70%, and its focus ring is `--card`, because `--ring` is
tested on surfaces, not on ink. See the [sheet](sheet.md) and [toast](toast.md)
guidelines.

## Tooltips

A tooltip is the same ink as a toast: a `--foreground` fill with `--card` text. See the
[tooltip guideline](tooltip.md).

## Pop-ups

Menus, popovers and calendars share one look: a `--popover` fill and a 1px `--popover-border` outline, so
they match when one opens over another. The outline is quieter than a control's. In light mode it's
`--border`. In dark mode, where a pop-up has the same fill as what's behind it and its shadow hardly
shows, it sits between `--border` and `--input`.

It has no 3:1 minimum, because the edge isn't what tells people a pop-up is there: its fill, shadow and
content do. A test still keeps it at 2.2:1 or more in dark mode. In high-contrast mode it's a solid line
in a system color.

It follows your own `--border` and `--input` if you set them on the root element, or on an element with its
own `data-palette` and `data-theme`. Use it for a pop-up you draw yourself, never for a control, which needs
`--input`.

## Menus

A menu is a pop-up, with the outline above. A hovered item has a `--muted` fill; the focus ring sits on
the plain surface instead, because `--ring` can fall below 3:1 on `--muted` in dark mode. See the [menu guideline](menu.md).

## Status colors

Status colors describe the state of something. They never decorate.

| Token                    | Means                                               | Use it for                                                                                                 |
| ------------------------ | --------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `--positive`             | A good outcome, or a value moving the way you want. | Success messages, completed steps, values that are on track.                                               |
| `--warning`              | Needs attention soon. Not broken yet.               | Approaching or past a soft limit, something due soon, a recoverable problem.                               |
| `--danger`               | Something is wrong, or an action deletes something. | Errors, failed actions, something overdue, a hard limit exceeded, delete and other destructive buttons.    |
| `--info` / `--info-text` | Neutral information, neither good nor bad.          | Tips, notices, "for your information" messages. `--info` is the fill or marker; `--info-text` is the text. |

Each status also has a soft background derived from the card color: `--positive-soft`,
`--warning-soft`, `--danger-soft` and `--info-soft`. Text on a soft background uses
`--foreground`.

An alert has its own tint: the same as the soft background in light mode, but weaker and mixed over
`--background` in dark mode. On the dark soft backgrounds, focus rings and `--input` borders fall
below 3:1, so use an `Alert`, not a soft background, around buttons and fields. See the
[alert guideline](alert.md).

## Charts

`--chart-1` to `--chart-5` are for ordinary series in an app's own charts, used in order. A series that means
good, warning or danger uses that status color, and background data is `--muted-foreground`: see
[Charts](charts.md).

## High-contrast mode

Some people set their system to replace every page's colors with a few high-contrast ones (CSS
calls this `forced-colors`). Fills disappear there, so anything tideline shows with a fill is
drawn again in the system's own colors: chosen chips, checked controls, the current page and
pressed controls use `Highlight` with `HighlightText`, and a meter gets an outline and a fill in the
text color. These system colors are only for `@media (forced-colors: active)` blocks; everywhere else,
use tokens.

## Rules

1. **Color is never the only signal.** Pair every status color with text, an icon or a shape,
   so it still reads for people who can't tell the colors apart.
2. **Accent is for interaction, status is for state.** Don't use `--accent` to mean "good", and
   don't use a status color for a button that isn't about that status (a delete button is
   `--danger`; the Save button that submits a form is `--accent`). Other main actions use the
   ink `--primary` fill; see the [button guideline](button.md).
3. **Text uses `--accent-text`, never `--accent`.** On an accent fill, text is `--on-accent`.
4. **Status text appears on cards, except error text.** `--positive`, `--warning` and
   `--info-text` as text are tested only against `--card`; elsewhere, show those states with an
   icon, a marker, a fill, or a soft background with `--foreground` text. `--danger` text, such
   as a field's error message, may also sit on `--background` and on its own soft tint
   (`--danger-soft`), because it passes there. Danger buttons are different: their tinted fill
   is too faint on the light page background, so put them on cards.
   In a table, color only a status's icon: colored text is too faint on a selected row.
   A list row with a status-toned value (`trailingTone`) sits on a card for the same reason. A stat
   tile has its own `--card` fill, so its trend can be toned anywhere: `--positive` for good,
   `--danger` for bad; see the [stat tile guideline](stat.md).
5. **Use `--danger` sparingly.** It is for real problems and destructive actions, not for every
   number that goes down.
6. **No raw colors.** Component CSS refers only to tokens; a test enforces this. Apps that need
   their own names alias a tideline token instead of adding a color:

   ```css
   :root {
     --task-done: var(--positive);
     --task-overdue: var(--danger);
   }
   ```

## Tested contrast pairs

Every palette and mode is tested in a browser against these pairs. Text needs 4.5:1 (WCAG AA);
UI parts such as the focus ring and input borders need 3:1. A new palette must pass all of them.

| Foreground             | Background        | Minimum |
| ---------------------- | ----------------- | ------- |
| `--foreground`         | `--background`    | 4.5:1   |
| `--foreground`         | `--card`          | 4.5:1   |
| `--foreground`         | `--secondary`     | 4.5:1   |
| `--foreground`         | `--accent-soft`   | 4.5:1   |
| `--foreground`         | `--positive-soft` | 4.5:1   |
| `--foreground`         | `--warning-soft`  | 4.5:1   |
| `--foreground`         | `--danger-soft`   | 4.5:1   |
| `--foreground`         | `--info-soft`     | 4.5:1   |
| `--muted-foreground`   | `--background`    | 4.5:1   |
| `--muted-foreground`   | `--card`          | 4.5:1   |
| `--muted-foreground`   | `--secondary`     | 4.5:1   |
| `--muted-foreground`   | `--accent-soft`   | 4.5:1   |
| `--accent-text`        | `--background`    | 4.5:1   |
| `--accent-text`        | `--card`          | 4.5:1   |
| `--accent-text`        | `--secondary`     | 4.5:1   |
| `--accent-text`        | `--accent-soft`   | 4.5:1   |
| `--on-accent`          | `--accent`        | 4.5:1   |
| `--primary-foreground` | `--primary`       | 4.5:1   |
| `--positive`           | `--card`          | 4.5:1   |
| `--warning`            | `--card`          | 4.5:1   |
| `--danger`             | `--card`          | 4.5:1   |
| `--info-text`          | `--card`          | 4.5:1   |
| `--danger`             | `--background`    | 4.5:1   |
| `--danger`             | `--danger-soft`   | 4.5:1   |
| `--ring`               | `--background`    | 3:1     |
| `--ring`               | `--card`          | 3:1     |
| `--input`              | `--background`    | 3:1     |
| `--input`              | `--card`          | 3:1     |
| `--foreground`         | `--border`        | 3:1     |
| `--accent`             | `--background`    | 3:1     |
| `--accent`             | `--card`          | 3:1     |
| `--chart-1`            | `--background`    | 3:1     |
| `--chart-1`            | `--card`          | 3:1     |
| `--chart-2`            | `--background`    | 3:1     |
| `--chart-2`            | `--card`          | 3:1     |
| `--chart-3`            | `--background`    | 3:1     |
| `--chart-3`            | `--card`          | 3:1     |
| `--chart-4`            | `--background`    | 3:1     |
| `--chart-4`            | `--card`          | 3:1     |
| `--chart-5`            | `--background`    | 3:1     |
| `--chart-5`            | `--card`          | 3:1     |
