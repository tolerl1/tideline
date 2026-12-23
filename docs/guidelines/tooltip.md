# Tooltip

A tooltip is a short text label that appears beside an element when the pointer rests on it or the
keyboard reaches it. Its main use is to show what an icon-only button does.

```tsx
import { Button, Icon, Tooltip } from "@tolerl1/tideline";
import "@tolerl1/tideline/tokens.css";
import "@tolerl1/tideline/components.css";

<Tooltip text="More options">
  <Button variant="ghost" iconOnly aria-label="More options">
    <Icon name="more" />
  </Button>
</Tooltip>;
```

## A tooltip, a label, a hint or a toast

| Use                            | When                                                                                        |
| ------------------------------ | ------------------------------------------------------------------------------------------- |
| `Tooltip`                      | Repeating an icon-only button's label, or adding a detail people can do without.            |
| A visible label                | The icon isn't one people know on sight, or there's room for the words. Best when in doubt. |
| A field's `hint`               | Help with filling in a field, such as the format. It has to stay in view while typing.      |
| `Toast`                        | Saying what just happened, such as "Photo moved".                                           |
| A `Popover`, `Menu` or `Sheet` | Anything with a link, a button or more than a sentence or two.                              |

## Not on touch screens

A tooltip never appears on a tap or a long press, so people on phones don't see it.

- **An icon-only button still needs its own `aria-label`.** The tooltip only repeats it for people who
  see the screen and use a mouse or keyboard.
- **Never put anything essential in a tooltip,** such as a warning or why something failed.
  Put it on the page.

## Screen readers

When `text` is the same as the element's `aria-label`, screen readers skip the tooltip, so nobody
hears the name twice. Any other text becomes the element's description, read after its name, through
`aria-describedby`. Don't repeat a button's visible text, or a name it gets from
`aria-labelledby`: it would be read twice.

## Behavior

- **Shows** after the pointer rests for half a second, or at once on keyboard focus.
- **Stays** while the pointer is on the element or the tooltip, or the element has keyboard focus.
- **Hides** when both are gone, on **Escape**, and when the element is pressed. Inside a sheet, the
  first Escape hides the tooltip and the next closes the sheet.
- **Doesn't show** on a disabled element, on a menu's button while the menu is open, or when `text` is
  empty.

## Place

It sits 4px above the element. `placement` picks another side: `bottom`, `start` or `end`. Where it
doesn't fit, it flips to the other side or shifts to stay on screen. If neither side has room, `start`
and `end` try above, then below.

### Older browsers

Staying attached to the element needs Safari 26, Chrome or Edge 131, or Firefox 147. Before those, the
tooltip is placed once, when it shows, and closes when the page scrolls or the window changes size.

## What it wraps

Wrap one element that takes focus, such as a `Button`, a `Menu`'s own button or a link. Your own
component must pass `aria-describedby` on to its native element. For a full-width button, give both the
`Tooltip` and the button the full width.

## Look

A small ink label: a `--foreground` fill with `--card` text, like a toast. 12px text, at most 256px
wide, then it wraps.

## Rules

1. **Keep it to a few words,** one sentence at most, with no formatting or links.
2. **Don't explain a disabled button with one.** It doesn't show there; say why in visible text nearby.
3. **Don't add one to every control.** A button with a clear label doesn't need it.
