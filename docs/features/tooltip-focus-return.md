# Tooltip after a closing popover

Status: building

## Goal

When a popover closes, such as a DataTable column filter closed with Escape, the browser gives focus
back to its button before it has finished closing. The button's Tooltip then tries to open, and
Chromium refuses while the other popover is still closing: the page logs an uncaught
`InvalidStateError` and the tooltip doesn't show. Found by the example app's browser check (D-416).

## Acceptance criteria

- AC-1: Given a Tooltip's element with keyboard focus that opened a popover, when the popover closes
  and gives focus back, then no error is thrown and the tooltip shows. Test:
  `Tooltip.browser.test.tsx` › with a keyboard › shows when a closing popover gives focus back to its
  element, without an error (fails every time in Chromium without the fix)

## Approach

`show` catches only that refusal (`InvalidStateError`) and tries once more on the next task, if the
element still has focus or the pointer; anything else, or a second refusal, is thrown as before. The
test closes a plain popover from script, so the timing is the same on every run. Considered: always
opening the tooltip on the next task, which would delay every keyboard tooltip and change the tests
that expect it at once.

## Out of scope

- DataTable's own cut-off-cell tooltip, which opens on a row's focus: no popover gives focus back to a
  row.

## Decisions

- D-412 A Tooltip refused because another popover is closing tries once more on the next task. (agent's
  call)

## Tasks

- [ ] T1: the fix and its test — `src/components/tooltip/Tooltip.tsx`, `Tooltip.browser.test.tsx`,
      `AGENTS.md`, `DECISIONS.md`
