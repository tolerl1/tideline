import { useState } from "react";
import preview from "../../.storybook/preview.js";
import { ChoiceChip } from "../../src/index.js";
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
