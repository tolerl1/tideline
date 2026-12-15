# Icon

A small set of line icons for common actions and places: home, search, settings and so on. They
share one look, so they sit well beside each other and beside the text.

```tsx
import { Button, Icon } from "@tolerl1/tideline";

<Button iconStart={<Icon name="add" />}>Add stop</Button>;
```

## When to use one

- **Beside a label,** to help people find a familiar action or place faster. Every tab in the
  bottom bar has one.
- **Alone, only in a button people know on sight,** such as close or more. Use an icon-only
  `Button` with an `aria-label`, in a `Tooltip` that repeats it (`docs/guidelines/tooltip.md`).
- **Not as decoration.** If the text is just as clear without it, leave it out.

## Names for screen readers

An `Icon` is always hidden from screen readers. The text or the control beside it carries the name,
so never let an icon be the only sign of what something does.

## Size and color

An icon is 20px. `Button`, `Menu`, `Sidebar` and `BottomNav` size the icons inside them, and your
own CSS sets another size. It takes the color of the text around it, so it
changes with the button's state, the palette and the mode by itself.

## Your own icons

The set holds general icons only. For anything specific to your app, pass your own `<svg>` wherever
a component takes an icon. To match the set, draw on a 24-unit grid with no fill and a 1.8-unit
stroke in `currentColor`, with round ends and corners.
