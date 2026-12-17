// The made-up pages and fake router that the navigation stories share.
import { useState } from "react";
import { Icon, type NavGroup, type NavItem, type NavLinkProps } from "../../src/index.js";

const HOME: NavItem = {
  href: "/",
  label: "Home",
  icon: <Icon name="home" />,
};
const FILES: NavItem = {
  href: "/files",
  label: "Files",
  icon: <Icon name="folder" />,
};
const PEOPLE: NavItem = {
  href: "/people",
  label: "People",
  icon: <Icon name="user" />,
};
const TASKS: NavItem = {
  href: "/tasks",
  label: "Tasks",
  icon: <Icon name="check" />,
};
const CALENDAR: NavItem = {
  href: "/calendar",
  label: "Calendar",
  icon: <Icon name="calendar" />,
};
const SETTINGS: NavItem = {
  href: "/settings",
  label: "Settings",
  icon: <Icon name="settings" />,
};

/** Every page, in groups. */
export const GROUPS: NavGroup[] = [
  { items: [HOME] },
  { heading: "Library", items: [FILES, PEOPLE] },
  { heading: "Planning", items: [TASKS, CALENDAR] },
  { items: [SETTINGS] },
];
/** The bottom bar's pages. */
export const TABS: NavItem[] = [HOME, FILES, PEOPLE, TASKS];

/** A page as tall as the screen. */
export const page: React.CSSProperties = {
  boxSizing: "border-box",
  minBlockSize: "100vh",
  padding: "var(--space-5)",
  background: "var(--background)",
  color: "var(--foreground)",
};

/**
 * Keeps the current page in state, standing in for a router: links change it, not the address.
 *
 * @param start - The first page's address.
 * @returns The `current` and `renderLink` props for either navigation part.
 */
export function useFakeRouter(start: string | undefined) {
  const [current, setCurrent] = useState(start);
  const renderLink = ({ href, children, ...props }: NavLinkProps): React.ReactNode => (
    <a
      {...props}
      href={href}
      onClick={(event) => {
        event.preventDefault();
        setCurrent(href);
      }}
    >
      {children}
    </a>
  );
  return { current, renderLink };
}

/**
 * One part of the navigation in a box as wide as it usually is. The parts show or hide with the
 * screen's width, and the bar is fixed to its foot, so this overrides both.
 *
 * @param props.width - The box's width.
 * @param props.children - The part to show.
 * @returns The box.
 */
export function NavPreview({ width, children }: { width: string; children: React.ReactNode }) {
  return (
    <div style={{ ...page, minBlockSize: 0 }}>
      <style>{`
        .story-nav :is(.tl-sidebar, .tl-bottom-nav) { display: block; position: static; }
      `}</style>
      <div className="story-nav" style={{ maxInlineSize: width }}>
        {children}
      </div>
    </div>
  );
}
