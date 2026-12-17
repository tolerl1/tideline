import { useState } from "react";
import preview from "../../.storybook/preview.js";
import { MenuChip } from "../../src/index.js";
import { BothSurfaces, Row } from "../support/panel.js";

/** A MenuChip that opens and closes when it's pressed. */
function Toggling(): React.ReactNode {
  const [open, setOpen] = useState(false);
  return (
    <MenuChip expanded={open} onClick={() => setOpen(!open)}>
      This week
    </MenuChip>
  );
}

const meta = preview.meta({
  title: "Actions/MenuChip",
  component: MenuChip,
  parameters: { layout: "padded" },
  args: { children: "This week", expanded: false },
});

/** Try MenuChip's props from the Controls panel. */
export const Playground = meta.story({});

/** Open or closed (press it), one that opens a sheet, and disabled. */
export const States = meta.story({
  render: () => (
    <BothSurfaces>
      <Row>
        <Toggling />
        <MenuChip aria-haspopup="dialog">All harbors</MenuChip>
        <MenuChip disabled>Crew</MenuChip>
      </Row>
    </BothSurfaces>
  ),
});
