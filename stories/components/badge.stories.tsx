import preview from "../../.storybook/preview.js";
import { Badge } from "../../src/index.js";
import { BothSurfaces, Row } from "../support/panel.js";

const meta = preview.meta({
  title: "Data display/Badge",
  component: Badge,
  parameters: { layout: "padded" },
  args: { children: "Weekly" },
});

/** Try a Badge's text from the Controls panel. */
export const Playground = meta.story({});

/** A type and a count. */
export const Examples = meta.story({
  render: () => (
    <BothSurfaces>
      <Row>
        <Badge>Weekly</Badge>
        <Badge>3 stops</Badge>
      </Row>
    </BothSurfaces>
  ),
});
