import preview from "../../.storybook/preview.js";
import { BottomNav } from "../../src/index.js";
import { GROUPS, NavPreview, TABS, page, useFakeRouter } from "../support/nav.js";

/** A BottomNav that starts on `current`. */
function Bar(args: React.ComponentProps<typeof BottomNav>): React.ReactNode {
  const router = useFakeRouter(args.current);
  return (
    <div style={{ ...page, minBlockSize: "20rem" }}>
      <BottomNav {...args} {...router} />
    </div>
  );
}

const meta = preview.meta({
  title: "Navigation/BottomNav",
  component: BottomNav,
  parameters: { layout: "fullscreen" },
  args: { items: TABS, groups: GROUPS, current: "/files" },
});

/** The bottom bar. It shows at 760px and narrower; More opens every page. */
export const Playground = meta.story({
  globals: { viewport: { value: "mobile1" } },
  render: (args) => <Bar {...args} />,
});

/** The bottom bar at any screen width, for the docs page. More opens its sheet on phones only. */
export const Preview = meta.story({
  render: function Render(args) {
    const router = useFakeRouter(args.current);
    return (
      <NavPreview width="390px">
        <BottomNav {...args} {...router} />
      </NavPreview>
    );
  },
});

/** On a page that isn't one of the bar's tabs, More is marked as current. */
export const MoreIsCurrent = meta.story({
  args: { current: "/calendar" },
  globals: { viewport: { value: "mobile1" } },
  render: (args) => <Bar {...args} />,
});
