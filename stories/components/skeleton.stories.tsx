import preview from "../../.storybook/preview.js";
import { Skeleton } from "../../src/index.js";
import { surface } from "../support/surface.js";

const meta = preview.meta({
  title: "Feedback/Skeleton",
  component: Skeleton,
  parameters: { layout: "padded" },
  args: { shape: "text", lines: 3 },
});

/** Try a skeleton's shape, lines and size from the Controls panel. */
export const Playground = meta.story({});

/** Every shape, on a card and on the page background. */
export const Shapes = meta.story({
  render: () => (
    <div style={{ display: "grid", gap: "var(--space-4)" }}>
      {["card", "background"].map((background) => (
        <div key={background} style={surface(background)}>
          <div style={{ display: "flex", gap: "var(--space-3)", alignItems: "center" }}>
            <Skeleton shape="circle" />
            <div style={{ flex: 1 }}>
              <Skeleton lines={2} />
            </div>
          </div>
          <Skeleton shape="block" height="8rem" />
          <Skeleton width="10rem" />
        </div>
      ))}
    </div>
  ),
});
