import { useState } from "react";
import preview from "../../.storybook/preview.js";
import {
  Badge,
  ChoiceChip,
  ChoiceChipGroup,
  MenuChip,
  SegmentedControl,
  type ChipOption,
} from "../../src/index.js";

const CATEGORIES: ChipOption[] = [
  { value: "gear", label: "Gear" },
  { value: "food", label: "Food and water" },
  { value: "fees", label: "Harbor fees" },
  { value: "repairs", label: "Repairs and spare parts for the long crossing" },
  { value: "fuel", label: "Fuel", disabled: true },
];
const SORTS: ChipOption[] = [
  { value: "date", label: "Date" },
  { value: "name", label: "Name" },
  { value: "size", label: "Size", disabled: true },
];
const VIEWS: ChipOption[] = [
  { value: "list", label: "List" },
  {
    value: "map",
    label: (
      <>
        Map <Badge>New</Badge>
      </>
    ),
  },
];

const surface = (background: string): React.CSSProperties => ({
  display: "grid",
  gap: "var(--space-4)",
  maxInlineSize: "30rem",
  padding: "var(--space-6)",
  borderRadius: "var(--radius-xl)",
  border: "1px solid var(--border)",
  background: `var(--${background})`,
  color: "var(--foreground)",
});
const row: React.CSSProperties = {
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: "var(--space-2)",
};

/** Every chip, holding its own state. */
function AllChips(): React.ReactNode {
  const [open, setOpen] = useState(false);
  const [toggle, setToggle] = useState(true);
  const [category, setCategory] = useState("food");
  const [sort, setSort] = useState("date");
  const [view, setView] = useState("list");
  return (
    <>
      <div style={row}>
        <Badge>Weekly</Badge>
        <Badge>3 stops</Badge>
      </div>
      <div style={row}>
        <MenuChip expanded={open} onClick={() => setOpen(!open)}>
          This week
        </MenuChip>
        <MenuChip aria-haspopup="dialog">All harbors</MenuChip>
        <MenuChip disabled>Crew</MenuChip>
      </div>
      <div style={row}>
        <SegmentedControl legend="Sort by" options={SORTS} value={sort} onChange={setSort} />
        <SegmentedControl legend="View" options={VIEWS} value={view} onChange={setView} />
      </div>
      <ChoiceChip pressed={toggle} onPressedChange={setToggle}>
        Only open harbors
      </ChoiceChip>
      <ChoiceChipGroup
        legend="Category"
        options={CATEGORIES}
        value={category}
        onChange={setCategory}
      />
    </>
  );
}

const meta = preview.meta({
  title: "Components/Chips",
  component: MenuChip,
  parameters: { layout: "padded" },
  args: { children: "This week", expanded: false },
});

/** Try MenuChip's props from the Controls panel. */
export const Playground = meta.story({});

/** Every chip and state, on a card and on the page background. */
export const AllStates = meta.story({
  name: "All states",
  render: () => (
    <div style={{ display: "grid", gap: "var(--space-4)" }}>
      {["card", "background"].map((background) => (
        <div key={background} style={surface(background)}>
          <AllChips />
        </div>
      ))}
    </div>
  ),
});
