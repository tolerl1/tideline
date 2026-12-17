import preview from "../../.storybook/preview.js";
import { Switch } from "../../src/index.js";
import { BothSurfaces, Panel } from "../support/panel.js";

const meta = preview.meta({
  title: "Forms/Switch",
  component: Switch,
  parameters: { layout: "padded" },
  args: { label: "Notifications", hint: "On this device only." },
  render: (args) => (
    <Panel>
      <Switch {...args} />
    </Panel>
  ),
});

/** Try a Switch's label and hint from the Controls panel. */
export const Playground = meta.story({});

/** On, off and disabled, lined up as a list of settings. */
export const States = meta.story({
  render: () => (
    <BothSurfaces>
      <div>
        <Switch label="Notifications" hint="On this device only." defaultChecked />
        <Switch label="Play sounds" />
        <Switch label="Off and disabled" disabled />
        <Switch label="On and disabled" disabled defaultChecked />
      </div>
    </BothSurfaces>
  ),
});
