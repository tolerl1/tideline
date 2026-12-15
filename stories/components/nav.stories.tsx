import { useState } from "react";
import preview from "../../.storybook/preview.js";
import {
  BottomNav,
  Button,
  Card,
  Sidebar,
  Toast,
  type NavGroup,
  type NavItem,
  type NavLinkProps,
  type ToastMessage,
} from "../../src/index.js";

/** A simple line icon. Apps bring their own. */
function Icon({ d }: { d: string }): React.ReactNode {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={d} />
    </svg>
  );
}

const HOME: NavItem = {
  href: "/",
  label: "Home",
  icon: <Icon d="M4 11l8-7 8 7v9h-6v-6h-4v6H4z" />,
};
const FILES: NavItem = {
  href: "/files",
  label: "Files",
  icon: <Icon d="M3 6h7l2 3h9v10H3z" />,
};
const PHOTOS: NavItem = {
  href: "/photos",
  label: "Photos",
  icon: <Icon d="M3 5h18v14H3zM3 16l5-5 5 5 3-3 5 5" />,
};
const TASKS: NavItem = {
  href: "/tasks",
  label: "Tasks",
  icon: <Icon d="M4 12l5 5L20 6" />,
};
const CALENDAR: NavItem = {
  href: "/calendar",
  label: "Calendar",
  icon: <Icon d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4" />,
};
const SETTINGS: NavItem = {
  href: "/settings",
  label: "Settings",
  icon: <Icon d="M4 8h10M18 8h2M4 16h2M10 16h10M16 6v4M8 14v4" />,
};

const GROUPS: NavGroup[] = [
  { items: [HOME] },
  { heading: "Library", items: [FILES, PHOTOS] },
  { heading: "Planning", items: [TASKS, CALENDAR] },
  { items: [SETTINGS] },
];
const TABS: NavItem[] = [HOME, FILES, PHOTOS, TASKS];

const page: React.CSSProperties = {
  boxSizing: "border-box",
  minBlockSize: "100vh",
  padding: "var(--space-5)",
  background: "var(--background)",
  color: "var(--foreground)",
};

/** Keeps the current page in state, standing in for a router: links change it, not the address. */
function useFakeRouter(start: string | undefined) {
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

/** A BottomNav that starts on `start`. */
function Bar({ start }: { start: string }): React.ReactNode {
  const router = useFakeRouter(start);
  return (
    <div style={{ ...page, minBlockSize: "20rem" }}>
      <BottomNav items={TABS} groups={GROUPS} {...router} />
    </div>
  );
}

/** A Sidebar that starts on `current`. */
function Side(args: React.ComponentProps<typeof Sidebar>): React.ReactNode {
  const router = useFakeRouter(args.current);
  return (
    <div style={page}>
      <div style={{ inlineSize: "200px" }}>
        <Sidebar {...args} {...router} />
      </div>
    </div>
  );
}

/** The guideline's page layout, with a toast that clears the bar on phones. */
function Layout(): React.ReactNode {
  const router = useFakeRouter("/files");
  const [message, setMessage] = useState<ToastMessage | null>(null);
  return (
    <>
      <style>{`
        .story-app { padding: 20px 14px calc(120px + env(safe-area-inset-bottom)); }
        @media (min-width: 761px) {
          .story-app {
            display: grid;
            grid-template-columns: 200px minmax(0, 1fr);
            align-items: start;
            gap: 20px;
            padding-bottom: 20px;
          }
        }
      `}</style>
      <div
        className="story-app"
        style={{ background: "var(--background)", color: "var(--foreground)" }}
      >
        <Sidebar groups={GROUPS} header="Workspace" {...router} />
        <main style={{ display: "grid", gap: "var(--space-4)" }}>
          {["Trip notes", "Recipes", "Garden plan", "Reading list", "Packing list"].map((title) => (
            <Card key={title} title={title}>
              <p>Edited yesterday.</p>
              <Button variant="outline" onClick={() => setMessage({ text: `${title} archived` })}>
                Archive
              </Button>
            </Card>
          ))}
        </main>
      </div>
      <BottomNav items={TABS} groups={GROUPS} {...router} />
      <Toast message={message} onDismiss={() => setMessage(null)} />
    </>
  );
}

const meta = preview.meta({
  title: "Components/Navigation",
  component: Sidebar,
  parameters: { layout: "fullscreen" },
  args: { groups: GROUPS, current: "/files", header: "Workspace" },
});

/** The sidebar: every page, in groups. It shows at 761px and wider. */
export const Playground = meta.story({
  render: (args) => <Side {...args} />,
});

/** The bottom bar. It shows at 760px and narrower; More opens every page. */
export const Phone = meta.story({
  globals: { viewport: { value: "mobile1" } },
  parameters: { docs: { story: { inline: false, height: "420px" } } },
  render: () => <Bar start="/files" />,
});

/** On a page that isn't one of the bar's tabs, More is marked as current. */
export const MoreIsCurrent = meta.story({
  globals: { viewport: { value: "mobile1" } },
  parameters: { docs: { story: { inline: false, height: "420px" } } },
  render: () => <Bar start="/calendar" />,
});

/** Both parts in a page: resize to switch between them, and archive something to see a toast. */
export const PageLayout = meta.story({
  render: () => <Layout />,
});
