# Decisions

Choices made while building tideline, newest at the bottom. IDs are stable; code comments and
tests can refer to them. (user) = decided by the owner; (agent's call) = reversible, decided by
the agent for the owner to review.

- D-001 License and visibility: public from day one, MIT. Only visual tokens, components,
  guidelines and made-up sample content. (user)
- D-002 Package: `@tolerl1/tideline`, installed from `github:tolerl1/tideline` until a registry is
  chosen. The build stays registry-agnostic; no publishing set up yet. (user)
- D-003 Components: React 19 components with plain CSS, class prefix `tl-`. (user)
- D-004 Tailwind: an optional Tailwind v4 theme file maps tokens to utilities; the core needs no
  Tailwind. (user)
- D-005 Package manager: pnpm 12 with a 7-day cooldown (`minimumReleaseAge: 10080`). (user)
- D-006 Tooling: oxlint with oxlint-tsgolint for lint, oxfmt for formatting, Vitest with browser
  mode (`@vitest/browser-playwright`, `vitest-browser-react`, `playwright`) for component tests. (user)
- D-007 Version pinning: each tool is pinned to its newest release that has been public for at
  least 7 days, verified before pinning. (user)
- D-008 Palettes: Olympic Coast (default) and Puget Sound, each light and dark, selected with
  `data-palette` and `data-theme` on the root element. Theme mode is `system`, `light` or `dark`;
  `system` follows the device. Adding a palette means adding token values only. (user)
- D-009 Semantic color tokens: `--accent` (actions, highlights, focus), `--accent-soft` (tinted
  accent background), `--positive`, `--warning`, `--danger`, `--info`. Components use only
  semantic tokens; apps define their own aliases on top. (user)
- D-010 `--info` takes the same value as `--accent` in every palette and mode, as its own token so a
  palette can change it later. (user)
- D-011 Breakpoints: literal values in component `@media` rules (CSS variables don't work there);
  breakpoint tokens exist for JS and docs only. Values: 601px, 761px, 1001px. (user)
- D-012 CI: pull requests only, concurrency with cancel-in-progress, pnpm and Playwright browser
  caches; the Pages deploy runs only when catalog files change. (user)
- D-013 Commits and PRs carry no AI attribution (set in `.claude/settings.json`). (user)
- D-014 Spacing is a 4px scale. (agent's call)
- D-015 Shadow is a three-step scale (sm, md, lg). (agent's call)
- D-016 Components match the reference design's shapes, sizes, spacing and states, using
  tideline tokens only. (user)
- D-017 Puget Sound uses the same positive, warning and danger values as Olympic Coast. (agent's call)
- D-018 Theme helpers take an app-chosen storage key, default `tideline.theme`. (agent's call)
- D-019 Build: `tsc` plus a CSS copy script, no bundler; CI runs on Node 26. Vitest browser mode
  and the Playwright browser cache arrive in F2 with the first browser test, so F0's CI doesn't
  download a browser it doesn't use. (agent's call; superseded in part by D-023)
- D-020 `--accent-text` is the token for accent-colored text: the same as `--accent` in light
  mode; in dark mode `#759ac0` (Olympic Coast) and `#6897c5` (Puget Sound), which pass 4.5:1 on
  every dark surface. `--accent` itself is never used for text. (user)
- D-021 `--on-accent` is the text color on accent fills: `#ffffff` in every palette and mode.
  (agent's call)
- D-022 Status colors (positive, warning, danger, info-text) appear as text only on cards.
  Elsewhere they are icons, markers or fills. (user) (Amended by D-053: `--danger` error text
  may also sit on `--background`.)
- D-023 Vitest browser mode (Playwright Chromium, headless shell) starts in F1 for the contrast
  tests; this replaces the "browser mode in F2" part of D-019. `vitest-browser-react` arrives
  with React in F3. (user)
- D-024 Palette files are self-contained: every core token is set explicitly per mode, so
  Puget Sound repeats the status values. (agent's call)
- D-025 `--info-text` takes `--accent-text`'s value, as its own token. (agent's call)
- D-026 Soft status backgrounds (`--positive-soft` and so on) are derived with `color-mix`
  against the card color, not set per palette. (agent's call)
- D-027 `--shadow-color` is a palette token: the foreground value in light, `#000000` in dark.
  (agent's call)
- D-028 Type scale: 12, 14, 16, 18, 20, 24 and 30px (in rem); weights 400 to 700; line-heights
  1.25 and 1.5. (agent's call)
- D-029 `@fontsource-variable/geist` is a regular dependency, imported by `fonts.css`, so apps
  get Geist without an extra install step. (user)
- D-030 The raw-color guard allows `transparent`, `currentColor` and the CSS-wide keywords; it
  flags real color values and named colors. (user)
- D-031 React as a peer dependency (`react`, `react-dom` at `^19`), with exact-pinned dev copies
  for tests and Storybook (`react`/`react-dom` 19.3.1, `@types/react` 19.3.3, `@types/react-dom`
  19.3.0), starting in F2. (user)
- D-032 Storybook includes `@storybook/addon-docs`; `pnpm check` also builds Storybook. (user)
- D-033 The browser bar color (`meta[name="theme-color"]`) is read from `--card` at runtime, not
  hardcoded per palette, so a new palette stays token values only. (agent's call)
- D-034 The boot script takes its storage key from `data-storage-key` on its script tag; the
  runtime takes it from `startTheme({ storageKey })`. Both default to `tideline.theme`. (agent's call)
- D-035 F2 is split into F2 (theme runtime) and F2b (Storybook catalog and Pages) to keep each PR
  under about 1,000 lines. (agent's call)
- D-036 CI installs Chromium's system libraries on a Playwright cache hit too, instead of relying
  on the runner image. (user)
- D-037 The Pages workflow never cancels a deploy halfway (`cancel-in-progress: false`); a
  newer push waits. (agent's call)
- D-038 The catalog sends no telemetry to Storybook (`disableTelemetry`). (agent's call)
- D-039 Docs pages have no story to decorate, so the catalog also follows toolbar changes through
  the preview channel's globals events. (agent's call)
- D-040 No cache-warming workflow on `main` for now; each new PR downloads its packages and
  browser again. (user)
- D-041 `react-docgen` 8.0.4 (dev) generates Storybook's props tables; no TypeScript 6 alias.
  (user)
- D-042 Buttons are at least 44px tall (and icon-only buttons 44px wide) at 760px and narrower or
  on touch screens (`pointer: coarse`); reference sizes otherwise. (user)
- D-043 The `primary` button is the ink fill. The `accent` variant is for the submit action of
  forms and sheets (Save, Apply); other actions use primary, outline or ghost. (user)
- D-044 F3 is split into F3a (buttons), F3b (inputs) and F3c (chips). (agent's call)
- D-045 Every component's focus ring is a 2px solid `--ring` outline with a 2px offset, which
  stays at 3:1 or better in every palette. (agent's call)
- D-046 Status text may also sit on its own soft tint; `--danger` on `--danger-soft` joins the
  tested pairs. (agent's call)
- D-047 Button label contrast is tested on both `--card` and `--background`, since buttons also
  sit on the page background (page-header actions). (user)
- D-048 Danger buttons belong on cards only, like status text. On the light page background
  their label falls below 4.5:1 (Olympic Coast 4.35:1 at rest and 3.71:1 on hover; Puget Sound
  3.88:1 on hover), so colors stay as designed and the guideline places them on cards;
  page-header actions use primary, outline or ghost. (user)
- D-049 `Field` wraps a control (`Input`, `Textarea`, `Select`) and wires its label, hint and
  error through React context; the controls also work alone with an `aria-label`. (user)
- D-050 Mode-specific component values are custom properties set in
  `:where(:root, [data-theme="light"])` and `:where([data-theme="dark"])` scope blocks (dark
  after light), never `[data-theme] .x` selectors, so a section's own `data-theme` decides.
  (agent's call)
- D-051 Fields are at least 44px tall at every width, as in the reference design. Disabled
  fields show at 50% opacity, like buttons. (agent's call)
- D-052 Hint and error text are 14px, and both show at once. (agent's call)
- D-053 Error text in `--danger` may sit on `--background` as well as cards, because it passes
  4.5:1 there; `--positive` and `--warning` text stay cards-only. (user)
- D-054 Select's arrow is a CSS mask filled with `--muted-foreground`, so it follows every
  palette and mode. (user)
- D-055 Docs pages switch Storybook's whole docs theme (light or dark) with the toolbar's mode,
  instead of patching docs blocks one by one. Storybook's own required-prop asterisk measures
  3.45:1 in its light docs theme; it stays as Storybook draws it. (user)
- D-056 MenuChip is only the trigger; apps open their own menu or sheet. F5 gains a picker
  sheet (a grid of choice chips in a sheet), so MenuChip plus that sheet recreates the reference
  design's pattern. (user)
- D-057 ChoiceChipGroup and SegmentedControl take an options array, controlled, with
  `label: ReactNode`. (user)
- D-058 Groups are single-select for now; multiple selection can come later as a new prop
  without breaking anything. (agent's call)
- D-059 "Selected" is the ink inversion everywhere (`--foreground` fill, `--card` text), as in
  the reference design; `--accent-soft` is for highlighted, not selected, items. (agent's call)
- D-060 Pressing a group's already-selected option keeps it selected: a group never ends with
  nothing selected. (user)
- D-061 Examples and APIs are domain-neutral. (user)
- D-062 ListRow takes `trailingTone` (`positive`, `warning`, `danger` or `info`), tested on
  `--card` only, since status text appears on cards. (user)
- D-063 A meter is over its limit when `value > max`: the fill is held at 100% and `valueText`
  says the real amount. (user)
- D-064 A card's heading names its region (`aria-labelledby`), with `headingLevel` 2 to 6. (user)
- D-065 `withClass` lives in `src/components/class-name.ts`; an empty class string counts as
  none. (agent's call)
- D-066 Every hover rule excludes `:disabled`, Button's included, so no disabled control reacts
  to hover. (agent's call)
- D-067 A meter's fill is ink (`--foreground`) on a `--border` track and turns `--warning` when
  over; this replaces "meter fills" under `--accent` in the color guideline. (agent's call)
- D-068 The picker sheet marks a chip, then Apply confirms it; Cancel discards. (user)
- D-069 The toast's bottom offset is `--tl-toast-offset`, default 20px; F6's bottom nav raises it
  when it's on the page, so apps without a bottom bar get no gap. (user)
- D-070 Sheet uses the native `<dialog>` with `showModal()` (inert page, top layer, Escape,
  focus return), no dialog package. (agent's call)
- D-071 `--overlay` is a semantic token for modal backdrops: `--shadow-color` at 30%. (agent's call)
- D-072 Sheets and toasts fade and rise in over 150ms, off under reduced motion. (agent's call)
- D-073 Escape and backdrop clicks close a sheet; no × button. (agent's call)
- D-074 The toast's countdown pauses while the pointer is over it or focus is inside it.
  (agent's call)
- D-075 The toast's button is a general `action` (`{ label, onAction }`), not "Undo". (agent's call)
- D-076 Sheet panel: 420px wide with 16px padding; PickerSheet 400px with 20px, as in the
  reference design. (agent's call)
- D-077 The toast action is at least 44px tall on phones and touch screens, like buttons (D-042).
  (agent's call)
- D-078 The toast offset adds the bottom safe area (`env(safe-area-inset-bottom)`). (agent's call)
- D-079 Links come from a `renderLink` prop; plain `<a>` by default. (user)
- D-080 The bottom bar marks the current page with `--accent-text` plus a short line. (user)
- D-081 F6 ships the nav only; the guideline has a layout example. (user)
- D-082 The reference design is a baseline, not a spec. Keep its overall look, but improve on it
  where it falls short, such as accessibility, consistency or clarity, and list each deliberate
  difference in the PR. Amends D-016; also a Project rule in `AGENTS.md`. (user)
- D-083 The app passes the current page's `href`; tideline doesn't read the URL. (agent's call)
- D-084 The sidebar's current page is the ink inversion (D-059). (agent's call)
- D-085 BottomNav sets the toast offset to 96px through `:has()`, and apps can override it.
  (agent's call)
- D-086 The More sheet closes when the screen becomes wide. (agent's call)
- D-087 The More sheet has a Close button, unlike other sheets (D-073): it has no Cancel button,
  and a phone has no Escape key. (agent's call)
- D-088 All eight improvements from the pre-release review are approved, as one PR (F6b). (user)
- D-089 In high-contrast mode, selected is `Highlight` with `HighlightText`, the system's own
  selection colors. (agent's call)
- D-090 Links are underlined at rest. (user) They keep ink text rather than `--accent-text`, since
  an underline doesn't rely on color, and the underline thickens on hover. (agent's call)
- D-091 An outline button's fill is transparent, so it matches any surface. (user)
- D-092 ChoiceChip labels wrap instead of being cut short. (user)
- D-093 Six more features go before F7, in this order: checkbox, radio group and switch; inline
  alert and empty state; skeleton; tabs; dropdown menu; stat tile. (user) They are five PRs, with
  the skeleton joining the alert and empty state. (agent's call)
- D-094 Checkbox, RadioGroup and Switch use `--accent` when checked or on, with `--on-accent` marks
  and knobs, as most apps do. Chips and the segmented control stay ink. Amends D-059. (user)
- D-095 Checkbox and Switch take the native `checked` and `onChange`; RadioGroup is controlled and
  takes `options`, `value` and `onChange(value)`, like the chip groups. (agent's call)
- D-096 Switch is for settings that apply at once, so it has no `error`. (agent's call)
- D-097 RadioGroup's legend is visible, unlike the chip groups'. (agent's call)
- D-098 Alerts use a soft tint of their tone, with a tone-colored border and mark. (user) The tint is
  14% over `--card` in light mode and 10% over `--background` in dark, where a stronger one takes the
  focus ring below 3:1. (agent's call)
- D-099 Only `danger` alerts announce themselves; apps can pass `role` for others. (agent's call)
- D-100 EmptyState is aligned to the start, with no icon slot. (agent's call)
- D-101 `Skeleton` is only a shape; `Loading` handles the announcement and the swap. (agent's call)
- D-102 A skeleton's `--border` fill is decorative and has no contrast minimum; the spoken label
  carries the meaning. (agent's call)
- D-103 The chosen tab has an accent underline, not the ink fill, so tabs don't look like a
  SegmentedControl. Amends D-059. (user)
- D-104 Every tab panel is rendered from the start and hidden until chosen. (user)
- D-105 Tabs takes `items`, `value` and `onChange(value)`, controlled, like the other groups.
  (agent's call)
- D-106 The panel switches as the arrow keys move, since every panel is already there. (agent's call)
- D-107 A row of tabs that doesn't fit scrolls sideways instead of wrapping. (agent's call)
- D-108 The open panel is always a Tab stop, so keyboard and screen reader users can reach one that
  has nothing to focus. (agent's call)
- D-109 The 1px `--border` line under the tabs is decorative and has no contrast minimum; the text
  and the chosen tab's line carry the meaning. (agent's call)
- D-110 In dark mode an outline button's border is `--muted-foreground`, tested at 4.5:1, because
  `--input` fades next to filled buttons there; light mode keeps `--input`. (agent's call)
- D-111 The outline border fix ships in the dropdown menu's PR as its own commit. (agent's call)
- D-112 `Menu` holds actions only, each with its own `onSelect`. (agent's call)
- D-113 `Menu` draws an outline button; `renderTrigger` swaps it, like `renderLink` (D-079).
  (agent's call)
- D-114 The menu is a native popover with CSS anchor positioning; older browsers show it along the
  foot of the screen. (agent's call)
- D-115 On phones the menu stays attached to its button instead of becoming a sheet. (agent's call)
- D-116 Arrow keys stop on disabled menu items, as the W3C pattern says, unlike tabs. (agent's call)
- D-117 A menu is at most just under half the screen tall, then scrolls, so it always fits above or
  below its button; browsers may try only five fallback positions, too few for more cases.
  (agent's call)
- D-118 `StatTile` always sits in a `StatRow`, which is a `<dl>`. (agent's call)
- D-119 A stat tile with no value says so in words (`emptyText`), not with a dash, which screen
  readers may skip. (agent's call)
- D-120 `StatTile` takes an optional `trend`: a direction, a short value, and a tone set separately,
  because up isn't always good. `positive` is `--positive`, `negative` is `--danger` and `neutral` is
  `--muted-foreground`; screen readers hear the direction in words. (user)
- D-121 Long stat values wrap, mid-word if they must, rather than shrink or get cut off. (agent's
  call)
- D-122 A trend is `neutral` unless a tone is set, so nothing looks good or bad by accident. (agent's
  call)
- D-123 A stat tile's label or note says whether a change is good or bad, since the arrow shows only
  the direction. It's a guideline rule, not a prop. (agent's call)
- D-124 Local runs use Chromium and at most 4 workers; WebKit and iPhone run on demand, one engine
  at a time. (user)
- D-125 CI runs the three setups one after another in one job, so it pays for setup once. (agent's
  call)
- D-126 tideline ships a small set of common UI icons. Amends "Not doing: icon sets" in
  `docs/PLAN.md` and `AGENTS.md`. (user)
- D-127 Icons come from one `Icon` component with a typed `name`. (agent's call)
- D-128 The set also has `edit`, `copy` and `trash`, which the menu's stories need. (agent's call)
- D-129 The bottom bar's line is 16px by 2px. Amends D-080. (user: quieter; agent's call: the size)
- D-130 A meter's value wraps below its label, aligned right. (agent's call)
- D-131 Tests that need high-contrast mode, safe areas or the accessibility tree run in Chromium
  only. (agent's call)
- D-132 Tooltip is its own feature, F6i, before F7. (user)
- D-133 `Tooltip` wraps one element and takes plain `text`; the element keeps its own name. (agent's
  call)
- D-134 A tooltip waits 500ms on hover and shows at once on keyboard focus. Neither is a prop.
  (agent's call)
- D-135 A tooltip that matches the element's `aria-label` is hidden from screen readers
  automatically; any other text becomes a description. (agent's call)
- D-136 Pressing the element hides its tooltip, so it never covers what opens. (user)
- D-137 The tooltip is the ink fill with no arrow, like the toast. (agent's call)
- D-138 Without anchor positioning, a tooltip is placed once by JavaScript and hides on scroll.
  (agent's call)
- D-139 Hover on touch is its own feature, F6j, before F7. (user)
- D-140 Hover looks apply only under `@media (hover: hover)`; hover fills stay as they are, and every
  control has a visible pressed look. (user)
- D-141 `--pressed` is a derived token, `--foreground` at 16%. (agent's call)
- D-142 "Visible" means a 1.25:1 fill change or a 3:1 edge. (agent's call)
- D-143 Pressed danger controls get an edge, not a stronger fill. (agent's call)
- D-144 Pressed looks appear at once, so a quick tap shows. (agent's call)
- D-145 Controls with a pressed look turn off the iPhone's own tap flash; anything else keeps it. (user)
- D-146 Pressed looks are tested with a forced state in Chromium and a mouse press on the emulated
  iPhone, not a held finger, which never sets `:active` in Chromium. (user)
- D-147 The README follows the Google developer documentation style guide. (user)
- D-148 F7 moves the README's install steps to npm and adds the npm version badge. (user)
- D-149 Oldest supported browsers: Chrome and Edge 120, Firefox 125, Safari 17. (agent's call)
- D-150 Requirements keeps the GitHub install's Node and pnpm needs until F7. (agent's call)
- D-151 A test checks that the README lists every exported component. (agent's call)
- D-152 No CI badge: CI runs only on pull requests, so an unmerged one could turn it red. (user)
- D-153 The README lists only minimum browser versions; the Menu and Tooltip guidelines hold the fallback
  details. (user)
- D-154 Publish to npm with git-cliff versions; release on push to `main`; no release commits.
  Replaces the "no publishing" part of D-002. (user)
- D-155 git-cliff approved, GitHub Actions only. (user)
- D-156 Trusted publishing, no npm token; 0.1.0 is published by hand. (user)
- D-157 `perf` releases a patch, because apps get the improvement. `refactor` and unconventional
  titles don't release. (agent's call)
- D-158 Breaking changes are marked with `!` in the PR title: squash merges here keep only the
  title, so a `BREAKING CHANGE:` footer would be lost. (agent's call)
- D-159 git-cliff is downloaded from its GitHub release and checked against a pinned SHA-256, not
  run through a third-party action. (agent's call)
- D-160 Source maps aren't published: they point to source files that aren't in the package.
  (agent's call)
- D-161 The release reruns only the fast Node tests, not the browser tests: they catch a broken
  package if two PRs clash, and cost few Actions minutes. (agent's call)
- D-162 `package.json` stays at `0.0.0` on `main`; the real version is in the tag and on npm.
  (agent's call)
- D-163 No CI check on PR titles: a change with a title that isn't conventional ships with the next
  release but is missing from its changelog. (agent's call)
- D-164 CI has two jobs, `ci` and `Build`, so each can be a required check. Replaces D-125's single
  job. (user)
- D-165 The catalog check runs in both engines in `Build`, as before. (agent's call)
- D-166 CI's second check is `build`, and the Pages jobs are `build catalog` and `deploy catalog`.
  Replaces the name `Build` in D-164 and D-165. (user)
- D-167 A test checks that no other workflow has a check named `build`. (agent's call)
- D-168 A `Skeleton` with infinite `lines` draws one line. (from `TASKS.md`)
- D-169 An `Alert` with an empty `toneLabel` has no tone word, with no fallback to the default. (from
  `TASKS.md`) A blank label counts as empty. (agent's call)
- D-170 `repository.url` is `git+https://github.com/tolerl1/tideline.git`, the form npm publishes.
  (user)
- D-171 The catalog is called "Storybook" wherever readers see it, and the Pages jobs are
  `build storybook` and `deploy storybook`. Replaces those job names in D-166. (user)
- D-172 The `test:catalog` scripts and the files named after the catalog keep their names. (agent's
  call)
- D-173 No test guards the wording; it's checked by searching. (user)
- D-174 The mouse goes to the page's corner before every browser test, in one shared setup file. (user)
- D-175 `required` on Field, RadioGroup and Checkbox shows an asterisk and sets `aria-required`, never
  the native attribute; no `optional` prop. (user)
- D-176 Checkbox's `required` no longer passes the native attribute; apps that want native validation
  set it through a ref. (user)
- D-177 It releases as a minor version, v0.2.0, without `!`, although Checkbox's `required` changes.
  (user)
- D-178 An `aria-required` set directly on a control or group wins over `required`, like
  `aria-invalid`. (agent's call)
- D-179 A Checkbox with no visible label gets `aria-required` but no asterisk. (agent's call)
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
- D-189 Controls shrink to fit, but don't stretch to fill. (agent's call)
- D-190 An Input or Textarea with no `Field`, directly in a table cell, isn't covered. (user)
- D-191 Settings rows extend Switch's own row. Checkbox gets the same layout, and a horizontal Field is
  for Select and Input. (user)
- D-192 A switch or checkbox stays on the right on narrow screens. Only wide controls stack. (user)
- D-193 RadioGroup gets `legendHidden`, set by the app. (user)
- D-194 Two PRs: form layout, then settings rows. (user)
- D-195 A required FieldSet says "required" in its name, because `aria-required` isn't valid on a plain
  group. It means "choose at least one". In a section of fields, mark the fields instead. (agent's call)
- D-196 A FieldSet error marks no control invalid. (agent's call)
- D-197 FieldGroup rows take `columns` and stack below 25rem. (agent's call)
- D-198 A separator's text is ordinary text, because screen readers can skip text inside a separator.
  (agent's call)
- D-199 Separator lines use `--border`, with no contrast minimum. (user)
- D-200 The props are `controlPosition` on Checkbox and `orientation` on Field. (agent's call)
- D-201 A horizontal Field stacks below 25rem, like a FieldGroup row, and its control column is 14rem wide.
  At 25rem that leaves the text 10rem. (agent's call)
- D-202 A horizontal Field's label is `--foreground`, to match a Switch's. (agent's call)
- D-203 In a FieldGroup, a FieldSet is 32px from the FieldSet or field next to it, automatically. (user) A
  separator stays 20px away, since its line already sets the parts apart. (agent's call)
- D-204 `Loading` is on Skeleton's page, with one guideline. Replaces the `Loading` part of D-183. (user)
- D-205 Guideline tables get tideline's look; props tables keep Storybook's. (user)
- D-206 Guideline tables fill the text column, so the lines reach its edge. (agent's call)
- D-207 `loading.md` is deleted with nothing left in its place. The README on npm links to it until the next
  release. (agent's call)
- D-208 Loading's Playground story goes; the four-state example still switches between states. (agent's call)
- D-209 `MenuChip` is now `PickerChip`, with no alias, because it has no menu of its own. (user)
- D-210 That rename releases as a minor version without `!`, because no app uses tideline yet. A one-time
  exception to D-158. (user)
- D-211 PickerChip's `aria-haspopup` is `dialog` unless set, since it usually opens a PickerSheet. (user)
- D-212 `ChoiceChipGroup` is on ChoiceChip's page, with one guideline. Amends D-180. (user)
- D-213 One "Choosing a control" guideline replaces the tables in Form fields, Selection controls and
  Chips, which keep their other advice. Amends D-184. (user)
- D-214 The Color and Navigation guidelines are titled "Using color" and "Page navigation". (user) Their
  files keep their names, so existing links still work. (agent's call)
- D-215 ChoiceChipGroup's Playground story goes; its states example stays. (agent's call)
- D-216 `PickerChip` is in Forms, since it shows and picks a value as Select does. Replaces the `MenuChip`
  part of D-187. (user)
- D-217 Storybook opens in dark mode, and an unknown mode falls back to dark. Apps that install tideline
  still default to light. (user)
- D-218 `DataTable` is one component. Below a container width of 600px it switches to the stacked
  phone layout and behavior; there's no separate phone component. (user)
- D-219 The server does the work: the table never sorts, filters, searches or pages rows itself. It
  reports each change through callbacks and shows the rows and total count it's given. Sort, filters,
  search and page can also be passed in, so an app can keep them in the address and Back works. (user)
- D-220 Column widths, hidden columns and density are saved per person, under a key the app passes.
  View → Reset column widths clears the widths. (user)
- D-221 The table has no built-in actions: row actions, selection actions and what opening a row does
  all come from the app. (user)
- D-222 (amended by D-527, D-620) Every column sorts. Clicking a heading sorts by it, and clicking it again reverses the order. A
  new column starts in its default direction: newest first for dates, A→Z otherwise. (user)
- D-223 Every column has a filter button beside its heading. Types: text contains; date presets (Any
  time, Last 7 days, Last 14 days, This month); number range (min and max, with the column's unit); a
  checklist with counts, plus a search box when the list has more than 6 items. A filtered column's
  button turns to the accent color and shows a short summary or count. (user)
- D-224 Every column resizes by dragging or with the arrow keys. The checkbox column stays pinned when
  the table scrolls sideways. (user)
- D-225 Text that doesn't fit ends in "…"; the full value shows on hover and on keyboard focus. (user)
- D-226 Row actions (`rowActions`: label, icon, tone, `onSelect(row)`) are in a "⋯" menu on the row
  under the pointer or the row with keyboard focus. No right-click menu. (user)
- D-227 When rows are selected, a bar appears beside search: "N selected", the app's
  `selectionActions`, then Clear. If the bar wraps, it spans the full width, and View stays at the
  right. (user)
- D-228 `onRowOpen(row)` is optional and off by default; the app decides what opening a row does, such
  as a panel, a drawer or another page. `rowHref(row)` makes the first column a real link. (user)
- D-229 The View menu has show and hide columns (checkbox items), density Comfortable or Compact (radio
  items), and Reset column widths. (user)
- D-230 The footer is a pager or endless scroll. Pager: Rows per page on the left, with a menu offering
  10, 20 or 50 (default 10); "Previous · 1–10 of 60 · Next" on the right. Endless scroll loads more
  rows near the end, 50 at a time by default. Both counts are props. (user)
- D-231 Select-all covers only the rows you can see: the current page, or the rows loaded so far. It
  never selects rows that haven't loaded or are on another page. (user)
- D-232 With the pager, changing pages clears the selection. With endless scroll, the selection stays
  as more rows load, so 30 selected plus 10 more is 40. (user)
- D-233 The count always reads "N selected", never "All N selected". (user)
- D-234 Selection can be controlled (`selected`, `onSelectionChange`), so an app can clear it after an
  action. After a bulk edit is saved, the selection clears. (user)
- D-235 Phone rows are stacked: a primary line, a secondary line (date · region), a trailing value and
  an optional icon (`icon` prop). (user)
- D-236 `groupBy` is `date` or `status` and adds headings. Grouping by date always keeps date order.
  (user)
- D-237 On phones the search field has a filter button inside it, with a badge showing how many
  filters are on. Active filters show as chips below the search field; tapping a chip's ✕ removes that
  filter. (user)
- D-238 The filter sheet has Sort first, then each filter, search in long lists, Clear all and an Apply
  button. Changes wait for Apply. Apply closes the sheet, then the loading look runs (D-244) and the
  results appear. Closing without Apply throws the changes away. (user)
- D-239 Tapping a phone row opens a details sheet with the row's fields and its row actions. (user)
- D-240 Selecting works like this (select mode). Starting: a Select button beside search, or a long
  press on a row (500ms; moving more than 8px cancels it). Square checkboxes appear on every row. The
  bar replaces the search row: a checkbox for the rows you can see, "Select all" or "N selected",
  Actions ▾ (a menu of the app's `selectionActions`), and ✕, which ends selecting and clears the
  selection. If the count crowds the bar, Actions becomes a ⋯ button, still named "Actions". Tapping
  outside the open Actions menu only closes it; it never changes the selection. (user)
- D-241 On phones you search and filter first, then select: the bar covers search and filters while
  selecting. (user)
- D-242 The phone footer is a pager row, a capsule or endless scroll; endless scroll is the default.
  (user)
- D-243 First load shows skeleton rows, with no progress bar. (user)
- D-244 Later loads (search, filter, sort, page) dim the current rows, and a thin bar slides along the
  top of the table. With reduced motion the bar is still and full width. (user)
- D-245 No data shows an EmptyState with the app's wording and an optional action. (user)
- D-246 No results shows an EmptyState with Clear filters, which clears search and filters. (user)
- D-247 Error shows a message and Try again, which calls `onRetry`. (user)
- D-248 The footer is hidden in every state. (user)
- D-249 Loading, No data and Error clear the selection; No results keeps it. (user)
- D-250 The app supplies all state wording. (user)
- D-251 Delete is a pattern the table doesn't own, documented in a guideline and stories: a
  confirmation first ("Delete 2 trails?", with Cancel focused), then a Toast with Undo. Wide screens
  put Cancel and Delete side by side; phones stack Delete above Cancel. (user)
- D-252 Bulk edit is a pattern the table doesn't own, documented in a guideline and stories: one form
  titled "Edit", whatever the count. Fields where the rows differ show "Mixed". Only the fields you
  change are saved. The button says "Save". (user)
- D-253 Not doing for now: editing values in cells, grouping on wide screens, arrow-key movement
  between cells, a totals row, right-click menus and swipe actions. (user)
- D-254 The table's accessibility: rows are focusable; Space selects a row, and Enter opens it (with
  `onRowOpen` or `rowHref`). The selection count and state changes are announced in a live region.
  Menus support arrow keys and Escape, and focus returns to the button that opened them. Sheets,
  drawers and the confirmation take focus, keep it while open, and return it when closed. Sortable
  headings expose `aria-sort`; filter buttons are named with their summary. tideline's usual rules
  apply: 44px tap targets at 760px and narrower, hover only in `@media (hover: hover)` with a pressed
  look, high-contrast mode, reduced motion, and contrast on `--card` and `--background` in both
  palettes and both modes. (user)
- D-255 The table is built in five PRs. F12 records it (docs only). F13 adds the pieces it needs (Menu
  checkbox and radio items, a side Sheet, a button inside the end of an Input), split if big, and
  reuses Toast's action and Sheet's centered confirmation. F14 is the wide layout (D-218 to D-234,
  D-243 to D-250), with its Storybook page under Data display and a guideline. F15 is the phone layout
  (D-235 to D-242) and the switch below 600px. F16 is the delete and bulk edit patterns, as stories and
  a guideline linked from DataTable's. Each follows `AGENTS.md`. (user)
- D-256 `docs/mockups/data-table.html` is the owner's mockup, kept as given apart from its Distance
  hint ("In miles") and one icon, and the formatter skips `docs/mockups/`. It's a reference: never
  built, shipped or copied from. (agent's call)
- D-257 On devices that can't hover (`hover: none`), a row's ⋯ button is always visible, since nothing
  may work only on hover. Improves on D-226 (D-082). (agent's call)
- D-258 Compact density makes rows shorter and text smaller, but its buttons and checkboxes keep 44px
  tap areas at 760px and narrower and on `pointer: coarse` (D-042). (agent's call)
- D-259 The app supplies each checklist filter's choices and counts, since the server filters (D-219).
  (agent's call)
- D-260 The icon set gains the few icons the table needs (search, filter, sort direction, columns) in
  F13, within D-126. (agent's call)
- D-261 F16's patterns use the existing Sheet as the centered confirmation and Toast's action as Undo;
  no new component. (agent's call)
- D-262 A wide-layout filter opens in a popover anchored to its button: a small non-modal panel that
  holds a text box, number fields or a searchable checklist, takes focus, closes on Escape or a click
  outside, and returns focus. F13 builds it, since Menu holds only items. (agent's call)
- D-263 Each later PR ticks its `TASKS.md` entries; an entry that moves to a later PR keeps its text
  and moves under that PR's heading. (agent's call)
- D-264 Menu's checkbox items, groups and radio sets are typed entries in `items`: `{ type:
  "checkbox" }`, `{ type: "group" }` and `{ type: "radio" }`. Action items don't change. (user)
- D-265 F13 is four PRs: icons with Menu's checkbox and radio items (F13a), Sheet's side placement
  (F13b), the Input end button (F13c), then Popover (F13d). (user)
- D-266 A checkbox item stays open on a click or Space, so several can be changed in a row; Enter
  changes it and closes the menu, as the ARIA menu pattern says. A radio option closes the menu.
  (agent's call)
- D-267 `onCheckedChange` runs at once while the menu stays open. After Enter, and for
  `onValueChange`, it runs after the menu closes and focus is back, like `onSelect`. (agent's call)
- D-268 The new icons are `filter`, `arrow-up`, `arrow-down`, `sort` and `width`. The View button uses
  `settings`, as the mockup's does, so there's no columns icon. Amends D-260. (agent's call)
- D-269 A checkbox item's box looks like `Checkbox`; a chosen radio option shows a check mark at the
  end in `--accent-text`. (agent's call)
- D-270 The mockup's table states show an icon above the message, but EmptyState has no icon prop. F14
  decides whether to add one or drop the icons. (user)
- D-271 Sheet takes `placement`: `"auto"` (default) or `"end"`. No `"start"` yet. (user)
- D-272 An end sheet always shows a × named by `closeLabel` ("Close"); other sheets have none.
  (user)
- D-273 Below 601px an end sheet fills the screen, rather than turning into a bottom sheet, so a
  details or edit drawer keeps its pinned title, × and actions. (user asked for one; agent's call)
- D-274 The drawer is modal, with a backdrop: it keeps focus, as D-254 asks, so the page behind
  can't be used while it's open. (agent's call)
- D-275 It's 380px wide (at most 90% of the screen), full height, flush to the edge with square
  corners, and slides in over 200ms. (agent's call)
- D-276 (amended by D-605) Its title row and actions stay put and only the content scrolls. (agent's call)
- D-277 Focus goes to the first control in the content or actions, else to the panel itself, never
  first to the ×: an edit form starts on its first field, and Escape closes a details drawer at
  once. (user)
- D-278 `PickerSheet` doesn't take `placement` or `closeLabel`. (agent's call)
- D-279 Input takes a button inside its end through an `end` slot, filled with a new `InputButton`
  (icon, label, count, and every button prop). (user)
- D-280 Input takes a decorative start `icon`, such as `search`. (user)
- D-281 F15 adds tideline's own 44px clear button to the phone table's search field, the same in every
  browser, instead of relying on the browser's own. (user)
- D-282 An Input with neither `icon` nor `end` renders a bare `<input>`, as before. (agent's call)
- D-283 `InputButton` is a 44×44px tap area at 760px and narrower and on touch screens, and a 36px
  square on desktop, inside the field's own height, with a 32px visible shape inside it and a tooltip
  repeating its label. A field with a button is as tall as one without. (user, D-042)
- D-284 `InputButton`'s `label` is its whole accessible name, written by the app (D-250); the badge is
  only visual and shows "99+" above 99. (agent's call)
- D-285 A plain `Input type="search"` keeps the browser's own clear button, which sits just before the
  end button. (agent's call)
- D-286 `Input disabled` disables its `InputButton` too; with filters on (`count` above 0) the button's
  icon is `--accent-text`. (agent's call)
- D-287 On a click outside, focus goes to what was clicked. It goes back to the button only when the
  click lands on something that can't take focus, as Menu does. (user)
- D-288 Tab past the panel's last control closes it and moves on. Shift+Tab back to the button keeps
  it open. (user)
- D-289 Children can be a function that gets `close`, which closes the panel and gives focus back to
  the button. There's no controlled `open` prop. (user)
- D-290 Popover is a native `popover="auto"` panel with Menu's anchor positioning and fallbacks, but
  its own code, not a hook shared with Menu. (agent's call)
- D-291 The panel is a non-modal `role="dialog"` named by `label`, and its button has
  `aria-haspopup="dialog"`, as the mockup's filter button does. Focus starts on the first control (the
  chosen radio button in a radio group), else on the panel. (agent's call)
- D-292 Look (its border amended by D-599): Menu's surface, border and shadow, 0.75rem padding, at least 13rem and at most 20rem
  wide, at most just under half the window tall, then it scrolls (D-117). It stays attached on phones
  (D-115). (agent's call)
- D-293 Storybook lists Popover under Overlays. `choosing.md` points to it under "When it isn't one of
  these", since it holds controls but isn't one. (agent's call)
- D-294 Disabling an open Popover closes it, and focus falls back to the page, since a disabled
  button can't take focus. F14 must not disable a column's filter button while the table reloads,
  so an open filter panel stays open while its results load. (user)
- D-295 F14 is five PRs: F14a the table, sort, long text, opening rows and the row ⋯ menu; F14b states
  and footer; F14c search and column filters; F14d selection, with its bar beside search (D-227); F14e
  View menu, resizing and saved settings. (user)
- D-296 EmptyState gets an optional decorative `icon`, and the icon set gains `list` and `alert`, for
  the table's No data and Error states (F14b). Settles D-270. (user)
- D-297 The View menu's order is density, then Reset column widths, then the column list last, so only
  the column checkboxes scroll (F14e). Amends D-229's order. (user)
- D-298 Rows are one Tab stop: Tab enters at the row used last; Up, Down, Home and End move between
  rows; Tab then reaches only that row's controls. (user)
- D-299 Full text shows in one tooltip at a time: the hovered cut-off cell, or the keyboard-focused
  row's first cut-off cell. Screen readers already get the full text, so the tooltip is hidden from
  them. (user)
- D-300 `DataTable` isn't exported, bundled in `components.css` or in the README until F15. Its
  Storybook page says it's in progress. (user: not exported; agent's call: the CSS and README)
- D-301 Until F15, the wide layout shows at every width and scrolls sideways when its columns don't
  fit. (agent's call)
- D-302 A column is `{ key, label, type, unit, width, cell }`. `type` is `text` (default), `date`,
  `number` or `options`: it sets the default sort direction and, in F14c, the filter. Number columns
  align to the end. (agent's call)
- D-303 Sort is controlled (`sort`, `onSortChange`) or starts from `defaultSort`. The table always shows
  `rows` in the order given (D-219). (agent's call)
- D-304 `rowKey(row)` is required and gives each row a stable key. The keyboard's place follows it
  across sorts and reloads, and F14d's selection will use it. A column without a `width` is at least
  120px wide, so a narrow container scrolls sideways rather than squeezing columns. (agent's call)
- D-305 Every row gets a hover fill, to follow a wide row across; only rows that open have a pressed
  look. A row opens on Enter, or on a click anywhere but a control. With `rowHref`, the first column is
  a link (`renderLink` for routers), and opening the row clicks it; with `onRowOpen` too, that wins. On
  a touch screen, a tap on a cut-off cell in a row that doesn't open shows its full text; a row that
  opens leaves that to what it opens. (agent's call)
- D-306 The ⋯ button is named "Actions for" plus the row's first column text, unless
  `rowActionsLabel(row)` is given. A Tooltip repeats the name. (agent's call)
- D-307 The table is a plain `table` with focusable rows, not a `grid`, so screen readers keep their
  own table keys and nothing promises arrow keys between cells. The Tab-stop row is described by a
  hidden hint, "Up and Down move between rows.", heard when Tab lands on the rows and dropped after
  the first arrow key until focus comes back. Checked in the accessibility tree. (user asked for it;
  agent's call: the approach)
- D-308 The table's outer edge and the line under its headings are `--input`, at 3:1; the lines
  between rows are `--border`, decoration as in List. (user)
- D-309 F14b is two PRs: F14b the loading, No data and Error states with F14a's follow-ups; F14b2 the
  pager or endless scroll. Amends D-295. (user)
- D-310 Endless scroll scrolls the table's own box, at a height the app can change, with the heading
  row stuck at its top; the page around it stays put (F14b2). (user)
- D-311 During a later load the rows fade and pause: focus stays, arrow keys move between rows, but
  rows don't open and their ⋯ menus and links don't work until the load ends. Like disabled controls,
  faded rows are exempt from the contrast rules. (user)
- D-312 The states come from `loading`, `loadingLabel` (required), `empty` (`{ title, text?, action? }`,
  required), `error` (`{ title, text?, retryLabel }`) and `onRetry`. Loading wins: placeholders with no
  rows or with `error` still set (a retry), faded rows otherwise; then error, which drops any rows;
  then No data with no rows. (agent's call)
- D-313 A first load shows six placeholder rows, a `Skeleton` bar per cell. (agent's call)
- D-314 The table is `aria-busy` while loading. A hidden status line outside it says `loadingLabel`, or
  No data's title, after 100ms, as `Loading` does; a hidden alert line says the error's title. Paused
  ⋯ buttons are `aria-disabled`. (agent's call)
- D-315 The table centers its state, with an icon above: `list` for No data, `alert` in `--danger` for
  Error. EmptyState stays start-aligned elsewhere. (agent's call)
- D-316 When the focused element in the body goes away with a state change, focus moves to the Tab-stop
  row, or the `<table>` itself if there are no rows. (agent's call)
- D-317 The row link's ring is drawn inside it. The ⋯ name falls back to the first cell's rendered
  text. (agent's call)
- D-318 (F14b2) The pager's and end note's wording has English defaults the app can replace, like
  `rowKeysHint`. (agent's call)
- D-319 (F14b2) Endless scroll asks for more with `onLoadMore({ offset, limit })`, 50 at a time by
  default, and waits for new rows before asking again. (agent's call)
- D-320 (F14b2) When Previous or Next turns off while focused, focus moves to the other button.
  (agent's call)
- D-321 (F14b2) The page props (`page`, `onPageChange`) come with the pager; F14c's server-driven entry
  keeps the search and filter parts. (agent's call)
- D-322 Releases run only when the owner starts the Release workflow by hand, not on every push to
  `main`. A merge's title still decides what goes in the next release. The file stays `release.yml`
  for npm's trusted publisher. Amends D-154's "release on push to `main`". (user)
- D-323 The Run workflow form has a Dry run checkbox, off by default, that shows the next version and
  changelog without publishing. (user)
- D-324 A run started anywhere but `main` fails with a reason. That stops mistakes; write access stays
  the real boundary, with no main-only environment for now. (user)
- D-325 Every run writes what it did, or why it didn't, to its summary page, and a run with nothing to
  release succeeds. (agent's call)
- D-326 F14b2 is the pager and the flaky check's fix; endless scroll is F14b3, so D-310 and D-319
  now belong to F14b3. Amends D-309. (user)
- D-327 Each toolbar change in the docs-page checks waits for Storybook's rebuild of the page, and a
  catalog check runs the DataTable page with the browser slowed 8×. Replaces the "finish drawing
  first" guess; the States story keeps its switch. (user, amending the approved AC-1)
- D-328 With no `footer`, the table shows all its rows and no footer. (agent's call)
- D-329 The pager's `page` and `pageSize` are controlled or kept, and a new size goes back to page
  1. `total` is the number of matching rows on the server. Past the last page, the table asks for
     the last page. (agent's call)
- D-330 The footer is a group named "Pages", inside the table's edge below a light line, and wraps
  in a narrow container. Previous and Next show those words and are named "Previous page" and "Next
  page"; their chevrons flip in right-to-left text. (agent's call)
- D-331 The range is in a polite live region that follows `page` at once. When Previous or Next turns
  off with focus, focus moves to the other one, or to Rows per page. (agent's call)
- D-332 The table's box always has the `--card` fill, pager or not, so stuck headings match on any
  surface. (user)
- D-333 `footer="scroll"` scrolls the rows in a box no taller than `maxHeight`, 28rem by default; a
  focused row stays clear of the stuck headings. (agent's call)
- D-334 The table asks for more when the end comes within 88px of view, once per new batch, and
  never past `total`, while loading or in a state. A load that brings nothing stops it until the end
  comes back into view. (agent's call)
- D-335 `onLoadMore` may return a promise: if it fails or throws, the note offers Try again and the
  rows stay; `error` still replaces the whole table. (agent's call)
- D-336 The end note says "Loading more…", "Showing 50 of 240" or "That's everything · Showing 240 of
  240", in a polite live region, with words the app can replace. (agent's call)
- D-337 `loadMoreSize` sets how many rows to ask for, 50 by default (D-230). (agent's call)
- D-338 With a footer, the table gives screen readers the full count (`aria-rowcount`,
  `aria-rowindex`). (agent's call)
- D-339 A load-more is `onLoadMore` alone, with `loading` off. When a load with `loading` on
  finishes, the rows count as replaced (a new query): the box scrolls back to its top and a wait or
  failure clears. No comparing row counts or first rows. (user)
- D-340 F14c is two PRs: F14c search, No results, the filter buttons, the text and checklist filters,
  and F14b3's two follow-ups; F14c2 date presets and number range. (user)
- D-341 Filter buttons show only when the app passes `onFiltersChange`; a column opts out with
  `filter: false`, and an `options` column needs its `options`. Amends D-223's "every column". (user)
- D-342 Filters apply as you go: typed text after a 300ms pause (Enter at once), a tick at once. The
  panel stays open while the results load. (user)
- D-343 No results and the filter panels' words have English defaults the app can replace, like
  D-318. Amends D-250. With no rows, No results shows when a search or filter is on, No data
  otherwise, and the footer hides in No results too. (user)
- D-344 Search shows with `searchLabel`, its name and placeholder; `search` is controlled or kept;
  typing reports after 300ms, Enter at once. (agent's call)
- D-345 `filters` maps a column key to its filter: text `{ contains }`, options `{ values }`. An empty
  filter is dropped. Controlled or kept from `defaultFilters`. (agent's call)
- D-346 A new search or filter goes back to page 1 with the pager, and to the top of endless scroll,
  whether or not the app sets `loading`. (agent's call)
- D-347 The filter button is a ghost icon button after the sort button: `--accent-soft` fill and
  `--accent-text` when on, plus a count for options or a dot for text, so the state isn't shown by
  color alone; named with its summary. The dot is a deliberate difference from the mockup (D-082).
  (agent's call)
- D-348 The checklist uses Checkbox with its count at the end, and a search field over 6 options; a
  panel whose filter is on ends with Clear filter. (agent's call)
- D-349 Closing a text panel reports its pending text at once; Enter reports and closes. A typed
  field takes the app's value only when it differs from the last one reported, and clearing or
  unmounting cancels a pending report. (agent's call)
- D-350 After `onLoadMore` settles, the note says "Loading more…" for up to 500ms more, until the rows
  land. New rows move the end, so the table asks the browser again where it is before asking for
  more; it no longer asks again at once when rows land. StrictMode's second run asks nothing, since
  the end is never near on mount, so it needs no guard. (agent's call)
- D-351 (amended by D-528) A date filter reports a preset name, `{ preset: "last7" | "last14" | "month" }`, never dates:
  the server works out the dates in its own time zone, and a saved address keeps its meaning. Any time
  is no filter; an unknown preset stays on until cleared. (user)
- D-352 The date filter is a RadioGroup that applies each choice at once and stays open, as the
  checklist does. A deliberate difference from the mockup, which closes on a pick (D-082). (agent's
  call, told to the user)
- D-353 A number filter is `{ min?, max? }` as numbers: Min to Max fields with the unit after them,
  reported after the typing pause like text. A number is plain decimal text; 0 counts. Text that isn't
  a number, or a Min above the Max, shows a message in a live region once typing pauses and reports
  nothing; closing then drops the whole draft. (agent's call, told to the user)
- D-354 Date and number filters mark their button with the dot, as text does, and are named with a
  short summary ("Last 7 days", "2–8 mi"); their words are in `filterText`. (agent's call)
- D-355 Endless scroll remembers that the end left view while a load was pending, so a stall after
  it ends at once and the table can ask again. (agent's call)
- D-356 Selection is on when the app passes `selectionActions` or `onSelectionChange`. Only a row's
  checkbox or Space selects it, never a click on the row. (agent's call)
- D-357 Sort keeps the selection. After a search or filter, it keeps only selected rows still in the
  results, so "N selected" never counts hidden rows. No results keeps it unchanged but turns off the
  selection actions until rows show again. The first load and Try again clear it. Amends D-249's
  "Loading". (user)
- D-358 `selected` and `onSelectionChange` use row keys; `selectionActions` items are
  `{ label, icon?, tone?, onSelect(rows) }`, like `rowActions`. (agent's call)
- D-359 During a reload the checkboxes and the bar's actions pause (D-311), as the actions do in No
  results; only Clear keeps working. When the bar goes with focus in it, focus moves to select-all.
  (user: the actions pause; agent's call: the rest)
- D-360 Selected rows use an `--accent-soft` fill and `aria-selected`, plus a `Highlight` outline in
  high-contrast mode. The color guideline names it as the one exception to "no selection with
  `--accent-soft`", and focus rings on the tint are `--foreground`, since `--ring` falls below 3:1 on
  it in one palette. (agent's call; user: the exception)
- D-361 With the pager, the jump to page 1 after a search or filter trims the selection rather than
  clearing it, so both footers follow D-357. There's no `defaultSelected`, since the first load clears
  any selection. (agent's call)
- D-362 F14e is two PRs: F14e the View menu (density, columns) and saved settings; F14e2 column
  resizing, the pinned checkbox column, Reset column widths and the whole-table check. Amends D-295.
  (user)
- D-363 The first column can't be hidden, since it names the row. A hidden column never keeps a
  filter, however it was hidden; a sort on a hidden column stays. The View menu's column list scrolls
  on its own, below density (D-297). (agent's call)
- D-364 Compact rows are 34px with 13px text, as in the reference design; on phones and touch
  screens they keep their 44px height and only the text is smaller, so every tap target in them stays
  44px. View shows by default and `viewMenu={false}` leaves it out. (agent's call)
- D-365 Settings are saved in the browser under `tideline.data-table.<settingsKey>`, or kept by the
  app through `view` and `onViewChange` so they can follow a person's account; with `view`, the table
  doesn't touch storage. (user: both ways; agent's call: the names)
- D-366 When the table scrolls sideways, the checkbox column and the first column stay in place; with
  no checkboxes, the first column alone. The first column stops being pinned when the two would take
  more than 40% of the box's visible width (or it alone, with no checkboxes); the checkbox column
  stays. The checkbox and ⋯ columns don't resize. Amends D-224. (user; agent's call: no checkboxes,
  fixed columns)
- D-367 On touch screens (`pointer: coarse`) there's no drag handle; columns keep their saved or
  default widths, and Reset and the keyboard still work. Narrow windows with a mouse keep the thin
  handle, the one control there without a 44px area (an exception to D-042). (user; agent's call:
  the exception's wording)
- D-368 F14e2 is one PR: resizing, the pinned columns, Reset and the whole-table check. (user)
- D-369 As in the reference design, the first resize fixes every shown column at its width, and a
  filler takes the rest. A column is 80px to 960px wide (the first at least 120px), so its sort and
  filter buttons always fit, a deliberate difference (D-082). (agent's call)
- D-370 The handle is a focusable separator named "Resize <label> column", with its width as its
  value; the arrows move it 16px, and Enter or a double-click fits the content. A drag reports once,
  on release. Reset column widths is off while nothing is resized. (agent's call)
- D-371 F15 is four PRs: F15a the switch, stacked rows, groups, the details sheet and states; F15b the
  phone footers and search's own clear button; F15c the filter button with its badge, filter chips
  and the filter sheet; F15d select mode, then the export and the whole phone check. (user)
- D-372 An optional `stacked` prop (`primary`, `secondary` and `trailing` column keys, `icon(row)`)
  sets what a phone row shows. Defaults: the first column, then the next two joined by " · ", and
  the first number column at the end. Values use each column's `cell`. (user)
- D-373 A tap on a phone row always opens the details sheet; when the row opens (`onRowOpen`,
  `rowHref`), the sheet's first button is Open, with wording the app can replace. Keeps D-239. (user)
- D-374 The table switches to stacked rows when its box is 600px wide or narrower, the same line as
  the 601px media queries. It measures before the first paint, draws the table while the box has no
  width, and has no prop to force a layout. (agent's call)
- D-375 Phone rows are a list of buttons, one Tab stop with arrow keys (D-298). No full-text tooltip,
  since the details sheet shows every value in full. (agent's call)
- D-376 `groupBy` takes any column's key: a date column groups by local day, any other by its value.
  The app's server sorts by that column first, so date groups keep date order. Amends D-236. (user)
- D-377 The details sheet is a `Sheet` (along the foot on phones): the primary value as its title,
  the trailing value large, every other field, then Open, the row actions and Close. An action runs
  after the sheet closes and focus is back on the row. Words in `stackedText`, with English
  defaults (D-318). (agent's call)
- D-378 Until F15b to F15d, the stacked layout keeps the current search field, pager and end note,
  and shows no View menu, filters or checkboxes. (agent's call)
- D-379 Tests of the wide layout at narrow windows put the table in a 640px box. D-301 ends.
  (agent's call)
- D-380 The stacked layout uses every column, hidden ones included, since it has no View menu.
  (agent's call)
- D-381 While stacked, the selection is kept but not shown, and the selection bar isn't drawn,
  until F15d. (agent's call)
- D-382 Space on a phone row opens the details sheet, as on any button, until F15d's select mode
  decides what it does there. (agent's call)
- D-383 The details sheet closes when its row leaves `rows` or the table switches to the wide
  layout; focus goes to that row, the Tab-stop row or the list. (agent's call)
- D-384 Groups show only while the table is sorted by the `groupBy` column or has no sort; sorted by
  another column, rows show without groups. (user)
- D-385 The `groupBy` column stays out of the default second line only while groups show; when
  another sort hides the groups (D-384), it returns to the second line. Amends F15a's AC-2. (user)
- D-386 `footer` takes one value or `{ wide, phone }`, so an app can pair the pager on wide screens
  with endless scroll on phones; `"capsule"` is a phone value only. The guideline recommends
  `phone: "scroll"`: that's what D-242's "default" means, since the server loads the rows (D-219);
  without `footer`, every row still shows (D-328). Replaces a separate `pagerStyle` prop. (user)
- D-387 `onFooterChange("pager" | "scroll")` runs only when a switch changes how rows load (a pager
  or capsule to scroll, or back); pager and capsule keep the same page and call nothing. Until it's
  measured the table counts as wide, so a narrow first measurement with another way calls it before
  the first paint. (user; agent's call: the first measurement)
- D-388 On such a change the table starts over as for a new search (D-346): page 1, the top, the
  selection trimmed once new rows land (D-357). It calls only `onFooterChange`, not `onPageChange`,
  and shows the rows it has until new ones come; the app sets `loading`. (agent's call)
- D-389 The phone pager row shows the range, then Previous and Next as 44px icon-only buttons with
  tooltips, and no Rows per page, as in the mockup. Focus off a button that turns off goes to the
  other, else the Tab-stop row. Amends D-331 for the phone footers. (agent's call)
- D-390 The capsule sticks 12px above the nearest scrolling box's foot and rests below the last row,
  on `--card` with an `--input` edge and a shadow rather than the mockup's `--secondary`, so the
  buttons' hover and pressed fills show (D-082). Its "2 of 6" is `pageOf` in `footerText`. It's
  hidden in every state, like the pager row (D-248). (agent's call; user: hidden in every state)
- D-391 The table's search field has tideline's own clear button at every width, in place of the
  browser's own; it reports at once and gives focus back to the field, and Escape does the same in
  every browser. Amends D-281's "phone table". (user: every width; agent's call: the rest)
- D-392 The phone filter sheet has pages, as in the reference design: a first page with Sort and each
  filter's summary, each opening its own page with Back. (user)
- D-393 (amended by D-620) The phone filter button shows whenever the table is stacked, so phones can always sort: with
  `onFiltersChange` it's "Filter and sort" with a badge counting the filters on; without it, "Sort",
  and the sheet opens straight on Sort, titled "Sort". With no search field it stands alone above the
  rows. Its words are in `filterText`. (agent's call)
- D-394 In the search field the clear button comes first and the filter button last, at the very end;
  an `Input` end with two buttons gets padding for both. (agent's call)
- D-395 Chips are phone only, one per filter on a shown, filterable column, reading "<label>:
  <summary>" and named "Remove <label>: <summary>"; a tap removes the filter at once and focus moves to
  the next chip, the previous one, or the filter button. (agent's call)
- D-396 The sheet's title stays "Filter and sort" on every page (or "Sort" for a sort-only sheet), so
  the dialog keeps one name; a page has a Back button and its own heading, which takes focus so a
  screen reader hears where it is. A deliberate difference from the reference, whose title changes per
  page (D-082). (agent's call)
- D-397 Every page's foot has Cancel, since a bottom sheet has no × and a touch screen reader needs a
  visible way out: Clear all, Cancel, Apply on the first page; Clear (while on), Cancel, Apply on a
  filter page; Cancel, Apply on Sort. Apply on any page applies the whole sheet; only Back goes back;
  Escape closes the sheet. Clear moves focus to the page's heading. A deliberate difference from the
  reference's × (D-082). (agent's call)
- D-398 Back and Apply take pending typing at once; Enter in a field applies; Apply with an invalid
  range stays open with its message, and Back drops that range's edit, like closing a wide popover
  (D-353). The checklists keep the app's counts, which describe the filters that are on, not the
  draft. (agent's call)
- D-399 The sheet lists filters for shown columns only, since a hidden column never keeps a filter
  (D-363); Sort lists every column, as a hidden column's sort stays. With no sort, Sort by shows "None"
  and the directions are off until a column is chosen. A sort-only Apply doesn't go back to page 1.
  (agent's call)
- D-400 The sheet closes as Cancel does when the table turns wide; while it's open, the app's own
  changes to `sort` or `filters` don't touch the draft, and Apply compares the draft with what was on
  when the sheet opened. The first page shows the draft. (agent's call)
- D-401 F15d is select mode only; F15e is the export and the whole phone check. Amends D-371. (user)
- D-402 Select mode ends when the selection empties by anything other than the person's own ticks,
  the bar's checkbox or a page change, such as the app clearing it after an action; the first load,
  Try again, No data and Error end it too. A page change clears the ticks and keeps select mode, so
  someone can keep picking on the next page. ✕ ends it and clears; if the app leaves the selection
  after an action, select mode stays. (user: the action end and the pager keep; agent's call: the
  rest)
- D-403 A selection carried into the stacked layout, or a non-empty `selected` from the app there,
  starts select mode so it shows; turning wide ends select mode and keeps the selection. Settles
  D-381. (agent's call)
- D-404 Select is a button after the search field (or the standalone filter button), off while no
  rows show. A long press is 500ms with any pointer's main button, cancelled past 8px, by a scroll or
  a second pointer; no vibration; a touch long press's context menu is suppressed, a mouse's
  right-click isn't. (agent's call)
- D-405 In select mode rows are checkboxes: a tap or Space ticks, Enter opens the details sheet.
  Outside it, Space starts select mode with that row, the keyboard's long press. Replaces D-382.
  (agent's call)
- D-406 The phone bar is a toolbar: the rows-you-can-see checkbox, "Select all" or "N selected",
  Actions ▾ (off with nothing selected, in No results and during a reload), and ✕ "Stop selecting".
  With `onSelectionChange` and no `selectionActions` it has no Actions. Select gives focus to the
  bar's checkbox; ✕, or the bar going with focus in it, gives it to Select. New words in
  `selectionText`: `start`, `stop`, `actions`, `selectAllShort`. (agent's call)
- D-407 While Actions is open, a tap outside it only closes it: the table swallows that tap (D-240).
  (agent's call)
- D-408 The whole phone check is one table with every phone part on, checked for focus, motion, fit
  in a 320px box, touch and high contrast, and run in Chromium, WebKit and the emulated iPhone (F15e).
  (agent's call)
- D-409 The package exports `DataTable` and its prop and value types only; its sub-parts, defaults
  and helpers stay internal. (agent's call)
- D-410 The guideline asks apps to give the table a width, rather than the table measuring its
  parent. (agent's call)
- D-411 DataTable's page stays in the Data display folder (D-180), and the guide to choosing a control
  says when to use it instead of a `List` (D-213). (user)
- D-412 A Tooltip refused because another popover is still closing tries once more on the next task,
  if it's still wanted; a separate fix PR before the example app (user: a separate PR, with a test
  that fails every time; agent's call: the retry).
- D-413 `vite` is approved as a dev dependency of `examples/basic` only; no `@vitejs/plugin-react`.
  (user)
- D-414 The example app is a separate pnpm project with its own lockfile and 7-day cooldown, outside
  the root install. (agent's call)
- D-415 The example installs the unpacked `pnpm pack` archive from a git-ignored folder, since a
  `.tgz` dependency's checksum makes a frozen install fail after every rebuild. (agent's call)
- D-416 The example's sample content is a made-up task app: tasks (title, project, status, due date,
  estimate), projects and a display name, from an in-page fake server with 300–600 ms delays. (agent's
  call)
- D-417 A browser check of the built example runs with the catalog checks in the `build` job.
  (agent's call)
- D-418 Pages serves the example at `example/` inside the Storybook site, from one deploy.
  (agent's call)
- D-419 The example's PR is titled `docs: …`: the npm package doesn't change, so no release.
  (agent's call)
- D-420 The README tells apps served under a sub-path to load `theme-boot.js` by a relative path; the
  `build` job's limit goes to 20 minutes if the example pushes it past 12. (user)
- D-421 The example is a showcase of the whole design system: a small made-up task app with
  Overview, Tasks and Settings, switched with `Sidebar` and `BottomNav` and no router, that together
  use every exported component in realistic combinations; a test fails if one isn't used. (user)
- D-422 The example keeps its section in React state, not the address: a reload starts on Overview.
  (agent's call)
- D-423 Every published-component change F16 needs goes first in its own small `feat(components)` PR
  with tests (F16a); F16 itself (F16b) is docs: stories, the guideline and the example app. (user)
- D-424 A centred or bottom Sheet with `role="alertdialog"` stacks its actions full width at 600px and
  narrower, the last one on top; the DOM order still decides focus and Tab. (user: the role; agent's
  call: the details)
- D-425 After its action, a Toast gives focus back to where it came from, if that's still on the page
  and the action didn't move focus itself. (agent's call)
- D-426 F16b's edit form is a drawer (`placement="end"`) on wide screens and a bottom sheet at 600px
  and narrower, with the same fields for one row or many. (user)
- D-427 In the delete pattern, Undo brings rows back unselected. The guideline lets the app either
  hold the server call until the toast goes, or restore on Undo; the stories hold it. (agent's call)
- D-428 In bulk edit, "Mixed" is an empty Input with a "Mixed" placeholder, or a Select's first option
  "Mixed" shown only while the rows differ; leaving it as is saves nothing for that field. (agent's
  call)
- D-429 The edit form starts with the hint "Only the fields you change are saved. "Mixed" means the
  rows have different values." when it edits two or more rows. (user)
- D-430 Touch, media features and safe areas are set back before every browser test, in the shared
  setup rather than in each file, so no file can pass its device on to the next. (agent's call)
- D-431 The Later list is cleared in four PRs: the flaky tests, component fixes, tests that could pass
  without proving anything, and the release script's messages. Preparing for Storybook 12, the release
  environment (D-324) and a server snapshot for `useTheme` stay listed. (user)
- D-432 Finished entries leave the Later list. Exporting the breakpoints to JS is dropped: nothing in
  the theme runtime needs them. (agent's call)
- D-433 A click on the details sheet's Open link with Ctrl, ⌘, Shift or Alt held keeps the sheet open,
  since it opens elsewhere: the same keys the wide table's rows already leave alone. (agent's call)
- D-434 An `Input` whose `end` holds nothing keeps its wrapper and drops only the padding: without the
  wrapper React would draw the field afresh, and it would lose focus. (agent's call)
- D-435 A chip's tap gives it focus, in Safari too, and its focus move is forgotten once focus leaves
  it. (agent's call)
- D-436 Tooltip uses only `position-visibility: anchor-visible`: Chromium warns about the old spelling
  even in a fallback. Tried in Chromium 159 and WebKit 27.2; caniuse gives Chrome 157, Safari 27 and
  Firefox 162. Older ones use the property's default, which MDN gives as the same behavior; none was
  tried. (agent's call)
- D-437 Two more flaky tests, found by the component fixes' CI run, get their own `test:` PR, merged
  before that one. (user)
- D-438 `InputButton` keeps having no transition. Its reduced-motion test stays: it fails once the button
  gets a transition without a rule for reduced motion. (agent's call)
- D-439 Browser tests find a part with `findIn` (`test/find.ts`), which throws when it's missing, instead
  of falling back to the page. (agent's call)
- D-440 `expect.poll` waits up to 5 seconds in the catalog checks, as in the browser tests, since the
  example's fake server alone can take more than half of the default second. (agent's call)
- D-441 The publish script needs the tip of `main` only to publish: if it can't read it, it stops with an
  error, but still adds a missing GitHub Release for a version already on npm. (agent's call)
- D-442 A sheet starts focus on its title, without a ring; a confirmation still starts on Cancel. Amends
  D-277, and F16b's rule that Edit starts on its first field. (user)
- D-443 It's Sheet's default, so `PickerSheet`, the navigation's More sheet and every app's sheets change
  too. (user: fix it in Sheet if it's Sheet's default)
- D-444 An app picks another start with the HTML `autofocus` attribute, set through a `ref`, as already
  works; no new prop. The guideline shows the code and says whether React's `autoFocus` works. (agent's
  call; user: the guideline's code and note)
- D-445 The Rename story and the example's New task sheet start on their text field, to show how.
  (agent's call)
- D-446 The details sheet lists Open and the row actions as full-width rows under one line, with no lines
  between fields or actions, and Close full width and always in view. Amends D-377. (user)
- D-447 Open looks like the other rows, without the accent fill, and has no icon. (agent's call)
- D-448 (replaced by D-606) The title scrolls away with the content, as today; only Close stays. (agent's call)
- D-449 Actions is a ghost button at the bar's end, shown only while rows are selected; paused, it stays
  visible but off. Amends D-406. (user)
- D-450 If Actions goes while it has focus, the bar's checkbox takes it. (agent's call)
- D-451 After a tap or click, focus tideline moves shows no ring; after a key it does. (user)
- D-452 This covers every component's focus moves, not only those that give it back, through one internal
  helper; a test keeps bare `.focus()` calls out of the components. Arrow keys go
  through it too, and keep their ring. (agent's call)
- D-453 The high-contrast fix covers paused bar actions and Select while off, which have the same fault.
  (agent's call)
- D-454 The helper touches `document` and `window` only once a component is used in a browser, never on
  import, so a server can import tideline; a test imports the built package in Node. (user)
- D-455 The capsule floats 12px above `BottomNav` when the bar covers the foot it sticks to, and 12px above
  that foot otherwise, so a table in its own box gets no extra gap. Amends D-390. (user)
- D-456 A toast and a capsule keep clear of each other by the toast sitting 8px above the capsule. (user)
- D-457 The capsule measures the bar rather than using a fixed height, so labels, text size and safe areas
  can change it. (agent's call)
- D-458 Once it shows, a toast only moves up, only when a capsule would touch it, never with a finger or the
  mouse on it, and comes back down only by closing. (user)
- D-459 A new message in an open toast keeps its place, since the toast hasn't closed. With no room left above,
  as when people scroll far past the table, the toast stays put and the capsule passes behind it. (agent's
  call)
- D-460 The example's "By page" is the capsule pager on phones and the pager on wide screens. (user)
- D-461 Both CI jobs may take 20 minutes, up from 15: slow downloads in the setup step used up `build`'s
  limit once. (user)
- D-462 One `test:` PR fixes the timing races; no loosened checks, fixed delays or retries of failed tests.
  (user)
- D-463 Races are found by making the browser's late events later still, not by searching the code.
  (agent's call)
- D-464 `pnpm check` runs the late mode in Chromium, about two minutes more before each push; CI
  doesn't, to save Actions minutes. (user)
- D-465 The Storybook and example checks count as browser tests here. (agent's call)
- D-466 (amended by D-610) Each test that fails with late events is judged first: an impatient test is fixed here; a wrong
  component is only listed, in the PR and `TASKS.md`, and its test stays as it is. (user)
- D-467 The late run keeps a list of tests that fail because a component is wrong, and expects them to fail:
  so `pnpm check` stays usable, the tests stay as they are, and the run says so once one passes. (agent's
  call)
- D-468 At the end of the list the capsule rests outside the card, below it, on purpose, unlike the mockup.
  Confirms D-390. (user, after trying it inside)
- D-469 The example's Tasks page leaves the bar's height plus 12px under the table on phones, so the capsule never
  moves. (user)
- D-470 The capsule is for a table that's the page's main content and the last thing on it; the pager row is for
  one that shares the page or has something below it. (user)
- D-471 A page title that takes focus from the navigation shows no ring, after a tap or a key, as a sheet's title.
  (user)
- D-472 After a scroll or resize the tooltip comes back once the mouse has rested its usual half second. (user)
  Escape, a tap and keyboard focus on a row stop that until the mouse moves. (agent's call)
- D-473 Each docs page gets its own links test, under the same 60-second limit. (user)
- D-474 The pinned area's focus test goes backward, with Shift+Tab, to a button that starts under the pinned column,
  and checks that first. (agent's call)
- D-475 The pinned area's focus test has a right-to-left version. (user)
- D-476 The example keeps its own content clear of every safe area; component faults are only listed. (user)
- D-477 `nav.md`'s page layout and the Sidebar story get the same safe areas. (user)
- D-478 At the sides the larger of the padding and the safe area counts; at the top and foot they add up.
  (agent's call)
- D-479 Landscape is checked at 844px, with the sidebar, and at 693px, a zoomed iPhone's width, with BottomNav,
  since most iPhones are wider than 760px on their side. (agent's call)
- D-480 The sheets' check keeps a list of the ones known to be wrong, as the late run does (D-467), so this PR
  passes without a component fix and says so once one is fixed. (agent's call)
- D-481 The sidebar's sticking position stays Sidebar's own: once a tablet's page scrolls, up to 12px of its empty
  top edge is under a 32px status bar, and its text is clear. Listed in `TASKS.md`. (agent's call)
- D-482 The six parts keep clear of the safe areas by themselves; an app only sets `viewport-fit=cover`. Without
  safe areas nothing changes. (user)
- D-483 A sheet at a phone's foot takes the larger of 12px and the safe area, not both, so it doesn't float too
  high. (agent's call)
- D-484 A drawer at the end edge gets wider by the safe area beside it, so its fields don't get narrower. (agent's
  call)
- D-485 The capsule and Sidebar add the safe area to their gap, as asked for the capsule and as the example's page
  does at the top. Replaces D-481. (agent's call)
- D-486 The example's `sheetsOut` list goes once it's empty: every sheet must be clear. Ends D-480. (agent's call)
- D-487 This PR also fixes the contradictions between guidelines, and the example where it breaks them. (user)
- D-488 A page title is `--text-3xl` with `--weight-semibold`. (user)
- D-489 Pages have `--space-4` at the sides on phones, in `nav.md` and the Sidebar story too. Amends D-477. (user)
- D-490 Forms and settings are at most 40rem wide, lined up at the start. (user)
- D-491 `feedback.md` replaces the comparison tables in Alert's, Popover's and Tooltip's guidelines. Menu's and Tabs'
  tables compare other things and stay. (user: one page, linked; agent's call: which tables)
- D-492 Until there are chart colors of their own, use `--chart-1` and `-2` first, `-5` for background series, and
  `-3` and `-4` only for good and warning. (agent's call)
- D-493 Danger means deleting or removing something, whether or not it can be undone. (agent's call)
- D-494 The chart pairs join the tested contrast pairs. (agent's call)
- D-495 A card that holds one form with groups has no title: the legends are its headings, and `aria-label` names
  it. (user: fix the doubled heading and add a rule; agent's call: which heading goes)
- D-496 Charts have their own teal, purple and wine, the same in both palettes. Replaces D-492. (user)
- D-497 The five are ordinary series, in order. Status series use the status colors, and background data uses
  `--muted-foreground` with a second difference. (user)
- D-498 The limits are 3:1, 15, 8 and 10. (user) The 10 is for full color only. (agent's call)
- D-499 Every palette file sets the three new colors. An app with its own palette
  should add them, or it gets Olympic Coast's for the page's mode. (agent's call)
- D-500 `feat(tokens)` without `!`, so 0.13.0. An exception to D-158. (agent's call, confirmed by the user)
- D-501 The sample chart is the one place where stories draw their own SVG. (user)
- D-502 In high-contrast mode, charts keep tideline's colors on their own `--card` fill: the system has too few
  colors for five series. (agent's call)
- D-503 The guide is a plain Markdown page, `docs/agent-guide.md`, found through a README snippet for the app's
  `AGENTS.md`; no skill file. (user)
- D-504 The package includes the example app's code, and `layouts.md` links to it by relative path. (user)
- D-505 The guidelines ship from `docs/guidelines/` as they are, at the same path, not copied at build time.
  (agent's call)
- D-506 The entry page isn't named `AGENTS.md`: this repo's agents would take `docs/AGENTS.md` for their own rules.
  (agent's call)
- D-507 The example's `package.json` and lockfile stay out: they describe this repo's own setup, not an app's.
  (agent's call)
- D-508 The example's `scripts/` ships too (one 406-byte file): `index.html` needs the boot script it copies.
  (agent's call)
- D-509 The entry page says which of the example's files to learn from, and which demo-only parts to leave out.
  (user)
- D-510 In a table, a good or bad status colors only its icon: `--warning` text falls to 4.1:1 on a selected row in light
  mode. In a list on a card, its text has the color too. The example app follows this now, since it ships as a model.
  (agent's call)
- D-511 The table's toolbar is 44px tall throughout: View and the selection bar match the search field, with or without
  one, unless the bar's own buttons wrap. (user; agent's call: 44px, not 36px, because of D-051)
- D-512 On touch screens, and in windows 760px wide or narrower, the selection bar's buttons look 36px tall and keep a 44px tap area, so the bar is 44px too. This
  also changes phones turned sideways, where the table is wider than 600px. Amends D-042 for these buttons. (user; narrow windows with a mouse: agent's call)
- D-513 A ListRow's `meta` takes its own line, whole, when it doesn't fit beside the title, also after a title that wraps.
  Text that runs the other way from the page now shows the title first in every row with a `meta`, whether or not it
  fits. (user for English on a right-to-left page; the mirrored case: agent's call, approved with the plan)
- D-514 On phones and touch screens, a linked title with a `meta` after it draws its focus ring around the title's text, not
  around the whole tap area, which would cross a `meta` on the next line. (agent's call)
- D-515 The wide table's toolbar is a strip inside the table's frame, above the headings, over a
  `--border` line: search on a `--secondary` fill with no edge, then a divider, "N selected", the
  actions as plain buttons, an ✕ named "Clear selection" with a tooltip, and View as a plain button at
  the end. 36px tall with a mouse, which amends D-051 for this one search field. Replaces D-511 and
  D-512. (user)
- D-516 On touch screens and in windows 760px or narrower, the strip's search, buttons and View are 44px
  tall. (user)
- D-517 Actions that don't fit go in a ⋯ "More actions" menu, last first; the strip is always one line.
  Amends D-227, whose bar wrapped. (user)
- D-518 A table with selectable rows, with or without `selectionActions`, always has its strip, the same
  height before and after a row is ticked. Without search, the existing `noneSelected` words ("No rows
  selected") show where the count will be, also beside View. No search, no View and no selectable rows:
  no strip. (user)
- D-519 Search's edge is its fill, 1.1:1 against the card, below D-308's 3:1 for edges: its icon and
  placeholder say what it is, the focus ring is `--ring`, and high-contrast mode gets a real edge. A
  deliberate exception for this one field. (user: the look; agent's call: the reasoning and the
  high-contrast edge)
- D-520 A danger action's press shows as a `--danger` edge on the hover fill, as Button's danger variant
  does: `--pressed` would take its text to 3.7:1 in dark mode. (agent's call)
- D-521 The reload's progress bar runs under the strip, above the headings. Amends D-244. (user)
- D-522 `selectionText.clear` now defaults to "Clear selection", and `selectionText.more` is new. Apps
  that pass their own `clear` keep it. A `feat`, not a breaking change. (agent's call)
- D-523 While the actions are off, ⋯ is off too and opens nothing, as the phone's Actions button does;
  an open ⋯ menu closes when a reload starts. (agent's call)
- D-524 When the line is too full even with every action in the menu, search narrows to 160px, then the
  count ends in "…"; the buttons are never cut off. (agent's call)
- D-525 A date column takes `dates: "past" | "future"`. Without it, the column keeps its choices, words
  and first sort. (user: the setting; agent's call: the name)
- D-526 A future column's choices are Any time, Next 7 days, Next 30 days, Custom dates; a past
  column's are Any time, Last 7 days, Last 30 days, Custom dates. (user)
- D-527 A future column sorts soonest first on the first press, and the phone's Sort row says "soonest
  first" and "latest first"; past and unset start newest first. Amends D-222. (user)
- D-528 Custom dates are `{ preset: "custom", from?, to? }`: plain `YYYY-MM-DD` text with no time or time
  zone, both days included, an empty end left out. Presets still send only their name. Amends D-351.
  (user)
- D-529 "Last 7 days" and "Next 7 days" both count today as one of the days; 30 likewise. (user)
- D-530 Custom dates with both ends empty is no filter. A From after To shows "From is after To" and
  applies nothing until it's fixed. (user; agent's call: the words)
- D-531 (amended by D-593) A typed date applies after the typing pause, on Enter and when the panel closes, as numbers do.
  A missing part, or a year outside 1000 to 9999, never applies: closing drops it, and the sheet's Apply
  says "Enter a full date". A pause on a date that is already whole applies it, as with text. (agent's
  call, told to the user)
- D-532 Every new word is optional in `filterText`, and `datePresets` may hold any of the names; the
  summary functions get the plain `YYYY-MM-DD` text, so an app formats dates its own way. (agent's call)
- D-533 A saved preset the column doesn't list stays on until cleared and ticks nothing; a custom end
  that isn't a real date is ignored, and with no real end the filter is off. (agent's call)
- D-534 (amended by D-595) A custom summary shows the year whenever the date isn't in the device's current year, with
  English month names by default. (user: the rule; agent's call: the device's year)
- D-535 The date field sets its own `color-scheme` per mode, so the browser's calendar icon is visible
  in a dark section of a light page. (agent's call)
- D-536 `DataTableDatePreset` gains `last30`, `next7`, `next30` and `custom`: a `feat`, not a breaking
  change. An app that lists every preset by name adds the new ones. (agent's call, accepted by the user)
- D-537 The table never listens for the browser's calendar: its presses and focus stay outside the
  page, so they can't close the panel, and Escape with the calendar open is the browser's to handle
  (Chromium closes the calendar alone, after first putting back a day changed with the arrow keys).
  Enter in a date field is left to the browser too, since on the field's calendar button it opens the
  calendar: the table looks a moment later, and applies and closes only if no calendar is showing
  (`:open`, where the browser has it). Inside an app's form, where Enter would send the form, the table
  takes Enter itself and Space opens the calendar. (agent's call, asked for by the user)
- D-538 Picker fields (`date`, `time`, `datetime-local`, `month`) are fixed in `Input`, on iPhone and
  iPad only, by `@supports (-webkit-touch-callout: none)`; other browsers keep their own field. (user)
- D-539 The empty words come from `placeholder`, drawn in an `aria-hidden` element and never set on the
  `<input>`; defaults "Choose a date", "Choose a time", "Choose a date and time", "Choose a month".
  (user: the prop and "Choose a date"; agent's call: the other words)
- D-540 `clock` joins the icon set, for time fields; the others show `calendar`. (user)
- D-541 The table's words are `filterText.datePlaceholder`, optional, English by default. (user; agent's
  call: the name)
- D-542 The empty state follows events, props, renders and form resets. A value written straight onto
  the element isn't seen until the field is next used; the guideline says to pass it through props, and
  names form libraries. (user)
- D-543 An iPhone's filling in today's date on opening the picker is left alone. (user)
- D-544 A picker field with an `end` button shows no picker icon. (agent's call)
- D-545 On iPhone a picker field shows its focus ring on any focus, not only `:focus-visible`. (agent's
  call, from the chosen design)
- D-546 Off iPhone, the wrapper of a picker field with no icon or button is `display: contents`, and the
  words and icon are `display: none`. On iPhone the words lie over the field and never
  size it, so a width set on the field holds; they clip on one line where the field is narrower.
  The horizontal `Field`'s placement rule names the `<input>` inside that wrapper. On iPhone the wrapper
  is a box, so layout set on the `<input>` beyond its width stays inside it (AC-5c); switching one
  Input's `type` to or from a picker type draws a new `<input>`. (agent's call, limits accepted by the
  user)
- D-547 The picker's Reset is fixed in `Input`, for controlled `date`, `time`, `datetime-local` and
  `month` fields, on iPhone and iPad only; no clear button of tideline's own. (user)
- D-548 A field with `defaultValue` isn't changed: Reset may go back to that default. (user)
- D-549 The attribute is kept at `""` by a `MutationObserver` on `value`, set up in an effect that first
  asks `CSS.supports("-webkit-touch-callout", "none")`. Set to `""`, not removed: it's what React
  writes for an empty controlled field. (agent's call, accepted by the user)
- D-550 A form's reset behaves as elsewhere: the observer pauses and the attribute holds the current
  value for the length of the reset, so a controlled field keeps the app's value. (agent's call,
  accepted by the user)
- D-551 Before the first emptying, and after a form's reset, the field's own value is written back to
  it with the browser's setter, so a hydrated date stays. Never while a picker could be open: the
  observer only empties the attribute. (agent's call, accepted by the user)
- D-552 On an iPhone a controlled picker field's `value` attribute and `defaultValue` read empty; the
  guideline says not to read them. (agent's call, accepted by the user)
- D-553 A sheet's action buttons sit 20px (`--space-5`) below its content, matching the gap between
  fields in a form; 12, 16, 18, 20 and 24px were compared. (user)
- D-554 It applies to every sheet with action buttons, at every width: forms, confirmations,
  `PickerSheet`, the table's "Filter and sort" and row details, and drawers. (user)
- D-555 In row details the 20px is measured from the last line's box, as everywhere else, so the last
  field's text sits 28px above Close. (user)
- D-556 (replaced by D-604) A plain sheet, a confirmation and a `PickerSheet` still scroll as one piece; only the drawer,
  "Filter and sort" and row details pin their buttons. (user)
- D-557 No smaller gap in short or narrow windows: 20px costs 8px of content height. (agent's call)
- D-558 (amended by D-609) Row details keep a focused control 8px clear of the taller foot: 88px of scroll padding, up
  from 80px. (agent's call)
- D-559 The three rules use `--space-5` directly, with no new custom property. (agent's call)
- D-560 This is a deliberate difference from the reference design (D-082). (agent's call)
- D-561 tideline has a date picker: `Calendar` and `DateField`. Replaces "no date pickers" in
  `docs/PLAN.md`, `AGENTS.md` and `not-included.md`. (user)
- D-562 Built as three PRs: `Calendar` with the rule changes and its place in the example; `DateField`
  with the example's Due field; then the table's Custom dates. (user)
- D-563 Values are plain `YYYY-MM-DD` text, `""` for none, and `onChange` gets the value, not an event.
  (user: the text; agent's call: the callback)
- D-564 tideline's field shows where the main pointer is precise and can hover and the device isn't an
  iPhone, iPad or Android; everything else gets `Input type="date"`. A touch-screen laptop gets
  tideline's; an iPad or Android tablet with a mouse gets the device's. Known limit: an Android tablet
  that asks for desktop sites and has a mouse gets tideline's. (user: phones and tablets; agent's call,
  accepted by the user: the rule)
- D-565 A server draws the device's field; a computer swaps it at hydration. (agent's call)
- D-566 The calendar's days, arrows, Clear and Today are 28px with a mouse at any window width, and 44px
  tall on touch screens, where columns narrow to fit. An exception to D-042. (user: the days; agent's
  call: the other buttons and the narrowing)
- D-567 The calendar's look (its edge amended by D-599): 222px, a centered month between two arrows, a `--border` edge below 3:1
  with its shadow (a real edge in high-contrast mode), a dot for today, `--accent` for the chosen day, a
  shaded range, Clear and Today, no red weekends, no month or year list. (user)
- D-568 Neighboring months' days are `--muted-foreground` at full strength, not faded: at 60% they'd be
  about 2.6:1. A deliberate difference (D-082). (agent's call, told to the user)
- D-569 `locale` picks names, the shown format and the typed order, `"en-US"` unless set and never the
  device's; `text` holds the words; `formatDate` overrides the shown format. The message's example date
  follows the locale. (user)
- D-570 The field reads back whatever it shows: unchanged text is the value it stands for, and the
  locale's own form is read when edited. `parseDate` reads what tideline can't. (user: the rule; agent's
  call: `parseDate`)
- D-571 Text that isn't a date keeps the app's value and shows the message under the field. A form the
  browser validates won't submit meanwhile; a `noValidate` form checks for itself. (user: keep the
  value; agent's call: the form)
- D-572 A two-digit year is 2000 to 2099. Without a year, the nearest of last, this and next year.
  (user: nearest; agent's call: two digits)
- D-573 Today's dot is drawn after mount, or from `today`, so a server and the browser agree. (agent's
  call)
- D-574 The pattern is WAI-ARIA's "Date Picker Dialog", not modal, without its year keys. (agent's call;
  user: no year jump)
- D-575 No mockup file is added to the repo: the decisions here are the spec. (agent's call)
- D-576 The example's `Calendar` is a "Due on" card on the Overview. (agent's call)
- D-577 Typed text is reported on Enter and on leaving the field, never key by key. (agent's call)
- D-578 `DateField`'s text box turns off the browser's autofill, autocorrect and spelling marks unless
  the app sets them: the browser's list of past entries can cover the calendar. (user)
- D-579 Month and day names are the Gregorian calendar's in every locale, as the days and the value are.
  (agent's call)
- D-580 A weekday heading longer than four letters uses the locale's narrow name, to fit its column.
  (agent's call)
- D-581 A calendar whose value the app sets stays on its month when a neighboring month's day is
  picked, until the app's new value shows that month: the app may refuse the pick. (agent's call)
- D-582 `DateField`'s calendar is a `popover="manual"` inside the field's own element: only the field
  opens and closes it, so the button's `aria-expanded` is always right, and its place is set by script.
  (agent's call)
- D-583 On a device with its own picker, `DateField` draws `Input type="date"` and nothing around it, so
  every rule and fix of Input's applies as it is. (agent's call)
- D-584 An open calendar shows the month the typed text reads as, through a context only `DateField`
  sets. It isn't exported: `Calendar` has no prop for the month shown. (agent's call)
- D-585 The calendar's popover can take focus (`tabindex="-1"`): a click on its month's name then keeps
  focus inside the field, where a panel or sheet around it would take it and close the calendar.
  (agent's call)
- D-586 The field's own message is a polite live region that's always there, under the field. Text put
  right loses it at once while typing; a new mistake waits for Enter or for leaving. (agent's call)
- D-587 The example's New task sheet draws a new Due field each time it closes, which drops text that
  wasn't a date; the guideline says to do so where a field outlives its form. (agent's call)
- D-588 Only a press in the box opens the calendar: a click on the field's label moves the cursor there
  and opens nothing, as a label does for any text box. (agent's call)
- D-589 `onBlur` is called when focus leaves the whole field (text box, button and calendar are one),
  after the typed date is reported; Enter with Ctrl or Cmd takes the text too. So a check on blur and
  a save shortcut see the new date. A `readOnly` field opens no calendar. (agent's call)
- D-590 A day put in the field a server drew, before a computer's own field takes its place, is kept
  and reported once. (agent's call)
- D-591 `2026-12-11` is year, month, day in every locale, also where the locale's own order with the
  year first is another (Kyrgyz). Numbers joined by the mark a locale uses for a day and month only
  (Swedish's `/`) are a day and month, with the year last. (agent's call)
- D-592 On a computer, Custom dates' From and To are `DateField`s. Both calendars shade the range, and an
  empty To opens on From's month. (user)
- D-593 There, a typed date applies on Enter or on leaving the field, not after a pause while typing: on the
  way to 12/28, 12/2 already reads as a date. Amends D-531 on computers. (user)
- D-594 With its calendar open, Enter in From or To takes the date and closes the calendar; the next Enter
  closes the panel, or applies the sheet. (agent's call)
- D-595 `DataTable` takes `dateOptions={{ locale, today, weekStartsOn }}` for From, To and the built-in
  date summaries. Without it a typed 1/2 is January 2, whatever the app's language. Amends D-534: with
  `today` set, the year left out is that day's. (user)
- D-596 The words of `DateField` go in `filterText.dateField`, as one group. (agent's call)
- D-597 While one field's text isn't a date, the other's new date waits; it applies once the text is fixed,
  emptied or put back. (agent's call)
- D-598 A message drawn by a press elsewhere, a `DateField`'s or the table's "From is after To", takes no room until the press is over: pushed down
  between press and release, a button under the field lost the click. For every `DateField`, forms
  included. (agent's call)
- D-599 Every pop-up (`Popover`, `Menu`, `Calendar`, `DateField`'s calendar) shares one outline, quieter than a
  control's: `--border` in light mode, and `--border` with 45% `--input` in dark, where a pop-up has the
  same fill as what's behind it. Amends D-292 and D-567. (user)
- D-600 That outline has no 3:1 minimum: the pop-up's fill, shadow and content say it's there, not its edge.
  High-contrast mode draws a real edge. (user)
- D-601 Its token is `--popover-border`, derived in `semantic.css`, beside `--popover` and
  `--popover-foreground`. The chart hover panel in `charts.md` uses it too. (agent's call, approved by the user)
- D-602 In dark mode a test holds that outline at 2.2:1 or more on `--card` and `--background`, so a new palette
  can't make it too faint. (agent's call)
- D-603 `TASKS.md` keeps only two open items, the sheet's clipped focus ring and its buttons that scroll out of
  view, both fixed in the same PR (D-604, D-605). Every other unfinished entry is removed, not moved: they were rare edge cases, checks already done,
  or work for things that don't exist yet. (user)
- D-604 Every sheet's buttons stay in view; only the content scrolls. Replaces D-556. (user)
- D-605 Every sheet scrolls the same way: the dialog scrolls, and the title row and buttons stick to its edges.
  Amends D-276. (user)
- D-606 The title stays in view in every sheet, row details included. Replaces D-448. (user)
- D-607 The description scrolls with the content, in drawers too, so a long confirmation can be read. (user)
- D-608 With less than 6rem left for content, the title scrolls away first, then the buttons. A drawer's × goes
  with its title. (agent's call)
- D-609 A focused control stops 20px from the title and the buttons: at least 8px in WebKit. Amends D-558.
  (agent's call)
- D-610 A problem the late run finds goes in `COMPONENT_PROBLEMS`, and in `TASKS.md` only if a person could run into
  it in normal use. Amends D-466. (user)
- D-611 Once a sheet is scrolled, 12px of its fill stays between a title that sticks and the content under it. It
  grows with the scroll, so nothing is covered at the top and nothing jumps. It counts in the room of D-608 and
  D-609. (user)
- D-612 A test that races one of the data table's timers stops the page's clock for those steps and moves it on
  itself, so the machine's speed doesn't matter. (agent's call)
- D-613 The PR that steadies those tests leaves alone what a typed field shows when the app confirms an older text or
  range after a newer one was reported; the tests check what they did before. (user)
- D-614 With a menu, popover or calendar open in a sheet, a click on the backdrop closes only that, as Escape
  and the table's Actions menu do (D-407). (user)
- D-615 An optional part given nothing to show (`false`, `null` or empty text) draws no empty box, in every
  component, so `canSave && <Button>` is safe. (agent's call)
- D-616 A window that changes size with `DateField`'s calendar open picks the calendar's side again, so it's never
  cut off. Changing months still never moves it to the other side. (agent's call)
- D-617 In the example, a new task's sheet closed while it saves keeps its answers. If the save then fails, an alert on
  the page says so and opens the sheet again. (agent's call)
- D-618 Every optional prop on an exported component or exported object type includes `| undefined`, so apps with
  `exactOptionalPropertyTypes: true` can pass `T | undefined` without TS2375. Passing `undefined` behaves like
  leaving the prop out: defaults merged from objects use `mergeDefaults`, never a spread that lets `undefined`
  overwrite a default. `test/optional-props.test.ts` checks every type exported from `src/index.ts`, and
  Storybook's `spellOutOptions` strips `undefined` so props tables and Controls stay clean. (user)
- D-619 `DataTableColumn` takes an opt-in `wrap` flag (column-level only, default `false`). Wrapped cells use
  `white-space: normal` and `overflow-wrap: anywhere`, keeping `overflow: hidden` and `text-overflow: ellipsis` so
  unwrappable children like a long `Badge` still truncate with a tooltip. While any shown column wraps, the wide
  table's rows align to the top with padding that keeps single-line rows their normal height; the checkbox label
  stays full height with its box at the top so clicks low in a tall row still tick it. Auto-fit measures wrapped
  cells in a hidden offscreen copy so WebKit doesn't jump the scroll position. On phones, `primary` and `secondary`
  wrap when any column they show sets `wrap`, items align to the top, and `trailing` stays on one line. Amends
  D-225 and D-375. (user)
- D-620 `DataTable` takes `sortable?: boolean | undefined` (default `true`). `sortable={false}` turns off sorting
  in both layouts: wide column headings are plain text without sort buttons or `aria-sort`, and on phones the
  Sort button and Sort sheet option are omitted (with no search, filters or selection, the stacked toolbar is
  omitted completely; with filters, the button and sheet are named "Filter" via `filterOnly` and `filterOnlyOn`
  in `filterText`). While `sortable={false}`, `sort` and `defaultSort` are ignored, so `groupBy` expects rows in
  the group's order. Amends D-222 and D-393. (user)
