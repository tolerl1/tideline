# Page navigation

[`Sidebar`](sidebar.md) and [`BottomNav`](bottom-nav.md) are one navigation for two screen sizes.
Sidebar lists every page, in groups, at 761px and wider. BottomNav is a bar along the foot of the
screen at 760px and narrower: a few main pages, plus More, which opens every page in a sheet. Render
both; CSS shows the one that fits, and the other is out of reach of the keyboard and screen readers.
This page has the advice they share.

```tsx
import { BottomNav, Icon, Sidebar, type NavGroup, type NavItem } from "@tolerl1/tideline";

const home: NavItem = { href: "/", label: "Home", icon: <Icon name="home" /> };
const files: NavItem = { href: "/files", label: "Files", icon: <Icon name="folder" /> };
const tasks: NavItem = { href: "/tasks", label: "Tasks", icon: <Icon name="check" /> };
const people: NavItem = { href: "/people", label: "People", icon: <Icon name="user" /> };
const settings: NavItem = { href: "/settings", label: "Settings", icon: <Icon name="settings" /> };

const groups: NavGroup[] = [
  { items: [home] },
  { heading: "Library", items: [files, tasks, people] },
  { items: [settings] },
];

<Sidebar groups={groups} current="/files" header="Workspace" />
<BottomNav items={[home, files, tasks]} groups={groups} current="/files" />;
```

To switch between panels on one page, use [`Tabs`](tabs.md) instead.

## Pages and groups

- **Give both parts the same `groups`,** so every page is reachable on every screen, unless they all fit in the bar.
- **Headings are optional.** Leave a page that stands alone, such as Home or Settings, in a group
  without one. A group with no items isn't drawn.
- **With four pages or fewer, all of them fit in the bar:** leave `groups` out of `BottomNav`, and it has no More.
- **Phones don't show the `header`.** Put the app's name in the page's `<title>`, after the page's own: "Files ·
  Workspace".

## The current page

- **The app says which page is current.** Pass its `href` as `current`, exactly as it is in your
  items. tideline doesn't read the address bar.
- **On a sub-page, pass its parent.** On `/files/42`, pass `current="/files"`.
- The current link gets `aria-current="page"`, so screen readers announce it.
- In the sidebar and the More sheet the current page is the ink inversion: a `--foreground` fill
  with `--card` text. Pressing it fades its ink toward the surface.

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
- **Move focus to the new page.** After your router changes the page, scroll to the top and move focus to its main heading
  so keyboard and screen reader users start there. Give the heading `tabindex="-1"` (`tabIndex={-1}`
  in React): your code can focus it, and Tab still skips it. Hide its focus ring, after a tap or a key: it
  isn't a control, so a ring there says there's something to press. A [`Sheet`](sheet.md)'s title does the
  same. Every link and button keeps its ring.

  ```css
  h1[tabindex="-1"]:focus {
    outline: none;
  }
  ```

## Icons

Use [`Icon`](icon.md), or your own `<svg>` drawn the same way. It's shown at 20px and hidden
from screen readers, so the label must say it all.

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
  padding: calc(var(--space-5) + env(safe-area-inset-top))
    max(var(--space-4), env(safe-area-inset-right)) calc(120px + env(safe-area-inset-bottom))
    max(var(--space-4), env(safe-area-inset-left));
}

@media (min-width: 761px) {
  .app {
    display: grid;
    grid-template-columns: 200px minmax(0, 1fr);
    align-items: start; /* lets the sidebar stick */
    gap: var(--space-5);
    padding-bottom: calc(var(--space-5) + env(safe-area-inset-bottom));
  }
}
```

The safe areas keep the page clear of a phone's status bar, camera and home indicator. They count only
when the page asks for the full screen, with `viewport-fit=cover` in its viewport tag; see
[Safe areas and toasts](bottom-nav.md).

For what goes inside `<main>`, see [Page layouts](layouts.md).

## Look

Both parts are a `--card` fill with a `--border` line. A pressed link or tab gets a `--pressed` fill.
