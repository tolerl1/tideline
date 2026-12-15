import { useState } from "react";
import preview from "../../.storybook/preview.js";
import {
  BottomNav,
  Button,
  Card,
  Icon,
  Sidebar,
  Toast,
  type NavGroup,
  type NavItem,
  type NavLinkProps,
  type ToastMessage,
} from "../../src/index.js";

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

const GROUPS: NavGroup[] = [
  { items: [HOME] },
  { heading: "Library", items: [FILES, PEOPLE] },
  { heading: "Planning", items: [TASKS, CALENDAR] },
  { items: [SETTINGS] },
];
const TABS: NavItem[] = [HOME, FILES, PEOPLE, TASKS];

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

/**
 * One part of the navigation in a box as wide as it usually is. The parts show or hide with the
 * screen's width, and the bar is fixed to its foot, so this story overrides both.
 */
function Preview({ width, children }: { width: string; children: React.ReactNode }) {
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

/** The sidebar at any screen width, for the docs page. */
export const SidebarPreview = meta.story({
  render: function Render(args) {
    const router = useFakeRouter(args.current);
    return (
      <Preview width="200px">
        <Sidebar {...args} {...router} />
      </Preview>
    );
  },
});

/** The bottom bar at any screen width, for the docs page. More opens its sheet on phones only. */
export const BottomNavPreview = meta.story({
  render: function Render() {
    const router = useFakeRouter("/files");
    return (
      <Preview width="390px">
        <BottomNav items={TABS} groups={GROUPS} {...router} />
      </Preview>
    );
  },
});

/** The bottom bar. It shows at 760px and narrower; More opens every page. */
export const Phone = meta.story({
  globals: { viewport: { value: "mobile1" } },
  render: () => <Bar start="/files" />,
});

/** On a page that isn't one of the bar's tabs, More is marked as current. */
export const MoreIsCurrent = meta.story({
  globals: { viewport: { value: "mobile1" } },
  render: () => <Bar start="/calendar" />,
});

/** Both parts in a page: resize to switch between them, and archive something to see a toast. */
export const PageLayout = meta.story({
  render: () => <Layout />,
});
