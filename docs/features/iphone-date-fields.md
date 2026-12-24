# Date fields on iPhone

Status: in review

## Goal

On an iPhone or iPad, the browser draws date fields its own way: it ignores the width it's given, makes
an empty field about 30px tall and shows nothing in it. This makes every `Input` of type `date`, `time`,
`datetime-local` or `month` ("picker fields") fit its width, stand at least 44px tall, show muted words
while empty and show tideline's icon at its end, on iPhone and iPad only. Other browsers keep their own
field as it is.

## Acceptance criteria

- AC-1: Given an `Input` of a picker type, when it renders, then the `<input>` sits in a wrapper with the
  words in an element hidden from screen readers (`aria-hidden`) and a decorative icon: `calendar` for
  `date`, `datetime-local` and `month`, the new `clock` for `time`. Any other `type` renders the same
  markup as before this change. Known limit: an app that switches one Input's `type` between a picker
  type and another gets a new `<input>` at the switch, which loses focus; `input.md` says to keep
  `type="date"` and use `placeholder`. Test: `Input.browser.test.tsx`: "wraps the field with hidden words and its icon" (each type), "leaves a … field's markup as it was"
- AC-2: Given a picker field, then its words are "Choose a date", "Choose a time", "Choose a date and
  time" or "Choose a month" by type; a `placeholder` prop replaces them and `placeholder=""` shows none.
  The `<input>` never gets a `placeholder` attribute, and the field's name and description in the
  accessibility tree hold neither the words nor the icon. Test: `Input.browser.test.tsx`: "takes its words from placeholder, shows none for an empty one, and never sets the attribute", "keeps the words and the icon out of the accessibility tree, forced on or not" (Chromium)
- AC-3: Given a picker field, then its wrapper is marked empty (`data-empty`) exactly while the
  `<input>`'s value is `""`: after a date is typed or picked (an `input` or `change` event), when the app
  changes or clears a controlled `value`, with an uncontrolled `defaultValue`, after the form's reset,
  and after a remount. A controlled field whose app refuses a picked value (React puts the old value
  back with no render) is read again after the event's handlers have run. The server's first render
  marks it from `value` or `defaultValue`. Test: `Input.browser.test.tsx`, "a picker field's empty state": six tests, one per way the value changes
- AC-4: Given a browser that isn't an iPhone or iPad (Chromium and the WebKit engine here), then the
  words and the icon are not displayed, and a picker field's box has the same size and place as before
  this change: in a `Field`, in a horizontal `Field` (wide and narrow), alone, as a flex item, as a grid
  item, and with a `className` or `style` that sets its width, margin or flex. Test: `Input.browser.test.tsx`, "a picker field off iPhone": "shows neither the words nor the icon", "lies where the bare field did" (nine places), "takes a class's width as before"
- AC-5: Given the iPhone rules forced on, at 320px and 390px wide, then From and To in the table's phone
  sheet and Due in a two-column form row fit inside their container with no sideways overflow, each is
  at least 44px tall empty and filled, and its box doesn't change size or place when a value appears or
  goes. The same holds in a horizontal `Field`, for a field alone and as a flex item, and for From and
  To in a column's filter panel at a desktop width (an iPad). Test: `Input.browser.test.tsx`: "at …px a form row's field fits, is 44px tall, and stays put as a value comes and goes", "…, the field is 44px tall and stays put as a value comes and goes" (alone, flex item, settings rows), "takes the control's place in a settings row"; `DateFilter.browser.test.tsx`: "at …px From and To fit the phone's sheet, and stay put as a date comes and goes", "From and To fit a column's panel at a desktop width, as on an iPad"
- AC-5b: Given the iPhone rules forced on, at 320px wide in a two-column form row, for all four types
  and for a long `placeholder`, then the words stay on one line, end with an ellipsis before the icon
  (the field keeps end padding for it, so a value stops before it too) and never change the field's
  width or height. Test: `Input.browser.test.tsx`: "at 320px a … field's words stay on one line before the icon, and change no size", "cuts words too long for the field short, on one line"
- AC-5c: Given the iPhone rules forced on and a `className` or `style` on the `<input>` that sets a
  width, then a length gives the field that width anywhere, and 100% fills wherever the parent stretches
  the field (a `Field`, a grid, a flex column, the table's Custom dates), with the words and icon inside
  it. Known limits, the first also true today of an Input with an icon or button: a margin, `flex`,
  grid placement, `min-` or `max-width`, or another percentage width set on the `<input>` itself stays
  on the `<input>`, inside the wrapper, on iPhone; and a field with a 100% width that sits in a plain
  block, with no `Field` around it, keeps its natural width there (changed with the user's leave during
  the build: the wrapper can't learn the width its field asked for). The guideline says to size and
  place a picker field through its `Field` or a parent. Test: `Input.browser.test.tsx`: "keeps a width set on the field itself, with the words and icon inside it"
- AC-6: Given the iPhone rules forced on, then the words show in `--muted-foreground` at the field's
  start only while it's empty, the icon shows at the field's end empty or filled, and a press on either
  lands on the `<input>` (they ignore the pointer). The rules include `appearance: none` on the field
  and `margin: 0; text-align: start` on `::-webkit-date-and-time-value`. Test: `Input.browser.test.tsx`: "shows muted words at the start only while empty, the icon at the end always, and both pass presses on", "are the ones the design needs"
- AC-7: Given the iPhone rules forced on, then: a disabled field dims its words and icon with it; an
  invalid one keeps its `--danger` border; a focused one shows the `--ring` outline on any focus; the
  words pass 4.5:1 and the icon 3:1 on `--card` in both palettes and both modes; in a right-to-left page
  the words start at the right and the icon sits at the left; in high-contrast mode both stay visible.
  Test: `Input.browser.test.tsx`: "dims a disabled field's words and icon, keeps an invalid one's border, and rings a focused one", "the words and the icon stand out from the field" (each palette and mode), "mirrors in a right-to-left page", "keeps the words and the icon visible, in system colors" (Chromium)
- AC-8: Given a picker field with a start `icon`, then the words start after it; with an `end` button,
  then no picker icon shows and the button still works; `className` and `ref` reach the `<input>` in
  every case. Test: `Input.browser.test.tsx`: "keeps className, ref, a start icon and an end button working"
- AC-9: Given a table's Custom dates, then From and To show `filterText.datePlaceholder`, "Choose a date"
  unless the app passes its own; the name is optional, so an app's existing `filterText` still
  type-checks. Test: `DateFilter.browser.test.tsx`: "takes every new word from filterText", "an app's older words still compile, and show beside the new English ones"
- AC-10: Given the package, then `clock` is an `IconName`, drawn like the other icons, and listed on
  Icon's page. Test: `Icon.browser.test.tsx`: "has every icon in the set", "draws clock as a round 1.8 line inside a 24-unit grid"; Icon's page lists `ICON_NAMES`
- AC-11: Given the built package and the built example, then their CSS holds the
  `@supports (-webkit-touch-callout: none)` block with the rules of AC-6. Test: `test/package.test.ts`: "ships the iPhone's date field rules, which no test engine applies"; `test/catalog/example.check.ts`: "keeps the iPhone's date field rules through its build, which no engine here applies", "draws Due in the New task sheet as a picker field, with its words and icon"
- AC-12: Given Storybook's Input page, then a "Date and time" story shows the four picker types, empty
  and filled. Test: `test/catalog.test.ts`: "the input page shows every picker field, empty and filled"
- AC-13: Given the docs, then `input.md` has a section on picker fields (what iPhones show, the words,
  that an iPhone fills in today's date when the picker opens on an empty field, and to pass the value
  through props: a script or a form library that writes the value straight onto the field can leave the
  words over the date until the field is next used); `data-table.md` names `datePlaceholder` and the
  today's-date note; `docs/agent-guide.md` and `AGENTS.md` (the real-iPhone lesson) are updated. Test: `test/guidelines.test.ts`: "explain date and time fields: what an iPhone shows, its words, and how to pass the value", "explains date and number filters: presets, ranges, the server's time zone and the words"

## Approach

`Input` wraps a picker field in a `span` that holds the words and the icon, and tracks emptiness by
reading the `<input>`'s own value: in a layout effect after every render, on `input`, `change`, `focus`
and `blur`, and after a `reset` of its form (heard on the document, in an effect). All visible change
lives in one `@supports (-webkit-touch-callout: none)` block in `field.css`, which only iPhone and iPad
browsers match. Outside that block the wrapper of a field with no icon or button is `display: contents`
and the words and icon are `display: none`, so other browsers lay the field out as before. No engine
here matches the condition (checked in Chromium, WebKit and the emulated iPhone), so tests read that
block from the stylesheet and apply its rules unconditionally. The alternative, a fix only in the
table's CSS, lost: the example's form and every app's date field would stay broken. This way the
example's "New task" form and table need no change of their own. Detecting the iPhone in JavaScript
lost too: it touches `navigator`, and the server can't know.

## Out of scope

- tideline's own date picker; any change to date fields on computers.
- `type="week"`: iPhone Safari has no week picker.
- A clear button of tideline's own. Whether the iPhone's picker can empty a filled field is not proven
  here: it's one of the PR's iPhone steps.
- Catching a script that writes `element.value` with no event and no render (documented instead).
- Changing that an iPhone fills in today's date when the picker opens on an empty field.

## Decisions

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

## Tasks

- [x] T1: `clock` icon (AC-10) — `src/components/icon/Icon.tsx`, its test, the Icon story.
- [x] T2: `Input` markup, words and empty state (AC-1 to AC-3, AC-8) — `src/components/field/Input.tsx`,
      a new `Input.browser.test.tsx`.
- [x] T3: CSS: unchanged off iPhone, the iPhone block, forced-on layout and state tests, screenshots at
      320px and 390px (AC-4 to AC-7, AC-11) — `src/components/field/field.css`, a test helper that
      applies the block, `test/package.test.ts`, `test/example.test.ts`.
- [x] T4: Table words (AC-9) — `src/components/data-table/filter-text.ts`, `Filter.tsx`,
      `DateFilter.browser.test.tsx`.
- [x] T5: Story, guidelines and records (AC-12, AC-13) — `stories/components/input.stories.tsx`,
      `docs/guidelines/input.md`, `data-table.md`, `docs/agent-guide.md`, `AGENTS.md`, `TASKS.md`.
- [x] T6: The PR — title `fix(components): …`; what isn't proven, said plainly (nothing here draws the
      iPhone's field: `time`, `datetime-local` and `month` were never on a real iPhone, nor emptying a
      filled field); short iPhone steps for the example's table and its "New task" form, expecting
      today's date to fill in when the picker opens, and noting that Due starts filled, so it's emptied
      first; the word check's result only; not held for the owner's check.
