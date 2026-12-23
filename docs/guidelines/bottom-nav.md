# BottomNav

A bottom bar holds a few main pages along the foot of the screen, plus More, which opens every page in
a sheet. It shows at 760px and narrower; on wider screens, [`Sidebar`](sidebar.md) takes over, so render
both.

```tsx
import { BottomNav, Icon } from "@tolerl1/tideline";
import "@tolerl1/tideline/tokens.css";
import "@tolerl1/tideline/components.css";

<BottomNav
  items={[
    { href: "/", label: "Home", icon: <Icon name="home" /> },
    { href: "/files", label: "Files", icon: <Icon name="folder" /> },
  ]}
  groups={groups}
  current="/files"
/>;
```

For groups, the current page, router links, icons and the page layout, see [Page navigation](nav.md).

## Tabs

- **At most four `items` beside More,** with one-word labels. Five tabs fit a 320px screen; a
  label that's too long is cut short with "…".
- **Give every item an icon.**
- **The current tab** is `--accent-text` with a short line above it, because color alone is hard to
  notice. When the current page isn't one of the tabs, More is marked instead.

## The More sheet

- Without `groups`, there's no More button.
- Following a link in the sheet closes it, whatever `renderLink` returns. A click with Ctrl, Cmd, Shift
  or Alt leaves it open.
- Focus starts on the sheet's title; when the sheet closes, it goes back to More.
- It closes by itself if the screen becomes wide, such as when a phone is turned.

## Safe areas and toasts

The bar and its More sheet keep their content clear of the device's safe areas (such as a phone's home
indicator). Browsers report them only when the page asks for the full screen:

```html
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
```

While the bar is in the page at 760px and narrower, toasts sit 96px above the bottom edge instead of
20px, so they clear it. Your own `--tl-toast-offset` on `:root` still wins; see the
[toast guideline](toast.md). A [`DataTable`](data-table.md)'s capsule pager floats 12px above the bar, by
itself, wherever the bar would cover it.

## Names and words

- Its landmark is named "Main"; change it with `aria-label`.
- `moreLabel`, `sheetTitle` and `closeLabel` change "More", "All pages" and "Close".

## Look

Tabs are at least 52px tall, a 20px icon over an 11px label. The More sheet runs edge to edge along the
foot of the screen, at most 82% of its height, with 48px links.
