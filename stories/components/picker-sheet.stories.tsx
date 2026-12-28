import { useState } from "react";
import preview from "../../.storybook/preview.js";
import { Checkbox, PickerChip, PickerSheet, type ChipOption } from "../../src/index.js";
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

/** A PickerChip that opens a PickerSheet: tap a chip to mark it, then Apply. */
export const Playground = meta.story({
  render: function Render(args) {
    const [folder, setFolder] = useState("inbox");
    const [open, setOpen] = useState(false);
    return (
      <div style={opener}>
        <PickerChip expanded={open} onClick={() => setOpen(true)}>
          {FOLDERS.find((option) => option.value === folder)?.label}
        </PickerChip>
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

const ALBUMS: ChipOption[] = Array.from({ length: 36 }, (_, index) => ({
  value: `album-${index + 1}`,
  label: `Album ${index + 1}`,
}));

/** More choices than fit the screen: the title, Cancel and Apply stay in view while the chips scroll. */
export const ManyChoices = meta.story({
  args: {
    title: "Move to album",
    legend: "Album",
    options: ALBUMS,
    value: "album-1",
    children: undefined,
  },
  render: function Render(args) {
    const [open, setOpen] = useState(false);
    return (
      <div style={opener}>
        <PickerChip expanded={open} onClick={() => setOpen(true)}>
          Album 1
        </PickerChip>
        <PickerSheet
          {...args}
          open={open}
          onClose={() => setOpen(false)}
          onApply={() => setOpen(false)}
        />
      </div>
    );
  },
});
