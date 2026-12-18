# Storybook opens in dark mode

Status: in review

## Goal

The owner wants Storybook to open in dark mode. The toolbar still switches to light, and apps that
install tideline still default to light.

## Acceptance criteria

- AC-1: A Storybook page opened with no mode in its address shows the default palette in dark mode,
  its docs included. Test: `docs-pages.check.ts` › a page opened with no palette or mode in its address.
- AC-2: The toolbar starts on dark, and an unknown mode falls back to dark. Test:
  `globals.browser.test.ts` › the catalog toolbar; `docs-theme.browser.test.ts` › the docs mode.

## Approach

One `DEFAULT_MODE` constant in `stories/support/globals.ts` sets the toolbar's start, the fallback and
the docs theme's first value. The package's own default (`light`, in `src/theme/`) doesn't change.

## Out of scope

- Storybook's own sidebar and toolbar, which follow the device's setting
- Redirects from old Storybook addresses (the owner doesn't need them)

## Decisions

- D-217 Storybook opens in dark mode; apps still default to light. (user)

## Tasks

- [x] T1: Dark by default, with tests — `stories/support/`, `test/catalog/docs-pages.check.ts`
