# Decisions

Choices made while building tideline, newest at the bottom. IDs are stable; code comments and
tests can refer to them. (user) = decided by the owner; (agent's call) = reversible, decided by
the agent for the owner to review.

- D-001 License and visibility: public from day one, MIT. Only visual tokens, components,
  guidelines and made-up sample content. (user)
- D-002 Package: `@tolerl1/tideline`, installed from `github:tolerl1/tideline` until a registry is
  chosen. The build stays registry-agnostic; no publishing set up yet. (user)
- D-003 Components: React 19 components with plain CSS, class prefix `tl-`. (user)
- D-004 Tailwind: an optional Tailwind v4 theme file maps tokens to utilities; the core needs no
  Tailwind. (user)
- D-005 Package manager: pnpm 12 with a 7-day cooldown (`minimumReleaseAge: 10080`). (user)
- D-006 Tooling: oxlint with oxlint-tsgolint for lint, oxfmt for formatting, Vitest with browser
  mode (`@vitest/browser-playwright`, `vitest-browser-react`, `playwright`) for component tests. (user)
- D-007 Version pinning: each tool is pinned to its newest release that has been public for at
  least 7 days, verified before pinning. (user)
- D-008 Palettes: Olympic Coast (default) and Puget Sound, each light and dark, selected with
  `data-palette` and `data-theme` on the root element. Theme mode is `system`, `light` or `dark`;
  `system` follows the device. Adding a palette means adding token values only. (user)
- D-009 Semantic color tokens: `--accent` (actions, highlights, focus), `--accent-soft` (tinted
  accent background), `--positive`, `--warning`, `--danger`, `--info`. Components use only
  semantic tokens; apps define their own aliases on top. (user)
- D-010 `--info` takes the same value as `--accent` in every palette and mode, as its own token so a
  palette can change it later. (user)
- D-011 Breakpoints: literal values in component `@media` rules (CSS variables don't work there);
  breakpoint tokens exist for JS and docs only. Values: 601px, 761px, 1001px. (user)
- D-012 CI: pull requests only, concurrency with cancel-in-progress, pnpm and Playwright browser
  caches; the Pages deploy runs only when catalog files change. (user)
- D-013 Commits and PRs carry no AI attribution (set in `.claude/settings.json`). (user)
- D-014 Spacing is a 4px scale. (agent's call)
- D-015 Shadow is a three-step scale (sm, md, lg). (agent's call)
- D-016 Component styling is a neutral, minimal base look expressed in tideline tokens. (agent's call)
- D-017 Puget Sound uses the same positive, warning and danger values as Olympic Coast. (agent's call)
- D-018 Theme helpers take an app-chosen storage key, default `tideline.theme`. (agent's call)
- D-019 Build: `tsc` plus a CSS copy script, no bundler; CI runs on Node 26. Vitest browser mode
  and the Playwright browser cache arrive in F2 with the first browser test, so F0's CI doesn't
  download a browser it doesn't use. (agent's call)
