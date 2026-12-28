// The catalog's guideline pages render the Markdown in docs/guidelines/, so there is one source.
import { existsSync, globSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { GUIDELINE_PAGES, storybookHref } from "../stories/support/guideline-links.js";

const root = join(import.meta.dirname, "..");

describe("the color guideline page", () => {
  it("renders docs/guidelines/color.md itself", () => {
    const page = readFileSync(join(root, "stories", "guidelines", "color.mdx"), "utf8");
    expect(page).toContain('import guide from "../../docs/guidelines/color.md?raw";');
    expect(page).toContain("<Markdown>{guide}</Markdown>");
    expect(page).toContain('<Meta title="Guidelines/Using color" />');
  });
});

describe("the Button docs page", () => {
  const page = readFileSync(join(root, "stories", "components", "button.mdx"), "utf8");

  it("shows the props table and renders docs/guidelines/button.md itself", () => {
    expect(page).toContain("<ArgTypes of={ButtonStories} />");
    expect(page).toContain('import guide from "../../docs/guidelines/button.md?raw";');
    expect(page).toContain("<Markdown>{guide}</Markdown>");
  });

  it("has stories for every variant, size and state", () => {
    const stories = readFileSync(join(root, "stories", "components", "button.stories.tsx"), "utf8");
    for (const name of ["Playground", "Variants", "Sizes", "States"]) {
      expect(stories).toContain(`export const ${name} = meta.story(`);
    }
  });
});

describe("docs pages in dark mode", () => {
  const css = readFileSync(join(root, ".storybook", "preview.css"), "utf8");

  it("don't patch individual docs blocks", () => {
    expect(css).not.toMatch(/sbdocs-content|docblock|!important/);
  });

  it("style only guideline tables, not props tables or the token pages", () => {
    const rules = css.replaceAll(/\/\*.*?\*\//gs, "").match(/[^{}]+(?=\{)/g) ?? [];
    const loose = rules.filter(
      (rule) => /\b(table|thead|tbody|tr|th|td)\b/.test(rule) && !rule.includes("table.docs-table"),
    );
    expect(rules.length).toBeGreaterThan(5);
    expect(loose).toEqual([]);
    const users = globSync("stories/**/*.{ts,tsx,mdx}", { cwd: root }).filter((file) =>
      readFileSync(join(root, file), "utf8").includes("docs-table"),
    );
    expect(users).toEqual([join("stories", "support", "scroll-box.tsx")]);
  });
});

describe.each([
  ["card", "CardStories", ["Playground", "Variants"], ["actions={", "aria-label="]],
  [
    "list",
    "ListStories",
    ["Playground", "AllStates"],
    [
      'trailingTone="positive"',
      'trailingTone="warning"',
      'trailingTone="danger"',
      'trailingTone="info"',
      "<Meter",
    ],
  ],
  ["meter", "MeterStories", ["Playground", "AllStates"], ["value: 12, max: 10", "value: 0"]],
  [
    "field",
    "FieldStories",
    ["Playground", "Controls", "Required"],
    [
      "<BothSurfaces>",
      "error=",
      "hint=",
      "<Input",
      "<Textarea",
      "<Select",
      "<RadioGroup",
      "<Checkbox",
    ],
  ],
  [
    "input",
    "InputStories",
    ["Playground", "States", "Search"],
    [
      "<BothSurfaces>",
      "error=",
      "disabled",
      "placeholder=",
      "aria-label=",
      'icon="search"',
      "<InputButton",
      "count={",
    ],
  ],
  [
    "textarea",
    "TextareaStories",
    ["Playground", "States"],
    ["<BothSurfaces>", "error=", "disabled", "placeholder="],
  ],
  ["select", "SelectStories", ["Playground", "States"], ["<BothSurfaces>", "error=", "disabled"]],
  [
    "checkbox",
    "CheckboxStories",
    ["Playground", "States", "Required"],
    ["<BothSurfaces>", "indeterminate=", "error=", "disabled", "aria-label=", "required"],
  ],
  [
    "radio-group",
    "RadioGroupStories",
    ["Playground", "States", "Required"],
    ["<BothSurfaces>", "error=", "disabled", "required"],
  ],
  [
    "switch",
    "SwitchStories",
    ["Playground", "States"],
    ["<BothSurfaces>", "defaultChecked", "disabled"],
  ],
  ["badge", "BadgeStories", ["Playground", "Examples"], ["<BothSurfaces>", "<Badge>"]],
  [
    "picker-chip",
    "PickerChipStories",
    ["Playground", "States"],
    ["<BothSurfaces>", "expanded={", 'aria-haspopup="menu"', "disabled"],
  ],
  [
    "choice-chip",
    "ChoiceChipStories",
    ["Playground", "States", "Group"],
    ["<BothSurfaces>", "onPressedChange={", "disabled", "<ChoiceChipGroup", "disabled: true"],
  ],
  [
    "segmented-control",
    "SegmentedControlStories",
    ["Playground", "States"],
    ["<BothSurfaces>", "<Badge>", "disabled: true"],
  ],
  [
    "alert",
    "AlertStories",
    ["Playground", "Tones", "LongText"],
    [
      '["card", "background"]',
      'tone="info"',
      'tone="positive"',
      'tone="warning"',
      'tone="danger"',
      "actions={",
    ],
  ],
  [
    "empty-state",
    "EmptyStateStories",
    ["Playground", "Variants", "WithIcon"],
    ["headingLevel={", "actions={", "<Card", '<Icon name="list" />'],
  ],
  [
    "skeleton",
    "SkeletonStories",
    ["Playground", "Shapes", "WhileLoading"],
    [
      '["card", "background"]',
      'shape="circle"',
      'shape="block"',
      "<Loading",
      "<Alert",
      "<EmptyState",
      "<List",
    ],
  ],
  [
    "tabs",
    "TabsStories",
    ["Playground", "AllStates", "ManyTabs"],
    ['["card", "background"]', "disabled: true", "<Tabs", "<Badge>", "<Textarea"],
  ],
  [
    "data-table",
    "DataTableStories",
    [
      "Playground",
      "Sorting",
      "OpenAndActions",
      "States",
      "Narrow",
      "Surfaces",
      "RightToLeft",
      "Pager",
      "EndlessScroll",
      "SearchAndFilters",
      "Selection",
      "ViewAndSettings",
    ],
    [
      '(["card", "background"] as const)',
      "onSortChange=",
      "rowHref=",
      "renderLink=",
      "rowActions=",
      'tone: "danger"',
      'dir="rtl"',
      "loading={",
      "empty={{",
      "retryLabel:",
      "onRetry=",
      "searchLabel=",
      "onSearchChange=",
      "onFiltersChange=",
      "CHOICES[column.key]",
      'footer="pager"',
      "total={",
      "onPageChange=",
      "onPageSizeChange=",
      'footer="scroll"',
      "onLoadMore=",
      "selectionActions=",
      "onSelectionChange=",
      "settingsKey=",
      "onViewChange=",
      "view.widths",
    ],
  ],
  [
    "popover",
    "PopoverStories",
    ["Playground", "ColumnFilters", "NearTheEdge", "RightToLeft"],
    [
      '["card", "background"]',
      "<Popover",
      "renderTrigger=",
      "{(close) =>",
      'dir="rtl"',
      '<Icon name="filter" />',
    ],
  ],
  [
    "menu",
    "MenuStories",
    ["Playground", "AllStates", "OwnButton", "ManyActions", "ViewSettings"],
    [
      '["card", "background"]',
      "disabled: true",
      "<Menu",
      "renderTrigger=",
      'tone: "danger"',
      'type: "checkbox"',
      'type: "radio"',
      'type: "group"',
    ],
  ],
  [
    "calendar",
    "CalendarStories",
    ["Playground", "Chosen", "OnAPage", "Range", "Limits", "Weeks", "Language", "RightToLeft"],
    ['["card", "background"]', "rangeStart=", "min:", "weekStartsOn: 1", 'dir="rtl"'],
  ],
  [
    "date-field",
    "DateFieldStories",
    [
      "Playground",
      "States",
      "Typing",
      "Limits",
      "Language",
      "OwnFormat",
      "InAForm",
      "InAPanel",
      "InASheet",
      "RightToLeft",
    ],
    [
      "<BothSurfaces>",
      "error=",
      "disabled",
      "required",
      "min:",
      "locale:",
      "formatDate:",
      "rangeStart=",
      "<Popover",
      "<Sheet",
      'dir="rtl"',
    ],
  ],
  [
    "tooltip",
    "TooltipStories",
    ["Playground", "IconOnly", "Description", "Placements", "ScreenEdge"],
    ['["card", "background"]', "iconOnly", '["top", "bottom", "start", "end"]'],
  ],
  [
    "stat",
    "StatStories",
    ["Playground", "Trends", "LongText", "LoadingTiles"],
    [
      '["card", "background"]',
      '["up", "down", "flat"]',
      '["positive", "negative", "neutral"]',
      "<StatRow",
      "<Loading",
    ],
  ],
  [
    "sheet",
    "SheetStories",
    ["Playground", "Form", "LongForm", "LongContent", "LongConfirmation", "Drawer", "EditDrawer"],
    ["<Sheet", "description=", 'placement="end"', "closeLabel="],
  ],
  [
    "picker-sheet",
    "PickerSheetStories",
    ["Playground", "ManyChoices"],
    ["<PickerSheet", "<PickerChip", "expanded={open}", "description:"],
  ],
  [
    "toast",
    "ToastStories",
    ["Playground", "WithAction", "LongText"],
    ["action: {", "<Toast", "onDismiss="],
  ],
  ["icon", "IconStories", ["Playground", "AllIcons"], ['["card", "background"]', "ICON_NAMES"]],
  [
    "sidebar",
    "SidebarStories",
    ["Playground", "Preview", "PageLayout"],
    ["<Sidebar", "<BottomNav", "<Toast"],
  ],
  ["bottom-nav", "BottomNavStories", ["Playground", "Preview", "MoreIsCurrent"], ["<BottomNav"]],
])("the %s docs page", (name, stories, storyNames, parts) => {
  const page = readFileSync(join(root, "stories", "components", `${name}.mdx`), "utf8");
  const source = readFileSync(join(root, "stories", "components", `${name}.stories.tsx`), "utf8");

  it("shows the props table and renders its guideline", () => {
    expect(page).toContain(`<ArgTypes of={${stories}} />`);
    expect(page).toContain(`import guide from "../../docs/guidelines/${name}.md?raw";`);
    expect(page).toContain("<Markdown>{guide}</Markdown>");
  });

  it("has stories for its states", () => {
    for (const story of storyNames) {
      expect(source).toContain(`export const ${story} = meta.story(`);
    }
    for (const part of parts) {
      expect(source).toContain(part);
    }
  });
});

describe("the data table's page now it ships", () => {
  it("is no longer marked in progress, in Data display (D-180, D-300)", () => {
    const page = readFileSync(join(root, "stories", "components", "data-table.mdx"), "utf8");
    const guide = readFileSync(join(root, "docs", "guidelines", "data-table.md"), "utf8");
    const stories = readFileSync(
      join(root, "stories", "components", "data-table.stories.tsx"),
      "utf8",
    );
    expect(page).not.toContain("In progress");
    expect(guide).not.toContain("isn't in the package yet");
    expect(stories).toContain('title: "Data display/DataTable"');
    expect(stories).not.toContain("components/data-table/");
  });
});

describe("parts that stay on their parent's page", () => {
  it.each([
    ["list", "<ArgTypes of={List} />"],
    ["stat", "<ArgTypes of={StatRow} />"],
    ["skeleton", "<ArgTypes of={Loading} />"],
    ["choice-chip", "<ArgTypes of={ChoiceChipGroup} />"],
    ["input", "<ArgTypes of={InputButton} />"],
  ])("the %s page shows both props tables", (name, table) => {
    const page = readFileSync(join(root, "stories", "components", `${name}.mdx`), "utf8");
    expect(page).toContain(table);
  });

  it.each([
    ["skeleton", "<Canvas of={SkeletonStories.WhileLoading} />"],
    ["choice-chip", "<Canvas of={ChoiceChipStories.Group} />"],
    ["input", "<Canvas of={InputStories.Search} />"],
  ])("the %s page shows the other part's example", (name, example) => {
    const page = readFileSync(join(root, "stories", "components", `${name}.mdx`), "utf8");
    expect(page).toContain(example);
  });

  it("the input page shows every picker field, empty and filled (D-538)", () => {
    const page = readFileSync(join(root, "stories", "components", "input.mdx"), "utf8");
    expect(page).toContain("<Canvas of={InputStories.DateAndTime} />");
    const stories = readFileSync(join(root, "stories", "components", "input.stories.tsx"), "utf8");
    const story = stories.slice(stories.indexOf("export const DateAndTime = meta.story("));
    for (const type of ["date", "time", "datetime-local", "month"]) {
      expect(story).toMatch(new RegExp(`<Input type="${type}"( placeholder="[^"]*")? />`));
      expect(story).toMatch(new RegExp(`<Input type="${type}" defaultValue="[^"]+" />`));
    }
  });
});

describe("the shared guideline pages", () => {
  it.each([
    ["choosing", "Choosing a control"],
    ["inputs", "Form fields"],
    ["selection", "Selection controls"],
    ["chips", "Chips"],
    ["nav", "Page navigation"],
    ["layouts", "Page layouts"],
    ["spacing", "Spacing and type"],
    ["feedback", "Choosing feedback and overlays"],
    ["not-included", "What tideline doesn't include"],
  ])("%s.md is on the %s page", (name, title) => {
    const page = readFileSync(join(root, "stories", "guidelines", `${name}.mdx`), "utf8");
    expect(page).toContain(`import guide from "../../docs/guidelines/${name}.md?raw";`);
    expect(page).toContain("<Markdown>{guide}</Markdown>");
    expect(page).toContain(`<Meta title="Guidelines/${title}" />`);
    expect(read(`${name}.md`)).toMatch(new RegExp(`^# ${title}\n`));
  });
});

/** A guideline's Markdown, by file name. */
function read(file: string): string {
  return readFileSync(join(root, "docs", "guidelines", file), "utf8");
}

/** The page title in a page's `.mdx`, or in the stories it belongs to. */
function titleOf(page: string): string {
  const stories = page.replace(/\.mdx$/, ".stories.tsx");
  const file = existsSync(join(root, stories)) ? stories : page;
  return /\btitle[:=] ?"([^"/]+\/[^"]+)"/.exec(readFileSync(join(root, file), "utf8"))?.[1] ?? "";
}

describe("the charts page", () => {
  it("shows the guideline and the sample chart", () => {
    const page = readFileSync(join(root, "stories", "guidelines", "charts.mdx"), "utf8");
    expect(page).toContain('import guide from "../../docs/guidelines/charts.md?raw";');
    expect(page).toContain("<Markdown>{guide}</Markdown>");
    expect(page).toContain("<Canvas of={ChartStories.SampleCharts}");
    expect(titleOf("stories/guidelines/charts.mdx")).toBe("Guidelines/Charts");
    expect(read("charts.md")).toMatch(/^# Charts\n/);
  });
});

describe("links between guidelines", () => {
  const files = globSync("*.md", { cwd: join(root, "docs", "guidelines") });

  it("open the page that shows each guideline", () => {
    const pages = globSync("stories/{components,guidelines}/*.mdx", { cwd: root });
    const shown = pages.map((page) => {
      const source = readFileSync(join(root, page), "utf8");
      return [/guidelines\/([\w-]+\.md)\?raw/.exec(source)?.[1] ?? "", titleOf(page)];
    });
    expect(Object.keys(GUIDELINE_PAGES).toSorted()).toEqual(files.toSorted());
    expect(Object.fromEntries(shown)).toEqual(GUIDELINE_PAGES);
    expect(shown).toHaveLength(files.length);
  });

  it("go only to guidelines or example files that exist, and never as plain file names", () => {
    const broken = files.flatMap((file) => {
      const text = read(file);
      const links = [...text.matchAll(/\]\(([^)]+)\)/g)].map(([, href = ""]) => href);
      return [
        ...links.filter(
          (href) =>
            !/^(https?:|#)/.test(href) &&
            !files.includes(href) &&
            !(
              href.startsWith("../../examples/basic") &&
              existsSync(join(root, "docs", "guidelines", href))
            ),
        ),
        ...(text.match(/docs\/guidelines\//g) ?? []),
      ].map((problem) => `${file}: ${problem}`);
    });
    expect(broken).toEqual([]);
  });

  it("join each split guideline to its family's shared one, and back", () => {
    const families = {
      "choosing.md": [
        "input.md",
        "textarea.md",
        "select.md",
        "checkbox.md",
        "switch.md",
        "radio-group.md",
        "choice-chip.md",
        "segmented-control.md",
        "picker-chip.md",
        "picker-sheet.md",
        "badge.md",
        "inputs.md",
        "selection.md",
        "chips.md",
      ],
      "inputs.md": ["field.md", "input.md", "textarea.md", "select.md"],
      "selection.md": ["checkbox.md", "radio-group.md", "switch.md"],
      "chips.md": ["badge.md", "picker-chip.md", "choice-chip.md", "segmented-control.md"],
      "nav.md": ["sidebar.md", "bottom-nav.md"],
      "sheet.md": ["picker-sheet.md"],
    };
    for (const [shared, parts] of Object.entries(families)) {
      for (const part of parts) {
        expect(read(part)).toContain(`](${shared})`);
        expect(read(shared)).toContain(`](${part})`);
      }
    }
  });

  it("open the example's code on GitHub, since Storybook can't reach it (D-504)", () => {
    const repo = "https://github.com/tolerl1/tideline";
    expect(storybookHref("../../examples/basic")).toBe(`${repo}/tree/main/examples/basic`);
    expect(storybookHref("../../examples/basic/src/App.tsx")).toBe(
      `${repo}/blob/main/examples/basic/src/App.tsx`,
    );
  });

  it("leave every other link alone", () => {
    expect(storybookHref("tabs.md")).toBe("./?path=/docs/navigation-tabs--docs");
    for (const href of ["https://example.com/tabs.md", "#look", "missing.md"]) {
      expect(storybookHref(href)).toBe(href);
    }
  });
});

describe("icon-only buttons in stories", () => {
  it("are each in a tooltip", () => {
    const files = globSync("stories/**/*.stories.tsx", { cwd: root });
    const loose = files.filter((file) => {
      const source = readFileSync(join(root, file), "utf8");
      const buttons = source.match(/<Button\b[^>]*\biconOnly\b/g) ?? [];
      const wrapped = source.match(/<Tooltip\b[^>]*>\s*<Button\b[^>]*\biconOnly\b/g) ?? [];
      return buttons.length !== wrapped.length;
    });
    expect(loose).toEqual([]);
    expect(readFileSync(join(root, "stories/components/menu.stories.tsx"), "utf8")).toContain(
      '<Tooltip text="More options">',
    );
  });
});

describe("icons in stories and guidelines", () => {
  it("come from Icon, not from svg drawn in place", () => {
    const files = globSync(["stories/**/*.{ts,tsx,mdx}", "docs/guidelines/*.md"], { cwd: root });
    expect(files.length).toBeGreaterThan(30);
    // Prose may name `<svg>`, and icon.md says when to bring your own.
    const drawn = files.filter((file) =>
      /<svg(?!>`)|<\w+Icon\b/.test(readFileSync(join(root, file), "utf8")),
    );
    // The sample charts aren't icons, and tideline has no chart to draw them with (D-501).
    expect(drawn).toEqual([join("stories", "support", "chart-sample.tsx")]);
  });
});
