# Menu

A menu is a button that opens a short list of actions, for when there are more than fit as buttons,
such as Rename, Copy and Delete on one file. It can also hold settings that change a view at once,
such as which columns a table shows and how tall its rows are.

```tsx
import { Menu } from "@tolerl1/tideline";
import "@tolerl1/tideline/tokens.css";
import "@tolerl1/tideline/components.css";

<Menu
  label="File actions"
  items={[
    { label: "Rename", onSelect: () => setRenaming(true) },
    { label: "Copy", onSelect: copy },
    "separator",
    { label: "Delete", onSelect: () => setConfirming(true), tone: "danger" },
  ]}
/>;
```

## A menu, a picker, a select or buttons

| Use                                 | When                                                                           |
| ----------------------------------- | ------------------------------------------------------------------------------ |
| `Menu`                              | Three or more actions on one thing, where each does something different.       |
| `Menu` with checkbox or radio items | Settings that change a view at once, such as columns shown and row density.    |
| `PickerChip` and `PickerSheet`      | Choosing a value for a filter, such as "This week". The chip shows the choice. |
| `Select`                            | Choosing a value in a form.                                                    |
| `Button`                            | One or two actions, or the main one. Keep those in view, not in a menu.        |

A [`DataTable`](data-table.md)'s rows are the exception: their actions go in the ⋯ menu, even a single one.

To choose between a menu, a [`Popover`](popover.md) and a sheet, see
[Choosing feedback and overlays](feedback.md).

## Items

- **`label`** is plain text, so people can type its first letters to reach it. **`onSelect`** runs
  once, after the menu closes and focus is back on the button. It can open a `Sheet`.
- **`icon`** is decorative. Give every item one, or none, so the labels line up.
- **`tone: "danger"`** is for actions that delete or remove something. Put them last, after a `"separator"`, and
  confirm them in a sheet.
- **`disabled`** items stay visible at 50% opacity. The arrow keys still reach them, so people using a
  screen reader know they exist.
- **The whole menu** can be off too: `disabled` on `Menu` disables its button.
- **Separators** at either end, or two in a row, aren't drawn. A menu with no actions has a disabled
  button.

## Checkbox and radio items

A View menu can show and hide columns and pick a density. Its settings apply the moment they're chosen,
with no Save button.

```tsx
<Menu
  label="View"
  items={[
    {
      type: "group",
      label: "Show columns",
      items: [
        {
          type: "checkbox",
          label: "Trail",
          checked: true,
          disabled: true,
          onCheckedChange: () => {},
        },
        { type: "checkbox", label: "Region", checked: shown.region, onCheckedChange: showRegion },
      ],
    },
    {
      type: "radio",
      label: "Row density",
      value: density,
      options: [
        { value: "comfortable", label: "Comfortable" },
        { value: "compact", label: "Compact" },
      ],
      onValueChange: setDensity,
    },
    "separator",
    { label: "Reset column widths", icon: <Icon name="width" />, onSelect: resetWidths },
  ]}
/>
```

- **`type: "checkbox"`** turns one setting on or off and shows a box, filled when it's on. A click or
  Space leaves the menu open, so people can change several in a row; Enter changes it and closes the
  menu. `onCheckedChange` gets the new value: keep `checked` in your state.
- **`type: "radio"`** picks one of its `options` and shows a check mark after the chosen one. Choosing
  closes the menu, then `onValueChange` gets the new value, after focus is back on the button. Choosing
  the current option only closes the menu. If `value` matches no option, none is checked.
- **`type: "group"`** puts a heading over actions and checkbox items. A radio set has its own heading,
  its `label`. Screen readers hear the heading as the group's name; typed letters skip it.
- **`disabled`** works on a checkbox item and on each option: it shows its state but can't be changed,
  such as a column that must always show.
- **Empty groups** and radio sets with no options aren't drawn.

## Your own button

The button shows `label` in an `outline` button. To use another, pass `renderTrigger` and spread the
props it gets onto a `Button`. `label` still names the menu.

```tsx
<Menu
  label="File actions"
  items={items}
  renderTrigger={(props) => (
    <Tooltip text="More options">
      <Button {...props} variant="ghost" iconOnly aria-label="More options">
        <Icon name="more" />
      </Button>
    </Tooltip>
  )}
/>
```

The [`Tooltip`](tooltip.md) shows the name to people who see only the icon.

## Place

The menu opens 4px below the button, lined up with its start. Where it doesn't fit, it opens above or
lines up with the other edge. It's at most just under half the screen tall, then it scrolls. Nothing
on the page cuts it off, and it works inside a sheet. It never opens in a phone's safe areas (the status
bar, the camera and the home indicator), even from a button that's partly in one.

### Older browsers

Attaching the menu to its button needs Safari 26, Chrome or Edge 131, or Firefox 147. Before those, the
menu opens along the foot of the screen instead, and can be almost as tall as the screen before it
scrolls.

On iPhones and iPads before iOS 18.3, a tap outside an open menu doesn't close it
([WebKit bug 267688](https://webkit.org/b/267688)). Choosing an action still does.

## Keyboard

- **Enter, Space or Down** on the button opens the menu on the first item, **Up** on the last.
- **Up and Down** move between items and wrap. **Home and End** go to the ends. **Letters** go to the
  next item starting with them.
- **Enter or Space** chooses. **Escape** closes the menu and returns to the button. **Tab** closes it and
  moves on.

## States

- **The list:** a `--popover` fill with a 1px `--popover-border` edge, as a popover and a calendar have. In
  high-contrast mode the edge stays.
- **Hover:** a `--muted` fill. Hover doesn't show on touch screens.
- **Pressed:** a `--pressed` fill, or a `--danger` edge on a danger item.
- **Checked:** a checkbox item's box has an `--input` edge, and an `--accent` fill with a check when it's
  on. A chosen radio option has an `--accent-text` check mark. On a hovered or pressed row the box's edge
  turns `--foreground`, so it stays at 3:1.
- **Focus:** a 2px `--ring` outline, drawn inside the item, for keyboard use only.

## Rules

1. **Start labels with a verb,** such as "Rename". Keep them short; long ones wrap.
2. **Keep it to about seven actions.** More are hard to scan.
3. **Don't hide the main action in a menu.** People may never open it.
4. **Don't use a menu to choose a value in a form or to navigate.** Its button doesn't show what's
   chosen; use a picker, a select or the navigation. Settings that change a view at once, such as columns
   and density, are the exception: use checkbox and radio items.
