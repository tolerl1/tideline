# Theme runtime

Status: building

## Goal

Let apps show the saved palette and mode with no flash of the wrong one, follow the device's
light/dark setting live when the mode is "system", and save the choice per device. The browser
bar color follows `--card`, so a new palette is still token values only.

## Acceptance criteria

- AC-1: Given a saved choice that is missing, corrupt, unknown or unreadable (storage blocked),
  when it is read, then each field falls back to the default (system, Olympic Coast), field by
  field. Test: `src/theme/theme.browser.test.ts` › readTheme (falls back field by field …; falls back to the default when storage is missing or throws)
- AC-2: Given mode "system", when the device switches between light and dark after
  `startTheme()`, then `data-theme` updates live without a reload. "light" and "dark" ignore
  the device. Test: `src/theme/theme.browser.test.ts` › following the device (updates data-theme live in system mode; ignores the device in light and dark modes; stops following once stopped)
- AC-3: Given `setTheme(choice)`, then the choice is saved under the storage key, `data-theme`
  and `data-palette` are set on the root element, and every `useTheme()` component re-renders
  with it. Test: `src/theme/theme.browser.test.ts` › setTheme (saves the choice, shows it and colors the browser bar with --card; re-renders every component that uses useTheme)
- AC-4: Given a page whose head loads `tokens.css` and then `theme-boot.js`, when the boot
  script runs, then `data-theme` and `data-palette` are already set from the saved choice before
  any app code runs, and `meta[name="theme-color"]` equals the resolved `--card`.
  Test: `src/theme/theme.browser.test.ts` › theme-boot.js (shows the saved choice and colors the browser bar with --card; follows the device in system mode; survives a corrupt saved value)
- AC-5: Given `data-storage-key="my.key"` on the boot script's tag and
  `startTheme({ storageKey: "my.key" })`, then both read and write that key. Both default to
  `tideline.theme`. Test: `src/theme/theme.browser.test.ts` › setTheme › uses the app's storage key; theme-boot.js › reads the key named by data-storage-key, as startTheme does
- AC-6: `theme-boot.js` is a standalone classic script (no imports, works under a CSP with no
  inline scripts), exported as `./theme-boot.js`, and its palette list equals `PALETTES`.
  Test: `test/theme-boot.test.ts` (both tests); `test/package.test.ts` › exports the token, font and Tailwind stylesheets and the boot script
- AC-7: When the Playwright cache hits, CI still installs Chromium's system libraries.
  Test: `test/ci.test.ts` › installs Chromium's system libraries whether or not the browser cache hits; the CI run on this PR

## Approach

`src/theme/theme.ts` mirrors the reference behavior: `readTheme`, `resolveMode`, `applyTheme`,
`setTheme` and `startTheme` around one per-page store, plus `useTheme` (`useSyncExternalStore`)
in `src/theme/react.ts`. Instead of a hardcoded per-palette bar color, `applyTheme` and the boot
script read `--card` from the loaded CSS: a classic script after the stylesheet link only runs
once the stylesheet has loaded. If it isn't loaded yet (CSS injected later by a bundler), the
runtime sets the bar color when the app starts. Tests run in headless Chromium and switch the
device setting through Chromium's media emulation (CDP), not a fake `matchMedia`.

## Out of scope

- Storybook and the Pages deploy (F2b). A theme picker component.

## Decisions

- D-016 (updated), D-031 to D-036: see `DECISIONS.md`.

## Tasks

- [x] T1: Doc, decisions, D-016, plan (split, F3–F6 wording), tasks — `docs/`, `DECISIONS.md`,
      `TASKS.md`
- [x] T2: CI installs system libraries on a cache hit — `.github/workflows/ci.yml`
- [x] T3: Theme store, helpers and `useTheme`, with React dependencies — `src/theme/`,
      `src/index.ts`, `package.json`
- [x] T4: Boot script, its export and build copy — `src/theme/theme-boot.js`,
      `scripts/copy-assets.mjs`, `package.json`
- [x] T5: README "Theme" section and AGENTS.md package list — `README.md`, `AGENTS.md`
