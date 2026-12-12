# Tasks

The live checklist. Each item names the files it lives in. No `TODO` in code without an entry
here.

## Now

- [ ] F2b: Storybook catalog and Pages — `.storybook/`, `stories/`, `.github/workflows/pages.yml`

## Later

- [ ] CI: on a Playwright cache hit, also run `pnpm exec playwright install-deps chromium` instead
      of relying on the runner image's libraries — `.github/workflows/ci.yml`
- [ ] Test that the breakpoint literals in `src/tailwind.css` match `src/tokens/base.css`, and
      export the breakpoints to JS if the theme runtime needs them — `test/tailwind.test.ts`
- [ ] Derive the Tailwind scale-mapping test's names from `base.css` / `semantic.css` instead of
      a sample — `test/tailwind.test.ts`

- [ ] F3–F7: see `docs/PLAN.md`
