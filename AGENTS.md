# tideline: notes for coding agents

tideline is a public, MIT-licensed personal design system (`@tolerl1/tideline`): tokens, palettes,
React components and usage guidelines that apps install and build on.

## Before you write code

1. Read `README.md`, `TASKS.md`, `DECISIONS.md` and `docs/PLAN.md`.
2. This repo is public. Everything in it is generic and standalone: no other app's names, data,
   API code or secrets, and no mention of where a design came from. Sample content is made up.
3. `.devcontainer/` is local-only: never modify, format or commit it.

## Stack and commands

- TypeScript 7 on Node 26 (`.nvmrc`), managed with pnpm 12 (`packageManager` in `package.json`).
  `pnpm-lock.yaml` is committed.
- Before you push, run: `pnpm check` (format check, lint, type check, build, Storybook build,
  Chromium tests, the late run, Storybook check).
- Browser tests use one engine per run, Chromium by default, with at most 4 workers. On demand:
  `pnpm test:webkit`, `pnpm test:iphone` and `pnpm test:catalog:webkit`, one at a time. Never
  start several at once: it can freeze a development container (D-124).
- `pnpm test:late` runs the browser tests and the example check with the browser's late events (scroll,
  resize, `toggle`, observers and so on) 150ms later still, so a test that reads too early fails every time
  (D-463). `TIDELINE_BROWSER` picks its engine too. CI doesn't run it (D-464).
- Example app (`examples/basic`, its own pnpm project, D-414): `pnpm build-example` packs the
  package, installs it there from its own lockfile, lints, type-checks and builds it.
  `pnpm example:install` refreshes that lockfile when tideline's dependencies change. It must use
  every exported component (a test checks this): give each new one a natural place there.
- Storybook: `pnpm storybook` (dev) and `pnpm build-storybook`. Stories live in `stories/`, use
  CSF factories (`preview.meta(...)`, `meta.story(...)`) and made-up sample content only.
  Guideline pages render the Markdown in `docs/guidelines/` raw, so it stays the one source.
- Each exported component has its own Storybook page, named as its export, in a folder: Actions, Forms,
  Data display, Feedback, Overlays or Navigation (D-180). A part used only inside another component
  stays on that one's page. `Loading` is on Skeleton's page and `ChoiceChipGroup` is on ChoiceChip's,
  since people use them together (D-204, D-212); `InputButton` is on Input's.
  Advice that several components share goes in one guideline under Guidelines, linked from theirs.
  Which control to use is only in `docs/guidelines/choosing.md` (D-213): add each new control there.
  Which message or overlay to use is only in `docs/guidelines/feedback.md` (D-491): link to it.
- The package ships `docs/guidelines/`, `docs/agent-guide.md` (the entry page for agents in apps) and the example's
  code at the same paths (D-503 to D-505). Guidelines link to the example by relative path
  (`../../examples/basic/…`), which Storybook turns into its GitHub address, and never mention stories or `D-` numbers.
- Add each new guideline and exported component to `docs/agent-guide.md`. It also says which parts of the example are
  only for the demo: when you add one, list it there (D-509).
- `layouts.md` repeats the example's CSS values, and a test keeps them the same.
- Guidelines link to each other by file name (`[Tabs](tabs.md)`). Add each new one to
  `stories/support/guideline-links.ts`, so the link works in Storybook too.
- The sidebar's order is `storySorts` in `.storybook/main.ts`. Storybook ignores the older
  `parameters.options.storySort`, without a warning.
- Format with `pnpm format`. Lint is oxlint with type-aware rules (oxlint-tsgolint).
- Commit scopes: `tokens`, `theme`, `components`, `storybook`, `ci`, `build`, `docs`.

## Dependencies

- Add only packages on the approved list. For anything else, ask first: what it does, why it's
  needed, and the alternative without it. When the user approves one, add it here in the same PR.
- 7-day cooldown, enforced by `minimumReleaseAge: 10080` in `pnpm-workspace.yaml`. Pin each tool
  to the newest version that has been public for at least 7 days; check before pinning.
- GitHub Actions are pinned to full commit SHAs with the tag in a comment.

### Approved packages

- Runtime peer: `react`, `react-dom` at `^19` (dev copies pinned exactly)
- Dev: `typescript`, `@types/node`, `vitest`, `oxlint`, `oxlint-tsgolint`, `oxfmt`
- Dev: `@vitest/browser-playwright`, `playwright` (browser tests)
- Dev, from F2b: Storybook (`storybook`, `@storybook/react-vite`, `@storybook/addon-docs`)
- Dev: `@types/react`, `@types/react-dom`
- Dev, from F3: `vitest-browser-react`
- Dev: `react-docgen` (Storybook props tables)
- Runtime: `@fontsource-variable/geist` (imported by `fonts.css`)
- Dev, `examples/basic` only: `vite` (D-413), with the root's React, TypeScript and type versions
- GitHub Actions only: git-cliff (versions and changelogs), pinned by version and checksum in
  `.github/actions/git-cliff`

## Code

- Components use semantic tokens only (`--accent`, `--positive`, `--warning`, `--danger`,
  `--info` and the surface/text roles), never raw color values. Token names stay domain-neutral;
  apps define their own aliases.
- A new palette is token values only: one file under `src/tokens/palettes/`, no component changes.
- Any change to `--chart-1` to `--chart-5` or a status color keeps the distances in `tokens.browser.test.ts`
  (D-498). Only `stories/support/chart-sample.tsx` may draw its own `<svg>` in stories (D-501).
- A pop-up on the `--popover` fill (a menu, a popover, a calendar) is outlined in `--popover-border`, never in
  `--input` or `--border` (D-599); tooltips and toasts are ink and have no line. Add each new pop-up to `popup-edge.browser.test.tsx`.
- Palettes are selected with `data-palette` and `data-theme` on the root element.
- Mode-specific component values are `--tl-*` custom properties set in
  `:where(:root, [data-theme="light"])` and then `:where([data-theme="dark"])` blocks, so a
  section with its own `data-theme` gets its own values. Never write `[data-theme] .x`
  selectors in component CSS (a test enforces this).
- Breakpoints can't be CSS variables in `@media`: use literal values (601px, 761px, 1001px) in
  component CSS. The breakpoint tokens are for JS and docs only.
- `src/theme/theme-boot.js` is a plain classic script that repeats a few constants from
  `src/theme/theme.ts` (default key, palettes, default palette); a test keeps them in step.
- Component class names start with `tl-`. Each component has a `.tsx` and a `.css` in
  `src/components/<name>/`.
- Every optional prop on an exported component or exported object type includes `| undefined`
  (checked by `test/optional-props.test.ts`, D-618); merge object defaults with `mergeDefaults`.
- The package must stay registry-agnostic: standard `exports` and `files`, no registry config.
  Apps install it from npm, not from `github:tolerl1/tideline`.
- `dist/` is generated: never edit or commit it.
- `docs/mockups/` holds reference mockups: never build, ship or copy their code, and leave them as
  given (D-256). The decisions in `DECISIONS.md` are the spec.

## Tests

- Node tests live in `test/*.test.ts`. Browser tests run in Vitest browser mode (headless
  Chromium) next to the code as `*.browser.test.ts` / `*.browser.test.tsx`.
- Contrast pairs live in `test/token-names.ts`; `docs/guidelines/color.md` must list the same
  pairs (a test checks this).
- Tests never touch a network service or real data.
- After an input (a key, tap, click, scroll or resize), wait for the result with `expect.poll` or
  `expect.element`: never measure once. Only what React draws for that click or key is there at once. Before
  the next key in a menu or panel that's opening, wait for focus inside it (`focusInside`, `test/find.ts`).
  `pnpm test:late` finds the ones that don't wait. `vi.waitFor` gives up after one second, too soon for an
  animated scroll in WebKit on a busy machine: `expect.poll` allows five.
- A test that waits, and still fails in the late run, has found a component problem: don't change it to pass.
  Add it to `COMPONENT_PROBLEMS` in `test/late-setup.ts`, and to `TASKS.md` only if a person could run into it in
  normal use (D-466, D-467, D-610).

## Security and data

- Never commit secrets, `.env` files, or content copied from other apps.

## CI and Actions minutes

- CI runs on pull requests only, with concurrency and cancel-in-progress, and two jobs that
  `main` can require: `ci` (format check, lint, type check, every test in every engine) and `build`
  (package build, example build, Storybook build, Storybook and example checks). They share no files; both use
  `.github/actions/setup`, which caches pnpm and the Playwright browsers. Renaming a job breaks the
  required check, and no other workflow may have a check named `build` (a test checks this).
- The PR title decides what goes in the next release: squash merges keep only the title. `fix` and
  `perf` ask for a patch, `feat` a minor version, and `!` a major one (D-157, D-158).
- The Release workflow (`.github/workflows/release.yml`) runs only when the owner starts it on `main`
  (Run workflow, with a Dry run checkbox), never on a push (D-322 to D-325). It releases every merge
  since the last tag. npm trusts that filename: don't rename it. Only its publish job can write, and
  it installs nothing.
- The Pages deploy (`.github/workflows/pages.yml`) runs only on pushes to `main` that touch Storybook or
  example files, and puts the example at `/tideline/example/`; keep its
  `paths` list in step when Storybook reads new folders (a test checks the list).
- No macOS runners.

## Project rules

- Examples, stories, docs and component APIs are domain-neutral: everyday examples (storage
  used, tasks done, messages), never one kind of app's content (D-061).
- The reference design is a baseline, not a spec. Keep its overall look, but improve on it where
  it falls short, such as accessibility, consistency or clarity, and list each deliberate
  difference in the PR (D-082).
- Only add an entry to `TASKS.md` for a problem a person could run into in normal use, with the steps to see
  it. Leave out guesses and preparation for future versions (D-603).

## Watch for

- Contrast on every surface a part can sit on (`--card` and `--background`), at rest, hover,
  pressed and selected, in both palettes and both modes; inverted (ink) areas need their own
  focus ring color.
- Hover rules exclude `:disabled` (D-066); nothing works only on hover.
- `:hover` goes only inside `@media (hover: hover)`, also in high-contrast blocks, and never shares a
  rule with a chosen or open state (D-140). Every control with a hover look has a visible `:active`
  look (`--pressed`), and only those turn off the phone's tap flash with
  `-webkit-tap-highlight-color: transparent` (D-145). `test/hover.test.ts` checks the first and the
  `:active` rule; add new controls to `touch.browser.test.tsx` for the rest.
- A radio matches `:indeterminate` while its group has no choice: scope that state to `.tl-checkbox`.
- An emulated finger never sets `:active` in Chromium: force the state to test a pressed look.
- Tap targets at least 44px at 760px and narrower and on `pointer: coarse` (D-042).
- High-contrast mode (`forced-colors: active`) removes fills and shadows: a state or shape shown
  only by a fill needs a rule there, in system colors (D-089).
- Transitions and animations stop under `prefers-reduced-motion: reduce`. A reduced-motion rule must
  match every animated selector, `:dir(rtl)` variants included, or the more specific one wins.
- Modal sheets sit in the top layer: anything fixed (such as a toast) stays behind them.
- A space at the end of visually hidden text is dropped for screen readers unless it has
  `white-space: pre`; check the accessibility tree, not `textContent`.
- In WebKit, tests hover, press and focus for real (`test/states.ts`): a mouse release with no press
  closes an open menu, and a disabled button can't be hovered. What an engine can't emulate is
  named in `test/emulate.ts`; say why wherever a test is left out.
- Components move focus with `moveFocus` (`src/components/focus.ts`), never `.focus()`: Safari would show a
  ring after a tap. Move it before a menu hides, and let go of it before a dialog opens, since Safari adds a
  ring whenever the browser gives focus back by itself (D-451, D-452).
- Playwright's WebKit focuses a tapped button; Safari doesn't. Test focus after a tap both ways
  (`focus-ring.browser.test.tsx`).
- Nothing may touch `document` or `window` on import, not even `typeof document`: a server imports tideline
  (D-454). Do it in an effect or a handler.
- A dialog's `close` event comes a moment after it closes, when it may be open again: check
  `currentTarget.open` before acting on it.
- A paused ⋯ button has no `popovertarget`: find a menu's button by its `aria-controls`.
- In WebKit, focusing a control from script after a mouse click gives it no `:focus-visible`, so a
  forced focus ring fails: use the keyboard before a test reads focus rings.
- WebKit scrolls to a control a moment after the key that focuses it, and skips the scroll if the next key
  comes first: wait for the scroll before the next Tab in a test that relies on it.
- WebKit can count the mouse as still down after many presses in one test: draw each thing a test
  compares on its own, then unmount it.
- In WebKit, a test that presses a link and moves off it starts a drag, and the mouse stays down for the next file,
  whose hovers then fail: give the link `draggable={false}`.
- In WebKit a real press lands on whatever is on top: a test page with a fixed toast needs room to
  scroll each control clear of it, or a control pushed to the screen's foot is covered.
- Vite adds its bundled stylesheet at the end of `<head>`, after `theme-boot.js`, which must come after
  it to read `--card`: the example's `vite.config.ts` moves the script back.
- The root lint skips `examples/`: its type-aware rules need the example's own install, so
  `build-example` lints it with `examples/basic/.oxlintrc.json`. Keep the two configs' rules in step.
  The root lint needs `--disable-nested-config`, or oxlint applies the example's config to its files
  anyway; a local run passes regardless when the example is installed, so the `ci` job is the proof.
- Every browser test starts with the mouse in the page's corner (`test/browser-setup.ts`): a test that
  needs it elsewhere moves it there itself.
- Touch, media features and safe areas belong to the browser page, which test files share one after
  another, so `test/browser-setup.ts` sets them back before every test. Set them in a test or a
  `beforeEach`, never once for a whole file (D-430).
- High-contrast mode needs its own `afterEach(() => setForcedColors(false))`: the reset before each test comes too late
  for the next file, whose colors all read black.
- Browsers send `pointerover` and `pointermove` for a still mouse when a scroll changes what's under it:
  compare places before taking one for a move.
- A test that races a timer (the typing pause, a tooltip's half second) stops the page's clock with `withStillClock`
  (`DataTable.browser.test.tsx`) and moves it on itself. Vitest's `expect.poll`, clicks, `type` and `fill` move a
  fake clock on; `userEvent.keyboard` and `page.viewport` don't (D-612).
- A mock call is recorded before React draws what follows from it: wait for the text on the page, don't
  read it once after waiting for the call.
- Waiting for text the page may already show, such as a second toast with the first one's words, waits for
  nothing: give the second its own words, such as another count.
- A test finds a part it checks with `findIn` (`test/find.ts`), which throws when it's missing. Falling
  back to `document.body` or the part's parent reads something else, and can pass.
- A component's own `:active` fill can beat Button's high-contrast press, which leaves `HighlightText` on
  the wrong fill: test the forced press of each tone.
- What floats at the foot of the screen registers in `src/components/floating.ts` (`BottomNav`, the capsule),
  and `Toast` and the capsule keep clear by it: add anything new that floats there (D-455, D-456).
- A `ResizeObserver` watches the content box unless told otherwise: ask for `border-box` where the padding can
  change, as with safe areas.
- After a finger lifts, its click comes a moment later: anything that moves then takes the click away from what
  was touched. A finger that scrolls ends its pointer events early: listen for `touchend` instead.
- A sticky foot in a padded scroller is held inside the padding: to sit at the edge, its inset is the
  padding's negative.
- In high-contrast mode, an element without a fill reads as `rgba(255, 255, 255, 0)`, not
  `rgba(0, 0, 0, 0)`: paint it over what's behind it instead of comparing the text.
- Chromium's pretend safe areas apply even without `viewport-fit=cover`, but an iPhone's are 0 without it: a test
  of a page's safe areas must also read its viewport tag.
- A story in its own frame (`inline: false`) sends its default palette and mode back to the docs
  page, so previews are inline.
- Storybook reloads a page whose toolbar changes while a story is still rendering, which loses the
  change. On a docs page, each change also rebuilds the whole page after its stories redraw.
  Storybook checks wait for `storiesFinished`, and also for the docs page's rebuild (`docsRendered`),
  before the next change.
- A negative margin that hides a tap area's extra height needs matching room around it, or the area
  covers its neighbors.
- An `inline-block` or flex item takes the page's text direction, not its words': English in a right-to-left page
  changes order when inline parts become boxes. Test each direction with words that read that way.
- An inline link's tap area made of padding lies under whatever comes after it: a box on the next line takes the taps
  unless the link is positioned (`ListRow`).
- To know whether a part had focus as React takes it away, read `document.activeElement` in a layout
  effect's cleanup: it runs just before the removal. Afterwards focus is already on the page.
- A menu or sheet gives focus back before it says it's closed (`aria-expanded`), so anything that
  waits for a closed menu must look again when that changes.
- `aria-required` and `aria-invalid` aren't valid on a plain group (`<fieldset>`), only on a
  `radiogroup`: say it in the group's name or description instead.
- Visually hidden text gets spaces around it in a name, unless it's inline: hide it inline to put a
  comma right after a word (`.tl-field-set__required`).
- A `container-type: inline-size` element has no width of its own, so it collapses in a flex row unless
  it and its parents ask for one.
- Guidelines link to each other by file name only: Storybook can't follow a link with a `#heading`.
- Browsers may try only five `position-try-fallbacks`, and skip the rest without a warning (D-117).
- React's `autoFocus` does nothing in a Sheet: it focuses the field when React first draws it, before the
  dialog opens, and never sets the browser's `autofocus` attribute. Set that through a `ref` (D-444).
- React passes a popover's `toggle` event on to the `onToggle` of a popover around it: check
  `event.target === event.currentTarget`.
- Escape on a popover inside another leaves focus on its hidden item, not on the page: on close, give
  focus back if it's on the page or still inside the closed popover.
- Playwright waits for a control with `aria-disabled="true"` to be enabled: click it with
  `{ force: true }` to test that it does nothing. A paused control must still let Tab through.
- A named control inside a `<th>` joins the column's name (Chromium even adds a separator's value):
  name the heading with `aria-labelledby` on its label.
- A row's outline and fill paint under `position: sticky` cells: a pinned cell draws its own part
  of them.
- `--warning` text is too faint on a selected table row in light mode: in a table, color a status's icon, not its text.
- A press on a selected row must change its tint, not swap it for the plain pressed fill, or the
  press doesn't show.
- Inline code in a guideline doesn't wrap: one longer than about 40 characters widens its Storybook
  page past a phone's width. Put a long example in a code block.
- DataTable stacks its rows in a box 600px wide or narrower, whatever the window's width: a test of
  the wide layout at a phone's width puts the table in a box wider than 600px (D-379).
- A `Menu` closes on a press outside it, but that press still reaches what's under it: where it
  mustn't (a row that would tick), swallow the click, and only a pointer's (`detail > 0`).
- `start` and `end` in `place-self` follow the page's text direction, not the element's: a popover in a
  right-to-left part of a page needs `self-start` and `self-end`.
- A closing popover gives focus back before it has finished closing, and Chromium refuses to open
  another popover until then: anything that opens one on focus (Tooltip) waits for the next task.
- WebKit doesn't match a `:has()` rule again when a child arrives later (such as a second button in
  an Input's end): mark the count with an attribute instead.
- An Input's end button (`InputButton`) paints its hover and press on its `::before` pill, not its own
  fill: a test of its look reads the pseudo-element.
- A wide table's strip carries the frame's top edge (`data-strip`): the scrolling box then has no top border, so a
  stuck heading's top is the box's top, and anything placed from the frame's top counts the strip's height (D-515).
- The strip's selection part measures an unseen copy of its buttons to know what fits: a new control in the bar
  goes in the copy too, or the ⋯ menu takes actions too late (D-517).
- A date or time field needs a check on a real iPhone: Safari there draws its own field (its own width,
  about 30px tall, blank while empty), and every engine here, the emulated iPhone too, draws the desktop
  one. The fix lives in `@supports (-webkit-touch-callout: none)` in `field.css`, which no engine here
  matches: tests apply those rules by hand (`test/iphone-rules.ts`), which proves their layout only (D-538).
- The Reset button of an iPhone's picker puts back the field's `value` attribute, which React keeps equal to
  a controlled field's value: `Input` keeps it empty there, with a `MutationObserver`, since React also
  writes it after a refused value with no draw. Emptying it empties a field whose value no script has set
  (one a server drew, or any after its form's reset): set the field to its own value first. Tests say they're
  an iPhone with `pretendIphone` and press Reset with `imitateReset` (`test/iphone-rules.ts`) (D-547 to D-551).
- A listener put straight on a controlled `<input>` runs before React's own: a state change there draws
  the field with the app's old value, over what was just typed. Set state in React's `onChange`, or later.
- A `display: contents` wrapper has no box, but still matches a parent's `> *` rule in place of its
  child: name the child in that rule too (the settings row's control, D-546).
- A browser's date field (`<input type="date">`) has an empty value while a part is missing, and sends no
  event while an empty one is being filled in: read `validity.badInput` when the value is needed. Setting
  its value to `""` leaves the typed parts in WebKit: remount the field to empty it (D-531).
- Typing a year into a date field passes through whole dates (0002, 0020, 0202), and WebKit takes a fifth
  digit: only a year from 1000 to 9999 is a whole date.
- In Chromium each part of a date field is its own Tab stop, and typing moves to the next part after two
  digits; WebKit waits for an arrow key. Its calendar button is the last stop, and Enter or Space on it opens the
  calendar unless a `keydown` handler calls `preventDefault`. Only Chromium lets a test open the calendar (a click
  at the field's end edge) and says so (`:open`); its first Escape puts back a day changed with the arrows.
- `expect.poll(() => a).toBeGreaterThan(b)` reads `b` once, before the wait: poll the difference when both change.
- A focus ring with an offset lies on the neighbors, not on its own element: where they have a fill of their
  own (a calendar's shaded range), check the ring against that fill, or give the ring a gap in the surface's color.
- In a browser test, `render` and `unmount` are both async: a second `render` after an `unmount` that wasn't
  awaited draws nothing, and every later test in the file fails.
- The example's "fail the next request" fails whichever request starts first: a page's extra request must
  start after the one its check expects to fail: put its effect after that one's. And a part that loads after
  the page shows keeps what it had, with no placeholder: a check counts placeholders drawn after the first load.
- A message drawn as focus leaves a field pushes down what the mouse is pressing, and the click is lost: hold
  it until the press is over with `usePressHold` (`src/components/press-hold.ts`, D-598).
- `Calendar` reads the device's day with `useSyncExternalStore`, whose server snapshot is `""` (D-573): anything
  new that depends on today must draw without it.
- A click on a part that takes no focus moves focus to the nearest focusable parent, which inside a `Popover` or
  `Sheet` is the panel itself: a popup that closes when focus leaves it needs `tabindex="-1"` (D-585).
- A test's `<form>` that submits without `preventDefault` reloads the test page, and every later test fails.
- A contrast test "on the page" needs a box with `background: var(--background)`: the test page's own body is
  white in every mode.
- `DateField` draws the device's field until it knows the device (D-565), and its tests of the text box skip the
  emulated iPhone run: a check that must hold on both reads `data-date-field`.

- A sheet scrolls as a whole, under its title and buttons, which stick to its edges (D-605): read `scrollTop` from the
  dialog, not `.tl-sheet__body`, and what shows with `contentArea` (`test/sheet-gap.ts`).
- `scroll-padding` for a sticky part also makes focus on that part scroll its box: set it only while focus is in the
  content (`sheet.css`), or a long confirmation opens partway down.
- WebKit skips a scroll to the cursor when the next key comes too soon (under about 50ms, longer on a busy machine), and
  catches up at a later key: a test that reads the scroll while typing types on until it's right.
- Check whether an optional part has something to show with `hasContent` (`src/components/has-content.ts`), never
  `!== undefined`: `canSave && <Button>` gives `false`. Add a new part to `optional-parts.browser.test.tsx` (D-615).

## Owner-only steps

- Repo Settings → Pages → Source: "GitHub Actions" (before F2 merges).
- npm: the `@tolerl1` account, publishing v0.1.0 by hand, and the package's Trusted publishing
  settings (user `tolerl1`, repository `tideline`, workflow `release.yml`, `npm publish` allowed).

## Not doing

- App-specific tokens, charts, icons beyond the small common set (D-126), visual regression testing.
  (Date pickers are in: `Calendar` and `DateField`, D-561.)
