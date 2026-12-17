import { useState } from "react";
import preview from "../../.storybook/preview.js";
import { ChoiceChipGroup, type ChipOption } from "../../src/index.js";
import { BothSurfaces, Panel } from "../support/panel.js";

const CATEGORIES: ChipOption[] = [
  { value: "gear", label: "Gear" },
  { value: "food", label: "Food and water" },
  { value: "fees", label: "Harbor fees" },
  { value: "repairs", label: "Repairs and spare parts for the long crossing" },
  { value: "fuel", label: "Fuel", disabled: true },
];

/** A group that holds its own choice. */
function Categories(args: Partial<React.ComponentProps<typeof ChoiceChipGroup>>): React.ReactNode {
  const [category, setCategory] = useState("food");
  return (
    <ChoiceChipGroup
      legend="Category"
      options={CATEGORIES}
      {...args}
      value={category}
      onChange={setCategory}
    />
  );
}

const meta = preview.meta({
  title: "Forms/ChoiceChipGroup",
  component: ChoiceChipGroup,
  parameters: { layout: "padded" },
  args: { legend: "Category", options: CATEGORIES, value: "food", onChange: () => {} },
  render: (args) => (
    <Panel>
      <Categories {...args} />
    </Panel>
  ),
});

/** Try a group's legend and options from the Controls panel. */
export const Playground = meta.story({});

/** One chosen, a long label that wraps, and a disabled option. */
export const States = meta.story({
  render: () => (
    <BothSurfaces>
      <Categories />
    </BothSurfaces>
  ),
});
