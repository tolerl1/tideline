import { useState } from "react";
import preview from "../../.storybook/preview.js";
import { PickerChip } from "../../src/index.js";
import { BothSurfaces, Row } from "../support/panel.js";

/** A PickerChip that opens and closes when it's pressed. */
function Toggling(): React.ReactNode {
  const [open, setOpen] = useState(false);
  return (
    <PickerChip expanded={open} onClick={() => setOpen(!open)}>
      This week
    </PickerChip>
  );
}

const meta = preview.meta({
  title: "Forms/PickerChip",
  component: PickerChip,
  parameters: { layout: "padded" },
  args: { children: "This week", expanded: false },
});

/** Try PickerChip's props from the Controls panel. */
export const Playground = meta.story({});

/** Open or closed (press it), one that opens a menu, and disabled. */
export const States = meta.story({
  render: () => (
    <BothSurfaces>
      <Row>
        <Toggling />
        <PickerChip aria-haspopup="menu">All harbors</PickerChip>
        <PickerChip disabled>Crew</PickerChip>
      </Row>
    </BothSurfaces>
  ),
});
