// Disabled controls in a real browser: hovering one changes nothing (D-066).
import "../tokens.css";
import "../components.css";
import { render } from "vitest-browser-react";
import { describe, expect, it } from "vitest";
import { sequentially, whileForced } from "../../test/states.js";
import { Button, type ButtonVariant } from "./button/Button.js";
import { ChoiceChip } from "./chips/ChoiceChip.js";
import { MenuChip } from "./chips/MenuChip.js";
import { SegmentedControl } from "./chips/SegmentedControl.js";
import { Input } from "./field/Input.js";
import { Select } from "./field/Select.js";
import { Textarea } from "./field/Textarea.js";

// Read final state colors, not values partway through a transition.
const noTransitions = document.createElement("style");
noTransitions.textContent = "*, *::before, *::after { transition: none !important; }";
document.head.append(noTransitions);

const VARIANTS: ButtonVariant[] = [
  "primary",
  "accent",
  "outline",
  "secondary",
  "ghost",
  "danger",
  "link",
];

/** What hover could change on a control. */
function look(element: Element): Record<string, string> {
  const style = getComputedStyle(element);
  return {
    background: style.backgroundColor,
    border: [
      style.borderTopColor,
      style.borderRightColor,
      style.borderBottomColor,
      style.borderLeftColor,
    ].join(" "),
    color: style.color,
    decoration: style.textDecorationLine,
  };
}

describe("disabled controls", () => {
  it("look the same when hovered", async () => {
    const screen = await render(
      <>
        {VARIANTS.map((variant) => (
          <Button key={variant} variant={variant} disabled data-testid="control">
            {variant}
          </Button>
        ))}
        <MenuChip disabled data-testid="control">
          This week
        </MenuChip>
        <ChoiceChip disabled data-testid="control">
          Unread
        </ChoiceChip>
        <ChoiceChip disabled pressed data-testid="control">
          Starred
        </ChoiceChip>
        <SegmentedControl
          legend="Sort by"
          value="date"
          onChange={() => {}}
          options={[
            { value: "date", label: "Date" },
            { value: "name", label: "Name", disabled: true },
          ]}
        />
        <Input aria-label="Name" disabled data-testid="control" />
        <Textarea aria-label="Note" disabled data-testid="control" />
        <Select aria-label="Size" disabled data-testid="control">
          <option>Small</option>
        </Select>
      </>,
    );
    const controls = [
      ...screen.getByTestId("control").elements(),
      screen.getByRole("button", { name: "Name" }).element(),
    ];
    expect(controls).toHaveLength(VARIANTS.length + 7);
    const changed = await sequentially(controls, async (control) => {
      const rest = look(control);
      const hovered = await whileForced(control, ["hover"], () => look(control));
      return { control: control.textContent || control.tagName, rest, hovered };
    });
    for (const { control, rest, hovered } of changed) {
      expect({ control, ...hovered }).toEqual({ control, ...rest });
    }
  });
});
