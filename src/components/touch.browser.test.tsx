// Hover and pressed looks across components: hover never shows on a touch screen, where it would
// stay on after a tap, and a press always shows clearly, by touch and by mouse.
import "../tokens.css";
import "../components.css";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { contrast, resolveToken, type Rgb } from "../../test/color.js";
import { hasTouch, isChromium, isIphone, setMedia, setTouch } from "../../test/emulate.js";
import { findIn } from "../../test/find.js";
import { GROUPS, TABS } from "../../test/nav-fixtures.js";
import {
  composite,
  paint,
  paintedBackground,
  sequentially,
  textContrast,
  whileForced,
} from "../../test/states.js";
import { PALETTES, THEMES } from "../tokens/palettes.js";
// The table from the package entry, as an app has it.
import { DataTable, type DataTableProps } from "../index.js";
import { Button, type ButtonVariant } from "./button/Button.js";
import { ChoiceChip } from "./chips/ChoiceChip.js";
import { PickerChip } from "./chips/PickerChip.js";
import { SegmentedControl } from "./chips/SegmentedControl.js";
import { Input } from "./field/Input.js";
import { Icon } from "./icon/Icon.js";
import { List } from "./list/List.js";
import { ListRow } from "./list/ListRow.js";
import { Menu } from "./menu/Menu.js";
import { BottomNav } from "./nav/BottomNav.js";
import { Sidebar } from "./nav/Sidebar.js";
import { Checkbox } from "./selection/Checkbox.js";
import { RadioGroup } from "./selection/RadioGroup.js";
import { Switch } from "./selection/Switch.js";
import { Sheet } from "./sheet/Sheet.js";
import { Tabs } from "./tabs/Tabs.js";
import { Toast } from "./toast/Toast.js";

const root = document.documentElement;
const none = (): void => {};
const VARIANTS: ButtonVariant[] = [
  "primary",
  "accent",
  "outline",
  "secondary",
  "ghost",
  "danger",
  "link",
];

// Read final colors, not values partway through a transition or animation.
const noMotion = document.createElement("style");
noMotion.textContent =
  "*, *::before, *::after { transition: none !important; animation: none !important; }";
document.head.append(noMotion);

/** The button, link or label with exactly this text, or else the table row. */
function control(text: string): HTMLElement {
  const withText = (selector: string): HTMLElement | undefined => {
    const all = [...document.querySelectorAll<HTMLElement>(selector)].filter(
      (element) => element.textContent.trim() === text,
    );
    // One on show first: the data table's closed View menu repeats the column names.
    return (
      all.find((element) => element.closest("[popover]:not(:popover-open)") === null) ?? all[0]
    );
  };
  // A heading row has its sort button's text; a table row is found by its first cell's; an
  // icon-only button by its name.
  const found =
    withText("button, a, label") ??
    [...document.querySelectorAll<HTMLButtonElement>("button[aria-label]")].find(
      (button) => button.textContent.trim() === "" && button.getAttribute("aria-label") === text,
    ) ??
    [...document.querySelectorAll<HTMLTableRowElement>("tbody tr")].find(
      (row) =>
        row.cells[row.cells[0]?.querySelector("input") === null ? 0 : 1]?.textContent.trim() ===
        text,
    ) ??
    // A button named apart from its text, such as a filter sheet's row or a button with a badge.
    [...document.querySelectorAll<HTMLButtonElement>("button[aria-label]")].find(
      (button) => button.getAttribute("aria-label") === text,
    );
  if (found === undefined) {
    throw new Error(`no control "${text}"`);
  }
  return found;
}

/**
 * The part of a control that shows its state: the input of a checkbox, radio or switch row, or the
 * pill inside a data table's filter chip, whose button is a taller tap area.
 */
function faceOf(element: HTMLElement): HTMLElement {
  // A table row is its own face, though it holds a checkbox.
  return element instanceof HTMLTableRowElement
    ? element
    : (element.querySelector<HTMLElement>("input, .tl-data-table__chip-face") ?? element);
}

/** A wide table with search, selection, filters, row actions, View and a pager. */
function WholeTable(): React.ReactNode {
  return (
    <DataTable
      label="Trails"
      columns={[
        { key: "trail", label: "Trail" },
        {
          key: "status",
          label: "Status",
          type: "options",
          options: [
            { value: "open", label: "Open", count: 2 },
            { value: "closed", label: "Closed", count: 1 },
          ],
        },
        { key: "report", label: "Last report", type: "date" },
      ]}
      rows={[
        { id: "cedar", trail: "Cedar Hollow", status: "open", report: "2026-12-14" },
        { id: "otter", trail: "Otter Bend", status: "closed", report: "2026-12-02" },
      ]}
      rowKey={(row) => row.id}
      loadingLabel="Loading trails"
      empty={{ title: "No trails yet" }}
      searchLabel="Search trails"
      onFiltersChange={none}
      selected={["cedar"]}
      selectionActions={[{ label: "Edit", onSelect: none }]}
      rowActions={[{ label: "Rename", onSelect: none }]}
      onRowOpen={none}
      footer="pager"
      total={30}
    />
  );
}

/** A one-column table in a phone's box, so its rows stack, with row actions and a pager. */
function StackedTable({
  footer = "pager",
  ...rest
}: Partial<DataTableProps<{ id: string; trail: string }>>): React.ReactNode {
  return (
    <DataTable
      label="Trails"
      columns={[{ key: "trail", label: "Trail" }]}
      rows={[
        { id: "cedar", trail: "Cedar Hollow" },
        { id: "otter", trail: "Otter Bend" },
      ]}
      rowKey={(row) => row.id}
      loadingLabel="Loading trails"
      empty={{ title: "No trails yet" }}
      searchLabel="Search trails"
      onRowOpen={none}
      rowActions={[
        { label: "Rename", onSelect: none },
        { label: "Delete", tone: "danger", onSelect: none },
      ]}
      footer={footer}
      total={30}
      {...rest}
    />
  );
}

/** A stacked table with a Status filter on, for its chips and filter sheet. */
function FilteredStackedTable(): React.ReactNode {
  return (
    <StackedTable
      columns={[
        { key: "trail", label: "Trail" },
        {
          key: "status",
          label: "Status",
          type: "options",
          options: [
            { value: "Open", count: 1 },
            { value: "Closed", count: 1 },
          ],
        },
      ]}
      defaultFilters={{ status: { values: ["Open"] } }}
      onFiltersChange={none}
    />
  );
}

/** Every phone part at once: search typed, a filter on with its chip, Select, groups, icons, Open,
 * row actions and the pager row (D-408). */
function WholePhoneTable(
  props: Partial<DataTableProps<{ id: string; trail: string; status: string }>>,
): React.ReactNode {
  return (
    <DataTable
      label="Trails"
      columns={[
        { key: "trail", label: "Trail" },
        {
          key: "status",
          label: "Status",
          type: "options",
          options: [
            { value: "Open", count: 1 },
            { value: "Closed", count: 1 },
          ],
        },
      ]}
      rows={[
        { id: "cedar", trail: "Cedar Hollow", status: "Open" },
        { id: "otter", trail: "Otter Bend", status: "Closed" },
      ]}
      rowKey={(row) => row.id}
      loadingLabel="Loading trails"
      empty={{ title: "No trails yet" }}
      searchLabel="Search trails"
      defaultSearch="cedar"
      defaultFilters={{ status: { values: ["Open"] } }}
      onFiltersChange={none}
      groupBy="status"
      stacked={{ icon: () => <Icon name="search" /> }}
      onRowOpen={none}
      rowActions={[
        { label: "Rename", onSelect: none },
        { label: "Delete", tone: "danger", onSelect: none },
      ]}
      selectionActions={[
        { label: "Edit", onSelect: none },
        { label: "Delete", tone: "danger", onSelect: none },
      ]}
      footer="pager"
      total={30}
      {...props}
    />
  );
}

interface Scene {
  /** The viewport's width. */
  width: number;
  draw: () => React.ReactNode;
  /** Opens what the controls are in. */
  open?: () => void | Promise<void>;
  /** The controls that react, by their text. */
  controls: string[];
  /** Controls that only go on cards, or bring their own surface. */
  surfaces: ("card" | "background")[];
}

const BOTH: Scene["surfaces"] = ["card", "background"];
const SCENES: Record<string, Scene> = {
  buttons: {
    width: 1280,
    draw: () =>
      VARIANTS.map((variant) => <Button key={variant} variant={variant} children={variant} />),
    controls: VARIANTS.filter((variant) => variant !== "danger"),
    surfaces: BOTH,
  },
  "danger buttons": {
    width: 1280,
    draw: () => <Button variant="danger">danger</Button>,
    controls: ["danger"],
    surfaces: ["card"],
  },
  chips: {
    width: 1280,
    draw: () => (
      <>
        <PickerChip>Week</PickerChip>
        <ChoiceChip>Open</ChoiceChip>
        <ChoiceChip pressed>Near</ChoiceChip>
        <SegmentedControl
          legend="View"
          options={[
            { value: "list", label: "List" },
            { value: "grid", label: "Grid" },
          ]}
          value="list"
          onChange={none}
        />
      </>
    ),
    controls: ["Week▾", "Open", "Near", "Grid"],
    surfaces: BOTH,
  },
  "tabs and rows": {
    width: 1280,
    draw: () => (
      <>
        <Tabs
          label="Trip"
          items={[
            { value: "stops", label: "Stops", panel: "Stops" },
            { value: "notes", label: "Notes", panel: "Notes" },
          ]}
          value="stops"
          onChange={none}
        />
        <List>
          <ListRow title={<a href="#photos">Photos</a>} />
        </List>
        <Checkbox label="Off" />
        <Checkbox label="On" defaultChecked />
        <Checkbox label="Off at the end" controlPosition="end" />
        <Checkbox label="On at the end" controlPosition="end" defaultChecked />
        <Switch label="Quiet" />
        <Switch label="Loud" defaultChecked />
        <RadioGroup
          legend="Size"
          options={[
            { value: "small", label: "Small" },
            { value: "large", label: "Large" },
          ]}
          value="small"
          onChange={none}
        />
      </>
    ),
    controls: [
      "Notes",
      "Photos",
      "Off",
      "On",
      "Off at the end",
      "On at the end",
      "Quiet",
      "Loud",
      "Small",
      "Large",
    ],
    surfaces: BOTH,
  },
  menu: {
    width: 1280,
    draw: () => (
      <Menu
        label="File"
        items={[
          { label: "Rename", onSelect: none },
          { label: "Copy", onSelect: none },
          { label: "Delete", onSelect: none, tone: "danger" },
          "separator",
          {
            type: "group",
            label: "Show columns",
            items: [
              { type: "checkbox", label: "Region", checked: true, onCheckedChange: none },
              { type: "checkbox", label: "Status", checked: false, onCheckedChange: none },
            ],
          },
          {
            type: "radio",
            label: "Row density",
            value: "comfortable",
            options: [
              { value: "comfortable", label: "Comfortable" },
              { value: "compact", label: "Compact" },
            ],
            onValueChange: none,
          },
        ]}
      />
    ),
    open: () => control("File▾").click(),
    controls: ["Copy", "Delete", "Region", "Status", "Comfortable", "Compact"],
    surfaces: ["card"],
  },
  sidebar: {
    width: 1280,
    draw: () => <Sidebar groups={GROUPS} current="#home" />,
    controls: ["Files", "Home"],
    surfaces: ["card"],
  },
  "bottom bar": {
    width: 390,
    draw: () => <BottomNav items={TABS} groups={GROUPS} current="#home" />,
    controls: ["Files", "Home", "More"],
    surfaces: ["card"],
  },
  "More sheet": {
    width: 390,
    draw: () => <BottomNav items={[]} groups={GROUPS} current="#home" />,
    open: () => control("More").click(),
    controls: ["Files", "Home"],
    surfaces: ["card"],
  },
  "data table": {
    width: 1280,
    draw: () => (
      <DataTable
        label="Trails"
        columns={[{ key: "trail", label: "Trail" }]}
        rows={[{ id: "cedar", trail: "Cedar Hollow" }]}
        rowKey={(row) => row.id}
        loadingLabel="Loading trails"
        empty={{ title: "No trails yet" }}
        onRowOpen={none}
      />
    ),
    controls: ["Trail", "Cedar Hollow"],
    surfaces: BOTH,
  },
  "data table selection": {
    width: 1280,
    draw: () => (
      <DataTable
        label="Trails"
        columns={[{ key: "trail", label: "Trail" }]}
        rows={[{ id: "cedar", trail: "Cedar Hollow" }]}
        rowKey={(row) => row.id}
        loadingLabel="Loading trails"
        empty={{ title: "No trails yet" }}
        selected={["cedar"]}
        selectionActions={[
          { label: "Edit", onSelect: none },
          { label: "Delete", tone: "danger", onSelect: none },
        ]}
      />
    ),
    controls: ["Edit", "Delete", "Clear selection"],
    surfaces: BOTH,
  },
  "data table View button and compact rows": {
    width: 1280,
    draw: () => (
      <DataTable
        label="Trails"
        columns={[{ key: "trail", label: "Trail" }]}
        rows={[{ id: "cedar", trail: "Cedar Hollow" }]}
        rowKey={(row) => row.id}
        loadingLabel="Loading trails"
        empty={{ title: "No trails yet" }}
        defaultView={{ density: "compact" }}
        onRowOpen={none}
      />
    ),
    controls: ["View", "Cedar Hollow"],
    surfaces: BOTH,
  },
  "data table filter": {
    width: 1280,
    draw: () => (
      <DataTable
        label="Trails"
        columns={[
          {
            key: "status",
            label: "Status",
            type: "options",
            options: [
              { value: "open", label: "Open", count: 2 },
              { value: "closed", label: "Closed", count: 1 },
            ],
          },
        ]}
        rows={[{ id: "cedar", status: "open" }]}
        rowKey={(row) => row.id}
        loadingLabel="Loading trails"
        empty={{ title: "No trails yet" }}
        defaultFilters={{ status: { values: ["open"] } }}
        onFiltersChange={none}
      />
    ),
    // The filter button shows its count, "1".
    open: () => control("1").click(),
    controls: ["1", "Open 2", "Clear filter"],
    surfaces: ["card"],
  },
  "data table date filter": {
    width: 1280,
    draw: () => (
      <DataTable
        label="Trails"
        columns={[{ key: "report", label: "Last report", type: "date" }]}
        rows={[{ id: "cedar", report: "2026-12-14" }]}
        rowKey={(row) => row.id}
        loadingLabel="Loading trails"
        empty={{ title: "No trails yet" }}
        defaultFilters={{ report: { preset: "last7" } }}
        onFiltersChange={none}
      />
    ),
    open: () =>
      control("Last report")
        .parentElement!.querySelector<HTMLButtonElement>("button[aria-haspopup]")!
        .click(),
    controls: ["Any time", "Last 7 days", "Clear filter"],
    surfaces: ["card"],
  },
  // In a box 600px wide or narrower, rows stack (D-218, D-235).
  "data table stacked rows": {
    width: 400,
    draw: () => <StackedTable />,
    controls: ["Cedar Hollow", "Otter Bend"],
    surfaces: BOTH,
  },
  // Tapping a stacked row opens its details (D-239).
  "data table details sheet": {
    width: 400,
    draw: () => <StackedTable />,
    open: () => control("Cedar Hollow").click(),
    controls: ["Open", "Rename", "Delete", "Close"],
    surfaces: ["card"],
  },
  // The phone's pager row and capsule (D-389, D-390).
  "data table phone pager row": {
    width: 400,
    draw: () => <StackedTable />,
    controls: ["Next page"],
    surfaces: BOTH,
  },
  // The phone's filter chips, and its filter sheet's first page and a filter's page (D-237, D-238).
  "data table chips": {
    width: 400,
    draw: () => <FilteredStackedTable />,
    controls: ["Status: Open"],
    surfaces: BOTH,
  },
  "data table filter sheet": {
    width: 400,
    draw: () => <FilteredStackedTable />,
    open: () => control("Filter and sort, 1 filter on").click(),
    controls: ["Sort by, None", "Status, Open", "Clear all", "Cancel", "Apply"],
    surfaces: ["card"],
  },
  "data table filter page": {
    width: 400,
    draw: () => <FilteredStackedTable />,
    open: async () => {
      control("Filter and sort, 1 filter on").click();
      await expect.poll(() => document.querySelector("dialog[open] [data-page]")).not.toBeNull();
      control("Status, Open").click();
      await expect.poll(() => document.querySelector("dialog[open] h3")).not.toBeNull();
    },
    controls: ["Back", "Clear", "Cancel", "Apply"],
    surfaces: ["card"],
  },
  // Select mode: the Select button, then the bar and ticked and unticked rows (D-240).
  "data table Select button": {
    width: 400,
    draw: () => <StackedTable selectionActions={[{ label: "Edit", onSelect: none }]} />,
    controls: ["Select"],
    surfaces: BOTH,
  },
  "data table select mode": {
    width: 400,
    draw: () => (
      <StackedTable
        selected={["cedar"]}
        selectionActions={[
          { label: "Edit", onSelect: none },
          { label: "Delete", tone: "danger", onSelect: none },
        ]}
      />
    ),
    controls: ["Cedar Hollow", "Otter Bend", "Actions▾", "Stop selecting"],
    surfaces: BOTH,
  },
  "data table capsule": {
    width: 400,
    draw: () => <StackedTable footer={{ wide: "pager", phone: "capsule" }} />,
    controls: ["Next page"],
    surfaces: BOTH,
  },
  // Every part of the phone table at once, then in select mode (D-254, D-408).
  "whole phone table": {
    width: 400,
    draw: () => <WholePhoneTable />,
    controls: [
      "Clear search",
      "Filter and sort, 1 filter on",
      "Select",
      "Status: Open",
      "Cedar Hollow",
      "Next page",
    ],
    surfaces: BOTH,
  },
  "whole phone table in select mode": {
    width: 400,
    draw: () => <WholePhoneTable selected={["cedar"]} onSelectionChange={none} />,
    controls: ["Cedar Hollow", "Otter Bend", "Actions▾", "Stop selecting", "Next page"],
    surfaces: BOTH,
  },
  // Every part of the wide table at once (D-254, D-295).
  "whole data table": {
    width: 1280,
    draw: () => <WholeTable />,
    controls: ["Trail", "Cedar Hollow", "View", "Edit", "Clear selection", "Next"],
    surfaces: BOTH,
  },
  // A confirmation on a phone, with its buttons stacked (D-424).
  "confirmation sheet": {
    width: 390,
    draw: () => (
      <Sheet
        open
        role="alertdialog"
        onClose={none}
        title="Delete 2 trails?"
        actions={
          <>
            <Button variant="outline" size="lg">
              Cancel
            </Button>
            <Button variant="danger" size="lg">
              Delete
            </Button>
          </>
        }
      />
    ),
    controls: ["Cancel", "Delete"],
    surfaces: ["card"],
  },
  toast: {
    width: 1280,
    draw: () => (
      <Toast
        message={{ text: "Photo moved", action: { label: "Undo", onAction: none } }}
        onDismiss={none}
        duration={60_000}
      />
    ),
    controls: ["Undo"],
    surfaces: ["card"],
  },
};
const NAMES = Object.keys(SCENES);

/** Draws a scene on a surface. */
async function show(
  name: string,
  surface: string,
): Promise<Scene & { close: () => Promise<void> }> {
  const scene = SCENES[name];
  if (scene === undefined) {
    throw new Error(`no scene "${name}"`);
  }
  await page.viewport(scene.width, 900);
  const screen = await render(
    <div style={{ padding: 24, color: "var(--foreground)", background: `var(--${surface})` }}>
      {scene.draw()}
    </div>,
  );
  await scene.open?.();
  return { ...scene, close: async () => screen.unmount() };
}

/** The colors and lines of an element, or of its pseudo-element. */
function styleOf(part: Element, pseudo?: string): Record<string, string> {
  const style = getComputedStyle(part, pseudo);
  return {
    fill: style.backgroundColor,
    text: style.color,
    border: style.borderTopColor,
    shadow: style.boxShadow,
    line: `${style.textDecorationLine} ${style.textDecorationThickness}`,
  };
}

/** Everything about a control that hover or a press can change. */
function lookOf(element: HTMLElement): string {
  const face = faceOf(element);
  return JSON.stringify([styleOf(element), styleOf(face), styleOf(face, "::after")]);
}

/** A control's own fill, as `r,g,b`. */
function fillOf(text: string): string {
  return paint(getComputedStyle(faceOf(control(text))).backgroundColor).join();
}

/** The color an iPhone flashes over a tapped element. */
function flashOf(element: Element): string {
  return getComputedStyle(element).getPropertyValue("-webkit-tap-highlight-color");
}

/** How a press shows: the fill's change, or the contrast of an edge that appears. */
function pressShows(
  rest: { fill: Rgb; edge: string },
  pressed: { fill: Rgb; edge: string },
  surface: Rgb,
): boolean {
  const edge = pressed.edge === rest.edge ? 1 : contrast(paint(pressed.edge), surface);
  return contrast(pressed.fill, rest.fill) >= 1.25 || edge >= 3;
}

/** A control's painted fill, and the color of its edge: a border, or an inset line. */
function edgeAndFill(element: HTMLElement): { fill: Rgb; edge: string } {
  const face = faceOf(element);
  const { borderTopColor, borderTopWidth, boxShadow } = getComputedStyle(face);
  const inset = boxShadow.includes("inset") ? /^\w+\([^)]*\)/.exec(boxShadow)?.[0] : undefined;
  // An Input's end button paints its hover and press on a pill inside its tap area.
  const shape = face.classList.contains("tl-input-button")
    ? [getComputedStyle(face, "::before").backgroundColor]
    : [];
  return {
    fill: composite([`rgb(${paintedBackground(face).join(", ")})`, ...shape]),
    edge: inset ?? (borderTopWidth === "0px" ? "none" : borderTopColor),
  };
}

/** What's wrong with the pressed looks of controls: too faint, or with text below 4.5:1. */
async function pressProblems(controls: string[]): Promise<string[]> {
  const problems = await sequentially(controls, async (text) => {
    const element = control(text);
    const rest = edgeAndFill(element);
    const behind = paintedBackground(faceOf(element).parentElement ?? element);
    const { pressed, readable } = await whileForced(element, ["active"], () => ({
      pressed: edgeAndFill(element),
      // A chip's text is on its pill.
      readable: textContrast(element.querySelector(".tl-data-table__chip-face") ?? element),
    }));
    return [
      ...(pressShows(rest, pressed, behind) ? [] : [`${text} doesn't show a press`]),
      ...(readable >= 4.5 ? [] : [`${text} is ${readable.toFixed(2)}:1`]),
    ];
  });
  return problems.flat();
}

beforeEach(async () => {
  await setTouch(false);
});

afterEach(async () => {
  root.removeAttribute("data-palette");
  root.removeAttribute("data-theme");
  await setMedia({});
  await setTouch(false);
});

// Desktop WebKit can't become a touch screen; the iPhone run covers it.
describe.skipIf(!hasTouch)("on a touch screen", () => {
  it.each(NAMES)("hover changes nothing: %s", async (name) => {
    await setTouch(true);
    expect(matchMedia("(hover: none)").matches).toBe(true);
    const { controls } = await show(name, "card");
    const changed = await sequentially(controls, async (text) => {
      const element = control(text);
      const rest = lookOf(element);
      const hovered = await whileForced(element, ["hover"], () => lookOf(element));
      return hovered === rest ? [] : [text];
    });
    expect(changed.flat()).toEqual([]);
  });

  it("open, chosen and checked controls keep their looks", async () => {
    await setTouch(true);
    await render(
      <div style={{ background: "var(--card)" }}>
        <Button variant="outline" aria-expanded="true">
          Outline
        </Button>
        <Button variant="ghost" aria-expanded="true">
          Ghost
        </Button>
        <PickerChip expanded>Week</PickerChip>
        <ChoiceChip pressed>Near</ChoiceChip>
        <Checkbox label="On" defaultChecked />
      </div>,
    );
    expect(["Outline", "Ghost", "Week▾", "Near", "On"].map(fillOf)).toEqual(
      ["muted", "muted", "muted", "foreground", "accent"].map((token) =>
        resolveToken(token).join(),
      ),
    );
  });

  // An emulated finger never sets `:active` in Chromium, and can't be held down on the iPhone, so
  // Chromium forces the state and the iPhone run presses with Playwright's mouse.
  it.each(NAMES)("a press shows: %s", async (name) => {
    await setTouch(true);
    const { controls } = await show(name, "card");
    expect(await pressProblems(controls)).toEqual([]);
  });

  it("turns the phone's own tap flash off only where a press shows", async () => {
    await setTouch(true);
    const clear = "rgba(0, 0, 0, 0)";
    const flashing = await sequentially(NAMES, async (name) => {
      const { controls, close } = await show(name, "card");
      const found = controls.filter((text) => flashOf(faceOf(control(text))) !== clear);
      await close();
      return found;
    });
    expect(flashing.flat()).toEqual([]);

    await render(
      <>
        <Input aria-label="Search" />
        <Button disabled>Save</Button>
        <PickerChip disabled>Month</PickerChip>
        <ChoiceChip disabled>Far</ChoiceChip>
        <SegmentedControl
          legend="Sort"
          options={[
            { value: "name", label: "Name" },
            { value: "size", label: "Size", disabled: true },
          ]}
          value="name"
          onChange={none}
        />
        <Tabs
          label="Files"
          items={[
            { value: "new", label: "New", panel: "New" },
            { value: "old", label: "Old", panel: "Old", disabled: true },
          ]}
          value="new"
          onChange={none}
        />
        <Checkbox label="Locked" disabled />
        {SCENES["tabs and rows"]?.draw()}
        {SCENES["chips"]?.draw()}
        <Menu
          label="File"
          items={[
            { label: "Copy", onSelect: none, disabled: true },
            { label: "Rename", onSelect: none },
            {
              type: "checkbox",
              label: "Pinned",
              checked: true,
              disabled: true,
              onCheckedChange: none,
            },
          ]}
        />
      </>,
    );
    const still = [
      "Stops",
      "List",
      "Copy",
      "Pinned",
      "Save",
      "Month▾",
      "Far",
      "Size",
      "Old",
      "Locked",
    ].map(control);
    const input = findIn("input[aria-label]");
    expect([...still, input].map(flashOf)).not.toContain(clear);
  });
});

/** Every control in the table on show, with its tap area: a checkbox's is its label's. */
function tableTapAreas(): { name: string; width: number; height: number; iconOnly: boolean }[] {
  const table = findIn(".tl-data-table");
  const shown = [
    ...table.querySelectorAll<HTMLElement>(
      "button, a, input, tbody tr, [role='separator'][tabindex]",
    ),
  ].filter(
    (element) =>
      element.closest("[popover]:not(:popover-open)") === null &&
      // The select-mode bar's unseen copy, which only measures (D-240).
      element.closest("[inert]") === null,
  );
  return shown
    .filter((element) => !element.matches(".tl-data-table__resize"))
    .map((element) => {
      const area = element.matches("input[type='checkbox'], input[type='radio']")
        ? (element.closest(".tl-selection") ?? element)
        : element;
      const { width, height: box } = area.getBoundingClientRect();
      // The selection bar's buttons look shorter: an unseen part of each is its tap area (D-512).
      const height = element.matches(".tl-data-table__bar-button")
        ? Math.max(box, Number.parseFloat(getComputedStyle(element, "::after").height) || 0)
        : box;
      const text = element.matches("input") ? "" : element.textContent.trim();
      return {
        name: element.getAttribute("aria-label") ?? text,
        width: Math.round(width),
        height: Math.round(height),
        iconOnly: text === "",
      };
    });
}

/** The tap areas under 44px: too short, or too narrow for a control with no text. */
const tooSmall = (): string[] =>
  tableTapAreas()
    .filter(({ width, height, iconOnly }) => height < 44 || (iconOnly && width < 44))
    .map(({ name, width, height }) => `${name} ${width}×${height}`);

/** The open sheet's buttons. */
const sheetButtons = (): Element[] => [...document.querySelectorAll("dialog[open] .tl-button")];

describe("the whole data table", () => {
  // An iPhone has no mouse: the next test covers its touch screen.
  it.skipIf(isIphone)(
    "has 44px tap areas at 760px, apart from the mouse's resize handles (D-367)",
    async () => {
      await page.viewport(760, 900);
      await render(<WholeTable />);
      expect(tooSmall()).toEqual([]);
      const handles = [...document.querySelectorAll(".tl-data-table__resize")];
      expect(handles).toHaveLength(3);
      expect(handles.map((handle) => getComputedStyle(handle).pointerEvents)).toEqual([
        "auto",
        "auto",
        "auto",
      ]);
    },
  );

  it.skipIf(!hasTouch)("has 44px tap areas and no drag handle on a touch screen", async () => {
    await setTouch(true);
    await page.viewport(1280, 900);
    await render(<WholeTable />);
    expect(tooSmall()).toEqual([]);
    const handle = findIn(".tl-data-table__resize");
    expect(getComputedStyle(handle).pointerEvents).toBe("none");
    // Hover shows no line.
    const line = await whileForced(
      handle,
      ["hover"],
      () => getComputedStyle(handle, "::after").opacity,
    );
    expect(line).toBe("0");
  });

  it("stacked rows and the details sheet have 44px tap areas", async () => {
    await page.viewport(400, 900);
    await render(<StackedTable />);
    expect(document.querySelector(".tl-data-table__list")).not.toBeNull();
    expect(tooSmall()).toEqual([]);
    const rows = [...document.querySelectorAll(".tl-data-table__stacked-row")];
    expect(rows.map((row) => Math.round(row.getBoundingClientRect().height))).toEqual([62, 62]);
    control("Cedar Hollow").click();
    await expect.poll(() => sheetButtons().length).toBe(4);
    const buttons = sheetButtons();
    expect(buttons.filter((button) => button.getBoundingClientRect().height < 44)).toEqual([]);
  });

  it("the filter button, chips and filter sheet have 44px tap areas", async () => {
    await page.viewport(400, 900);
    await render(<FilteredStackedTable />);
    expect(document.querySelector(".tl-data-table__chip")).not.toBeNull();
    expect(tooSmall()).toEqual([]);
    control("Filter and sort, 1 filter on").click();
    await expect.poll(() => document.querySelector("dialog[open]")).not.toBeNull();
    expect(tooSmall()).toEqual([]);
    control("Status, Open").click();
    await expect.poll(() => document.querySelector("dialog[open] h3")).not.toBeNull();
    expect(tooSmall()).toEqual([]);
    control("Back").click();
    await expect.poll(() => document.querySelector("dialog[open] [data-page]")).not.toBeNull();
    control("Sort by, None").click();
    await expect
      .poll(() => document.querySelector("dialog[open] [role='radiogroup']"))
      .not.toBeNull();
    expect(tooSmall()).toEqual([]);
  });

  it("Select, the select-mode bar and its rows have 44px tap areas", async () => {
    await page.viewport(400, 900);
    const screen = await render(
      <StackedTable selectionActions={[{ label: "Edit", onSelect: none }]} />,
    );
    expect(control("Select").getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
    expect(tooSmall()).toEqual([]);
    await screen.rerender(
      <StackedTable selected={["cedar"]} selectionActions={[{ label: "Edit", onSelect: none }]} />,
    );
    expect(document.querySelector(".tl-data-table__select-bar")).not.toBeNull();
    expect(tooSmall()).toEqual([]);
    // Crowded, Actions is a 44px ⋯ (D-240).
    await screen.rerender(
      <div style={{ inlineSize: 260 }}>
        <StackedTable
          selected={["cedar"]}
          selectionActions={[{ label: "Edit", onSelect: none }]}
          selectionText={{ selected: (count) => `${count} trails picked so far` }}
        />
      </div>,
    );
    await expect
      .poll(() => document.querySelector(".tl-data-table__select-actions[data-icon-only]"))
      .not.toBeNull();
    expect(tooSmall()).toEqual([]);
  });

  it("the whole phone table has 44px tap areas, in and out of select mode", async () => {
    if (hasTouch) {
      await setTouch(true);
    }
    await page.viewport(400, 900);
    const screen = await render(<WholePhoneTable />);
    expect(document.querySelector(".tl-data-table__chip")).not.toBeNull();
    expect(document.querySelector(".tl-data-table__group-heading")).not.toBeNull();
    expect(tooSmall()).toEqual([]);
    await screen.rerender(<WholePhoneTable selected={["cedar"]} onSelectionChange={none} />);
    expect(document.querySelector(".tl-data-table__select-bar")).not.toBeNull();
    expect(tooSmall()).toEqual([]);
  });

  it("stacked footers and the clear button have 44px tap areas", async () => {
    await page.viewport(400, 900);
    const screen = await render(<StackedTable defaultSearch="cedar" />);
    expect(document.querySelector("[data-look='row']")).not.toBeNull();
    expect(control("Clear search").getBoundingClientRect().height).toBe(44);
    expect(tooSmall()).toEqual([]);
    await screen.rerender(
      <StackedTable defaultSearch="cedar" footer={{ wide: "pager", phone: "capsule" }} />,
    );
    expect(document.querySelector("[data-look='capsule']")).not.toBeNull();
    expect(tooSmall()).toEqual([]);
    // Endless scroll's Try again, after more rows couldn't load.
    await screen.rerender(
      <StackedTable
        footer="scroll"
        maxHeight={100}
        onLoadMore={async () => Promise.reject(new Error("offline"))}
      />,
    );
    const box = findIn(".tl-data-table__scroll");
    box.scrollTop = box.scrollHeight;
    await expect.poll(() => document.querySelector(".tl-data-table__end button")).not.toBeNull();
    expect(tooSmall()).toEqual([]);
  });

  // An iPhone can't hover, and has no drag handle to press (D-367).
  it.skipIf(isIphone)(
    "a resize handle shows its line on hover and in the accent when pressed",
    async () => {
      await page.viewport(1280, 900);
      await render(<WholeTable />);
      const handle = findIn(".tl-data-table__resize");
      const line = (): [string, string] => {
        const style = getComputedStyle(handle, "::after");
        return [style.opacity, paint(style.backgroundColor).join()];
      };
      const accent = resolveToken("accent").join();
      expect(line()[0]).toBe("0");
      expect(await whileForced(handle, ["hover"], line)).toEqual(["1", accent]);
      expect(await whileForced(handle, ["active"], line)).toEqual(["1", accent]);
      const row = findIn("thead tr");
      expect(await whileForced(row, ["hover"], line)).toEqual(["1", resolveToken("input").join()]);
    },
  );
});

const combinations = PALETTES.flatMap((palette) =>
  THEMES.map((theme) => [palette, theme] as const),
);

describe.each(combinations)("pressed in %s, %s", (palette, theme) => {
  beforeEach(() => {
    root.dataset["palette"] = palette;
    root.dataset["theme"] = theme;
  });

  it.each(NAMES.flatMap((name) => (SCENES[name]?.surfaces ?? []).map((on) => [name, on] as const)))(
    "%s on --%s show it, with text at 4.5:1",
    async (name, surface) => {
      const { controls } = await show(name, surface);
      expect(await pressProblems(controls)).toEqual([]);
    },
  );

  // In WebKit a press focuses a menu item afresh, without its ring, so only Chromium can show both.
  it.each([
    ...(isChromium ? [["menu", "Copy"] as const] : []),
    ["tabs and rows", "Notes"] as const,
    ["bottom bar", "Files"] as const,
    ["data table", "Cedar Hollow"] as const,
    ["data table", "Trail"] as const,
  ])("a focus ring drawn inside stays at 3:1: %s", async (name, text) => {
    await show(name, "card");
    const element = control(text);
    const ring = await whileForced(element, ["focus", "focus-visible", "active"], () =>
      contrast(paint(getComputedStyle(element).outlineColor), paintedBackground(element)),
    );
    expect(ring).toBeGreaterThanOrEqual(3);
  });
});

it("a press shows at once, then fades out, without any fade under reduced motion", async () => {
  noMotion.disabled = true;
  try {
    const fades = [
      "primary",
      "Week▾",
      "Open",
      "Grid",
      "Notes",
      "Off",
      "Quiet",
      "Small",
      "Undo",
      "Trail",
      "Cedar Hollow",
      // A select-mode row on the phone (D-240).
      "Otter Bend",
    ];
    const duration = (text: string): string =>
      [...new Set(getComputedStyle(faceOf(control(text))).transitionDuration.split(", "))].join();
    await render(
      <>
        {["buttons", "chips", "tabs and rows", "toast", "data table"].map((name) => (
          <div key={name}>{SCENES[name]?.draw()}</div>
        ))}
        <div style={{ inlineSize: 400 }}>{SCENES["data table select mode"]?.draw()}</div>
        {/* Room to scroll the last controls up from under the toast. */}
        <div style={{ blockSize: "50vh" }} />
      </>,
    );
    expect(fades.map(duration)).toEqual(fades.map(() => "0.15s"));
    const pressed = await sequentially(fades, async (text) => {
      // WebKit presses for real: keep the control clear of the toast fixed along the bottom.
      control(text).scrollIntoView({ block: "center" });
      return whileForced(control(text), ["active"], () => duration(text));
    });
    expect(pressed).toEqual(fades.map(() => "0s"));
    await setMedia({ "prefers-reduced-motion": "reduce" });
    expect(fades.map(duration)).toEqual(fades.map(() => "0s"));
  } finally {
    noMotion.disabled = false;
  }
});

it("disabled controls, the chosen tab and the chosen option don't react to a press", async () => {
  await render(
    <>
      {SCENES["tabs and rows"]?.draw()}
      {SCENES["chips"]?.draw()}
      <Button disabled>Save</Button>
      <Checkbox label="Locked" disabled />
      <Menu
        label="File"
        items={[
          { label: "Rename", onSelect: none },
          { label: "Copy", onSelect: none, disabled: true },
          {
            type: "radio",
            label: "Row density",
            value: "compact",
            options: [
              { value: "comfortable", label: "Comfortable", disabled: true },
              { value: "compact", label: "Compact" },
            ],
            onValueChange: none,
          },
        ]}
      />
    </>,
  );
  await userEvent.click(control("File▾"));
  const still = ["Copy", "Comfortable", "Stops", "List", "Save", "Locked"];
  const reacted = await sequentially(still, async (text) => {
    const element = control(text);
    const rest = lookOf(element);
    const pressed = await whileForced(element, ["active"], () => lookOf(element));
    return pressed === rest ? [] : [text];
  });
  expect(reacted.flat()).toEqual([]);
});

it("a pressed radio in a group with no choice yet looks off, not chosen", async () => {
  await render(
    <>
      <Checkbox label="Off" />
      <RadioGroup
        legend="Size"
        options={[
          { value: "small", label: "Small" },
          { value: "large", label: "Large" },
        ]}
        onChange={none}
      />
    </>,
  );
  const pressed = await sequentially(["Off", "Small"], async (text) =>
    whileForced(control(text), ["active"], () => fillOf(text)),
  );
  expect(pressed[1]).toBe(pressed[0]);
});
