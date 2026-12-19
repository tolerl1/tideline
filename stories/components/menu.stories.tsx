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
  title: "Actions/Menu",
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

const COLUMNS = ["Trail", "Region", "Difficulty", "Status", "Last report", "Distance"];

/** A View menu for a table of trail reports: columns to show, a row density, and a reset. */
function ViewMenu(): React.ReactNode {
  const [hidden, setHidden] = useState<string[]>(["Difficulty"]);
  const [density, setDensity] = useState("comfortable");
  const [widths, setWidths] = useState("as dragged");
  return (
    <>
      <Menu
        label="View"
        renderTrigger={(props) => (
          <Button {...props} variant="outline" iconStart={<Icon name="settings" />}>
            View
          </Button>
        )}
        items={[
          {
            type: "group",
            label: "Show columns",
            items: COLUMNS.map((column) => ({
              type: "checkbox",
              label: column,
              checked: !hidden.includes(column),
              // The first column names each row, so it always shows.
              disabled: column === "Trail",
              onCheckedChange: (checked: boolean) =>
                setHidden((now) =>
                  checked ? now.filter((name) => name !== column) : [...now, column],
                ),
            })),
          },
          {
            type: "radio",
            label: "Row density",
            value: density,
            options: [
              { value: "comfortable", label: "Comfortable" },
              { value: "compact", label: "Compact" },
            ],
            onValueChange: setDensity,
          },
          "separator",
          {
            label: "Reset column widths",
            icon: <Icon name="width" />,
            onSelect: () => setWidths("reset"),
          },
        ]}
      />
      <div>
        Columns: {COLUMNS.filter((column) => !hidden.includes(column)).join(", ")} · Density:{" "}
        {density} · Widths: {widths}
      </div>
    </>
  );
}

/**
 * Checkbox items show and hide columns and stay open; radio items pick a density and close. On a card
 * and on the page background.
 */
export const ViewSettings = meta.story({
  render: () => (
    <div style={{ display: "grid", gap: "var(--space-4)" }}>
      {["card", "background"].map((background) => (
        <div key={background} style={surface(background)}>
          <ViewMenu />
        </div>
      ))}
    </div>
  ),
});
