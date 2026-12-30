import type { ComponentPropsWithRef, ReactNode } from "react";
import { hasContent } from "../has-content.js";
import { withClass } from "../class-name.js";
import { NavLinks, type NavGroup, type RenderNavLink } from "./nav-links.js";

/** Props for `Sidebar`. Every native `<nav>` prop is accepted too. */
export interface SidebarProps extends Omit<ComponentPropsWithRef<"nav">, "children"> {
  /** Every page, in groups: `{ heading?, items: { href, label, icon? }[] }[]`. */
  groups: NavGroup[];
  /** The current page's `href`, exactly as it is in `groups`. */
  current?: string | undefined;
  /** Draws each link, such as with your router's link. A plain `<a>` unless set. */
  renderLink?: RenderNavLink | undefined;
  /** Content above the links, such as the app's logo and name. */
  header?: ReactNode;
  /** The navigation's name for screen readers: "Pages" unless set. */
  "aria-label"?: string | undefined;
}

/**
 * The app's main navigation at 761px and wider: every page, in groups. It's hidden at 760px and
 * narrower, where `BottomNav` takes over, so render both.
 *
 * @param props - See `SidebarProps`.
 * @returns The sidebar.
 */
export function Sidebar({
  groups,
  current,
  renderLink,
  header,
  "aria-label": ariaLabel = "Pages",
  className,
  ...rest
}: SidebarProps): ReactNode {
  return (
    <nav {...rest} aria-label={ariaLabel} className={withClass("tl-sidebar", className)}>
      {hasContent(header) ? <div className="tl-sidebar__header">{header}</div> : null}
      <NavLinks groups={groups} current={current} renderLink={renderLink} />
    </nav>
  );
}
