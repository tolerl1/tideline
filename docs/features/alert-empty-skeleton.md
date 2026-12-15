# Alert, empty state and skeleton

Status: in review

## Goal

Pages need a consistent way to say "something needs your attention", "there's nothing here yet"
and "this is loading". This adds `Alert`, `EmptyState`, `Skeleton` and `Loading`, so apps stop
writing these by hand.

## Acceptance criteria

- AC-1 (Alert): Given a `tone` (`info` unless set, `positive`, `warning` or `danger`), a message and
  an optional `title`, then it shows them beside a mark whose shape differs per tone. Screen readers
  hear the tone as a word first: "Note", "Success", "Warning" or "Error". `toneLabel` replaces that
  word, for example in another language.
  Test: `Alert.browser.test.tsx` › wording › says the tone first…; › is info unless set…
- AC-2 (announcing): Given a `danger` alert that appears after the page loads, then screen readers
  announce it at once (`role="alert"`). Other tones don't interrupt unless the app passes a `role`.
  Test: `Alert.browser.test.tsx` › wording › announces only danger…
- AC-3 (Alert actions): Given `actions`, such as a Retry button, then they sit at the end of the
  row, or below the message when it's too narrow. At 320px nothing overflows, even with two buttons
  or a very long word.
  Test: `Alert.browser.test.tsx` › layout › puts actions at the end…; › moves them below at 320px…
- AC-4 (Alert look): A soft tint of the tone, with a 1px border and mark in the full tone color, 14px
  corners, and 14px ink text with a medium-weight title. The tint is 14% over `--card` in light mode
  and 10% over `--background` in dark.
  Test: `Alert.browser.test.tsx` › layout › has 14px corners…; tints each tone by its mode's strength…
- AC-5 (EmptyState): Given a `title`, then it shows, with an optional description in
  `--muted-foreground` and optional `actions` below. The title is plain text unless `headingLevel`
  (2 to 6) makes it a heading. Long text wraps at 320px.
  Test: `EmptyState.browser.test.tsx` › all
- AC-6 (Skeleton): Given `shape` `text` (the default), `block` or `circle`, then it draws a
  `--border` placeholder that screen readers skip. `lines` sets the number of text lines: the last
  is shorter, but a single line is full width, and anything below 1 counts as 1. A text line is as
  tall as the surrounding text's line, so the page doesn't jump when the text arrives. `width` and
  `height` take any CSS length.
  Test: `skeleton.browser.test.tsx` › Skeleton (all but the pulse)
- AC-7 (Loading): Given `loading`, then it shows `placeholder` in place of its children and sets
  `aria-busy`. A hidden status line says the required `label`, such as "Loading messages". It's
  filled in just after the component appears, so a page that starts out loading is announced too.
  When loading ends, the children show, and `aria-busy` and the status text go away. Nothing inside
  the placeholder can be focused.
  Test: `skeleton.browser.test.tsx` › Loading (all three)
- AC-8 (motion): Skeletons pulse gently. Under reduced motion they stay still.
  Test: `skeleton.browser.test.tsx` › Skeleton › pulses, but stays still under reduced motion
- AC-9 (contrast): In every palette and mode, on `--card` and `--background`, text reaches 4.5:1.
  Every tone's border and mark reach 3:1 on its own tint and on the surface. Outline, primary and
  ghost Buttons inside an alert keep their label at 4.5:1 and their border and focus ring at 3:1. A
  section with its own `data-theme` uses its own colors.
  Test: `Alert.browser.test.tsx` › keeps text at 4.5:1…; › follows the mode of its own section…; `EmptyState.browser.test.tsx` › keeps its text at 4.5:1…
- AC-10 (high contrast): With `forced-colors: active`, the alert keeps its border and mark, and
  skeletons have a visible outline.
  Test: `forced-colors.browser.test.tsx` › alerts keep their border and mark…
- AC-11 (package and catalog): All four are exported with their types, and their CSS is in
  `components.css`. Alert, empty state and skeleton each get a catalog page with stories, props
  tables and a guideline. The guidelines say when to use an alert, a Toast or a field error.
  Test: `test/package.test.ts`; `test/catalog.test.ts`; `test/docgen.test.ts`; `test/guidelines.test.ts`

## Approach

Plain elements and CSS, with no new packages or tokens. The marks are small shapes drawn in CSS,
like the Select arrow, so this isn't an icon set. The tint is set per mode in the alert's own CSS,
and the shared `--*-soft` tokens don't change: at their 14% over `--card`, the focus ring and
outline-button borders fall below 3:1 in dark mode. Mixing over the darker page color leaves room
for a tint people can see. `Loading` keeps its status line on the page all the time, because screen
readers only reliably announce changes to one that's already there.

## Out of scope

- A dismiss button (put a Button in `actions`), sticky page-wide banners and stacks of alerts.
- An icon or picture slot in EmptyState.
- Ready-made skeletons for cards or lists, and a delay before a skeleton shows.

## Differences from the reference design

- Alerts have four tones, a tint, a mark and a spoken tone word. The reference has one red-edged
  banner with a card fill, and plain error lines.
- The border is the full tone color, not 40%, so it reaches 3:1.
- EmptyState can have a description and actions. The reference shows one muted line.
- Skeletons replace the "Loading…" lines, which become the spoken label.

## Decisions

- D-098 to D-102: see `DECISIONS.md`.

## Tasks

- [x] T0: Doc, decisions and plan tick; mark the selection controls doc done — `docs/`,
      `DECISIONS.md`
- [x] T1: Alert — `src/components/alert/`, `src/components.css`, `src/index.ts`
- [x] T2: EmptyState — `src/components/empty-state/`, `src/components.css`, `src/index.ts`
- [x] T3: Skeleton and Loading — `src/components/skeleton/`, `src/components.css`, `src/index.ts`
- [x] T4: High-contrast tests — `src/components/forced-colors.browser.test.tsx`
- [x] T5: Stories, docs pages, guidelines, README — `stories/components/`, `docs/guidelines/`,
      `README.md`, `test/`
