import { useId, type ReactNode } from "react";
import { hasContent } from "../has-content.js";

/** One page in the navigation. */
export interface NavItem {
  /** The page's address, such as `/files`. It also identifies the page for `current`. */
  href: string;
  /** The page's name. */
  label: ReactNode;
  /** A decorative icon, usually an `<svg>` drawn in `currentColor`. Screen readers skip it. */
  icon?: ReactNode;
}

/** A group of pages, with an optional heading. */
export interface NavGroup {
  /** The group's name, shown above its links. */
  heading?: ReactNode;
  /** The group's pages, in order. A group with none isn't drawn. */
  items: NavItem[];
}

/** What `renderLink` gets: pass all of it to your router's link. */
export interface NavLinkProps {
  /** The page's address. */
  href: string;
  /** tideline's class for the link. */
  className: string;
  /** Set on the current page's link only. */
  "aria-current"?: "page" | undefined;
  /** The link's icon and label. */
  children: ReactNode;
}

/** Draws one navigation link, such as with a router's own link component. */
export type RenderNavLink = (props: NavLinkProps) => ReactNode;

/** An item's icon (hidden from screen readers) and its label. */
export function NavContent({ icon, label }: { icon?: ReactNode; label: ReactNode }): ReactNode {
  return (
    <>
      {icon === undefined || icon === null ? null : (
        <span className="tl-nav-icon" aria-hidden="true">
          {icon}
        </span>
      )}
      <span className="tl-nav-label">{label}</span>
    </>
  );
}

/** One page's link: the app's, from `renderLink`, or a plain `<a>`. */
export function NavLink({
  item,
  current,
  renderLink,
  className,
}: {
  item: NavItem;
  current: string | undefined;
  renderLink: RenderNavLink | undefined;
  className: string;
}): ReactNode {
  const props: NavLinkProps = {
    href: item.href,
    className,
    ...(item.href === current ? { "aria-current": "page" } : {}),
    children: <NavContent icon={item.icon} label={item.label} />,
  };
  return renderLink === undefined ? <a {...props} /> : renderLink(props);
}

/** Every group of pages, for the sidebar and the bottom bar's More sheet. */
export function NavLinks({
  groups,
  current,
  renderLink,
}: {
  groups: NavGroup[];
  current: string | undefined;
  renderLink: RenderNavLink | undefined;
}): ReactNode {
  const id = useId();
  return groups.map((group, index) => {
    if (group.items.length === 0) {
      return null;
    }
    const hasHeading = hasContent(group.heading);
    const headingId = `${id}-${index}`;
    return (
      <div className="tl-nav-group" key={headingId}>
        {hasHeading ? (
          <span className="tl-nav-group__heading" id={headingId}>
            {group.heading}
          </span>
        ) : null}
        {/* Safari drops a list's role when it has no bullets, so say it. */}
        <ul
          role="list"
          className="tl-nav-group__list"
          aria-labelledby={hasHeading ? headingId : undefined}
        >
          {group.items.map((item) => (
            <li key={item.href}>
              <NavLink
                item={item}
                current={current}
                renderLink={renderLink}
                className="tl-nav-link"
              />
            </li>
          ))}
        </ul>
      </div>
    );
  });
}
