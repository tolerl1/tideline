// Storybook's props tables come from react-docgen. Check it reads each component's props, with
// descriptions, options and defaults, so the catalog's tables aren't silently empty.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "react-docgen";
import { describe, expect, it } from "vitest";

const src = join(import.meta.dirname, "..", "src");

/** The props react-docgen finds in a component file. */
/** How a props table spells a type: its source text without trailing `undefined`, or a literal. */
function typeOf(type: {
  name: string;
  raw?: string;
  value?: unknown;
  elements?: { name: string; raw?: string; value?: unknown }[];
}): string {
  if (type.name === "union" && type.elements !== undefined) {
    const rest = type.elements.filter((element) => element.name !== "undefined");
    if (rest.length === 1 && rest[0] !== undefined && rest[0].name !== "unknown") {
      return typeOf(rest[0]);
    }
    if (rest.length !== type.elements.length && type.raw !== undefined) {
      const cleaned = type.raw.replace(/\s*\|\s*undefined\s*$/, "");
      return cleaned.startsWith("(") && cleaned.endsWith(")") ? cleaned.slice(1, -1) : cleaned;
    }
  }
  if (type.raw !== undefined) {
    return type.raw;
  }
  return type.name === "literal" && typeof type.value === "string" ? type.value : type.name;
}

function propsOf(
  file: string,
): Record<string, { description: string; default?: string; type?: string; required?: true }> {
  const [doc] = parse(readFileSync(join(src, file), "utf8"), { filename: file });
  return Object.fromEntries(
    Object.entries(doc?.props ?? {}).map(([name, prop]) => [
      name,
      {
        description: prop.description ?? "",
        ...(prop.defaultValue ? { default: String(prop.defaultValue.value) } : {}),
        ...(prop.tsType ? { type: typeOf(prop.tsType) } : {}),
        ...(prop.required ? { required: true as const } : {}),
      },
    ]),
  );
}

describe("Button's props table", () => {
  const props = propsOf("components/button/Button.tsx");

  it("lists every documented prop with a description", () => {
    expect(Object.keys(props)).toEqual([
      "variant",
      "size",
      "iconStart",
      "iconEnd",
      "iconOnly",
      "type",
    ]);
    expect(Object.entries(props).filter(([, prop]) => prop.description === "")).toEqual([]);
  });

  it("shows the options and defaults", () => {
    expect(props["variant"]?.default).toBe('"primary"');
    expect(props["variant"]?.type?.replaceAll(/\s+/g, " ")).toBe(
      '| "primary" | "accent" | "outline" | "secondary" | "ghost" | "danger" | "link"',
    );
    expect(props["size"]).toMatchObject({ default: '"md"', type: '"xs" | "sm" | "md" | "lg"' });
    expect(props["iconOnly"]?.default).toBe("false");
    expect(props["type"]?.default).toBe('"button"');
  });
});

describe("the field components' props tables", () => {
  it("lists Field's props with descriptions", () => {
    const props = propsOf("components/field/Field.tsx");
    expect(Object.keys(props)).toEqual([
      "label",
      "hint",
      "error",
      "required",
      "orientation",
      "children",
    ]);
    expect(Object.values(props).filter((prop) => prop.description === "")).toEqual([]);
  });

  it.each([
    ["components/field/Input.tsx", { type: '"text"' }],
    ["components/field/Textarea.tsx", { rows: "3" }],
  ])("shows %s's defaults", (file, defaults) => {
    const props = propsOf(file);
    for (const [name, value] of Object.entries(defaults)) {
      expect(props[name]?.default).toBe(value);
      expect(props[name]?.description).not.toBe("");
    }
  });
});

describe("Input's icon and button props tables", () => {
  it.each([
    ["components/field/Input.tsx", ["icon", "end"]],
    ["components/field/InputButton.tsx", ["icon", "label", "count"]],
  ])("%s lists its props with descriptions", (file, names) => {
    const props = propsOf(file);
    for (const name of names) {
      expect(props[name]?.description).toBeTruthy();
    }
  });

  it("shows InputButton's type default", () => {
    expect(propsOf("components/field/InputButton.tsx")["type"]?.default).toBe('"button"');
  });
});

describe("the chips' props tables", () => {
  it.each([
    ["components/chips/PickerChip.tsx", ["children", "expanded", "aria-haspopup"]],
    ["components/chips/ChoiceChip.tsx", ["children", "pressed", "onPressedChange"]],
    ["components/chips/ChoiceChipGroup.tsx", ["legend", "options", "value", "onChange"]],
    ["components/chips/SegmentedControl.tsx", ["legend", "options", "value", "onChange"]],
    ["components/chips/Badge.tsx", ["children"]],
  ])("%s lists its props with descriptions", (file, names) => {
    const props = propsOf(file);
    for (const name of names) {
      expect(props[name]?.description).toBeTruthy();
    }
  });

  it("shows the option list's element type", () => {
    expect(propsOf("components/chips/SegmentedControl.tsx")["options"]?.type).toBe("ChipOption[]");
  });
});

describe("the checkbox, radio group and switch props tables", () => {
  it.each([
    ["components/selection/Checkbox.tsx", ["label", "hint", "error", "required", "indeterminate"]],
    [
      "components/selection/RadioGroup.tsx",
      ["legend", "options", "value", "onChange", "name", "hint", "error", "required"],
    ],
    ["components/selection/Switch.tsx", ["label", "hint"]],
  ])("%s lists its props with descriptions", (file, names) => {
    const props = propsOf(file);
    for (const name of names) {
      expect(props[name]?.description).toBeTruthy();
    }
  });
});

describe("the alert, empty state and skeleton props tables", () => {
  it.each([
    ["components/alert/Alert.tsx", ["tone", "title", "actions", "toneLabel", "children"]],
    [
      "components/empty-state/EmptyState.tsx",
      ["title", "headingLevel", "icon", "actions", "children"],
    ],
    ["components/skeleton/Skeleton.tsx", ["shape", "lines", "width", "height"]],
    ["components/skeleton/Loading.tsx", ["loading", "label", "placeholder", "children"]],
  ])("%s lists its props with descriptions", (file, names) => {
    const props = propsOf(file);
    for (const name of names) {
      expect(props[name]?.description).toBeTruthy();
    }
  });

  it("shows the defaults and options", () => {
    expect(propsOf("components/alert/Alert.tsx")["tone"]).toMatchObject({
      default: '"info"',
      type: '"info" | "positive" | "warning" | "danger"',
    });
    expect(propsOf("components/skeleton/Skeleton.tsx")["shape"]).toMatchObject({
      default: '"text"',
      type: '"text" | "block" | "circle"',
    });
  });
});

describe("the card, list and meter props tables", () => {
  it.each([
    ["components/card/Card.tsx", ["title", "headingLevel", "actions", "children"]],
    ["components/list/List.tsx", ["children"]],
    ["components/list/ListRow.tsx", ["title", "meta", "trailing", "trailingTone", "children"]],
    ["components/meter/Meter.tsx", ["value", "max", "valueText", "label"]],
  ])("%s lists its props with descriptions", (file, names) => {
    const props = propsOf(file);
    for (const name of names) {
      expect(props[name]?.description).toBeTruthy();
    }
  });

  it("shows the defaults and options", () => {
    expect(propsOf("components/card/Card.tsx")["headingLevel"]).toMatchObject({
      default: "2",
      type: "2 | 3 | 4 | 5 | 6",
    });
    expect(propsOf("components/meter/Meter.tsx")["max"]?.default).toBe("100");
    expect(propsOf("components/list/ListRow.tsx")["trailingTone"]?.type).toBe(
      '"positive" | "warning" | "danger" | "info"',
    );
  });
});

describe("the sheet and toast props tables", () => {
  it.each([
    [
      "components/sheet/Sheet.tsx",
      ["open", "onClose", "title", "description", "actions", "children"],
    ],
    [
      "components/sheet/PickerSheet.tsx",
      ["legend", "options", "value", "onApply", "applyLabel", "cancelLabel", "children"],
    ],
    ["components/toast/Toast.tsx", ["message", "onDismiss", "duration"]],
  ])("%s lists its props with descriptions", (file, names) => {
    const props = propsOf(file);
    for (const name of names) {
      expect(props[name]?.description).toBeTruthy();
    }
  });

  it("shows the defaults", () => {
    expect(propsOf("components/toast/Toast.tsx")["duration"]?.default).toBe("6000");
    expect(propsOf("components/sheet/PickerSheet.tsx")["applyLabel"]?.default).toBe('"Apply"');
  });
});

describe("the tabs props table", () => {
  it("lists every prop with a description, and the items' type", () => {
    const props = propsOf("components/tabs/Tabs.tsx");
    expect(Object.keys(props)).toEqual(["label", "items", "value", "onChange"]);
    expect(Object.values(props).filter((prop) => prop.description === "")).toEqual([]);
    expect(props["items"]?.type).toBe("TabItem[]");
  });
});

describe("the menu props table", () => {
  it("lists every prop with a description, and the items' type", () => {
    const props = propsOf("components/menu/Menu.tsx");
    expect(Object.keys(props)).toEqual(["label", "items", "renderTrigger", "disabled"]);
    expect(Object.values(props).filter((prop) => prop.description === "")).toEqual([]);
    expect(props["items"]?.type).toBe(
      '(MenuItem | MenuCheckboxItem | MenuGroup | MenuRadioGroup | "separator")[]',
    );
  });
});

describe("the data table props table", () => {
  it("lists every prop with a description, and the columns' type", () => {
    const props = propsOf("components/data-table/DataTable.tsx");
    expect(Object.keys(props)).toEqual([
      "label",
      "columns",
      "rows",
      "rowKey",
      "sort",
      "defaultSort",
      "onSortChange",
      "sortable",
      "onRowOpen",
      "rowHref",
      "renderLink",
      "rowActions",
      "rowActionsLabel",
      "rowKeysHint",
      "loading",
      "loadingLabel",
      "empty",
      "error",
      "onRetry",
      "footer",
      "onFooterChange",
      "total",
      "page",
      "defaultPage",
      "onPageChange",
      "pageSize",
      "defaultPageSize",
      "pageSizes",
      "onPageSizeChange",
      "onLoadMore",
      "loadMoreSize",
      "maxHeight",
      "footerText",
      "searchLabel",
      "search",
      "defaultSearch",
      "onSearchChange",
      "filters",
      "defaultFilters",
      "onFiltersChange",
      "noResults",
      "filterText",
      "dateOptions",
      "selectionActions",
      "selected",
      "onSelectionChange",
      "selectLabel",
      "selectionText",
      "viewMenu",
      "viewText",
      "settingsKey",
      "view",
      "defaultView",
      "onViewChange",
      "stacked",
      "groupBy",
      "stackedText",
    ]);
    expect(Object.values(props).filter((prop) => prop.description === "")).toEqual([]);
    expect(props["columns"]?.type).toBe("DataTableColumn<Row>[]");
    // The app writes every state's words (D-250): none is built in, and these two are required.
    for (const name of ["loadingLabel", "empty"]) {
      expect(props[name]?.required).toBe(true);
      expect(props[name]?.default).toBeUndefined();
    }
    expect(props["error"]?.default).toBeUndefined();
    expect(props["rowKeysHint"]?.default).toBe('"Up and Down move between rows."');
    // The pager's English words are defaults the app can replace (D-318).
    // Spelled out, so the props table shows every value (D-386).
    expect(props["footer"]?.type?.replaceAll(/\s+/g, " ")).toBe(
      '| "pager" | "scroll" | { wide: "pager" | "scroll"; phone: "pager" | "capsule" | "scroll" }',
    );
    // When to use each phone footer (D-470).
    const footer = props["footer"]?.description.replaceAll(/\s+/g, " ");
    expect(footer).toContain(
      "`capsule` when the table is the page's main content and the last thing on it",
    );
    expect(footer).toContain("`pager` when it shares the page or has something below it");
    expect(props["onFooterChange"]?.type).toBe('(loading: "pager" | "scroll") => void');
    expect(props["defaultPage"]?.default).toBe("1");
    expect(props["footerText"]?.type).toBe("Partial<DataTableFooterText>");
    // No results' and the filter panels' English words are defaults too (D-343).
    expect(props["noResults"]?.type).toBe("Partial<DataTableNoResults>");
    expect(props["filterText"]?.type).toBe("Partial<DataTableFilterText>");
    // Selection: the app's actions and keys, and words it can replace (D-358).
    expect(props["selectionActions"]?.type).toBe("DataTableSelectionAction<Row>[]");
    expect(props["selectionText"]?.type).toBe("Partial<DataTableSelectionText>");
  });
});

describe("the popover props table", () => {
  it("lists every prop with a description, and the panel's content", () => {
    const props = propsOf("components/popover/Popover.tsx");
    expect(Object.keys(props)).toEqual(["label", "children", "renderTrigger", "disabled"]);
    expect(Object.values(props).filter((prop) => prop.description === "")).toEqual([]);
    expect(props["children"]?.type).toBe("ReactNode | ((close: () => void) => ReactNode)");
  });
});

describe("the tooltip props table", () => {
  it("lists every prop with a description, the sides and the default", () => {
    const props = propsOf("components/tooltip/Tooltip.tsx");
    expect(Object.keys(props).toSorted()).toEqual(["children", "placement", "text"]);
    expect(Object.values(props).filter((prop) => prop.description === "")).toEqual([]);
    expect(props["placement"]?.default).toBe('"top"');
  });
});

describe("the calendar props table", () => {
  it("lists every prop with a description, and the defaults", () => {
    const props = propsOf("components/calendar/Calendar.tsx");
    expect(Object.keys(props).toSorted()).toEqual([
      "defaultMonth",
      "defaultValue",
      "locale",
      "max",
      "min",
      "onChange",
      "rangeEnd",
      "rangeStart",
      "text",
      "today",
      "value",
      "weekStartsOn",
    ]);
    expect(Object.values(props).filter((prop) => prop.description === "")).toEqual([]);
    expect(props["weekStartsOn"]?.default).toBe("0");
    expect(props["locale"]?.default).toBe('"en-US"');
  });
});

describe("the date field props table", () => {
  it("lists every prop with a description, and the defaults", () => {
    const props = propsOf("components/calendar/DateField.tsx");
    expect(Object.keys(props).toSorted()).toEqual([
      "defaultMonth",
      "defaultValue",
      "formatDate",
      "locale",
      "max",
      "min",
      "onBlur",
      "onChange",
      "parseDate",
      "placeholder",
      "rangeEnd",
      "rangeStart",
      "text",
      "today",
      "value",
      "weekStartsOn",
    ]);
    expect(Object.values(props).filter((prop) => prop.description === "")).toEqual([]);
    expect(props["placeholder"]?.default).toBe('"Choose a date"');
    expect(props["locale"]?.default).toBe('"en-US"');
    expect(props["weekStartsOn"]?.default).toBe("0");
  });
});

describe("the stat tile props tables", () => {
  it("list every prop with a description, the trend's type and the default words", () => {
    const tile = propsOf("components/stat/StatTile.tsx");
    expect(Object.keys(tile)).toEqual(["label", "value", "trend", "note", "emptyText"]);
    expect(Object.values(tile).filter((prop) => prop.description === "")).toEqual([]);
    expect(tile["trend"]?.type).toBe("StatTrend");
    expect(tile["emptyText"]?.default).toBe('"No data yet"');
    expect(propsOf("components/stat/StatRow.tsx")["children"]?.description).toBeTruthy();
  });
});

describe("the navigation props tables", () => {
  it.each([
    ["components/nav/Sidebar.tsx", ["groups", "current", "renderLink", "header", "aria-label"]],
    [
      "components/nav/BottomNav.tsx",
      [
        "items",
        "groups",
        "current",
        "renderLink",
        "moreLabel",
        "sheetTitle",
        "closeLabel",
        "aria-label",
      ],
    ],
  ])("%s lists its props with descriptions", (file, names) => {
    const props = propsOf(file);
    for (const name of names) {
      expect(props[name]?.description).toBeTruthy();
    }
  });

  it("shows the default words", () => {
    const props = propsOf("components/nav/BottomNav.tsx");
    expect(props["moreLabel"]?.default).toBe('"More"');
    expect(props["sheetTitle"]?.default).toBe('"All pages"');
    expect(props["closeLabel"]?.default).toBe('"Close"');
  });
});
