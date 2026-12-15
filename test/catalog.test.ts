// The catalog's guideline pages render the Markdown in docs/guidelines/, so there is one source.
import { globSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const root = join(import.meta.dirname, "..");

describe("the color guideline page", () => {
  it("renders docs/guidelines/color.md itself", () => {
    const page = readFileSync(join(root, "stories", "guidelines", "color.mdx"), "utf8");
    expect(page).toContain('import guide from "../../docs/guidelines/color.md?raw";');
    expect(page).toContain("<Markdown>{guide}</Markdown>");
    expect(page).toContain('<Meta title="Guidelines/Color" />');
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
  const preview = readFileSync(join(root, ".storybook", "preview.tsx"), "utf8");
  const css = readFileSync(join(root, ".storybook", "preview.css"), "utf8");

  it("switch Storybook's docs theme with the toolbar's mode", () => {
    expect(preview).toContain("const docs = { container: ThemedDocsContainer,");
    expect(preview).toContain("followDocsMode(globals);");
  });

  it("don't patch individual docs blocks", () => {
    expect(css).not.toMatch(/sbdocs-content|docblock|!important/);
  });
});

describe("the Inputs docs page", () => {
  const page = readFileSync(join(root, "stories", "components", "inputs.mdx"), "utf8");

  it("shows a props table for Field and each control, and renders docs/guidelines/inputs.md", () => {
    for (const block of [
      "<ArgTypes of={InputStories} />",
      "<ArgTypes of={Input} />",
      "<ArgTypes of={Textarea} />",
      "<ArgTypes of={Select} />",
    ]) {
      expect(page).toContain(block);
    }
    expect(page).toContain('import guide from "../../docs/guidelines/inputs.md?raw";');
    expect(page).toContain("<Markdown>{guide}</Markdown>");
  });

  it("has stories for the controls and their states, on card and background", () => {
    const stories = readFileSync(join(root, "stories", "components", "inputs.stories.tsx"), "utf8");
    for (const name of ["Playground", "Controls", "States"]) {
      expect(stories).toContain(`export const ${name} = meta.story(`);
    }
    expect(stories).toContain('["card", "background"]');
    for (const state of ["error=", "disabled", "placeholder=", "aria-label="]) {
      expect(stories).toContain(state);
    }
  });
});

describe("the Chips docs page", () => {
  const page = readFileSync(join(root, "stories", "components", "chips.mdx"), "utf8");

  it("shows a props table for each chip and renders docs/guidelines/chips.md", () => {
    for (const block of [
      "<ArgTypes of={ChipStories} />",
      "<ArgTypes of={ChoiceChipGroup} />",
      "<ArgTypes of={SegmentedControl} />",
      "<ArgTypes of={ChoiceChip} />",
      "<ArgTypes of={Badge} />",
    ]) {
      expect(page).toContain(block);
    }
    expect(page).toContain('import guide from "../../docs/guidelines/chips.md?raw";');
    expect(page).toContain("<Markdown>{guide}</Markdown>");
  });

  it("has stories for every chip and state, on card and background", () => {
    const stories = readFileSync(join(root, "stories", "components", "chips.stories.tsx"), "utf8");
    for (const name of ["Playground", "AllStates"]) {
      expect(stories).toContain(`export const ${name} = meta.story(`);
    }
    expect(stories).toContain('["card", "background"]');
    for (const part of [
      "<Badge>",
      "<MenuChip",
      "expanded={",
      "<ChoiceChip ",
      "<ChoiceChipGroup",
      "<SegmentedControl",
      "disabled: true",
    ]) {
      expect(stories).toContain(part);
    }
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
    "selection",
    "SelectionStories",
    ["Playground", "Controls", "States"],
    [
      '["card", "background"]',
      "indeterminate=",
      "<RadioGroup",
      "<Switch",
      "error=",
      "disabled",
      "aria-label=",
    ],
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
    ["Playground", "Variants"],
    ["headingLevel={", "actions={", "<Card"],
  ],
  [
    "skeleton",
    "SkeletonStories",
    ["Playground", "Shapes", "FourStates"],
    ['shape="circle"', 'shape="block"', "<Loading", "<Alert", "<EmptyState", "<List"],
  ],
  [
    "tabs",
    "TabsStories",
    ["Playground", "AllStates", "ManyTabs"],
    ['["card", "background"]', "disabled: true", "<Tabs", "<Badge>", "<Textarea"],
  ],
  [
    "menu",
    "MenuStories",
    ["Playground", "AllStates", "OwnButton", "ManyActions"],
    ['["card", "background"]', "disabled: true", "<Menu", "renderTrigger=", 'tone: "danger"'],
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
    ["Playground", "Form", "Picker", "LongContent"],
    ["<PickerSheet", 'aria-haspopup="dialog"', "<MenuChip", "description="],
  ],
  [
    "toast",
    "ToastStories",
    ["Playground", "WithAction", "LongText"],
    ["action: {", "<Toast", "onDismiss="],
  ],
  ["icon", "IconStories", ["Playground", "AllIcons"], ['["card", "background"]', "ICON_NAMES"]],
  [
    "nav",
    "NavStories",
    ["Playground", "SidebarPreview", "BottomNavPreview", "Phone", "MoreIsCurrent", "PageLayout"],
    ["<Sidebar", "<BottomNav", "renderLink", "heading:", "<Toast"],
  ],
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

describe("the skeleton docs page", () => {
  it("shows Loading's props table too", () => {
    const page = readFileSync(join(root, "stories", "components", "skeleton.mdx"), "utf8");
    expect(page).toContain("<ArgTypes of={Loading} />");
  });
});

describe("the stat tile docs page", () => {
  it("shows StatRow's props table too", () => {
    const page = readFileSync(join(root, "stories", "components", "stat.mdx"), "utf8");
    expect(page).toContain("<ArgTypes of={StatRow} />");
  });
});

describe("the checkbox, radio and switch docs page", () => {
  it("shows RadioGroup's and Switch's props tables too", () => {
    const page = readFileSync(join(root, "stories", "components", "selection.mdx"), "utf8");
    expect(page).toContain("<ArgTypes of={RadioGroup} />");
    expect(page).toContain("<ArgTypes of={Switch} />");
  });
});

describe("the navigation docs page", () => {
  it("shows BottomNav's props table too", () => {
    const page = readFileSync(join(root, "stories", "components", "nav.mdx"), "utf8");
    expect(page).toContain("<ArgTypes of={BottomNav} />");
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
    expect(drawn).toEqual([]);
  });
});
