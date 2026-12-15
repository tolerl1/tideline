import preview from "../../.storybook/preview.js";
import { Button, Icon, Tooltip, type TooltipPlacement } from "../../src/index.js";
import { surface } from "../support/surface.js";

const PLACEMENTS: TooltipPlacement[] = ["top", "bottom", "start", "end"];

const row: React.CSSProperties = {
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: "var(--space-3)",
};

const meta = preview.meta({
  title: "Components/Tooltip",
  component: Tooltip,
  parameters: { layout: "padded" },
  args: {
    text: "Adds a stop to the end of this trip.",
    placement: "top",
    children: <Button>Add stop</Button>,
  },
});

/** Rest the pointer on the button, or reach it with Tab. Escape hides the tooltip. */
export const Playground = meta.story({});

/** The tooltip repeats each button's `aria-label`, on a card and on the page background. */
export const IconOnly = meta.story({
  render: () => (
    <div style={{ display: "grid", gap: "var(--space-4)" }}>
      {["card", "background"].map((background) => (
        <div key={background} style={surface(background)}>
          <div style={row}>
            <Tooltip text="Edit">
              <Button variant="ghost" iconOnly aria-label="Edit">
                <Icon name="edit" />
              </Button>
            </Tooltip>
            <Tooltip text="Copy">
              <Button variant="ghost" iconOnly aria-label="Copy">
                <Icon name="copy" />
              </Button>
            </Tooltip>
            <Tooltip text="Settings">
              <Button variant="outline" iconOnly aria-label="Settings">
                <Icon name="settings" />
              </Button>
            </Tooltip>
          </div>
        </div>
      ))}
    </div>
  ),
});

/** The button says what it does; the tooltip adds a detail, which screen readers hear too. */
export const Description = meta.story({
  render: () => (
    <div style={surface("card")}>
      <div style={row}>
        <Tooltip text="Makes a new trip with the same stops and notes, but no dates.">
          <Button variant="outline">Copy trip</Button>
        </Tooltip>
      </div>
    </div>
  ),
});

/** Each side. On a narrow screen, the ones at the start and end may move above or below. */
export const Placements = meta.story({
  render: () => (
    <div style={surface("card")}>
      <div
        style={{
          display: "grid",
          justifyItems: "center",
          gap: "var(--space-8)",
          paddingBlock: "var(--space-8)",
        }}
      >
        {PLACEMENTS.map((placement) => (
          <Tooltip key={placement} text={`On the ${placement} side`} placement={placement}>
            <Button variant="outline">{placement}</Button>
          </Tooltip>
        ))}
      </div>
    </div>
  ),
});

/** Buttons against both sides of the page: the tooltip shifts or flips to stay on screen. */
export const ScreenEdge = meta.story({
  parameters: { layout: "fullscreen" },
  render: () => (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        paddingBlock: "var(--space-12)",
        background: "var(--background)",
      }}
    >
      <Tooltip text="Goes back to the list of every trip you planned">
        <Button variant="outline" iconOnly aria-label="Back">
          <Icon name="chevron-left" />
        </Button>
      </Tooltip>
      <Tooltip text="Goes on to the next trip in the list" placement="end">
        <Button variant="outline" iconOnly aria-label="Next">
          <Icon name="chevron-right" />
        </Button>
      </Tooltip>
    </div>
  ),
});
