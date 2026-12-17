import preview from "../../.storybook/preview.js";
import { ICON_NAMES } from "../../src/components/icon/Icon.js";
import { Icon } from "../../src/index.js";
import { surface } from "../support/surface.js";

const grid: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fill, minmax(6.5rem, 1fr))",
  gap: "var(--space-4)",
  margin: 0,
  padding: 0,
  listStyle: "none",
};
const cell: React.CSSProperties = {
  display: "grid",
  justifyItems: "center",
  gap: "var(--space-2)",
  fontSize: "var(--text-sm)",
};

const meta = preview.meta({
  title: "Data display/Icon",
  component: Icon,
  parameters: { layout: "padded" },
  args: { name: "home" },
});

/** Pick an icon from the Controls panel. */
export const Playground = meta.story({});

/** Every icon with its name, on a card and on the page background. */
export const AllIcons = meta.story({
  render: () => (
    <div style={{ display: "grid", gap: "var(--space-4)" }}>
      {["card", "background"].map((background) => (
        <div key={background} style={surface(background)}>
          <ul style={grid}>
            {ICON_NAMES.map((name) => (
              <li key={name} style={cell}>
                <Icon name={name} />
                {name}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  ),
});
