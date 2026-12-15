import { useState } from "react";
import preview from "../../.storybook/preview.js";
import { Button, Icon, Menu, Tooltip, type MenuProps } from "../../src/index.js";
import { surface } from "../support/surface.js";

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
      ...(withIcons ? { icon: <Icon name="edit" /> } : {}),
    },
    {
      label: "Copy",
      onSelect: () => setChosen("Copy"),
      disabled: true,
      ...(withIcons ? { icon: <Icon name="copy" /> } : {}),
    },
    "separator",
    {
      label: "Delete",
      onSelect: () => setChosen("Delete"),
      tone: "danger",
      ...(withIcons ? { icon: <Icon name="trash" /> } : {}),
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

/** An icon-only button, with a tooltip, opens the menu. */
export const OwnButton = meta.story({
  render: () => (
    <div style={surface("card")}>
      <Example
        draw={(itemsFor) => (
          <Menu
            label="File actions"
            items={itemsFor(true)}
            renderTrigger={(props) => (
              <Tooltip text="More options">
                <Button {...props} variant="ghost" iconOnly aria-label="More options">
                  <Icon name="more" />
                </Button>
              </Tooltip>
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
