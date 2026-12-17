import { useState } from "react";
import preview from "../../.storybook/preview.js";
import { Checkbox, MenuChip, PickerSheet, type ChipOption } from "../../src/index.js";
import { opener } from "../support/surface.js";

const FOLDERS: ChipOption[] = [
  { value: "inbox", label: "Inbox" },
  { value: "projects", label: "Projects" },
  { value: "archive", label: "Archive" },
  { value: "photos", label: "Photos" },
  { value: "recipes", label: "Recipes and meal plans for the whole week" },
  { value: "shared", label: "Shared", disabled: true },
];

const meta = preview.meta({
  title: "Overlays/PickerSheet",
  component: PickerSheet,
  parameters: { layout: "fullscreen" },
  args: {
    open: false,
    onClose: () => {},
    title: "Move to folder",
    description: "Two files selected.",
    legend: "Folder",
    options: FOLDERS,
    value: "inbox",
    onApply: () => {},
    children: <Checkbox label="Keep a copy here" />,
  },
  argTypes: { children: { control: false } },
});

/** A MenuChip that opens a PickerSheet: tap a chip to mark it, then Apply. */
export const Playground = meta.story({
  render: function Render(args) {
    const [folder, setFolder] = useState("inbox");
    const [open, setOpen] = useState(false);
    return (
      <div style={opener}>
        <MenuChip aria-haspopup="dialog" expanded={open} onClick={() => setOpen(true)}>
          {FOLDERS.find((option) => option.value === folder)?.label}
        </MenuChip>
        <PickerSheet
          {...args}
          open={open}
          onClose={() => setOpen(false)}
          value={folder}
          onApply={(next) => {
            setFolder(next);
            setOpen(false);
          }}
        />
      </div>
    );
  },
});
