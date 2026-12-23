# Button

A button starts an action: save a form, open a sheet, delete an item. If it takes the reader to
another page, use a link instead (or the `link` variant, which is still a button underneath).

```tsx
import { Button } from "@tolerl1/tideline";
import "@tolerl1/tideline/tokens.css";
import "@tolerl1/tideline/components.css";

<Button variant="accent" type="submit">
  Save
</Button>;
```

## Choosing a variant

| Variant     | Use it for                                                                                                |
| ----------- | --------------------------------------------------------------------------------------------------------- |
| `primary`   | The main action of a page or section, such as "New trip" in a page header. An ink fill.                   |
| `accent`    | The action that submits a form or sheet: Save, Apply, Done. One per form.                                 |
| `outline`   | Secondary actions next to a primary one, and actions in page headers and toolbars. A border with no fill. |
| `secondary` | Quiet actions that still need a visible shape, such as "Show more" under a list.                          |
| `ghost`     | Low-emphasis actions in dense places: table rows, card corners, icon-only toolbar buttons.                |
| `danger`    | Actions that delete or remove something, even with Undo after. On cards only (see below).                 |
| `link`      | An action that reads as part of a sentence, such as "Edit" after a value. Always underlined.              |

Use one `primary` or `accent` button per area. If everything stands out, nothing does: the rest
are `outline`, `secondary` or `ghost`.

When there are more actions than fit, put the less common ones in a `Menu`. See the
[menu guideline](menu.md).

## Sizes

`md` (the default) fits most places. `sm` and `xs` are for dense rows and inline actions, `lg`
for a [sheet's](sheet.md) buttons and a lone call to action. On phones and touch screens every size grows to at least 44px tall
(and icon-only buttons 44px wide), so you don't need a separate mobile size. The buttons in a
[DataTable's](data-table.md) selection bar are the exception: they look 36px tall there, with a 44px tap area.

## Icons

Pass an icon as `iconStart` or `iconEnd` to sit beside the label. The label names the button;
the icon is decorative and hidden from screen readers. An icon-only button needs `iconOnly` and
an `aria-label` (or `aria-labelledby`); TypeScript refuses it without one. Wrap it in a
`Tooltip` with the same text, so people who see only the icon can check what it does. See the
[tooltip guideline](tooltip.md).

```tsx
<Button iconStart={<Icon name="add" />}>Add stop</Button>
<Tooltip text="More options">
  <Button variant="ghost" iconOnly aria-label="More options">
    <Icon name="more" />
  </Button>
</Tooltip>
```

## States

- **Disabled:** use `disabled` only when the reason is visible nearby (an empty required field,
  for example). A disabled button can't be focused, so it can't explain itself.
- **Invalid:** `aria-invalid="true"` shows a danger border, for a button that stands in for a
  form field (such as a picker) whose value is wrong.
- **Pressed:** the fill changes at once, more strongly than on hover, so a tap shows. `outline`,
  `ghost` and `link` get the `--pressed` fill, `secondary` the same over its own, and `primary` and
  `accent` fade toward the surface behind them, so they get darker in dark mode. `danger` gets a
  `--danger` edge, because a stronger fill would make its label hard to read. A button also nudges
  down 1px, except one that opens a menu or dialog (`aria-haspopup`).
- **Hover:** `primary` and `accent` fade a little, `outline` and `ghost` get a `--muted` fill, and the
  `secondary` and `danger` fills get a little stronger. A `link` button's underline thickens from 1px
  to 2px. Hover doesn't show on touch screens, where it would stay on after a tap.
- **Outline border:** `--input` in light mode and the stronger `--muted-foreground` in dark mode,
  where `--input` fades next to filled buttons. It stays quieter than `primary` in both.
- **Open:** an `outline` or `ghost` button with `aria-expanded="true"` has a `--muted` fill, on touch
  screens too.
- **Ghost in dark mode:** its hover and open fill is half as strong.
- **Focus:** keyboard focus shows a 2px `--ring` outline, offset 2px.

## Rules

1. **Buttons are `type="button"` unless you say otherwise.** Set `type="submit"` on the one
   button that submits a form, so other buttons in it never submit by accident.
2. **Write labels as verbs.** "Save trip", not "OK". Keep them short; buttons don't wrap.
3. **Danger buttons sit on cards.** Their label is tested for contrast on `--card` only: on the
   page background it is too faint in light mode. In a page header, use `outline` or `ghost`
   and confirm the destructive step in a sheet.
4. **Don't restyle variants with raw colors.** If a button needs another color, it needs another
   variant, added to tideline with tokens and contrast tests.
