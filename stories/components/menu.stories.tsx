import { useState } from "react";
import preview from "../../.storybook/preview.js";
import { Button, Menu, type MenuProps } from "../../src/index.js";
import { surface } from "../support/surface.js";

/** A pencil, drawn in the current text color. */
function PencilIcon(): React.ReactNode {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M3 13l1-3 7-7 2 2-7 7z" />
    </svg>
  );
}

/** Two overlapping pages, drawn in the current text color. */
function CopyIcon(): React.ReactNode {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M6 6h7v7H6zM10 6V3H3v7h3" />
    </svg>
  );
}

/** A bin, drawn in the current text color. */
function BinIcon(): React.ReactNode {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M3 4h10M6 4V2.5h4V4M4.5 4l.5 9.5h6l.5-9.5" />
    </svg>
  );
}

/** Three dots in a row, drawn in the current text color. */
function DotsIcon(): React.ReactNode {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor">
      <circle cx="3" cy="8" r="1.5" />
      <circle cx="8" cy="8" r="1.5" />
      <circle cx="13" cy="8" r="1.5" />
    </svg>
  );
}

/** Menus that say which action was chosen last. */
function Example({
  draw,
}: {
  draw: (itemsFor: (withIcons: boolean) => MenuProps["items"]) => React.ReactNode;
}): React.ReactNode {
  const [chosen, setChosen] = useState("nothing yet");
  const itemsFor = (withIcons: boolean): MenuProps["items"] => [
    {
      label: "Rename",
      onSelect: () => setChosen("Rename"),
      ...(withIcons ? { icon: <PencilIcon /> } : {}),
    },
    {
      label: "Copy",
      onSelect: () => setChosen("Copy"),
      disabled: true,
      ...(withIcons ? { icon: <CopyIcon /> } : {}),
    },
    "separator",
    {
      label: "Delete",
      onSelect: () => setChosen("Delete"),
      tone: "danger",
      ...(withIcons ? { icon: <BinIcon /> } : {}),
    },
  ];
  return (
    <>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--space-3)" }}>
        {draw(itemsFor)}
      </div>
      <div>Chosen: {chosen}</div>
    </>
  );
}

const WEEKS: MenuProps["items"] = Array.from({ length: 20 }, (_, index) => ({
  label: `Copy to week ${index + 1}`,
  onSelect: () => {},
}));

const meta = preview.meta({
  title: "Components/Menu",
  component: Menu,
  parameters: { layout: "padded" },
  args: {
    label: "File actions",
    items: [
      { label: "Rename", onSelect: () => {} },
      { label: "Copy", onSelect: () => {} },
      "separator",
      { label: "Delete", onSelect: () => {}, tone: "danger" },
    ],
    disabled: false,
  },
});

/** Try the arrow keys, letters, Escape and Tab. */
export const Playground = meta.story({});

/** With and without icons, and disabled, on a card and on the page background. */
export const AllStates = meta.story({
  render: () => (
    <div style={{ display: "grid", gap: "var(--space-4)" }}>
      {["card", "background"].map((background) => (
        <div key={background} style={surface(background)}>
          <Example
            draw={(itemsFor) => (
              <>
                <Menu label="File actions" items={itemsFor(false)} />
                <Menu label="With icons" items={itemsFor(true)} />
                <Menu label="Disabled" items={itemsFor(false)} disabled />
              </>
            )}
          />
        </div>
      ))}
    </div>
  ),
});

/** An icon-only button opens the menu. */
export const OwnButton = meta.story({
  render: () => (
    <div style={surface("card")}>
      <Example
        draw={(itemsFor) => (
          <Menu
            label="File actions"
            items={itemsFor(true)}
            renderTrigger={(props) => (
              <Button {...props} variant="ghost" iconOnly aria-label="More options">
                <DotsIcon />
              </Button>
            )}
          />
        )}
      />
    </div>
  ),
});

/** More actions than fit: the list scrolls. */
export const ManyActions = meta.story({
  render: () => <Menu label="Copy to" items={WEEKS} />,
});
