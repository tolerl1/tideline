# Tasks

The live checklist. Each item names the files it lives in. No `TODO` in code without an entry
here.

## Now

- [ ] F3: Buttons, inputs, chips — `src/components/`, `stories/`

## Later

- [ ] The Pages workflow's `paths` list misses `test/color.ts` and `test/token-names.ts`, which
      the token pages import: add them (or move the shared helpers under `stories/support/`) and
      update `test/pages.test.ts` — `.github/workflows/pages.yml`
- [ ] Cover the catalog contrast page's "✗ Fail" path with a known failing pair —
      `stories/tokens/token-pages.browser.test.tsx`

- [ ] Storybook's props tables (Controls, Docs args) need TypeScript 6's JS API, which
      TypeScript 7 doesn't have. Before F3's component docs: decide whether to add
      `@typescript/typescript6` as the `typescript` alias (Storybook's documented fix) or go
      without props tables — `package.json`

- [ ] Give the theme tests' "nothing changed" checks a positive control instead of a fixed
      50 ms wait — `src/theme/theme.browser.test.ts`
- [ ] Decide on a server snapshot for `useTheme` if an app renders on the server —
      `src/theme/react.ts`

- [ ] Test that the breakpoint literals in `src/tailwind.css` match `src/tokens/base.css`, and
      export the breakpoints to JS if the theme runtime needs them — `test/tailwind.test.ts`
- [ ] Derive the Tailwind scale-mapping test's names from `base.css` / `semantic.css` instead of
      a sample — `test/tailwind.test.ts`

- [ ] F4–F7: see `docs/PLAN.md`
