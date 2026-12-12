# Tasks

The live checklist. Each item names the files it lives in. No `TODO` in code without an entry
here.

## Now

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
- [ ] Before upgrading to Storybook 12: its react-docgen props tables (D-041) go away, so move
      to TypeScript 6 alongside 7 or another docgen — `.storybook/main.ts`, `package.json`
- [ ] Clear forced states with `whileForced` in the button's focus and pressed tests —
      `src/components/button/Button.browser.test.tsx`
- [ ] Spread Button's `rest` props before its own `data-*` attributes, so a caller's
      `data-variant` can't override the variant — `src/components/button/Button.tsx`
- [ ] Drop or rename the runtime "requires a name for icon-only buttons" test; `tsc` is the real
      check — `src/components/button/Button.browser.test.tsx`
- [ ] Render `ThemedDocsContainer` in a browser test and check the docs theme switches, instead
      of string-matching `preview.tsx` — `stories/support/docs-theme.browser.test.ts`
- [ ] Stop disabled chips reacting to hover (`:not(:disabled)` on the MenuChip, ChoiceChip and
      segment hover rules) — `src/components/chips/chips.css`
- [ ] Move `withClass` out of `Field.tsx` into a shared helper — `src/components/`
- [ ] Check the segmented control's option radius against the reference design (nested radius
      would be `calc(var(--radius-lg) - 2px)`) — `src/components/chips/chips.css`
- [ ] Add a standalone ChoiceChip to the chips' phone and touch tap-target test —
      `src/components/chips/chips.browser.test.tsx`
- [ ] F4–F7: see `docs/PLAN.md`
