import { useState } from "react";
import preview from "../../.storybook/preview.js";
import { BottomNav, Button, Card, Sidebar, Toast, type ToastMessage } from "../../src/index.js";
import { GROUPS, NavPreview, TABS, page, useFakeRouter } from "../support/nav.js";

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
        .story-app {
          padding: calc(var(--space-5) + env(safe-area-inset-top)) max(var(--space-4), env(safe-area-inset-right))
            calc(120px + env(safe-area-inset-bottom)) max(var(--space-4), env(safe-area-inset-left));
        }
        @media (min-width: 761px) {
          .story-app {
            display: grid;
            grid-template-columns: 200px minmax(0, 1fr);
            align-items: start;
            gap: var(--space-5);
            padding-bottom: calc(var(--space-5) + env(safe-area-inset-bottom));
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
  title: "Navigation/Sidebar",
  component: Sidebar,
  parameters: { layout: "fullscreen" },
  args: { groups: GROUPS, current: "/files", header: "Workspace" },
});

/** The sidebar: every page, in groups. It shows at 761px and wider. */
export const Playground = meta.story({
  render: (args) => <Side {...args} />,
});

/** The sidebar at any screen width, for the docs page. */
export const Preview = meta.story({
  render: function Render(args) {
    const router = useFakeRouter(args.current);
    return (
      <NavPreview width="200px">
        <Sidebar {...args} {...router} />
      </NavPreview>
    );
  },
});

/** With BottomNav in a page: resize to switch between them, and archive something to see a toast. */
export const PageLayout = meta.story({
  render: () => <Layout />,
});
