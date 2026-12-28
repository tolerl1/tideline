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

/** Marks a field as the sheet's starting place. React's `autoFocus` doesn't do this. */
const startHere = (field: HTMLInputElement | null): void => field?.setAttribute("autofocus", "");

/** A short form with Cancel and Save. Its one field is marked, so focus starts there, not on the title. */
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
            <Input ref={startHere} defaultValue="Trip notes" />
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

/** One trail's report, as a table row would hold it. */
const TRAIL = [
  ["Region", "Olympics"],
  ["Difficulty", "Moderate"],
  ["Status", "Snow"],
  ["Last report", "Dec 18"],
  ["Distance", "4.2 mi"],
];

/**
 * A drawer at the end edge with one trail's details and its actions. The × closes it; on a phone it
 * fills the screen.
 */
export const Drawer = meta.story({
  render: () => (
    <Opener
      label="Open trail"
      sheet={(open, close) => (
        <Sheet
          open={open}
          onClose={close}
          placement="end"
          title="Cedar Hollow Trail"
          closeLabel="Close details"
          actions={
            <>
              <Button variant="outline" size="lg" onClick={close}>
                Edit
              </Button>
              <Button variant="danger" size="lg" onClick={close}>
                Delete
              </Button>
            </>
          }
        >
          <dl
            style={{
              display: "grid",
              gridTemplateColumns: "auto 1fr",
              gap: "var(--space-2) var(--space-4)",
              margin: 0,
            }}
          >
            {TRAIL.map(([name, value]) => (
              <div key={name} style={{ display: "contents" }}>
                <dt style={{ color: "var(--muted-foreground)" }}>{name}</dt>
                <dd style={{ margin: 0 }}>{value}</dd>
              </div>
            ))}
          </dl>
        </Sheet>
      )}
    />
  ),
});

/**
 * A confirmation before something that's hard to take back: `role="alertdialog"`, Cancel focused. On a
 * phone its buttons stack full width, Delete on top; from 601px they sit side by side.
 */
export const Confirmation = meta.story({
  render: () => (
    <Opener
      label="Delete 2 trails"
      sheet={(open, close) => (
        <Sheet
          open={open}
          onClose={close}
          role="alertdialog"
          title="Delete 2 trails?"
          description="You can undo this right after it's deleted."
          actions={
            <>
              <Button variant="outline" size="lg" onClick={close}>
                Cancel
              </Button>
              <Button variant="danger" size="lg" onClick={close}>
                Delete
              </Button>
            </>
          }
        />
      )}
    />
  ),
});

/** An edit form in a drawer: focus starts on its title, and Cancel and Save stay in view. */
export const EditDrawer = meta.story({
  render: () => (
    <Opener
      label="Edit trail"
      sheet={(open, close) => (
        <Sheet
          open={open}
          onClose={close}
          placement="end"
          title="Edit Cedar Hollow Trail"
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
          <div style={{ display: "grid", gap: "var(--space-4)" }}>
            <Field label="Region">
              <Input defaultValue="Olympics" />
            </Field>
            <Field label="Difficulty">
              <Input defaultValue="Moderate" />
            </Field>
            <Field label="Status">
              <Input defaultValue="Snow" />
            </Field>
          </div>
        </Sheet>
      )}
    />
  ),
});

/** The fields of a long form, with what each starts with. */
const EVENT = [
  ["Name", "Garden day"],
  ["Place", "Riverside Park"],
  ["Meeting point", "The north gate"],
  ["Starts", "9:00"],
  ["Ends", "13:00"],
  ["Host", "Sam"],
  ["Phone", "555 0100"],
  ["Places", "24"],
  ["What to bring", "Gloves and water"],
  ["Lunch", "Soup and bread"],
  ["If it rains", "The hall next door"],
];

/** A form taller than the screen: the title and the buttons stay in view while the fields scroll between them. */
export const LongForm = meta.story({
  render: () => (
    <Opener
      label="Edit event"
      sheet={(open, close) => (
        <Sheet
          open={open}
          onClose={close}
          title="Edit event"
          description="Everyone who signed up sees the changes."
          actions={
            <>
              <Button variant="outline" size="lg" onClick={close}>
                Cancel
              </Button>
              <Button variant="accent" size="lg" type="submit" form="event">
                Save
              </Button>
            </>
          }
        >
          <form
            id="event"
            style={{ display: "grid", gap: "var(--space-5)" }}
            onSubmit={(event) => {
              event.preventDefault();
              close();
            }}
          >
            {EVENT.map(([label, value]) => (
              <Field key={label} label={label}>
                <Input defaultValue={value} />
              </Field>
            ))}
          </form>
        </Sheet>
      )}
    />
  ),
});

/** What a long confirmation lists. */
const PHOTOS = Array.from({ length: 24 }, (_, index) => `Photo ${index + 1}`);

/** A confirmation with more to read than fits: Cancel and Delete stay in view, and it opens at the top. */
export const LongConfirmation = meta.story({
  render: () => (
    <Opener
      label="Delete 24 photos"
      sheet={(open, close) => (
        <Sheet
          open={open}
          onClose={close}
          role="alertdialog"
          title="Delete 24 photos?"
          description="They're also removed from every shared album. You can undo this right after they're deleted."
          actions={
            <>
              <Button variant="outline" size="lg" onClick={close}>
                Cancel
              </Button>
              <Button variant="danger" size="lg" onClick={close}>
                Delete
              </Button>
            </>
          }
        >
          <ul style={{ margin: 0, paddingInlineStart: "var(--space-5)" }}>
            {PHOTOS.map((photo) => (
              <li key={photo}>{photo}</li>
            ))}
          </ul>
        </Sheet>
      )}
    />
  ),
});
