# Navigation

Sidebar and BottomNav are one navigation for two screen sizes. Sidebar lists every page, in
groups, at 761px and wider. BottomNav is a bar along the foot of the screen at 760px and
narrower: a few main pages, plus More, which opens every page in a sheet. Render both; CSS shows
the one that fits, and the other is out of reach of the keyboard and screen readers.

```tsx
import { BottomNav, Icon, Sidebar, type NavGroup, type NavItem } from "@tolerl1/tideline";

const home: NavItem = { href: "/", label: "Home", icon: <Icon name="home" /> };
const files: NavItem = { href: "/files", label: "Files", icon: <Icon name="folder" /> };
const tasks: NavItem = { href: "/tasks", label: "Tasks", icon: <Icon name="check" /> };
const settings: NavItem = { href: "/settings", label: "Settings", icon: <Icon name="settings" /> };

const groups: NavGroup[] = [
  { items: [home] },
  { heading: "Library", items: [files, tasks] },
  { items: [settings] },
];

<Sidebar groups={groups} current="/files" header="Workspace" />
<BottomNav items={[home, files, tasks]} groups={groups} current="/files" />;
```

To switch between panels on one page, use `Tabs` instead (`docs/guidelines/tabs.md`).

## Pages and groups

- **Give both parts the same `groups`,** so every page is reachable on every screen.
- **Headings are optional.** Leave a page that stands alone, such as Home or Settings, in a group
  without one. A group with no items isn't drawn.
- **At most four `items` beside More,** with one-word labels. Five tabs fit a 320px screen; a
  label that's too long is cut short with "…".
- Without `groups`, BottomNav has no More button.

## The current page

- **The app says which page is current.** Pass its `href` as `current`, exactly as it is in your
  items. tideline doesn't read the address bar.
- **On a sub-page, pass its parent.** On `/files/42`, pass `current="/files"`.
- The current link gets `aria-current="page"`, so screen readers announce it. When the current
  page isn't one of the bar's tabs, More is marked instead.
- In the sidebar and the More sheet the current page is the ink inversion: a `--foreground` fill
  with `--card` text. In the bar it's `--accent-text` with a short line above it, because color
  alone is hard to notice.

## Links and routers

Links are plain `<a href>` unless you pass `renderLink`. If your app has a router, return its link
so pages change without a full reload:

```tsx
import type { NavLinkProps } from "@tolerl1/tideline";
import { Link } from "your-router";

const renderLink = ({ href, ...props }: NavLinkProps) => <Link to={href} {...props} />;

<Sidebar groups={groups} current={current} renderLink={renderLink} />;
```

- **Pass everything on:** `className`, `aria-current` and `children`. Some router links also mark
  the current page themselves; make sure both agree.
- Following a link in the More sheet closes it, whatever `renderLink` returns. A click with Ctrl,
  Cmd, Shift or Alt leaves it open.
- **Move focus to the new page.** When the More sheet closes, focus goes back to More. After your
  router changes the page, move focus to its main heading so keyboard and screen reader users
  start there.

## Icons

Use `Icon` (`docs/guidelines/icon.md`), or your own `<svg>` drawn the same way. It's shown at 20px
and hidden from screen readers, so the label must say it all. Give every bar item an icon.

## Page layout

The sidebar fills the width you give it and stays in view as the page scrolls. The bar floats over
the page, so leave room under the content or it covers the end of the page. This layout does both:

```tsx
<div className="app">
  <Sidebar groups={groups} current={current} />
  <main>…</main>
</div>
<BottomNav items={items} groups={groups} current={current} />
```

```css
.app {
  padding: 20px 14px calc(120px + env(safe-area-inset-bottom));
}

@media (min-width: 761px) {
  .app {
    display: grid;
    grid-template-columns: 200px minmax(0, 1fr);
    align-items: start; /* lets the sidebar stick */
    gap: 20px;
    padding-bottom: 20px;
  }
}
```

The bar adds the device's safe areas (such as a phone's home indicator) to its padding. Browsers
report them only when the page asks for the full screen:

```html
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
```

While a BottomNav is in the page at 760px and narrower, toasts sit 96px above the bottom edge
instead of 20px, so they clear it. Your own `--tl-toast-offset` on `:root` still wins.

## Names and words

- The landmarks are named "Pages" (Sidebar) and "Main" (BottomNav); change them with `aria-label`.
- `moreLabel`, `sheetTitle` and `closeLabel` change "More", "All pages" and "Close".

## Look

Both parts are a `--card` fill with a `--border` line. Sidebar links are 40px tall (at least 44px
on touch screens) in 15px text, with a `--secondary` fill on hover, except on touch
screens. A pressed link or tab gets a `--pressed` fill; the current page's link fades its ink toward
the surface instead. Tabs are at least 52px tall, a 20px icon over an 11px label. The More sheet runs edge to edge along the foot of the screen, at
most 82% of its height, with 48px links. It closes by itself if the screen becomes wide, such as
when a phone is turned.
