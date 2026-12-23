# Popover

A popover is a button that opens a small panel of controls beside it, such as a table column's filter:
a text box, a few presets, a min and a max, or a checklist. The panel isn't modal: the rest of the
page stays as it is, and the panel closes as soon as people move on.

```tsx
import { Button, Icon, Input, Popover, Tooltip } from "@tolerl1/tideline";
import "@tolerl1/tideline/tokens.css";
import "@tolerl1/tideline/components.css";

<Popover
  label="Filter Trail"
  renderTrigger={(props) => (
    <Tooltip text={summary}>
      <Button {...props} variant="ghost" iconOnly aria-label={summary}>
        <Icon name="filter" />
      </Button>
    </Tooltip>
  )}
>
  <Input aria-label="Trail contains" placeholder="Contains…" value={text} onChange={changeText} />
</Popover>;
```

## A popover, a menu or a sheet

| Use                 | When                                                                                     |
| ------------------- | ---------------------------------------------------------------------------------------- |
| `Popover`           | A few controls that apply as people change them, tied to one button, such as a filter.   |
| [`Menu`](menu.md)   | A list of actions, or settings that are each one choice, such as columns shown.          |
| [`Sheet`](sheet.md) | A task with Save or Cancel, or anything that needs people's full attention.              |
| A `Sheet` on phones | A phone's filters: a sheet gives them room and big targets, where a popover would crowd. |

A popover has no Save button, so what's in it should apply as it changes. If people must confirm, use
a sheet.

## The panel

- **`label`** names the panel for screen readers, such as "Filter Trail". Without `renderTrigger`, it's
  also the text of the panel's `outline` button.
- **`children`** is what the panel holds. Pass a function to get `close`, for a choice that applies
  and is done, such as Clear filter. `close` puts focus back on the button.

  ```tsx
  <Popover label="Filter Last report">
    {(close) => (
      <Button
        onClick={() => {
          clearFilter();
          close();
        }}
      >
        Clear filter
      </Button>
    )}
  </Popover>
  ```

- **`renderTrigger`** draws your own button, such as an icon-only filter button. Spread the props it
  gets onto a `Button`, and name it with its summary, such as "Filter Region, 2 selected". Put an
  icon-only button in a [`Tooltip`](tooltip.md).
- **`disabled`** disables the button. Disabling an open popover closes it, and a disabled button can't
  take focus, so focus falls back to the page. Keep a filter's button enabled while results load.

## Focus and closing

- **Opening** moves focus to the panel's first control. In a radio group that's the chosen option. A
  panel with no control takes focus itself.
- **Escape** closes the panel and puts focus back on the button. With a [`Menu`](menu.md) open in the
  panel, the first Escape closes the menu and the second the panel.
- **A click outside** closes it. Focus goes where the click put it, such as another field, or back to
  the button after a click on the page itself. Clicks inside the panel leave it open.
- **Tab** moves through the panel's controls, which come right after the button. Tab past the last
  closes the panel and moves on; Shift+Tab from the first goes back to the button, and the panel stays
  open.
- **The button** closes the panel on a second press, and its `aria-expanded` says whether it's open.
- **A control that goes away**, such as a checklist item that a search hides, leaves focus on the
  panel, which stays open.

## Place

The panel opens 4px below the button, lined up with its start. Where it doesn't fit, it opens above, or
lines up with the button's end; in a window narrower than the panel, it spans the window, 12px from each
side. This follows the text's direction, so in right-to-left text it lines up with the button's right
edge. It's at most just under half the window tall, then it scrolls. Nothing on the page cuts it off,
and it works inside a sheet. It never opens in a phone's safe areas (the status bar, the camera and the
home indicator), even from a button that's partly in one.

Keep the button at least 8px from the window's edges, as a page's padding does, so the panel that lines
up with it is too.

### Older browsers

Attaching the panel to its button needs Safari 26, Chrome or Edge 131, or Firefox 147. Before those,
the panel opens along the foot of the screen instead, and can be almost as tall as the screen before it
scrolls.

On iPhones and iPads before iOS 18.3, a tap outside an open panel doesn't close it
([WebKit bug 267688](https://webkit.org/b/267688)). Escape and the button still do.

## Look

The panel is the `--popover` surface, with a 1px `--input` edge, the large radius and shadow, and 12px
around its content. It's at least 13rem wide and grows with its content up to 20rem, where text wraps.
It fades in over 150ms, without motion when the device asks for reduced motion. In high-contrast mode
its edge stays.

## Rules

1. **Keep it small:** one filter or one setting, a few controls. More needs a sheet.
2. **Apply as people change things.** A popover has no Save; don't make people look for one.
3. **Don't put a popover in a popover.** Use a [`Menu`](menu.md) inside one if it needs a list.
4. **Name the button with what's chosen,** so people hear the filter without opening it.
