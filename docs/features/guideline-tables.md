# Guideline tables and one page for loading

Status: in review

## Goal

Guideline tables look like Storybook, not tideline: boxed cells, striped rows and centered headings.
`Loading` and `Skeleton` also have separate pages, although people use them together. This fixes both.
Nothing in `src/` changes, and nothing releases.

## Acceptance criteria

- AC-1 (table look): On every page whose guideline has a table, headings are left-aligned, 12px and
  `--muted-foreground`, and other cells are `--foreground`. There's a 1px `--border` line between rows,
  and none around the table, between columns or under the last row. No row has a fill, and the table is as
  wide as the text column. This holds in both palettes and modes, including after the toolbar changes.
  Test: `docs-pages.check.ts` › guideline tables › have tideline's look on…
- AC-2 (other tables): Props tables and the Tokens pages' tables look as they do today. Test:
  `docs-pages.check.ts` › guideline tables › don't lend their look to props tables; `catalog.test.ts` › style
  only guideline tables…
- AC-3 (phones): At 390px, a guideline table that's too wide scrolls in its own box with the arrow keys,
  and the page doesn't scroll sideways. Test: `docs-pages.check.ts` › wide tables ›
  scroll in a named box…; stays inside a phone's width
- AC-4 (one page): There's no Loading page. Skeleton's page has the shapes, the loading, failed, empty and
  loaded example, and both props tables. Test: `docs-pages.check.ts` › the
  sidebar; `catalog.test.ts` › the skeleton docs page; parts that stay on their parent's page
- AC-5 (one guideline): `skeleton.md` has all of `loading.md`'s advice without repeats, and presents
  `Loading` as the way to show Skeletons. `loading.md` is gone, and links to it go to `skeleton.md`. Test:
  `guidelines.test.ts` › keep Loading's advice on Skeleton's page; `catalog.test.ts` › links between
  guidelines. That nothing is lost is checked in review.
- AC-6 (README and rules): The README has one row for `Loading` and `Skeleton`, and the
  one-page-per-component rule in `AGENTS.md` names this exception. Test: `readme.test.ts` › has
  one row per component page…; the rule is checked in review.

## Approach

Guideline tables already go through our own `Table` in `stories/support/scroll-box.tsx`. It gets a class,
which `.storybook/preview.css` styles with tokens, so props tables aren't affected. Changing Storybook's
theme colors would restyle the props tables too, and wouldn't remove the cell borders.

## Out of scope

- Other components whose pages overlap or whose names are unclear: suggested to the owner, not changed.
- Links and code inside table cells.
- A redirect from Loading's old address, which Storybook doesn't support.

## Decisions

- D-204 `Loading` is on Skeleton's page, with one guideline. Replaces the `Loading` part of D-183. (user)
- D-205 Guideline tables get tideline's look; props tables keep Storybook's. (user)
- D-206 Guideline tables fill the text column, so the lines reach its edge. (agent's call)
- D-207 `loading.md` is deleted with nothing left in its place. The README on npm links to it until the next
  release. (agent's call)
- D-208 Loading's Playground story goes; the four-state example still switches between states. (agent's call)

## Tasks

- [x] T1: Table look, test first — `stories/support/scroll-box.tsx`, `.storybook/preview.css`,
      `test/catalog/docs-pages.check.ts`
- [x] T2: Merge the pages and guidelines — `stories/`, `docs/guidelines/`, `test/`
- [x] T3: README row and page rule — `README.md`, `AGENTS.md`, `test/readme.test.ts`
- [x] T4: Mark the merged `settings-rows.md` as `done`
