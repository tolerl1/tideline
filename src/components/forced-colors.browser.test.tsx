// High-contrast mode across components: what's chosen, current or filled still shows when the
// system replaces the page's colors.
import "../tokens.css";
import "../components.css";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { isChromium, setTouch } from "../../test/emulate.js";
import { findIn } from "../../test/find.js";
import { colorsOf, setForcedColors, systemColor } from "../../test/forced-colors.js";
import {
  composite,
  paint,
  sequentially,
  whileForced,
  type ForcedState,
} from "../../test/states.js";
import { GROUPS, TABS } from "../../test/nav-fixtures.js";
// The table from the package entry, as an app has it.
import { DataTable } from "../index.js";
import { Alert } from "./alert/Alert.js";
import { Button } from "./button/Button.js";
import { Calendar } from "./calendar/Calendar.js";
import { ChoiceChip } from "./chips/ChoiceChip.js";
import { PickerChip } from "./chips/PickerChip.js";
import { SegmentedControl } from "./chips/SegmentedControl.js";
import { Field } from "./field/Field.js";
import { FieldSeparator } from "./field/FieldSeparator.js";
import { FieldSet } from "./field/FieldSet.js";
import { Input } from "./field/Input.js";
import { InputButton } from "./field/InputButton.js";
import { Select } from "./field/Select.js";
import { List } from "./list/List.js";
import { ListRow } from "./list/ListRow.js";
import { Menu } from "./menu/Menu.js";
import { Popover } from "./popover/Popover.js";
import { Meter } from "./meter/Meter.js";
import { BottomNav } from "./nav/BottomNav.js";
import { Sidebar } from "./nav/Sidebar.js";
import { Checkbox } from "./selection/Checkbox.js";
import { Sheet } from "./sheet/Sheet.js";
import { RadioGroup } from "./selection/RadioGroup.js";
import { Switch } from "./selection/Switch.js";
import { Skeleton } from "./skeleton/Skeleton.js";
import { StatRow } from "./stat/StatRow.js";
import { StatTile } from "./stat/StatTile.js";
import { Tabs } from "./tabs/Tabs.js";
import { Toast } from "./toast/Toast.js";
import { Tooltip } from "./tooltip/Tooltip.js";

// Read final colors, not values partway through a transition.
const noTransitions = document.createElement("style");
noTransitions.textContent = "*, *::before, *::after { transition: none !important; }";
document.head.append(noTransitions);

beforeEach(async () => {
  await page.viewport(1280, 800);
  await setForcedColors(true);
});

afterEach(async () => {
  await setForcedColors(false);
});

/** The button, link or row with exactly this text. */
function control(text: string): HTMLElement {
  const all = [...document.querySelectorAll<HTMLElement>("button, a, label")].filter(
    (element) => element.textContent.trim() === text,
  );
  // One on show first: the data table's closed View menu repeats the column names.
  const found =
    all.find((element) => element.closest("[popover]:not(:popover-open)") === null) ?? all[0];
  if (found === undefined) {
    throw new Error(`no control "${text}"`);
  }
  return found;
}

/** A menu checkbox item's box colors. */
function boxOf(item: Element): string {
  return JSON.stringify(colorsOf(findIn(".tl-menu__box", item)));
}

/** What shows behind a menu row's parts: its own fill, if any, over the menu's Canvas. */
function rowOf(item: Element): string {
  const { backgroundColor } = getComputedStyle(item);
  return composite([`rgb(${systemColor("Canvas")})`, backgroundColor]).join();
}

/** An element's outline: style, width and painted color. */
function outlineOf(element: Element): string[] {
  const style = getComputedStyle(element);
  return [style.outlineStyle, style.outlineWidth, paint(style.outlineColor).join()];
}

/** The data table's full-text tooltip, when it shows. */
function tableTip(): Element {
  return findIn(".tl-data-table__tip:popover-open");
}

// Safari has no high-contrast mode, so there is nothing to check in WebKit.
/** A one-column data table, loading, empty or failed. */
function stateTable(props: {
  loading?: boolean;
  rows?: { id: string; trail: string }[];
  failed?: boolean;
}): React.ReactNode {
  return (
    <DataTable
      label="Trails"
      columns={[{ key: "trail", label: "Trail" }]}
      rows={props.rows ?? [{ id: "cedar", trail: "Cedar Hollow" }]}
      rowKey={(row) => row.id}
      loading={props.loading ?? false}
      loadingLabel="Loading trails"
      empty={{ title: "No trails yet" }}
      error={
        props.failed === true ? { title: "Couldn't load trails", retryLabel: "Try again" } : null
      }
    />
  );
}

/** The state icon's painted color. */
function iconColor(): string {
  const icon = findIn(".tl-empty-state__icon svg");
  return paint(getComputedStyle(icon).color).join();
}

/** Every phone part at once, with a selection or none. */
function WholePhone({ selected }: { selected: string[] }): React.ReactNode {
  return (
    <div style={{ inlineSize: 360 }}>
      <DataTable
        label="Trails"
        columns={[
          { key: "trail", label: "Trail" },
          {
            key: "status",
            label: "Status",
            type: "options",
            options: [{ value: "Open" }, { value: "Closed" }],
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
        onFiltersChange={() => {}}
        groupBy="status"
        rowActions={[{ label: "Rename", onSelect: () => {} }]}
        selected={selected}
        onSelectionChange={() => {}}
        selectionActions={[{ label: "Edit", onSelect: () => {} }]}
        footer="pager"
        total={30}
      />
    </div>
  );
}

/** A table with a plain and a danger selection action: wide, with its row ticked, unless told otherwise. */
function WideSelection({
  width = 900,
  loading = false,
  rows = [{ id: "cedar", trail: "Cedar Hollow" }],
  searchLabel,
}: {
  width?: number;
  loading?: boolean;
  searchLabel?: string;
  rows?: { id: string; trail: string }[];
}): React.ReactNode {
  return (
    <div style={{ inlineSize: width }}>
      <DataTable
        label="Trails"
        columns={[{ key: "trail", label: "Trail" }]}
        rows={rows}
        rowKey={(row) => row.id}
        loadingLabel="Loading trails"
        empty={{ title: "No trails yet" }}
        selected={rows.map((row) => row.id)}
        onSelectionChange={() => {}}
        selectionActions={[
          { label: "Edit", onSelect: () => {} },
          { label: "Delete", tone: "danger", onSelect: () => {} },
        ]}
        loading={loading}
        {...(searchLabel === undefined ? {} : { searchLabel })}
      />
    </div>
  );
}

/** A stacked table in select mode, with one row ticked. */
function SelectingTable({ loading = false }: { loading?: boolean }): React.ReactNode {
  return (
    <div style={{ inlineSize: 360 }}>
      <DataTable
        label="Trails"
        columns={[{ key: "trail", label: "Trail" }]}
        rows={[{ id: "cedar", trail: "Cedar Hollow" }]}
        rowKey={(row) => row.id}
        loadingLabel="Loading trails"
        empty={{ title: "No trails yet" }}
        selected={["cedar"]}
        selectionActions={[{ label: "Edit", onSelect: () => {} }]}
        loading={loading}
      />
    </div>
  );
}

/** A stacked table whose details sheet has Open as a link and a danger action. */
function DetailsTable({ loading = false }: { loading?: boolean }): React.ReactNode {
  return (
    <div style={{ inlineSize: 360 }}>
      <DataTable
        label="Trails"
        columns={[{ key: "trail", label: "Trail" }]}
        rows={[{ id: "cedar", trail: "Cedar Hollow" }]}
        rowKey={(row) => row.id}
        loadingLabel="Loading trails"
        empty={{ title: "No trails yet" }}
        rowHref={() => "#trail"}
        rowActions={[{ label: "Delete", tone: "danger", onSelect: () => {} }]}
        loading={loading}
      />
    </div>
  );
}

const stackedLook = (row: Element) => (): Record<string, string> => ({
  row: getComputedStyle(row).backgroundColor === "rgba(0, 0, 0, 0)" ? "none" : colorsOf(row).fill,
  quiet: colorsOf(findIn(".tl-data-table__secondary", row)).text,
  icon: colorsOf(findIn(".tl-data-table__stacked-icon", row)).text,
  box: colorsOf(findIn(".tl-data-table__stacked-check", row)).fill,
  outline: paint(getComputedStyle(row).outlineColor).join(),
});

describe.skipIf(!isChromium)("in high-contrast mode", () => {
  it("chosen chips and options use the system's selection colors, unlike the others", async () => {
    const screen = await render(
      <>
        <ChoiceChip pressed>Chosen chip</ChoiceChip>
        <ChoiceChip>Other chip</ChoiceChip>
        <SegmentedControl
          legend="View"
          options={[
            { value: "list", label: "List" },
            { value: "grid", label: "Grid" },
          ]}
          value="list"
          onChange={() => {}}
        />
      </>,
    );
    const selected = { fill: systemColor("Highlight"), text: systemColor("HighlightText") };
    for (const [chosen, other] of [
      ["Chosen chip", "Other chip"],
      ["List", "Grid"],
    ] as const) {
      expect(colorsOf(screen.getByRole("button", { name: chosen }).element())).toEqual(selected);
      expect(colorsOf(screen.getByRole("button", { name: other }).element())).not.toEqual(selected);
    }
  });

  it("the sidebar's current link uses the system's selection colors", async () => {
    const screen = await render(<Sidebar groups={GROUPS} current="#files" />);
    const selected = { fill: systemColor("Highlight"), text: systemColor("HighlightText") };
    expect(colorsOf(screen.getByRole("link", { name: "Files" }).element())).toEqual(selected);
    expect(colorsOf(screen.getByRole("link", { name: "Home" }).element())).not.toEqual(selected);
  });

  it("the bar's line and the More sheet's current link show", async () => {
    await page.viewport(390, 800);
    const screen = await render(<BottomNav items={TABS} groups={GROUPS} current="#files" />);
    const tab = screen.getByRole("link", { name: "Files" }).element();
    expect(colorsOf(tab, "::before").fill).toBe(systemColor("Highlight"));
    await screen.getByRole("button", { name: "More" }).click();
    const link = screen.getByRole("dialog").getByRole("link", { name: "Files" });
    await expect.element(link).toBeVisible();
    expect(colorsOf(link.element())).toEqual({
      fill: systemColor("Highlight"),
      text: systemColor("HighlightText"),
    });
  });

  it("a meter has an outline and a fill that differs from its track, over the limit too", async () => {
    const screen = await render(
      <>
        <Meter label="Tasks done" value={7} max={10} valueText="7 of 10 tasks done" />
        <Meter label="Storage" value={12} max={10} valueText="12 GB of 10 GB used" />
      </>,
    );
    for (const name of ["Tasks done", "Storage"]) {
      const meter = screen.getByRole("meter", { name }).element();
      const outline = getComputedStyle(meter);
      expect([outline.outlineStyle, outline.outlineWidth]).toEqual(["solid", "1px"]);
      const fill = meter.firstElementChild;
      expect(fill === null ? "" : colorsOf(fill).fill).toBe(systemColor("CanvasText"));
      expect(colorsOf(meter).fill).toBe(systemColor("Canvas"));
    }
  });

  it("the select's arrow and the toast's edge show", async () => {
    const screen = await render(
      <>
        <Select aria-label="Folder">
          <option>Inbox</option>
        </Select>
        <Toast message={{ text: "Saved" }} onDismiss={() => {}} />
      </>,
    );
    const wrapper = screen.getByRole("combobox").element().parentElement;
    expect(wrapper === null ? "" : colorsOf(wrapper, "::after").fill).toBe(
      systemColor("FieldText"),
    );
    const bar = document.querySelector(".tl-toast__bar");
    const edge = bar === null ? undefined : getComputedStyle(bar);
    expect([edge?.outlineStyle, edge?.outlineWidth]).toEqual(["solid", "1px"]);
  });

  it("a required field's asterisk shows in the system's text color", async () => {
    await render(
      <>
        <Field label="Harbor" required>
          <Input />
        </Field>
        <RadioGroup
          legend="Reminders"
          options={[{ value: "daily", label: "Daily" }]}
          onChange={() => {}}
          required
        />
        <Checkbox label="I agree" required />
      </>,
    );
    const marks = [...document.querySelectorAll(".tl-required-mark")];
    expect(marks.map((mark) => colorsOf(mark).text)).toEqual(
      Array.from({ length: 3 }, () => systemColor("CanvasText")),
    );
    for (const mark of marks) {
      expect(mark.getBoundingClientRect().width).toBeGreaterThan(0);
    }
  });

  it("a FieldSet's legend and asterisk show, and a separator's lines", async () => {
    const screen = await render(
      <FieldSet legend="Address" required>
        <FieldSeparator data-testid="plain" />
        <FieldSeparator data-testid="text">or</FieldSeparator>
      </FieldSet>,
    );
    const text = systemColor("CanvasText");
    const legend = document.querySelector("legend");
    const mark = document.querySelector(".tl-required-mark");
    expect([legend, mark].map((part) => part && colorsOf(part).text)).toEqual([text, text]);
    const plain = screen.getByTestId("plain").element();
    const withText = screen.getByTestId("text").element();
    for (const style of [
      getComputedStyle(plain),
      getComputedStyle(withText, "::before"),
      getComputedStyle(withText, "::after"),
    ]) {
      expect([style.borderTopStyle, style.borderTopWidth]).toEqual(["solid", "1px"]);
      expect(paint(style.borderTopColor).join()).not.toBe(systemColor("Canvas"));
    }
  });

  it("a checkbox at the end of its row shows off and on apart", async () => {
    const screen = await render(
      <>
        <Checkbox label="Off" controlPosition="end" />
        <Checkbox label="On" controlPosition="end" defaultChecked />
      </>,
    );
    const fill = (name: string): string =>
      colorsOf(screen.getByRole("checkbox", { name }).element()).fill;
    expect([fill("Off"), fill("On")]).toEqual([systemColor("Canvas"), systemColor("Highlight")]);
  });

  it("checkboxes, radios and switches show off, on and mixed apart", async () => {
    const options = [
      { value: "small", label: "Small" },
      { value: "large", label: "Large" },
    ];
    const screen = await render(
      <>
        <Checkbox label="Off" />
        <Checkbox label="On" defaultChecked />
        <Checkbox label="Mixed" indeterminate />
        <Checkbox label="Invalid" defaultChecked error="Not now." />
        <RadioGroup legend="Size" options={options} value="small" onChange={() => {}} error="No." />
        <Switch label="Switch off" />
        <Switch label="Switch on" defaultChecked />
      </>,
    );
    const inputs = [...screen.container.querySelectorAll("input")];
    const drawn = inputs.map((input) => {
      const mark = getComputedStyle(input, "::before");
      return {
        fill: colorsOf(input).fill,
        border: paint(getComputedStyle(input).borderTopColor).join(),
        mark: mark.content === "none" ? "none" : colorsOf(input, "::before").fill,
      };
    });
    const highlight = systemColor("Highlight");
    const on = { fill: highlight, border: highlight, mark: systemColor("HighlightText") };
    const [off, ticked, mixed, invalid, small, large, switchOff, switchOn] = drawn;
    expect([ticked, mixed, invalid, small, switchOn]).toEqual([on, on, on, on, on]);
    for (const other of [off, large, switchOff]) {
      expect(other?.fill).toBe(systemColor("Canvas"));
      expect(other?.border).not.toBe(other?.fill);
    }
    expect([off?.mark, large?.mark]).toEqual(["none", "none"]);
    expect(switchOff?.mark).toBe(systemColor("CanvasText"));
    const marks = [1, 2].map((index) => {
      const input = inputs[index];
      return input === undefined ? "" : getComputedStyle(input, "::before").height;
    });
    expect(marks).toEqual(["12px", "2px"]);
  });

  it("alerts keep their border and mark, and skeletons have an outline", async () => {
    const screen = await render(
      <>
        <Alert tone="warning">Almost full.</Alert>
        <Skeleton />
        <Skeleton shape="block" />
        <Skeleton shape="circle" />
      </>,
    );
    const alert = screen.container.querySelector(".tl-alert");
    const mark = screen.container.querySelector(".tl-alert__mark");
    if (alert === null || mark === null) {
      throw new Error("no alert");
    }
    const style = getComputedStyle(alert);
    expect([style.borderTopStyle, style.borderTopWidth]).toEqual(["solid", "1px"]);
    expect(paint(style.borderTopColor).join()).not.toBe(colorsOf(alert).fill);
    expect(colorsOf(mark).fill).toBe(systemColor("CanvasText"));
    const [text, block, circle] = screen.container.querySelectorAll(".tl-skeleton");
    const line = text?.firstElementChild;
    const outlines = [
      line === null || line === undefined ? undefined : getComputedStyle(line, "::before"),
      block === undefined ? undefined : getComputedStyle(block),
      circle === undefined ? undefined : getComputedStyle(circle),
    ].map((shape) => [shape?.outlineStyle, shape?.outlineWidth]);
    expect(outlines).toEqual([
      ["solid", "1px"],
      ["solid", "1px"],
      ["solid", "1px"],
    ]);
  });

  it("stat tiles keep their outline, and a trend's arrow and value show", async () => {
    const screen = await render(
      <StatRow>
        <StatTile
          label="Errors"
          value="3"
          trend={{ direction: "up", value: "12%", tone: "negative" }}
        />
      </StatRow>,
    );
    const [tile, trend, arrow] = [".tl-stat", ".tl-stat__trend", ".tl-stat__arrow"].map((part) =>
      screen.container.querySelector(part),
    );
    if (!tile || !trend || !arrow) {
      throw new Error("no tile");
    }
    const style = getComputedStyle(tile);
    expect([style.borderTopStyle, style.borderTopWidth]).toEqual(["solid", "1px"]);
    expect(paint(style.borderTopColor).join()).not.toBe(colorsOf(tile).fill);
    expect(colorsOf(trend).text).toBe(systemColor("CanvasText"));
    expect(colorsOf(arrow).fill).toBe(systemColor("CanvasText"));
  });

  it("the chosen tab keeps its line, and the others have none", async () => {
    const items = ["Overview", "Files"].map((name) => ({ value: name, label: name, panel: name }));
    const screen = await render(
      <Tabs label="Project" items={items} value="Overview" onChange={() => {}} />,
    );
    const lineOf = (name: string): string =>
      getComputedStyle(screen.getByRole("tab", { name }).element(), "::after").backgroundColor;
    expect(paint(lineOf("Overview")).join()).toBe(systemColor("Highlight"));
    expect(lineOf("Files")).toBe("rgba(0, 0, 0, 0)");
  });

  it("a menu keeps its edge, lines and ring, and marks hovered and disabled items", async () => {
    const screen = await render(
      <Menu
        label="File"
        items={[
          { label: "Rename", onSelect: () => {} },
          { label: "Copy", onSelect: () => {}, disabled: true },
          "separator",
          { label: "Delete", onSelect: () => {}, tone: "danger" },
        ]}
      />,
    );
    await screen.getByRole("button", { name: "File" }).click();
    const menu = screen.getByRole("menu").element();
    const canvas = systemColor("Canvas");
    const line = screen.getByRole("separator").element();
    for (const part of [menu, line]) {
      const style = getComputedStyle(part);
      expect([style.borderTopStyle, style.borderTopWidth]).toEqual(["solid", "1px"]);
      expect(paint(style.borderTopColor).join()).not.toBe(canvas);
    }
    const remove = screen.getByRole("menuitem", { name: "Delete" }).element();
    expect(await whileForced(remove, ["hover"], () => colorsOf(remove))).toEqual({
      fill: systemColor("Highlight"),
      text: systemColor("HighlightText"),
    });
    const ring = await whileForced(remove, ["focus", "focus-visible"], () => {
      const style = getComputedStyle(remove);
      return { style: style.outlineStyle, color: paint(style.outlineColor).join() };
    });
    expect(ring.style).toBe("solid");
    expect(ring.color).not.toBe(colorsOf(remove).fill);
    const copy = screen.getByRole("menuitem", { name: "Copy" }).element();
    expect(colorsOf(copy).text).toBe(systemColor("GrayText"));
    expect(getComputedStyle(copy.firstElementChild ?? copy).opacity).toBe("1");
  });

  it("a menu's checked and empty boxes differ, and its check marks show on any row", async () => {
    const screen = await render(
      <Menu
        label="View"
        items={[
          { type: "checkbox", label: "Region", checked: true, onCheckedChange: () => {} },
          { type: "checkbox", label: "Status", checked: false, onCheckedChange: () => {} },
          {
            type: "radio",
            label: "Row density",
            value: "compact",
            options: [
              { value: "comfortable", label: "Comfortable" },
              { value: "compact", label: "Compact" },
            ],
            onValueChange: () => {},
          },
        ]}
      />,
    );
    await screen.getByRole("button", { name: "View" }).click();
    const region = screen.getByRole("menuitemcheckbox", { name: "Region" }).element();
    const status = screen.getByRole("menuitemcheckbox", { name: "Status" }).element();
    const compact = screen.getByRole("menuitemradio", { name: "Compact" }).element();
    expect(boxOf(region)).not.toBe(boxOf(status));
    const states: ForcedState[][] = [[], ["hover"], ["hover", "active"]];
    const looks = await sequentially(states, async (forced) => ({
      // A checked box stands out from its row, and its mark from the box.
      box: await whileForced(region, forced, () => {
        const box = getComputedStyle(findIn(".tl-menu__box", region));
        const fill = paint(box.backgroundColor).join();
        return fill !== rowOf(region) && paint(box.color).join() !== fill;
      }),
      mark: await whileForced(compact, forced, () => {
        const mark = getComputedStyle(findIn(".tl-menu__mark", compact));
        return paint(mark.color).join() !== rowOf(compact);
      }),
    }));
    expect(looks).toEqual(states.map(() => ({ box: true, mark: true })));
  });

  it("an input's button shows its press and its count", async () => {
    const screen = await render(
      <Input
        aria-label="Search trails"
        end={<InputButton icon="filter" label="Filter and sort, 2 filters on" count={2} />}
      />,
    );
    const button = screen.getByRole("button").element();
    const badge = button.querySelector(".tl-input-button__count");
    if (badge === null) {
      throw new Error("no badge");
    }
    const rest = colorsOf(button, "::before").fill;
    const pressed = await whileForced(button, ["active"], () => ({
      shape: colorsOf(button, "::before").fill,
      icon: colorsOf(button).text,
    }));
    const hovered = await whileForced(button, ["hover"], () => {
      const style = getComputedStyle(button, "::before");
      return `${style.outlineStyle} ${style.outlineWidth}`;
    });
    expect({
      pressed: pressed.shape !== rest && pressed.shape === systemColor("Highlight"),
      icon: pressed.icon === systemColor("HighlightText"),
      hovered: hovered === "solid 1px",
      badge: colorsOf(badge),
    }).toEqual({
      pressed: true,
      icon: true,
      hovered: true,
      badge: { fill: systemColor("Highlight"), text: systemColor("HighlightText") },
    });
  });

  it("a drawer keeps its edge", async () => {
    const screen = await render(
      <Sheet open onClose={() => {}} placement="end" title="Cedar Hollow Trail">
        Open · 4.2 mi
      </Sheet>,
    );
    const style = getComputedStyle(screen.getByRole("dialog").element());
    expect([style.borderLeftStyle, style.borderLeftWidth]).toEqual(["solid", "1px"]);
    expect(paint(style.borderLeftColor).join()).not.toBe(systemColor("Canvas"));
  });

  it("a popover keeps its edge", async () => {
    const screen = await render(<Popover label="Filter Region">Cedar Hollow Trail</Popover>);
    await screen.getByRole("button", { name: "Filter Region" }).click();
    const style = getComputedStyle(screen.getByRole("dialog").element());
    expect([style.borderTopStyle, style.borderTopWidth]).toEqual(["solid", "1px"]);
    expect(paint(style.borderTopColor).join()).not.toBe(systemColor("Canvas"));
  });

  it("a data table keeps its edges and ring, and marks hovered and pressed rows and headings", async () => {
    const rows = [
      {
        id: "cedar",
        trail:
          "Cedar Hollow Loop by the Old Mill and the North Fork Falls, past the Lantern Ridge lookout and down to Otter Bend",
      },
    ];
    // Too narrow for the long name, so it's cut off; a box under 601px would stack (D-379).
    await render(
      <div style={{ inlineSize: 640 }}>
        <DataTable
          label="Trails"
          columns={[{ key: "trail", label: "Trail" }]}
          rows={rows}
          rowKey={(row) => row.id}
          loadingLabel="Loading trails"
          empty={{ title: "No trails yet" }}
          onRowOpen={() => {}}
        />
      </div>,
    );
    const canvas = systemColor("Canvas");
    const line = (element: Element, side: "Top" | "Bottom"): string[] => {
      const style = getComputedStyle(element);
      return [
        style.getPropertyValue(`border-${side.toLowerCase()}-style`),
        paint(style.getPropertyValue(`border-${side.toLowerCase()}-color`)).join() === canvas
          ? "hidden"
          : "shown",
      ];
    };
    const box = findIn(".tl-data-table__scroll");
    const heading = findIn("th");
    expect([line(box, "Top"), line(heading, "Bottom")]).toEqual([
      ["solid", "shown"],
      ["solid", "shown"],
    ]);
    const row = findIn("tbody tr");
    // Past View, the sort button and the resize handle to the row, which shows its cut-off text.
    await userEvent.tab();
    await userEvent.tab();
    await userEvent.tab();
    await userEvent.tab();
    expect(document.activeElement).toBe(row);
    await expect.poll(() => tableTip().textContent).toBe(rows[0]?.trail);
    expect(line(tableTip(), "Top")).toEqual(["solid", "shown"]);
    expect(colorsOf(tableTip())).toEqual({ fill: canvas, text: systemColor("CanvasText") });
    // A focused row shows its ring in place of the hover fill.
    row.blur();
    const sort = control("Trail");
    const highlight = systemColor("Highlight");
    const fills = await sequentially(
      [
        [row, ["hover"]],
        [row, ["hover", "active"]],
        [sort, ["hover"]],
        [sort, ["hover", "active"]],
      ] as const,
      async ([element, states]) => whileForced(element, states, () => colorsOf(element).fill),
    );
    expect(fills).toEqual([highlight, highlight, highlight, highlight]);
    const ring = await whileForced(row, ["focus", "focus-visible"], () => {
      const style = getComputedStyle(row);
      return [style.outlineStyle, paint(style.outlineColor).join() === canvas ? "hidden" : "shown"];
    });
    expect(ring).toEqual(["solid", "shown"]);
  });

  it("a data table's resize handle and pinned area", async () => {
    await render(
      // Wide enough to pin the first column (D-366), too narrow for every column.
      <div style={{ inlineSize: 640 }}>
        <DataTable
          label="Trails"
          columns={[
            { key: "trail", label: "Trail", width: 120 },
            { key: "region", label: "Region", width: 300 },
            { key: "status", label: "Status", width: 300 },
          ]}
          rows={[
            { id: "cedar", trail: "Cedar Hollow", region: "Foothills", status: "Open" },
            { id: "otter", trail: "Otter Bend", region: "River Valley", status: "Closed" },
          ]}
          rowKey={(row) => row.id}
          loadingLabel="Loading trails"
          empty={{ title: "No trails yet" }}
          selected={["cedar"]}
          onSelectionChange={() => {}}
        />
      </div>,
    );
    const canvas = systemColor("Canvas");
    const shows = (color: string): string => (paint(color).join() === canvas ? "hidden" : "shown");
    const handle = findIn(".tl-data-table__resize");
    const line = (): [string, string] => {
      const style = getComputedStyle(handle, "::after");
      return [style.opacity, paint(style.backgroundColor).join()];
    };
    // The handle's line: the text color while its heading row is hovered, Highlight on its own
    // hover, pressed or focused.
    const headings = findIn("thead tr");
    expect(await whileForced(headings, ["hover"], line)).toEqual(["1", systemColor("CanvasText")]);
    expect(await whileForced(handle, ["hover"], line)).toEqual(["1", systemColor("Highlight")]);
    expect(await whileForced(handle, ["active"], line)).toEqual(["1", systemColor("Highlight")]);
    const ring = await whileForced(handle, ["focus", "focus-visible"], () => {
      const style = getComputedStyle(handle);
      return [style.outlineStyle, shows(style.outlineColor), line()[1]];
    });
    expect(ring).toEqual(["solid", "shown", systemColor("Highlight")]);
    // The pinned area's end, while the table scrolls sideways.
    const [chosen, other] = [...document.querySelectorAll<HTMLTableRowElement>("tbody tr")];
    const end = getComputedStyle(other!.cells[1]!, "::after");
    expect([end.borderInlineEndStyle, shows(end.borderInlineEndColor)]).toEqual(["solid", "shown"]);
    // A selected row's outline runs on over its pinned cells, in Highlight.
    const outline = getComputedStyle(chosen!.cells[0]!, "::before");
    expect([
      outline.borderTopWidth,
      outline.borderLeftWidth,
      paint(outline.borderTopColor).join(),
      paint(getComputedStyle(chosen!).outlineColor).join(),
    ]).toEqual(["2px", "2px", systemColor("Highlight"), systemColor("Highlight")]);
    expect(getComputedStyle(other!.cells[0]!, "::before").content).toBe("none");
  });

  it("a data table keeps an on filter button's edge, and a text filter's dot", async () => {
    await render(
      <DataTable
        label="Trails"
        columns={[
          { key: "trail", label: "Trail" },
          { key: "status", label: "Status", type: "options", options: [{ value: "open" }] },
        ]}
        rows={[{ id: "cedar", trail: "Cedar Hollow", status: "open" }]}
        rowKey={(row) => row.id}
        loadingLabel="Loading trails"
        empty={{ title: "No trails yet" }}
        defaultFilters={{ trail: { contains: "a" }, status: { values: ["open"] } }}
        onFiltersChange={() => {}}
      />,
    );
    const canvas = systemColor("Canvas");
    const edge = (element: Element): string[] => {
      const style = getComputedStyle(element);
      return [
        style.borderTopStyle,
        paint(style.borderTopColor).join() === canvas ? "hidden" : "shown",
      ];
    };
    const buttons = [...document.querySelectorAll(".tl-data-table__filter")];
    expect(buttons.map(edge)).toEqual([
      ["solid", "shown"],
      ["solid", "shown"],
    ]);
    const dot = findIn(".tl-data-table__filter-dot");
    expect(edge(dot)).toEqual(["solid", "shown"]);
  });

  it("a data table's filter button shows its press, on or off", async () => {
    await render(
      <DataTable
        label="Trails"
        columns={[
          { key: "trail", label: "Trail" },
          { key: "status", label: "Status", type: "options", options: [{ value: "open" }] },
        ]}
        rows={[{ id: "cedar", trail: "Cedar Hollow", status: "open" }]}
        rowKey={(row) => row.id}
        loadingLabel="Loading trails"
        empty={{ title: "No trails yet" }}
        defaultFilters={{ status: { values: ["open"] } }}
        onFiltersChange={() => {}}
      />,
    );
    const buttons = [...document.querySelectorAll(".tl-data-table__filter")];
    expect(buttons.map((each) => each.hasAttribute("data-on"))).toEqual([false, true]);
    const pressed = await sequentially(buttons, async (each) =>
      whileForced(each, ["active"], () => colorsOf(each)),
    );
    const press = { fill: systemColor("Highlight"), text: systemColor("HighlightText") };
    expect(pressed).toEqual([press, press]);
  });

  it("a disabled control says so in the system's gray, chosen or not", async () => {
    await render(
      <>
        <Checkbox label="Send updates" checked disabled onChange={() => {}} />
        <Switch label="Send photos" checked disabled onChange={() => {}} />
        <ChoiceChip pressed disabled onPressedChange={() => {}}>
          Mornings
        </ChoiceChip>
        <ChoiceChip pressed={false} disabled onPressedChange={() => {}}>
          Evenings
        </ChoiceChip>
      </>,
    );
    const [gray, canvas] = [systemColor("GrayText"), systemColor("Canvas")];
    for (const box of document.querySelectorAll("input")) {
      expect(colorsOf(box).fill).toBe(gray);
      expect(colorsOf(box, "::before").fill).toBe(canvas);
      const row = findIn(".tl-selection:has(:disabled)");
      expect([getComputedStyle(row).opacity, colorsOf(row).text]).toEqual(["1", gray]);
    }
    const [on, off] = [...document.querySelectorAll(".tl-choice-chip")];
    expect(on === undefined ? null : colorsOf(on)).toEqual({ fill: gray, text: canvas });
    expect(off === undefined ? null : colorsOf(off).text).toBe(gray);
    expect(off === undefined ? null : getComputedStyle(off).opacity).toBe("1");
  });

  it("a chosen day that can't be picked is gray on the page's own fill, with an edge", async () => {
    await render(<Calendar value="2026-12-10" min="2026-12-15" today="2026-12-28" />);
    const day = findIn('.tl-calendar__day[data-day="2026-12-10"]');
    expect(day.matches(":disabled[data-chosen]")).toBe(true);
    expect(colorsOf(day)).toEqual({ fill: systemColor("Canvas"), text: systemColor("GrayText") });
    const edge = getComputedStyle(day);
    expect([edge.borderTopStyle, paint(edge.borderTopColor).join()]).toEqual([
      "solid",
      systemColor("GrayText"),
    ]);
  });

  it("a stacked row's quiet text and box stay readable while it's hovered or pressed", async () => {
    await render(
      <div style={{ inlineSize: 360 }}>
        <DataTable
          label="Trails"
          columns={[
            { key: "trail", label: "Trail" },
            { key: "region", label: "Region" },
          ]}
          stacked={{ secondary: ["region"], icon: () => "★" }}
          rows={[
            { id: "cedar", trail: "Cedar Hollow", region: "Foothills" },
            { id: "otter", trail: "Otter Bend", region: "Foothills" },
          ]}
          rowKey={(row) => row.id}
          loadingLabel="Loading trails"
          empty={{ title: "No trails yet" }}
          selected={["cedar"]}
          onSelectionChange={() => {}}
        />
      </div>,
    );
    const highlight = systemColor("Highlight");
    const inverse = systemColor("HighlightText");
    const ticked = findIn('[data-key="cedar"]');
    const other = findIn('[data-key="otter"]');
    expect(await whileForced(other, ["hover"], stackedLook(other))).toMatchObject({
      row: highlight,
      quiet: inverse,
      icon: inverse,
    });
    // Hovered, a ticked row stays as it was: its outline and box say it's ticked.
    const rest = stackedLook(ticked)();
    expect(rest).toMatchObject({ box: highlight });
    expect(await whileForced(ticked, ["hover"], stackedLook(ticked))).toEqual(rest);
    expect(await whileForced(ticked, ["hover", "active"], stackedLook(ticked))).toEqual({
      row: highlight,
      quiet: inverse,
      icon: inverse,
      box: inverse,
      outline: inverse,
    });
  });

  it("a data table's View button keeps its edge", async () => {
    await render(
      <DataTable
        label="Trails"
        columns={[
          { key: "trail", label: "Trail" },
          { key: "status", label: "Status" },
        ]}
        rows={[{ id: "cedar", trail: "Cedar Hollow", status: "Open" }]}
        rowKey={(row) => row.id}
        loadingLabel="Loading trails"
        empty={{ title: "No trails yet" }}
        defaultView={{ density: "compact" }}
      />,
    );
    const canvas = systemColor("Canvas");
    const view = findIn(".tl-data-table__view .tl-button");
    const style = getComputedStyle(view);
    expect([
      style.borderTopStyle,
      paint(style.borderTopColor).join() === canvas ? "hidden" : "shown",
    ]).toEqual(["solid", "shown"]);
  });

  it("a data table's selected rows have an outline, and its focused one a different one", async () => {
    await render(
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
        selected={["cedar"]}
        onSelectionChange={() => {}}
      />,
    );
    const [chosen, other] = [...document.querySelectorAll<HTMLElement>("tbody tr")];
    expect(outlineOf(chosen!)).toEqual(["solid", "2px", systemColor("Highlight")]);
    expect(outlineOf(other!)[0]).toBe("none");
    const focusedRing = await whileForced(chosen!, ["focus-visible"], () => outlineOf(chosen!));
    expect(focusedRing).toEqual(["solid", "2px", systemColor("CanvasText")]);
  });

  it("a data table keeps its line under stuck headings, on a solid fill", async () => {
    const rows = Array.from({ length: 40 }, (_, at) => ({ id: `t${at}`, trail: `Trail ${at}` }));
    await render(
      <DataTable
        label="Trails"
        columns={[{ key: "trail", label: "Trail" }]}
        rows={rows}
        rowKey={(row) => row.id}
        loadingLabel="Loading trails"
        empty={{ title: "No trails yet" }}
        footer="scroll"
        total={200}
      />,
    );
    const box = findIn(".tl-data-table__scroll");
    box.scrollTop = 600;
    const heading = findIn("th");
    const style = getComputedStyle(heading);
    const canvas = systemColor("Canvas");
    expect([
      style.position,
      style.borderBottomStyle,
      paint(style.borderBottomColor).join() === canvas ? "hidden" : "shown",
    ]).toEqual(["sticky", "solid", "shown"]);
    // Rows don't show through: the heading keeps a solid Canvas fill.
    expect(colorsOf(heading).fill).toBe(canvas);
    expect(style.backgroundColor).toMatch(/^rgb\(/);
  });

  it("a data table's stacked rows mark hover and press, and keep their ring and group heading's edge", async () => {
    await render(
      <div style={{ inlineSize: 360 }}>
        <DataTable
          label="Trails"
          columns={[
            { key: "trail", label: "Trail" },
            { key: "status", label: "Status" },
          ]}
          rows={[
            { id: "cedar", trail: "Cedar Hollow", status: "Open" },
            { id: "otter", trail: "Otter Bend", status: "Closed" },
          ]}
          rowKey={(row) => row.id}
          loadingLabel="Loading trails"
          empty={{ title: "No trails yet" }}
          groupBy="status"
          rowActions={[{ label: "Rename", onSelect: () => {} }]}
        />
      </div>,
    );
    const canvas = systemColor("Canvas");
    const highlight = systemColor("Highlight");
    const row = findIn(".tl-data-table__stacked-row");
    const fills = await sequentially([["hover"], ["hover", "active"]] as const, async (states) =>
      whileForced(row, states, () => colorsOf(row).fill),
    );
    expect(fills).toEqual([highlight, highlight]);
    const ring = await whileForced(row, ["focus", "focus-visible"], () => {
      const style = getComputedStyle(row);
      return [style.outlineStyle, paint(style.outlineColor).join() === canvas ? "hidden" : "shown"];
    });
    expect(ring).toEqual(["solid", "shown"]);
    const heading = findIn(".tl-data-table__group-heading");
    const edge = getComputedStyle(heading);
    expect([
      edge.borderBottomStyle,
      paint(edge.borderBottomColor).join() === canvas ? "hidden" : "shown",
    ]).toEqual(["solid", "shown"]);
    // The details sheet's buttons keep their edges, and show a press.
    row.click();
    await expect.poll(() => document.querySelector("dialog[open]")).not.toBeNull();
    const buttons = [...document.querySelectorAll<HTMLElement>("dialog[open] .tl-button")];
    expect(buttons.map((button) => getComputedStyle(button).borderTopStyle)).toEqual([
      "solid",
      "solid",
    ]);
    const pressed = await sequentially(buttons, async (button) =>
      whileForced(button, ["hover", "active"], () => colorsOf(button).fill),
    );
    expect(pressed).toEqual([highlight, highlight]);
  });

  it("a details sheet's actions show an edge and a press, but no press while paused (D-446)", async () => {
    const screen = await render(<DetailsTable />);
    const canvas = systemColor("Canvas");
    const highlight = systemColor("Highlight");
    findIn(".tl-data-table__stacked-row").click();
    await expect.poll(() => document.querySelector("dialog[open]")).not.toBeNull();
    const rows = [
      ...document.querySelectorAll<HTMLElement>("dialog[open] .tl-data-table__details-button"),
    ];
    expect(rows.map((row) => row.textContent)).toEqual(["Open", "Delete"]);
    expect(
      rows.map((row) => {
        const style = getComputedStyle(row);
        return [
          style.borderTopStyle,
          paint(style.borderTopColor).join() === canvas ? "hidden" : "shown",
        ];
      }),
    ).toEqual([
      ["solid", "shown"],
      ["solid", "shown"],
    ]);
    const pressedFills = async (): Promise<string[]> =>
      sequentially(rows, async (row) =>
        whileForced(row, ["hover", "active"], () => colorsOf(row).fill),
      );
    expect(await pressedFills()).toEqual([highlight, highlight]);
    await screen.rerender(<DetailsTable loading />);
    await expect.poll(() => rows[1]?.getAttribute("aria-disabled")).toBe("true");
    expect(await pressedFills()).not.toContain(highlight);
  });

  it("a data table's select mode shows its boxes, ticked rows and bar in system colors (D-240)", async () => {
    await render(
      <div style={{ inlineSize: 360 }}>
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
          selected={["cedar"]}
          selectionActions={[{ label: "Edit", onSelect: () => {} }]}
        />
      </div>,
    );
    const canvas = systemColor("Canvas");
    const highlight = systemColor("Highlight");
    const ticked = findIn(".tl-data-table__stacked-row[aria-checked='true']");
    const plain = findIn(".tl-data-table__stacked-row[aria-checked='false']");
    const tickedBox = findIn("[aria-checked='true'] .tl-data-table__stacked-check");
    const plainBox = findIn("[aria-checked='false'] .tl-data-table__stacked-check");
    const outline = getComputedStyle(ticked);
    expect([outline.outlineStyle, paint(outline.outlineColor).join()]).toEqual([
      "solid",
      highlight,
    ]);
    expect(getComputedStyle(plain).outlineStyle).toBe("none");
    expect(paint(getComputedStyle(tickedBox).backgroundColor).join()).toBe(highlight);
    expect(paint(getComputedStyle(tickedBox, "::before").backgroundColor).join()).toBe(
      systemColor("HighlightText"),
    );
    const edge = getComputedStyle(plainBox);
    expect([
      edge.borderTopStyle,
      paint(edge.borderTopColor).join() === canvas ? "hidden" : "shown",
      paint(edge.backgroundColor).join(),
    ]).toEqual(["solid", "shown", canvas]);
    const bar = getComputedStyle(findIn(".tl-data-table__select-bar"));
    expect([
      bar.borderTopStyle,
      paint(bar.borderTopColor).join() === canvas ? "hidden" : "shown",
    ]).toEqual(["solid", "shown"]);
  });

  it("select mode's Actions shows an edge and a press, but no press while paused (D-449)", async () => {
    const screen = await render(<SelectingTable />);
    const highlight = systemColor("Highlight");
    const actions = findIn(".tl-data-table__select-bar .tl-data-table__select-actions");
    const style = getComputedStyle(actions);
    expect([
      style.borderTopStyle,
      paint(style.borderTopColor).join() === systemColor("Canvas") ? "hidden" : "shown",
    ]).toEqual(["solid", "shown"]);
    const pressed = async (): Promise<string> =>
      whileForced(actions, ["hover", "active"], () => colorsOf(actions).fill);
    expect(await pressed()).toBe(highlight);
    await screen.rerender(<SelectingTable loading />);
    await expect.poll(() => actions.getAttribute("aria-disabled")).toBe("true");
    expect(await pressed()).not.toBe(highlight);
  });

  it("the wide selection bar's actions show a press, danger ones too, but none while paused (D-453)", async () => {
    const screen = await render(<WideSelection />);
    const pressed = { fill: systemColor("Highlight"), text: systemColor("HighlightText") };
    const buttons = [...document.querySelectorAll<HTMLElement>(".tl-data-table__bar .tl-button")];
    expect(buttons.map((button) => button.textContent)).toEqual(["Edit", "Delete", ""]);
    const actions = buttons.slice(0, 2);
    const looks = async (): Promise<{ fill: string; text: string }[]> =>
      sequentially(actions, async (action) =>
        whileForced(action, ["hover", "active"], () => ({
          fill: paint(getComputedStyle(action).backgroundColor).join(),
          text: paint(getComputedStyle(action).color).join(),
        })),
      );
    expect(await looks()).toEqual([pressed, pressed]);
    await screen.rerender(<WideSelection loading />);
    await expect.poll(() => actions[1]?.getAttribute("aria-disabled")).toBe("true");
    const off = { fill: systemColor("ButtonFace"), text: systemColor("ButtonText") };
    expect(await looks()).toEqual([off, off]);
  });

  it("the wide table's strip keeps its edge, its line, search's edge and the thin line (D-515, D-519)", async () => {
    await render(<WideSelection searchLabel="Search trails" />);
    const canvas = systemColor("Canvas");
    const shown = (color: string): string => (paint(color).join() === canvas ? "hidden" : "shown");
    const strip = getComputedStyle(findIn(".tl-data-table__toolbar"));
    expect([
      strip.borderTopStyle,
      shown(strip.borderTopColor),
      strip.borderBottomStyle,
      strip.borderBottomWidth,
      shown(strip.borderBottomColor),
    ]).toEqual(["solid", "shown", "solid", "1px", "shown"]);
    // Search's fill is gone: its edge shows instead.
    const search = getComputedStyle(findIn(".tl-data-table__search"));
    expect([
      paint(search.backgroundColor).join() === systemColor("Field") ||
        paint(search.backgroundColor).join() === canvas,
      search.borderTopStyle,
      search.borderTopWidth,
      paint(search.borderTopColor).join(),
    ]).toEqual([true, "solid", "1px", systemColor("FieldText")]);
    const line = getComputedStyle(findIn(".tl-data-table__bar"), "::before");
    expect([line.width, paint(line.backgroundColor).join()]).toEqual([
      "1px",
      systemColor("CanvasText"),
    ]);
  });

  it("the strip's ⋯, ✕ and View show a hover, a press and a focus ring (D-515)", async () => {
    await render(
      <div style={{ inlineSize: 640 }}>
        <DataTable
          label="Trails"
          columns={[{ key: "trail", label: "Trail" }]}
          rows={[{ id: "cedar", trail: "Cedar Hollow" }]}
          rowKey={(row) => row.id}
          loadingLabel="Loading trails"
          empty={{ title: "No trails yet" }}
          searchLabel="Search trails"
          selected={["cedar"]}
          selectionActions={["Edit", "Rename the trail", "Move to another region", "Archive"].map(
            (label) => ({ label, onSelect: () => {} }),
          )}
        />
      </div>,
    );
    await expect
      .poll(() => document.querySelector(".tl-data-table__bar [aria-label='More actions']"))
      .not.toBeNull();
    const controls = [
      ...document.querySelectorAll<HTMLElement>(".tl-data-table__bar-button"),
      findIn(".tl-data-table__view > .tl-button"),
    ];
    const canvas = systemColor("Canvas");
    const looks = await sequentially(controls, async (each) => {
      const edge = (): string => paint(getComputedStyle(each).borderTopColor).join();
      const rest = { fill: colorsOf(each).fill, edge: edge() };
      const hovered = await whileForced(each, ["hover"], edge);
      const pressed = await whileForced(each, ["hover", "active"], () => colorsOf(each));
      const ring = await whileForced(each, ["focus-visible"], () => {
        const style = getComputedStyle(each);
        return [
          style.outlineStyle,
          style.outlineWidth,
          paint(style.outlineColor).join() !== canvas,
        ];
      });
      return { rest: rest.edge !== hovered && rest.fill !== pressed.fill, hovered, pressed, ring };
    });
    const highlight = systemColor("Highlight");
    expect(looks).toEqual(
      controls.map(() => ({
        rest: true,
        hovered: highlight,
        pressed: { fill: highlight, text: systemColor("HighlightText") },
        ring: ["solid", "2px", true],
      })),
    );
  });

  it("a phone table's Select shows no press while it's off (D-453)", async () => {
    await render(<WideSelection width={360} rows={[]} />);
    const select = findIn(".tl-data-table__select-button");
    expect(select.getAttribute("aria-disabled")).toBe("true");
    const look = await whileForced(select, ["hover", "active"], () => [
      paint(getComputedStyle(select).backgroundColor).join(),
      paint(getComputedStyle(select).color).join(),
    ]);
    expect(look).toEqual([systemColor("ButtonFace"), systemColor("ButtonText")]);
  });

  it("a data table's filter chips and filter sheet rows keep their edges and mark hover and press", async () => {
    await render(
      <div style={{ inlineSize: 360 }}>
        <DataTable
          label="Trails"
          columns={[
            { key: "trail", label: "Trail" },
            { key: "status", label: "Status", type: "options", options: [{ value: "Open" }] },
          ]}
          rows={[{ id: "cedar", trail: "Cedar Hollow", status: "Open" }]}
          rowKey={(row) => row.id}
          loadingLabel="Loading trails"
          empty={{ title: "No trails yet" }}
          searchLabel="Search trails"
          defaultFilters={{ status: { values: ["Open"] } }}
          onFiltersChange={() => {}}
        />
      </div>,
    );
    const canvas = systemColor("Canvas");
    const highlight = systemColor("Highlight");
    const chip = findIn(".tl-data-table__chip");
    const face = findIn(".tl-data-table__chip-face", chip);
    const edge = getComputedStyle(face);
    // The pill's shape is its border, which stays; hover and press take Highlight.
    expect([
      edge.borderTopStyle,
      paint(edge.borderTopColor).join() === canvas ? "hidden" : "shown",
    ]).toEqual(["solid", "shown"]);
    const chipFills = await sequentially(
      [["hover"], ["hover", "active"]] as const,
      async (states) => whileForced(chip, states, () => colorsOf(face).fill),
    );
    expect(chipFills).toEqual([highlight, highlight]);
    const ring = await whileForced(chip, ["focus", "focus-visible"], () => {
      const style = getComputedStyle(face);
      return [style.outlineStyle, paint(style.outlineColor).join() === canvas ? "hidden" : "shown"];
    });
    expect(ring).toEqual(["solid", "shown"]);
    // The sheet's rows: hover and press take Highlight, with their text in HighlightText.
    document.querySelector<HTMLElement>(".tl-data-table__sheet-button")?.click();
    await expect.poll(() => document.querySelector("dialog[open] [data-page]")).not.toBeNull();
    const row = findIn("dialog[open] [data-page]");
    const value = findIn(".tl-data-table__sheet-value", row);
    const rows = await sequentially([["hover"], ["hover", "active"]] as const, async (states) =>
      whileForced(row, states, () => [
        colorsOf(row).fill,
        paint(getComputedStyle(value).color).join(),
      ]),
    );
    const text = systemColor("HighlightText");
    expect(rows).toEqual([
      [highlight, text],
      [highlight, text],
    ]);
  });

  it("the whole phone table keeps its edges and ring, in and out of select mode (D-408)", async () => {
    const canvas = systemColor("Canvas");
    /** An element's solid edge, and whether it shows against the page. */
    const edgeOf = (element: Element): [string, string] => {
      const style = getComputedStyle(element);
      return [
        style.borderTopStyle,
        paint(style.borderTopColor).join() === canvas ? "hidden" : "shown",
      ];
    };
    /** An element's keyboard focus ring, and whether it shows. */
    const ringOf = async (element: HTMLElement, part: Element = element): Promise<string[]> =>
      whileForced(element, ["focus", "focus-visible"], () => {
        const style = getComputedStyle(part);
        return [
          style.outlineStyle,
          paint(style.outlineColor).join() === canvas ? "hidden" : "shown",
        ];
      });
    const screen = await render(<WholePhone selected={[]} />);
    const search = findIn(".tl-data-table input[type='search']");
    const chip = findIn(".tl-data-table__chip");
    const face = findIn(".tl-data-table__chip-face");
    expect([edgeOf(search), edgeOf(face), edgeOf(findIn(".tl-data-table__select-button"))]).toEqual(
      [
        ["solid", "shown"],
        ["solid", "shown"],
        ["solid", "shown"],
      ],
    );
    expect(await ringOf(chip, face)).toEqual(["solid", "shown"]);
    expect(await ringOf(findIn(".tl-data-table__stacked-row"))).toEqual(["solid", "shown"]);
    // The filter button's pill takes Highlight when pressed, as an Input's end button does.
    const filter = findIn(".tl-data-table__sheet-button");
    const pressed = await whileForced(filter, ["active"], () => colorsOf(filter, "::before").fill);
    expect(pressed).toBe(systemColor("Highlight"));
    // Select mode: the bar covers search and chips; boxes and the bar keep their edges.
    await screen.rerender(<WholePhone selected={["cedar"]} />);
    expect(document.querySelector(".tl-data-table__chip")).toBeNull();
    expect([
      edgeOf(findIn(".tl-data-table__select-bar")),
      edgeOf(findIn("[aria-checked='false'] .tl-data-table__stacked-check")),
    ]).toEqual([
      ["solid", "shown"],
      ["solid", "shown"],
    ]);
    expect(
      paint(
        getComputedStyle(findIn("[aria-checked='true'] .tl-data-table__stacked-check"))
          .backgroundColor,
      ).join(),
    ).toBe(systemColor("Highlight"));
    expect(await ringOf(findIn(".tl-data-table__stacked-row"))).toEqual(["solid", "shown"]);
  });

  it("a data table's capsule keeps its edge, and its buttons show a press and a ring", async () => {
    await render(
      <div style={{ inlineSize: 360 }}>
        <DataTable
          label="Trails"
          columns={[{ key: "trail", label: "Trail" }]}
          rows={[{ id: "cedar", trail: "Cedar Hollow" }]}
          rowKey={(row) => row.id}
          loadingLabel="Loading trails"
          empty={{ title: "No trails yet" }}
          footer={{ wide: "pager", phone: "capsule" }}
          total={30}
        />
      </div>,
    );
    const canvas = systemColor("Canvas");
    const capsule = findIn(".tl-data-table__capsule");
    // Its fill and shadow go: the edge alone shows where it floats.
    const edge = getComputedStyle(capsule);
    expect([
      edge.borderTopStyle,
      paint(edge.borderTopColor).join() === canvas ? "hidden" : "shown",
      edge.boxShadow,
    ]).toEqual(["solid", "shown", "none"]);
    const next = findIn("[aria-label='Next page']", capsule);
    expect(await whileForced(next, ["hover", "active"], () => colorsOf(next).fill)).toBe(
      systemColor("Highlight"),
    );
    const ring = await whileForced(next, ["focus", "focus-visible"], () => {
      const style = getComputedStyle(next);
      return [style.outlineStyle, paint(style.outlineColor).join() === canvas ? "hidden" : "shown"];
    });
    expect(ring).toEqual(["solid", "shown"]);
  });

  it("a data table's loading bar, placeholders and state icons show", async () => {
    const screen = await render(stateTable({ loading: true }));
    const bar = findIn(".tl-data-table__progress");
    expect(colorsOf(bar, "::after").fill).toBe(systemColor("Highlight"));
    await screen.rerender(stateTable({ loading: true, rows: [] }));
    const line = findIn(".tl-skeleton__line");
    const outline = getComputedStyle(line, "::before");
    expect([outline.outlineStyle, paint(outline.outlineColor).join()]).toEqual([
      "solid",
      systemColor("CanvasText"),
    ]);
    await screen.rerender(stateTable({ rows: [] }));
    expect(iconColor()).toBe(systemColor("CanvasText"));
    await screen.rerender(stateTable({ failed: true }));
    expect(iconColor()).toBe(systemColor("CanvasText"));
  });

  it("a tooltip has an edge and readable text", async () => {
    await render(
      <Tooltip text="Adds a stop.">
        <button type="button">Add</button>
      </Tooltip>,
    );
    await userEvent.tab();
    const tip = findIn(":popover-open");
    expect(tip.textContent).toBe("Adds a stop.");
    const style = getComputedStyle(tip);
    const canvas = systemColor("Canvas");
    expect([style.borderTopStyle, style.borderTopWidth]).toEqual(["solid", "1px"]);
    expect(paint(style.borderTopColor).join()).not.toBe(canvas);
    expect(colorsOf(tip)).toEqual({ fill: canvas, text: systemColor("CanvasText") });
  });

  it("a press shows on every control, in the system's selection colors", async () => {
    await render(
      <>
        <Button variant="primary">Save</Button>
        <Button variant="ghost">Skip</Button>
        <Button variant="danger">Delete</Button>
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
          onChange={() => {}}
        />
        <Tabs
          label="Trip"
          items={[
            { value: "stops", label: "Stops", panel: "Stops" },
            { value: "notes", label: "Notes", panel: "Notes" },
          ]}
          value="stops"
          onChange={() => {}}
        />
        <List>
          <ListRow title={<a href="#photos">Photos</a>} />
        </List>
        <Sidebar groups={GROUPS} current="#home" />
        <Toast
          message={{ text: "Moved", action: { label: "Undo", onAction: () => {} } }}
          onDismiss={() => {}}
        />
        <Checkbox label="Off" />
        <Checkbox label="On" defaultChecked />
        <Menu
          label="File"
          items={[
            { label: "Rename", onSelect: () => {} },
            { label: "Remove", onSelect: () => {}, tone: "danger" },
          ]}
        />
      </>,
    );
    control("File▾").click();
    const fill = (text: string): string => {
      const element = control(text);
      return colorsOf(element.querySelector("input") ?? element).fill;
    };
    const highlight = systemColor("Highlight");
    const swapped = systemColor("HighlightText");
    // Some are in the selection colors already, so a press swaps them.
    const inverted = ["Near", "Home", "On"];
    const plain = "Save,Skip,Delete,Week▾,Open,Grid,Notes,Photos,Files,Undo,Off,Rename,Remove";
    const names = [...plain.split(","), ...inverted];
    const expected = names.map((name) => [name, inverted.includes(name) ? swapped : highlight]);
    // Read before any press, so nothing is still fading back.
    const atRest = names.map((name) => [name, fill(name)]);
    expect(atRest.filter(([, color], index) => color === expected[index]?.[1])).toEqual([]);
    const pressed = await sequentially(names, async (name) => [
      name,
      await whileForced(control(name), ["active"], () => fill(name)),
    ]);
    expect(pressed).toEqual(expected);
  });

  it("a pressed tab keeps its line on a touch screen, in a system color", async () => {
    await setTouch(true);
    try {
      await render(
        <Tabs
          label="Trip"
          items={[
            { value: "stops", label: "Stops", panel: "Stops" },
            { value: "notes", label: "Notes", panel: "Notes" },
          ]}
          value="stops"
          onChange={() => {}}
        />,
      );
      const line = await whileForced(control("Notes"), ["active"], () =>
        paint(getComputedStyle(control("Notes"), "::after").backgroundColor).join(),
      );
      expect(line).toBe(systemColor("HighlightText"));
    } finally {
      await setTouch(false);
    }
  });

  it("a press shows on a bottom bar's tab", async () => {
    await page.viewport(390, 800);
    const screen = await render(<BottomNav items={TABS} groups={GROUPS} current="#home" />);
    const tab = screen.getByRole("link", { name: "Files" }).element();
    expect(await whileForced(tab, ["active"], () => colorsOf(tab))).toEqual({
      fill: systemColor("Highlight"),
      text: systemColor("HighlightText"),
    });
  });
});
