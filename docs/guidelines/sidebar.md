# Sidebar

A sidebar lists every page of an app, in groups, beside the content. It shows at 761px and wider; on
narrower screens, [`BottomNav`](bottom-nav.md) takes over, so render both.

```tsx
import { Icon, Sidebar } from "@tolerl1/tideline";
import "@tolerl1/tideline/tokens.css";
import "@tolerl1/tideline/components.css";

<Sidebar
  groups={[
    { items: [{ href: "/", label: "Home", icon: <Icon name="home" /> }] },
    {
      heading: "Library",
      items: [{ href: "/files", label: "Files", icon: <Icon name="folder" /> }],
    },
  ]}
  current="/files"
  header="Workspace"
/>;
```

For groups, the current page, router links, icons and the page layout, see [Page navigation](nav.md).

- **Its landmark is named "Pages".** Change it with `aria-label`.
- **It sticks** 20px from the top of the screen as the page scrolls, and a long one scrolls inside, 20px
  from the foot. Both count from the device's safe areas, such as a tablet's status bar.
- **Links** are 40px tall (at least 44px on touch screens) in 15px text, with a `--secondary` fill on
  hover, except on touch screens.
