# One Storybook page per component

Status: building

## Goal

People look a component up by name, but 14 of them share four Storybook pages, and the sidebar is one
flat list. Give each component its own page, in folders like those other design systems use. Nothing in
`src/` changes, and nothing releases.

## The sidebar

| Folder       | Pages                                                                                                       |
| ------------ | ----------------------------------------------------------------------------------------------------------- |
| Guidelines   | Color, Form fields, Selection controls, Chips, Navigation                                                   |
| Tokens       | unchanged                                                                                                   |
| Actions      | Button, Menu, MenuChip                                                                                      |
| Forms        | Checkbox, ChoiceChip, ChoiceChipGroup, Field, Input, RadioGroup, SegmentedControl, Select, Switch, Textarea |
| Data display | Badge, Card, Icon, List, Meter, StatTile                                                                    |
| Feedback     | Alert, EmptyState, Loading, Skeleton, Toast, Tooltip                                                        |
| Overlays     | PickerSheet, Sheet                                                                                          |
| Navigation   | BottomNav, Sidebar, Tabs                                                                                    |

The last four Guidelines pages hold only advice that a family of components shares.

## Acceptance criteria

- AC-1 (pages): Every component exported from `src/index.ts` has exactly one page in a component
  folder, named as its export. The exceptions are `ListRow` and `StatRow`, whose props tables are on
  List and StatTile. Each page has its props table, at least one live example and its own guideline. Test: `docs-pages.check.ts` › the
  sidebar › names each page…; `test/catalog.test.ts` › the … docs page; parts that stay on their
  parent's page
- AC-2 (folders): The built Storybook's sidebar has exactly the folders and pages above, in that order,
  alphabetical inside each component folder. Test: `docs-pages.check.ts` › the sidebar › has a page…
- AC-3 (nothing lost): Every component and state in today's stories is still shown, on the same
  surfaces. The required form with all five controls is on Field's page, and the full navigation layout
  is on Sidebar's. Test: `test/catalog.test.ts` › the … docs page › has stories for its states
- AC-4 (guidelines): Each component page has its own file in `docs/guidelines/`. `inputs.md`,
  `selection.md`, `chips.md` and `nav.md` keep their names and hold only shared advice: choosing between
  components, required fields, states and shared rules. No advice is dropped or repeated. Checked by the
  existing phrase tests, pointed at the new files, and in review.
- AC-5 (links): A guideline links to another with a real link. Following it in the built Storybook opens
  the right page, including when the site is in a subfolder, as on GitHub Pages. Web links and links
  within a page work as before. A link to a missing guideline fails a test. Each split guideline links to
  its family's shared page, and back. Test: `test/catalog.test.ts` and `docs-pages.check.ts` › links
  between guidelines
- AC-6 (README): The component table has one row per page, linking to that component's guideline.
  `ListRow` and `StatRow` stay in their parent's row. Every guideline file the README links to today
  still exists. Test: `test/readme.test.ts` › has one row per component page…; keeps the shared
  guidelines…
- AC-7 (checks): Every docs page is still checked at phone width and in each palette and mode, in
  Chromium and WebKit. The card, list, meter, navigation and wide-table checks follow their components to
  the new pages, and fail if a page doesn't exist. Test: all of `test/catalog/docs-pages.check.ts`

## Approach

Each page gets its own `.stories.tsx` and `.mdx` file, and sample data shared by a family moves to
`stories/support/`. Folders come from each story's title, with their order set in
`.storybook/preview.tsx`. They sit at the top level, so every page is one click away. A small addition to
the existing Markdown setup turns a link like `tabs.md` into that page's address.

Merging `inputs.md` and `selection.md` into one Forms guideline was considered, but the README already
published on npm links to both, so those links would break until the next release.

## Out of scope

- Redirects from old page addresses: Storybook has none.
- Renaming `src/` folders or existing guideline files.
- Component changes, or new advice beyond what a page needs to stand alone.

## Decisions

- D-180 One page per component, named as exported, in folders; small parts stay with a parent. (user)
- D-181 `Badge` is in Data display: it's a static label that can't be pressed. (agent's call)
- D-182 `Sheet` and `PickerSheet` are in a new Overlays folder. (agent's call)
- D-183 `PickerSheet` and `Loading` have their own pages: apps use each one directly. (agent's call)
- D-184 The four family guideline files stay, for shared advice. (agent's call)
- D-185 Guidelines link to each other with Markdown links, which Storybook turns into page links.
  (agent's call)
- D-186 One PR, despite its size. (user)
- D-187 `ChoiceChip`, `ChoiceChipGroup` and `SegmentedControl` are in Forms, since they choose a value as
  radios and checkboxes do. `MenuChip` is in Actions. (user)
- D-188 Tokens becomes a real folder with the same three pages, because Storybook lists a page with no
  folder first, whatever the order. The addresses of its three pages change. (agent's call)

## Tasks

- [x] T1: Working links between guidelines, test first — `stories/support/`, `docs/guidelines/`, `test/`
- [x] T2: Forms pages and guidelines — `stories/components/`, `docs/guidelines/`, `test/`
- [x] T3: Chips, navigation, PickerSheet and Loading pages and guidelines — same folders
- [x] T4: Folders, their order and the Storybook checks — `stories/`, `.storybook/preview.tsx`, `test/`
- [x] T5: README table, the page and folder rule in `AGENTS.md`, F9 in `docs/PLAN.md`, and
      `required-fields.md` marked `done`
