import preview from "../../.storybook/preview.js";
import { Button, Icon, Tooltip, type ButtonSize, type ButtonVariant } from "../../src/index.js";

const VARIANTS: ButtonVariant[] = [
  "primary",
  "accent",
  "outline",
  "secondary",
  "ghost",
  "danger",
  "link",
];
const SIZES: ButtonSize[] = ["xs", "sm", "md", "lg"];
const LABELS: Record<ButtonVariant, string> = {
  primary: "New trip",
  accent: "Save",
  outline: "Share",
  secondary: "Show more",
  ghost: "Skip",
  danger: "Delete",
  link: "Edit",
};

const row: React.CSSProperties = {
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: "var(--space-3)",
};
const surface = (background: string): React.CSSProperties => ({
  display: "grid",
  gap: "var(--space-4)",
  padding: "var(--space-6)",
  borderRadius: "var(--radius-xl)",
  border: "1px solid var(--border)",
  background: `var(--${background})`,
  color: "var(--foreground)",
});

const meta = preview.meta({
  title: "Components/Button",
  component: Button,
  parameters: { layout: "padded" },
  args: { children: "Save trip", variant: "primary", size: "md" },
});

/** Try every prop from the Controls panel. */
export const Playground = meta.story({});

/** Every variant at rest, on a card and on the page background. */
export const Variants = meta.story({
  render: () => (
    <div style={{ display: "grid", gap: "var(--space-4)" }}>
      <div style={surface("card")}>
        <div style={row}>
          {VARIANTS.map((variant) => (
            <Button key={variant} variant={variant}>
              {LABELS[variant]}
            </Button>
          ))}
        </div>
      </div>
      <div style={surface("background")}>
        <div style={row}>
          {VARIANTS.filter((variant) => variant !== "danger").map((variant) => (
            <Button key={variant} variant={variant}>
              {LABELS[variant]}
            </Button>
          ))}
        </div>
      </div>
    </div>
  ),
});

/** Every size, with labels, icons, and icon-only. On phones each is at least 44px tall. */
export const Sizes = meta.story({
  render: () => (
    <div style={surface("card")}>
      {SIZES.map((size) => (
        <div key={size} style={row}>
          <Button size={size}>{`Size ${size}`}</Button>
          <Button size={size} variant="outline" iconStart={<Icon name="add" />}>
            Add stop
          </Button>
          <Button size={size} variant="secondary" iconEnd={<Icon name="chevron-right" />}>
            Next
          </Button>
          <Tooltip text={`Add, size ${size}`}>
            <Button size={size} variant="ghost" iconOnly aria-label={`Add, size ${size}`}>
              <Icon name="add" />
            </Button>
          </Tooltip>
        </div>
      ))}
    </div>
  ),
});

/** Disabled and invalid, for every variant. Hover, press and Tab through them to see the rest. */
export const States = meta.story({
  render: () => (
    <div style={surface("card")}>
      <div style={row}>
        {VARIANTS.map((variant) => (
          <Button key={variant} variant={variant} disabled>
            {LABELS[variant]}
          </Button>
        ))}
      </div>
      <div style={row}>
        <Button variant="outline" aria-invalid="true" aria-haspopup="listbox">
          Pick a harbor
        </Button>
        <Button variant="outline" aria-haspopup="menu">
          Opens a menu
        </Button>
      </div>
    </div>
  ),
});
