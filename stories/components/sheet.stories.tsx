import { useState } from "react";
import preview from "../../.storybook/preview.js";
import {
  Button,
  Field,
  Input,
  MenuChip,
  PickerSheet,
  Sheet,
  type ChipOption,
} from "../../src/index.js";

const page: React.CSSProperties = {
  display: "flex",
  flexWrap: "wrap",
  gap: "var(--space-3)",
  padding: "var(--space-6)",
  background: "var(--background)",
  color: "var(--foreground)",
};

const FOLDERS: ChipOption[] = [
  { value: "inbox", label: "Inbox" },
  { value: "projects", label: "Projects" },
  { value: "archive", label: "Archive" },
  { value: "photos", label: "Photos" },
  { value: "recipes", label: "Recipes and meal plans for the whole week" },
  { value: "shared", label: "Shared", disabled: true },
];

/** A button that opens a sheet built by `sheet`. */
function Opener({
  label,
  sheet,
}: {
  label: string;
  sheet: (open: boolean, close: () => void) => React.ReactNode;
}): React.ReactNode {
  const [open, setOpen] = useState(false);
  return (
    <div style={page}>
      <Button variant="outline" onClick={() => setOpen(true)}>
        {label}
      </Button>
      {sheet(open, () => setOpen(false))}
    </div>
  );
}

const meta = preview.meta({
  title: "Components/Sheet",
  component: Sheet,
  parameters: { layout: "fullscreen" },
  args: {
    open: false,
    onClose: () => {},
    title: "Rename file",
    description: "The new name shows everywhere the file is shared.",
    children: "Names can be up to 80 characters.",
  },
});

/** Try Sheet's props from the Controls panel; the button opens it. */
export const Playground = meta.story({
  render: (args) => (
    <Opener
      label="Open sheet"
      sheet={(open, close) => <Sheet {...args} open={open} onClose={close} />}
    />
  ),
});

/** A short form with Cancel and Save. */
export const Form = meta.story({
  render: () => (
    <Opener
      label="Rename file"
      sheet={(open, close) => (
        <Sheet
          open={open}
          onClose={close}
          title="Rename file"
          description="The new name shows everywhere the file is shared."
          actions={
            <>
              <Button variant="outline" size="lg" onClick={close}>
                Cancel
              </Button>
              <Button variant="accent" size="lg" onClick={close}>
                Save
              </Button>
            </>
          }
        >
          <Field label="Name" hint="Up to 80 characters.">
            <Input defaultValue="Trip notes" />
          </Field>
        </Sheet>
      )}
    />
  ),
});

/** A MenuChip that opens a PickerSheet: tap a chip to mark it, then Apply. */
export const Picker = meta.story({
  render: function Render() {
    const [folder, setFolder] = useState("inbox");
    const [open, setOpen] = useState(false);
    return (
      <div style={page}>
        <MenuChip aria-haspopup="dialog" expanded={open} onClick={() => setOpen(true)}>
          {FOLDERS.find((option) => option.value === folder)?.label}
        </MenuChip>
        <PickerSheet
          open={open}
          onClose={() => setOpen(false)}
          title="Move to folder"
          description="Two files selected."
          legend="Folder"
          options={FOLDERS}
          value={folder}
          onApply={(next) => {
            setFolder(next);
            setOpen(false);
          }}
        >
          <label
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.625rem",
              minBlockSize: "2.75rem",
            }}
          >
            <input type="checkbox" /> Keep a copy here
          </label>
        </PickerSheet>
      </div>
    );
  },
});

/** Content taller than the screen scrolls inside the panel. */
export const LongContent = meta.story({
  render: () => (
    <Opener
      label="Open long sheet"
      sheet={(open, close) => (
        <Sheet
          open={open}
          onClose={close}
          title="What's new"
          actions={
            <Button variant="primary" size="lg" onClick={close}>
              Done
            </Button>
          }
        >
          {Array.from({ length: 30 }, (_, index) => (
            <p key={index}>Change {index + 1}: a small improvement to how lists load.</p>
          ))}
        </Sheet>
      )}
    />
  ),
});
