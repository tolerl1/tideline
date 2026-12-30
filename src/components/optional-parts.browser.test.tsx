// An optional part given nothing to show (`false`, `null` or empty text, as `canSave && <Button>` gives)
// draws no empty box, in every component that has one.
import "../tokens.css";
import "../components.css";
import { render } from "vitest-browser-react";
import { describe, expect, it } from "vitest";
import { Button } from "./button/Button.js";
import { Card } from "./card/Card.js";
import { List } from "./list/List.js";
import { ListRow } from "./list/ListRow.js";
import { Menu } from "./menu/Menu.js";
import { Sidebar } from "./nav/Sidebar.js";
import { PickerSheet } from "./sheet/PickerSheet.js";
import { Sheet } from "./sheet/Sheet.js";

const nothing = (): void => {};

describe.each([
  ["false", false],
  ["null", null],
  ["empty text", ""],
])("an optional part that is %s", (_, none) => {
  it.each<[string, React.ReactNode, string]>([
    [
      "Button's icons",
      <Button iconStart={none} iconEnd={none} children="Save" />,
      ".tl-button__icon",
    ],
    ["Card's title", <Card title={none} />, ".tl-card__title"],
    ["Card's actions", <Card title="Files" actions={none} />, ".tl-card__header"],
    [
      "ListRow's detail and value",
      <List>
        <ListRow title="Photos" meta={none} trailing={none} />
      </List>,
      ".tl-list-row__meta, .tl-list-row__trailing",
    ],
    [
      "Menu's icons",
      <Menu label="More" items={[{ label: "Copy", icon: none, onSelect: nothing }]} />,
      ".tl-menu__icon",
    ],
    [
      "Sidebar's header and headings",
      <Sidebar
        header={none}
        groups={[{ heading: none, items: [{ href: "/files", label: "Files" }] }]}
      />,
      ".tl-sidebar__header, .tl-nav-group__heading, [aria-labelledby]",
    ],
    [
      "Sheet's description, content and actions",
      <Sheet open title="Trip" onClose={nothing} description={none} actions={none}>
        {none}
      </Sheet>,
      ".tl-sheet__description, .tl-sheet__body, .tl-sheet__actions, [aria-describedby]",
    ],
    [
      "PickerSheet's extra content",
      <PickerSheet
        open
        title="Show a project"
        legend="Project"
        options={[{ value: "a", label: "A" }]}
        value="a"
        onApply={nothing}
        onClose={nothing}
      >
        {none}
      </PickerSheet>,
      ".tl-picker__extra",
    ],
  ])("leaves no box: %s", async (_name, element, box) => {
    const { container } = await render(element);
    expect(container.childElementCount).toBeGreaterThan(0);
    expect(document.querySelector(box)).toBeNull();
  });
});

it("a list says it's one, for Safari, which drops the role of a list without bullets", async () => {
  const screen = await render(
    <List>
      <ListRow title="Photos" />
    </List>,
  );
  expect(screen.container.querySelector(".tl-list")?.getAttribute("role")).toBe("list");
});
