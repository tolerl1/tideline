# The iPhone picker's Reset on a filled date field

Status: in review

## Goal

On an iPhone or iPad, the date picker's Reset button puts back the field's starting value: its `value`
attribute. React keeps that attribute equal to a controlled field's current value, so Reset puts back
the same date and an optional date can't be emptied. This keeps the attribute empty on controlled
picker fields (`date`, `time`, `datetime-local`, `month`) on iPhone and iPad only, so Reset empties
them. It covers every app's `Input`, the example's Due and the table's From and To.

## Acceptance criteria

"iPhone on" means the test makes `CSS.supports("-webkit-touch-callout", "none")` answer true, which no
engine here does. "Imitated Reset" means: set the field to its `defaultValue` with the browser's own
value setter, then send `input` and `change` events.

- AC-1: Given iPhone on and a controlled `Input` of each picker type with a value, when it mounts, then
  the `<input>`'s `value` attribute is `""`, its current value is still the app's, `onChange` was never
  called and focus is where it was. Test: `Input.browser.test.tsx`: "on an iPhone a controlled … field's value attribute is empty, and nothing else changes" (each type)
- AC-2: Given AC-1's field, when Reset is imitated, then `onChange` gets `""`, the field is empty and
  its wrapper is marked `data-empty`; when a new date is then typed, the app gets it, the field shows it
  and the attribute is empty again. The same imitation with iPhone off leaves the date in place (the
  bug, and the proof the test fails without the fix). Test: `Input.browser.test.tsx`: "Reset empties a controlled … field on an iPhone, and a new value still goes in" (each type), "Reset does nothing to a controlled field in a browser that keeps the attribute: the bug"
- AC-3: Given iPhone on and a controlled picker field, then the attribute is empty again after each way
  React writes it back: the app changes `value`; a parent draws `Input` again with the same value; and
  the app refuses a typed value, where React puts back the old value and the attribute with no draw of
  `Input`. In each, the field's current value is what the app passed. Test: `Input.browser.test.tsx`: "empties the attribute again each time React writes it: a new value, a draw, a refused value"
- AC-4: Given iPhone on, when the attribute is emptied while the field has focus, then focus stays on
  the field, its value doesn't change and `onChange` isn't called; in Chromium, with the browser's
  calendar open (`:open`), it stays open. Test: `Input.browser.test.tsx`: "emptying the attribute keeps the field's focus and value, and tells the app nothing", "emptying the attribute leaves the browser's calendar open" (Chromium)
- AC-5: Given iPhone off (every engine here as it is), then a controlled picker field's `value`
  attribute equals its value, as before. Given iPhone on, then an `Input` with `defaultValue` keeps its
  attribute, and an imitated Reset puts the default back; an `Input` of another type (`text`, `number`)
  keeps its attribute too. Test: `Input.browser.test.tsx`: "off iPhone the attribute follows the value as before, for every picker type", "on an iPhone a default value and other types keep their attribute, and Reset goes back to the default"
- AC-6: Given a controlled picker field with a value in a `<form>`, beside an uncontrolled one with a
  `defaultValue`, when the form resets (a real click on a `type="reset"` button, and `form.reset()` from
  script), then with iPhone on, as with it off: the controlled field is never blank, `onChange` isn't
  called, and the uncontrolled one goes back to its default; when the app's `onReset` sets a new or an
  empty value, the field shows that value. With iPhone on the attribute is empty again afterwards.
  Test: `Input.browser.test.tsx`, "a form's reset on an iPhone" and "off iPhone": the same four tests each, which also read the field in every frame after the reset
- AC-7: Given a page drawn on a server with a controlled date field holding a date, then the server's
  HTML still carries the date in its `value` attribute, and nothing reads `document` or `window` on
  import or on the server. When the browser hydrates it with iPhone on, then React logs no error or
  warning, the field still shows the date, and the attribute is then empty. Test: `Input.browser.test.tsx`: "a date a server drew stays through hydration on an iPhone, with no complaint from React"; `test/package.test.ts`: "marks a date field empty on a server only when it has no value (D-542)"
- AC-8: Given an `Input` with a blank or a valid value (a text one, and a picker one), when it mounts,
  then it draws once: the state that held the field's element is gone, and the picker listeners still
  follow the field when React draws a new `<input>`. Test: `Input.browser.test.tsx`: "how often an Input draws" (five fields), and the existing "is right from the first draw with a value or a default value, and after a remount"
- AC-9: Given iPhone on and a table's Custom dates with a From date, when Reset is imitated on From,
  then From is empty and marked to show "Choose a date", the filter updates after its pause, and a new
  date typed afterwards still applies. Due in the example is a plain controlled `Input`, which AC-1 to
  AC-3 cover. Test: `DateFilter.browser.test.tsx`: "the picker's Reset empties From on an iPhone, the filter follows, and a new date applies (D-547)"
- AC-10: Given the docs, then `input.md` says that on an iPhone the picker's Reset empties a controlled
  field, that a field with `defaultValue` goes back to that default, and that on an iPhone a controlled
  picker field's `value` attribute is empty, so nothing should read it; `AGENTS.md` has the lesson;
  `TASKS.md`'s items are updated; `docs/features/iphone-date-fields.md` is `done`. Test: `test/guidelines.test.ts`: "explain date and time fields: what an iPhone shows, its words, and how to pass the value"

## Approach

`Input` gets one effect for a controlled picker field. It asks `CSS.supports("-webkit-touch-callout",
"none")`, the same condition as the iPhone CSS (D-538), inside the effect, so a server never runs it and
other browsers stop there. On an iPhone it sets the `value` attribute to `""` and watches that one
attribute with a `MutationObserver`, emptying it whenever it comes back. Measured in Chromium with
React 19.3.1: React writes the attribute back on every draw of `Input`, and also right after an event
when the app refuses a value, with no draw at all. A layout effect would miss the second; the observer
sees every write, from anywhere, in one place. Emptying the attribute doesn't touch the current value
once the value has been set by script. A hydrated field's hasn't (React doesn't set it while
hydrating), and there emptying the attribute emptied the field, so the effect first writes the field's
own value back to it with the browser's setter, once, at setup.

A form's reset reads the same attribute. Off iPhone a controlled field keeps the app's value through a
reset; with only the attribute emptied, a reset would blank the field until `Input` next draws. So when
the field's form sends `reset` (heard in the capture phase on the field's root, so an app's
`stopPropagation` can't hide it), the effect pauses the observer and puts the current value into the
attribute, and the browser's reset does what it does elsewhere. A timer then reads the field's value as
it is at that moment, writes it back, empties the attribute and resumes the observer.

The leftover state goes: the picker listeners' effect reads the ref, keyed on whether the field is a
picker (a new `<input>` only ever comes with that changing, D-546).

Alternative that lost: emptying in a layout effect plus after each event. It needs two mechanisms and
depends on knowing every moment React writes.

## Out of scope

- A clear button of tideline's own.
- Fields with `defaultValue`: Reset goes back to the default there.
- Any change in other browsers, and any other `type`.
- Proof on a real iPhone beyond the owner's own trial (`date`, mounted in the browser): the PR lists
  what isn't proven (the other three types, a hydrated page, a form's reset on the phone, and that the
  picker stays open).

## Decisions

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

## Tasks

- [x] T1: Tests that fail first (AC-1 to AC-7, AC-9), then the effect — `src/components/field/Input.tsx`,
      `src/components/field/Input.browser.test.tsx`,
      `src/components/data-table/DateFilter.browser.test.tsx`, `test/package.test.ts` (server HTML).
- [x] T2: Remove the element state (AC-8) — `src/components/field/Input.tsx`, its test.
- [x] T3: Docs and records (AC-10) — `docs/guidelines/input.md`, `test/guidelines.test.ts`, `AGENTS.md`,
      `TASKS.md`, `docs/features/iphone-date-fields.md`.
- [x] T4: The PR — title `fix(components): …`; what isn't proven; iPhone steps for Due in "New task"
      and From in the table's Custom dates; the word check is the owner's to run.
