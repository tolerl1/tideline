import { useState } from "react";
import preview from "../../.storybook/preview.js";
import { ChoiceChip, ChoiceChipGroup, type ChipOption } from "../../src/index.js";
import { BothSurfaces, Row } from "../support/panel.js";

/** A ChoiceChip that holds its own state. */
function Toggle({ start, children }: { start: boolean; children: string }): React.ReactNode {
  const [pressed, setPressed] = useState(start);
  return (
    <ChoiceChip pressed={pressed} onPressedChange={setPressed}>
      {children}
    </ChoiceChip>
  );
}

const CATEGORIES: ChipOption[] = [
  { value: "gear", label: "Gear" },
  { value: "food", label: "Food and water" },
  { value: "fees", label: "Harbor fees" },
  { value: "repairs", label: "Repairs and spare parts for the long crossing" },
  { value: "fuel", label: "Fuel", disabled: true },
];

/** A group that holds its own choice. */
function Categories(): React.ReactNode {
  const [category, setCategory] = useState("food");
  return (
    <ChoiceChipGroup
      legend="Category"
      options={CATEGORIES}
      value={category}
      onChange={setCategory}
    />
  );
}

const meta = preview.meta({
  title: "Forms/ChoiceChip",
  component: ChoiceChip,
  parameters: { layout: "padded" },
  args: { children: "Only open harbors", pressed: true },
});

/** Try ChoiceChip's props from the Controls panel. */
export const Playground = meta.story({});

/** On, off and disabled. */
export const States = meta.story({
  render: () => (
    <BothSurfaces>
      <Row>
        <Toggle start>Only open harbors</Toggle>
        <Toggle start={false}>Only with fuel</Toggle>
        <ChoiceChip pressed={false} disabled>
          Only nearby
        </ChoiceChip>
      </Row>
    </BothSurfaces>
  ),
});

/** A `ChoiceChipGroup`: one chosen, a long label that wraps, and a disabled option. */
export const Group = meta.story({
  render: () => (
    <BothSurfaces>
      <Categories />
    </BothSurfaces>
  ),
});
