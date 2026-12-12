# Storybook catalog

Status: building

## Goal

A public catalog on GitHub Pages where every token and, later, every component can be seen in
any palette and mode, with the color guideline readable alongside.

## Acceptance criteria

- AC-1: Given the toolbar, when palette or mode changes, then the preview's root element gets
  the matching `data-palette` and `data-theme`, and every story and docs page re-renders in it.
  Test: <filled in later>
- AC-2: Token pages show every core and derived color (name plus live resolved value), the
  spacing, radius, type and shadow scales, and every contrast pair with its live ratio and
  pass/fail, using made-up sample text only. Test: <filled in later>
- AC-3: The color guideline renders as a docs page from `docs/guidelines/color.md` (one source).
  Test: <filled in later>
- AC-4: `pnpm check` builds Storybook, so a broken catalog fails the PR. Test: <filled in later>
- AC-5: The Pages workflow runs only on pushes to `main` that touch catalog files (`src/`,
  `stories/`, `.storybook/`, `docs/guidelines/`, `package.json`, `pnpm-lock.yaml`, the workflow
  itself) or on manual dispatch. Build and deploy jobs are separate, deploy alone gets
  `pages: write` and `id-token: write`, actions are SHA-pinned, and pnpm is cached.
  Test: <filled in later>

## Approach

Storybook 11 with the React/Vite framework and addon-docs, using CSF factories
(`definePreview`) so stories need no extra type packages. The toolbar's palette and mode feed
the theme runtime's `applyTheme`, from a decorator (stories) and from the preview channel's
globals events (docs pages, which have no story to decorate). Token pages are plain React
components in `stories/tokens/` that read every value live from the CSS, so they follow the
toolbar and need no update when a palette is added. The guideline page imports the Markdown file
raw and renders it with addon-docs' `Markdown` block, so there is one source.

## Out of scope

- Component stories (F3 onward). Storybook's test runner and visual tests.

## Decisions

- D-032: see `DECISIONS.md`. D-037 and later: see `DECISIONS.md`.

## Tasks

- [ ] T1: Doc and plan tick — `docs/`, `TASKS.md`
- [ ] T2: Storybook setup, toolbar and decorator — `.storybook/`, `stories/support/`,
      `package.json`
- [ ] T3: Token pages and the guideline page — `stories/`
- [ ] T4: Storybook build in `pnpm check` — `package.json`, `test/repo.test.ts`, `.gitignore`
- [ ] T5: Pages workflow — `.github/workflows/pages.yml`, `test/pages.test.ts`
