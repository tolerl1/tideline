# Tasks

The live checklist. Each item names the files it lives in. No `TODO` in code without an entry
here.

## Now

- [ ] F3b: Inputs — `src/components/`, `stories/`
- [ ] F3c: Chips — `src/components/`, `stories/`

## Later

- [ ] Cover the catalog contrast page's "✗ Fail" path with a known failing pair —
      `stories/tokens/token-pages.browser.test.tsx`
- [ ] Give the theme tests' "nothing changed" checks a positive control instead of a fixed
      50 ms wait — `src/theme/theme.browser.test.ts`
- [ ] Decide on a server snapshot for `useTheme` if an app renders on the server —
      `src/theme/react.ts`
- [ ] Test that the breakpoint literals in `src/tailwind.css` match `src/tokens/base.css`, and
      export the breakpoints to JS if the theme runtime needs them — `test/tailwind.test.ts`
- [ ] Derive the Tailwind scale-mapping test's names from `base.css` / `semantic.css` instead of
      a sample — `test/tailwind.test.ts`

- [ ] F4–F7: see `docs/PLAN.md`
