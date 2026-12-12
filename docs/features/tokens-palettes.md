# Tokens and palettes

Status: in review

## Goal

Give apps a complete, domain-neutral token set: shared scales (spacing, radius, type, shadow)
plus Olympic Coast and Puget Sound in light and dark, selected with `data-palette` and
`data-theme`. Tests prove every palette and mode meets AA contrast for the pairs the color rules
allow, and that nothing outside a palette file uses a raw color, so a new palette is values only.

## Acceptance criteria

- AC-1: Given each palette × mode, when it is selected, then every core color token resolves to
  a value. Test: `src/tokens/tokens.browser.test.ts` › <palette> in <mode> mode › resolves every core and derived color token
- AC-2: Given the root element, when `data-palette` and `data-theme` are set (or left out), then
  the tokens take that palette's values. No attributes means Olympic Coast light, and
  `data-theme="dark"` alone means Olympic Coast dark. Test: `src/tokens/tokens.browser.test.ts` › selecting a palette and mode › gives <palette> <mode> its own values; falls back to Olympic Coast light with no attributes; uses Olympic Coast dark with only data-theme=dark; lets a subtree pick its own palette
- AC-3: Given each palette × mode, when the browser resolves the tokens, then every allowed text
  pair is at least 4.5:1 and every allowed UI pair (ring, input border) is at least 3:1 (the
  pairs are listed in the test and the guideline). Test: `src/tokens/tokens.browser.test.ts` › <palette> in <mode> mode › meets AA contrast for every allowed pair
- AC-4: Given any CSS under `src/` outside `src/tokens/palettes/`, when it contains a raw color
  (hex, rgb/hsl/hwb/lab/lch/oklab/oklch/color(), or a named color such as `red`), then the check
  fails. `transparent`, `currentColor` and the CSS-wide keywords (`inherit`, `initial`, `unset`,
  `revert`, `revert-layer`) are allowed. Test: `test/raw-colors.test.ts` › the raw-color guard (all four tests)
- AC-5: Given a palette file, then it declares only core color tokens, under its own
  `[data-palette]` selectors. The palette names exported from JS match the palette files.
  Test: `test/palettes.test.ts` › palette files (all tests)
- AC-6: The packed package exports `./tokens.css`, `./fonts.css` and `./tailwind.css`, and the
  files exist in the tarball. Test: `test/package.test.ts` › exports the token, font and Tailwind stylesheets
- AC-7: `tailwind.css` maps every color token to a `--color-*` entry, plus radius, font, spacing
  and the literal breakpoints, and refers only to tokens that exist. Test: `test/tailwind.test.ts` › tailwind.css (all tests)
- AC-8: `docs/guidelines/color.md` states what accent, accent-text, on-accent and each status
  color mean and when to use each, including the rules "accent-text, never accent, for text"
  and "status text only on cards". Test: `test/guidelines.test.ts` › docs/guidelines/color.md (all tests)
- AC-9: CI runs the browser tests in headless Chromium and caches the browser.
  Test: the CI run on this PR (`.github/workflows/ci.yml`)

## Approach

Each palette file sets the core colors explicitly for light and dark. `semantic.css` derives the
roles components read (card-foreground, primary, muted, ring, chart-1 to chart-5, and soft
status backgrounds via `color-mix` with the card color) using `var()` only. `tokens.css`
`@import`s base, palettes and semantic. The contrast test runs in Vitest browser mode: it sets
the attributes on the root element, resolves each token through a probe element's computed
color (which also resolves `color-mix`), and computes WCAG contrast. Node-only CSS parsing lost
because it can't see the real cascade between palette selectors.

## Out of scope

- Theme helpers, the boot script and following the system setting (F2). Without `data-theme`,
  the CSS is light.
- Storybook token pages (F2), component CSS and `vitest-browser-react` (F3 onward).

## Decisions

- D-020 to D-030: see `DECISIONS.md`.

## Tasks

- [x] T1: Doc, decisions, plan tick — `docs/`, `DECISIONS.md`
- [x] T2: Browser test setup and CI Chromium cache — `vitest.config.ts`, `package.json`,
      `.github/workflows/ci.yml`
- [x] T3: Base scales, palettes, semantic layer, palette names — `src/tokens/`, `src/index.ts`,
      browser tests (AC-1, AC-2, AC-3, AC-5)
- [x] T4: Raw-color guard — `test/raw-colors.test.ts` (AC-4)
- [x] T5: `fonts.css`, `tailwind.css`, exports — `src/`, `package.json`, `test/` (AC-6, AC-7)
- [x] T6: Color guideline and README usage — `docs/guidelines/color.md`, `README.md` (AC-8)
