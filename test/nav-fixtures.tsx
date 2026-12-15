// Made-up pages shared by the navigation's browser tests.
import type { NavGroup, NavItem } from "../src/components/nav/nav-links.js";

const icon = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
    <circle cx="12" cy="12" r="9" />
  </svg>
);

export const HOME: NavItem = { href: "#home", label: "Home", icon };
export const FILES: NavItem = { href: "#files", label: "Files", icon };
export const PHOTOS: NavItem = { href: "#photos", label: "Photos", icon };
export const TASKS: NavItem = { href: "#tasks", label: "Tasks", icon };
export const CALENDAR: NavItem = { href: "#calendar", label: "Calendar", icon };
export const SETTINGS: NavItem = { href: "#settings", label: "Settings" };

export const GROUPS: NavGroup[] = [
  { items: [HOME] },
  { heading: "Library", items: [FILES, PHOTOS] },
  { heading: "Planning", items: [TASKS, CALENDAR] },
  { heading: "Empty", items: [] },
  { items: [SETTINGS] },
];

export const PAGE_NAMES = ["Home", "Files", "Photos", "Tasks", "Calendar", "Settings"];

export const TABS: NavItem[] = [HOME, FILES, PHOTOS, TASKS];
