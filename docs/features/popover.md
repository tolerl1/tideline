# Popover: a small panel under a button

Status: in review

## Goal

The wide data table (F14) opens each column's filter in a small panel under its filter button. The
panel holds a short form: a text box, date presets, min and max fields, or a searchable checklist
(D-223, D-262). `Menu` holds only items, so this PR adds `Popover` for any app. It's a button that
opens a non-modal panel of any content. The panel takes focus, closes on Escape or a click outside,
gives focus back, and stays on screen near the window's edges and in right-to-left text.

## Acceptance criteria

- AC-1: When the button is pressed, the panel opens attached to it. The button has
  `aria-haspopup="dialog"`, `aria-controls` naming the panel, and `aria-expanded` set to true. The
  panel is a `role="dialog"` named by `label`, with no `aria-modal`. Focus moves to the first control
  inside (for radio buttons, the chosen one). If the panel has no control, the panel itself takes
  focus. Test: `Popover.browser.test.tsx` › opening › is an outline button that opens a named, non-modal dialog and focuses its first control; focuses the chosen radio option, skipping disabled, hidden and untabbable controls; focuses the first radio option when none is chosen; focuses the panel itself when it holds no control
- AC-2: With the panel open, Escape closes it from any control inside and puts focus back on the
  button. A second press of the button also closes it. `aria-expanded` goes back to false each time.
  A `Menu` opened inside the panel closes on the first Escape and the Popover on the second. Test:
  `Popover.browser.test.tsx` › closing › with Escape from its first control / a later control gives focus back to the button; with a second press of the button; with Escape closes a menu inside it first, then the panel (Chromium and `pnpm test:webkit`)
- AC-3: With the panel open, a click outside it closes it and sets `aria-expanded` to false. Focus goes
  to what was clicked if that can take focus, such as another field or button, and otherwise back to
  the Popover's button. Clicks inside the panel leave it open, on plain text as well as on controls,
  Menus and Tooltips inside it. Switching to another window or browser tab and back leaves it open
  too. Test: `Popover.browser.test.tsx` › closing › with a click on another control focuses that control; with a click on the page gives focus back to the button; not with a click inside: on its text, its controls, a menu or a tooltip; not when the window loses focus
- AC-4: With the panel open, Tab moves through its controls in order. Tab past the last one closes the
  panel and moves focus to the next control after the button. Shift+Tab from the first control goes
  back to the button and leaves the panel open. Focus moving into a Menu opened inside the panel
  doesn't count as leaving it, and Tab from that Menu closes only the Menu (as Menu already does).
  Test: `Popover.browser.test.tsx` › Tab › moves through the controls, then out of the panel, which closes; with Shift goes back to the button and leaves the panel open; from a menu inside closes only the menu
- AC-5: When `children` is a function, it gets `close`. Calling it (for example from a "Last 7 days"
  button) closes the panel, puts focus back on the button, and sets `aria-expanded` to false. Test:
  `Popover.browser.test.tsx` › closing › with close(), which gives focus back to the button
- AC-6: The panel stays fully on screen, 8px or more inside the window, in left-to-right and
  right-to-left text, at 1280px and 390px wide. It opens below the button at its start edge. Near the
  window's end edge it lines up with the button's end edge. Near the bottom it opens above. In a
  window narrower than the panel, it spans the window. Content taller than just under half the
  window scrolls inside the panel. These run in Chromium in `pnpm check` and in WebKit with
  `pnpm test:webkit`, both of which support anchor positioning. The foot-of-screen fallback for older
  browsers isn't run, since no test engine lacks anchor positioning; it's Menu's same CSS. Test: `Popover.browser.test.tsx` › where it opens, in ltr/rtl text › is 4px below the button, at its start edge; lines up with the button's end edge near the window's end; opens above the button near the bottom, at the end corner too; stays on a 390px screen, from 8/120/220px; spans a window narrower than it, 12px from each edge; scrolls when it's too tall, below/above; isn't cut off by a scrolling parent; and, against the note above, shows along the foot of the screen without anchor positioning, by removing the `@supports` block as Menu's test does (Chromium and `pnpm test:webkit`)
- AC-7: `renderTrigger` draws the app's own button, such as an icon-only filter button named with its
  summary, and gets every prop listed in AC-1, its ref included. Without it, Popover draws an outline
  `Button` showing `label`. `disabled` disables the button, so the panel can't open. Test: `Popover.browser.test.tsx` › opening › opens from the app's own button, which gets every prop and the ref; can't be opened while disabled; passes other props, a class and a ref to the outer element
- AC-8: The panel's look comes from the mockup: the `--popover` surface, a 1px `--input` border, the
  large radius, the large shadow and 0.75rem padding. It's at least 13rem wide, and its width follows
  its content up to 20rem. In high-contrast mode its border stays visible. Its fade-in stops under
  reduced motion. It uses tokens only, in both palettes and both modes. The PR lists `--popover`
  in place of the mockup's `--card` as a deliberate difference (D-082), for one surface across
  Menu and Popover. Test: `Popover.browser.test.tsx` › the look › is a bordered panel at least 13rem wide, with room around its content; is at most 20rem wide, and its content wraps; fades in, but not under reduced motion; follows the mode of its own section; %s in %s mode › keeps its text at 4.5:1 and its edge at 3:1 on either surface; `forced-colors.browser.test.tsx` › a popover keeps its edge
- AC-9: Popover is exported from the package and its CSS is in `components.css`. It has a Storybook
  page under Overlays with made-up trail-filter stories (a text filter, date presets, a number range,
  a searchable checklist, near an edge, right-to-left) and its props table. `docs/guidelines/popover.md`
  explains when to use a Popover, a Menu or a Sheet, focus and closing, and what older browsers do. It
  is linked from `menu.md` and `sheet.md`, listed in `guideline-links.ts`, in the README's component
  table, and in `choosing.md` under "When it isn't one of these". Test: `test/package.test.ts` › exports Popover, bundles every component's stylesheet; `test/catalog.test.ts` › the popover docs page; `test/catalog/docs-pages.check.ts` › the sidebar's folders, overlays-popover--docs › stays inside a phone's width; `test/docgen.test.ts` › the popover props table; `test/guidelines.test.ts` › the popover guideline, the choosing guide; `test/readme.test.ts`
- AC-10: If `disabled` turns true while the panel is open, it closes, as Menu does. A disabled button
  can't take focus, so focus falls back to the page (D-294).
  If the focused control inside goes away (for example a checklist item filtered out by its search),
  focus moves to the panel, which stays open. Test: `Popover.browser.test.tsx` › edge cases › closes when it's disabled while open; moves focus to the panel, which stays open, when the focused control goes away
- AC-11: `DECISIONS.md` records D-287 to D-294. `TASKS.md` ticks the Popover entries and F13's
  "each other new control" and `choosing.md` entries. `docs/PLAN.md` ticks F13d. Test: review (text
  only).

## Approach

Popover follows Menu's mechanism. The panel is a native `popover="auto"` element right after the
button, opened by `popovertarget`. The browser then provides Escape, the click outside, the toggle on
a second press, and the top layer. It also stacks a Menu opened inside it and closes that one first.
Position uses Menu's CSS anchor rules under its own anchor name, with the same fallbacks: flip above,
flip to the end edge, both, and across the window. Browsers without anchor positioning show it along
the foot of the screen, as Menu does. Because the panel follows the button in the page, Tab reaches its
controls next. The panel has `tabIndex={-1}`, like Menu's list. A `focusout` handler closes it only when
`relatedTarget` is a real element outside both the panel and the button. A click on plain text
inside, or a switch to another window, has no such target and leaves it open. A Menu opened inside
the panel sits inside it in the page, so it doesn't count as outside. An effect, like Menu's, closes
the panel when it's disabled while open and moves focus to the panel when the focused control goes
away. The `toggle` event keeps `aria-expanded` in step and moves focus in on open. A shared hook with Menu was
the alternative. Menu's open and close code is tangled with its arrow keys and letter typing, so
untangling it would mean refactoring Menu in this PR for a few lines of reuse.

## Out of scope

- The filter forms themselves (text, presets, range, checklist): F14 builds them from existing parts
  inside Popover.
- A controlled `open` prop and opening from code.
- Turning into a sheet on phones: it stays attached to its button, like Menu (D-115).

## Decisions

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
- D-292 Look: Menu's surface, border and shadow, 0.75rem padding, at least 13rem and at most 20rem
  wide, at most just under half the window tall, then it scrolls (D-117). It stays attached on phones
  (D-115). (agent's call)
- D-293 Storybook lists Popover under Overlays. `choosing.md` points to it under "When it isn't one of
  these", since it holds controls but isn't one. (agent's call)
- D-294 Disabling an open Popover closes it, and focus falls back to the page, since a disabled
  button can't take focus. F14 must not disable a column's filter button while the table reloads,
  so an open filter panel stays open while its results load. (user)

## Tasks

- [x] T1: Popover component, CSS and browser tests (AC-1 to AC-8, AC-10) — `src/components/popover/`
      (`Popover.tsx`, `popover.css`, `Popover.browser.test.tsx`), `src/index.ts`,
      `src/components.css`, `src/components/forced-colors.browser.test.tsx` if needed
- [x] T2: Storybook page, guideline and links (AC-9) — `stories/components/popover.stories.tsx` and
      `.mdx`, `docs/guidelines/popover.md`, `menu.md`, `sheet.md`, `choosing.md`,
      `stories/support/guideline-links.ts`, `README.md`, `test/catalog.test.ts`,
      `test/docgen.test.ts`, `test/guidelines.test.ts`
- [x] T3: Records (AC-11) — `DECISIONS.md`, `TASKS.md`, `docs/PLAN.md`, this doc
