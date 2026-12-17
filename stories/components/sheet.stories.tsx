import { useState } from "react";
import preview from "../../.storybook/preview.js";
import { Button, Field, Input, Sheet } from "../../src/index.js";
import { opener } from "../support/surface.js";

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
    <div style={opener}>
      <Button variant="outline" onClick={() => setOpen(true)}>
        {label}
      </Button>
      {sheet(open, () => setOpen(false))}
    </div>
  );
}

const meta = preview.meta({
  title: "Overlays/Sheet",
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
