# Menu

A menu is a button that opens a short list of actions, for when there are more than fit as buttons,
such as Rename, Copy and Delete on one file.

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

| Use                          | When                                                                           |
| ---------------------------- | ------------------------------------------------------------------------------ |
| `Menu`                       | Three or more actions on one thing, where each does something different.       |
| `MenuChip` and `PickerSheet` | Choosing a value for a filter, such as "This week". The chip shows the choice. |
| `Select`                     | Choosing a value in a form.                                                    |
| `Button`                     | One or two actions, or the main one. Keep those in view, not in a menu.        |

## Items

- **`label`** is plain text, so people can type its first letters to reach it. **`onSelect`** runs
  once, after the menu closes and focus is back on the button. It can open a `Sheet`.
- **`icon`** is decorative. Give every item one, or none, so the labels line up.
- **`tone: "danger"`** is for actions that can't be undone. Put them last, after a `"separator"`, and
  confirm them in a sheet.
- **`disabled`** items stay visible at 50% opacity. The arrow keys still reach them, so people using a
  screen reader know they exist.
- **The whole menu** can be off too: `disabled` on `Menu` disables its button.
- **Separators** at either end, or two in a row, aren't drawn. A menu with no actions has a disabled
  button.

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

The `Tooltip` shows the name to people who see only the icon (`docs/guidelines/tooltip.md`).

## Place

The menu opens 4px below the button, lined up with its start. Where it doesn't fit, it opens above or
lines up with the other edge. It's at most just under half the screen tall, then it scrolls. Nothing
on the page cuts it off, and it works inside a sheet.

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

- **Hover:** a `--muted` fill. Hover doesn't show on touch screens.
- **Pressed:** a `--pressed` fill, or a `--danger` edge on a danger item.
- **Focus:** a 2px `--ring` outline, drawn inside the item, for keyboard use only.

## Rules

1. **Start labels with a verb,** such as "Rename". Keep them short; long ones wrap.
2. **Keep it to about seven actions.** More are hard to scan.
3. **Don't hide the main action in a menu.** People may never open it.
4. **Don't use a menu to choose a value or to navigate.** It doesn't show what's chosen; use a picker, a
   select or the navigation.
