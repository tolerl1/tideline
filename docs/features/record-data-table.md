# Record the data table

Status: in review

## Goal

The owner wants a DataTable component. Before any code, this PR records the mockup, every decision
and the order of the PRs that build it, so each later PR builds from a written spec and ticks off its
own entries. Docs only: no component, token or story changes.

## Acceptance criteria

- AC-1: `docs/mockups/data-table.html` is the owner's mockup, with the Distance filter's hint changed
  to "In miles" (3 places) and its No data icon changed to a list icon, and a comment at its
  top saying it's a reference that isn't built, shipped or copied from. `docs/mockups/README.md` says
  the same for the folder, and that its font and icon links aren't tideline dependencies. Test: none
  (a docs file); `pnpm check` passes with the file in place.
- AC-2: When `pnpm format:check` runs, it skips `docs/mockups/`, so the mockup stays as given. Test:
  `pnpm check` (format check step).
- AC-3: "Data tables" is gone from the Not doing lists in `AGENTS.md` and `docs/PLAN.md`; charts, date
  pickers, icons beyond the small set and visual regression testing stay. Test: none; checked in
  review.
- AC-4: `DECISIONS.md` has D-218 to D-253 for the owner's decisions 1–36 in order, D-254 for the
  accessibility requirements and D-255 for the PR order, each `(user)`, then D-256 to D-263 as the
  agent's calls. D-240 reads "Selecting works like this (select mode)". Test: none; checked in review.
- AC-5: `docs/PLAN.md` lists F12 (ticked) to F16. Test: none; checked in review.
- AC-6: `TASKS.md` has an entry for every decision and accessibility requirement, grouped under F13
  to F16, each naming its files. Test: none; checked in review.
- AC-7: Nothing that D-061 rules out, and no product name, enters the repo: a search of the diff
  with a word list kept outside the repo finds nothing. Test: a `grep` run, reported in the PR.

## Approach

All Markdown, plus the mockup and one line in `.oxfmtrc.json`. The mockup is outside `package.json`
`files` (only `dist`) and outside the Pages deploy's `paths`, so it ships nowhere. `AGENTS.md` gets a
line saying `docs/mockups/` is reference only. Alternative considered: letting the formatter rewrite
the mockup; it lost because the mockup embeds a second document in an `srcdoc` attribute, and the
copy should stay as given.

## Out of scope

- Any code, story, token or test change for the table (F13 to F16).

## Decisions

- D-218 to D-255: the owner's decisions, accessibility requirements and PR order. (user)
- D-256 to D-263: the mockup's handling, the ⋯ button without hover, Compact tap areas, filter
  counts, icons, reused Sheet and Toast, a Popover for filters, and how tasks move. (agent's call)

## Tasks

- [x] T1: Mockup, its README, the formatter skip and the AGENTS.md line — `docs/mockups/`,
      `.oxfmtrc.json`, `AGENTS.md`
- [x] T2: Not doing lists, PLAN features F12–F16 — `AGENTS.md`, `docs/PLAN.md`
- [x] T3: Decisions — `DECISIONS.md`
- [x] T4: Task entries — `TASKS.md`
- [x] T5: Mark `storybook-dark-default.md` done — `docs/features/`
