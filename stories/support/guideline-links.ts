// Guidelines link to each other by file name, which works on GitHub. In Storybook, those links open
// the page that shows the guideline, and links to the example's code open it on GitHub.

/** The Storybook page that shows each file in `docs/guidelines/`. A test keeps them in step. */
export const GUIDELINE_PAGES: Readonly<Record<string, string>> = {
  "alert.md": "Feedback/Alert",
  "badge.md": "Data display/Badge",
  "bottom-nav.md": "Navigation/BottomNav",
  "button.md": "Actions/Button",
  "calendar.md": "Forms/Calendar",
  "date-field.md": "Forms/DateField",
  "card.md": "Data display/Card",
  "charts.md": "Guidelines/Charts",
  "checkbox.md": "Forms/Checkbox",
  "chips.md": "Guidelines/Chips",
  "choice-chip.md": "Forms/ChoiceChip",
  "choosing.md": "Guidelines/Choosing a control",
  "color.md": "Guidelines/Using color",
  "empty-state.md": "Feedback/EmptyState",
  "feedback.md": "Guidelines/Choosing feedback and overlays",
  "field-group.md": "Forms/FieldGroup",
  "field-separator.md": "Forms/FieldSeparator",
  "field-set.md": "Forms/FieldSet",
  "data-table.md": "Data display/DataTable",
  "field.md": "Forms/Field",
  "icon.md": "Data display/Icon",
  "input.md": "Forms/Input",
  "inputs.md": "Guidelines/Form fields",
  "layouts.md": "Guidelines/Page layouts",
  "list.md": "Data display/List",
  "menu.md": "Actions/Menu",
  "meter.md": "Data display/Meter",
  "nav.md": "Guidelines/Page navigation",
  "not-included.md": "Guidelines/What tideline doesn't include",
  "picker-chip.md": "Forms/PickerChip",
  "popover.md": "Overlays/Popover",
  "picker-sheet.md": "Overlays/PickerSheet",
  "radio-group.md": "Forms/RadioGroup",
  "segmented-control.md": "Forms/SegmentedControl",
  "select.md": "Forms/Select",
  "selection.md": "Guidelines/Selection controls",
  "sheet.md": "Overlays/Sheet",
  "sidebar.md": "Navigation/Sidebar",
  "skeleton.md": "Feedback/Skeleton",
  "spacing.md": "Guidelines/Spacing and type",
  "stat.md": "Data display/StatTile",
  "switch.md": "Forms/Switch",
  "table-patterns.md": "Guidelines/Table patterns",
  "tabs.md": "Navigation/Tabs",
  "textarea.md": "Forms/Textarea",
  "toast.md": "Feedback/Toast",
  "tooltip.md": "Feedback/Tooltip",
};

/** Where a link out of `docs/guidelines/`, such as to the example's code, leads on GitHub. */
const REPO = "https://github.com/tolerl1/tideline";

/**
 * Where a guideline's link goes in Storybook.
 *
 * @param href - The link as it's written, such as `tabs.md`.
 * @returns The address of that guideline's page, relative to the site so it works in a subfolder. A link
 *   to another file in the repo, such as `../../examples/basic`, goes to it on GitHub. Any other link
 *   comes back as it was.
 */
export function storybookHref(href: string): string {
  if (href.startsWith("../../")) {
    const path = href.slice("../../".length);
    // GitHub shows files under `blob` and folders under `tree`.
    return `${REPO}/${/\.\w+$/.test(path) ? "blob" : "tree"}/main/${path}`;
  }
  const title = GUIDELINE_PAGES[href];
  if (title === undefined) {
    return href;
  }
  return `./?path=/docs/${title.toLowerCase().replaceAll(/[^a-z\d]+/g, "-")}--docs`;
}
