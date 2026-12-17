import { useState } from "react";
import preview from "../../.storybook/preview.js";
import {
  Badge,
  SegmentedControl,
  type ChipOption,
  type SegmentedControlProps,
} from "../../src/index.js";
import { BothSurfaces, Row } from "../support/panel.js";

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

/** A SegmentedControl that holds its own choice, starting from `start`. */
function Choosing({
  start,
  ...args
}: Pick<SegmentedControlProps, "legend" | "options"> & { start: string }): React.ReactNode {
  const [value, setValue] = useState(start);
  return <SegmentedControl {...args} value={value} onChange={setValue} />;
}

const meta = preview.meta({
  title: "Forms/SegmentedControl",
  component: SegmentedControl,
  parameters: { layout: "padded" },
  args: { legend: "Sort by", options: SORTS, value: "date", onChange: () => {} },
  render: ({ legend, options }) => <Choosing legend={legend} options={options} start="date" />,
});

/** Try a control's legend and options from the Controls panel. */
export const Playground = meta.story({});

/** One chosen, a disabled option, and a label with a badge. */
export const States = meta.story({
  render: () => (
    <BothSurfaces>
      <Row>
        <Choosing legend="Sort by" options={SORTS} start="date" />
        <Choosing legend="View" options={VIEWS} start="list" />
      </Row>
    </BothSurfaces>
  ),
});
