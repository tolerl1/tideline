# tideline

A personal design system: domain-neutral design tokens, two palettes (Olympic Coast and Puget
Sound, each with light and dark modes), React components that use semantic tokens only, and usage
guidelines.

> Status: early. Tokens, palettes, the theme runtime and the catalog are in place; components
> land feature by feature (see [docs/PLAN.md](docs/PLAN.md)).

**Catalog:** <https://tolerl1.github.io/tideline/>: every token in every palette and mode, with
a toolbar to switch them, and the usage guidelines.

## Install in an app

tideline isn't on a registry yet. Install it straight from GitHub; the `prepare` script builds it
during install:

```sh
pnpm add github:tolerl1/tideline   # or: npm install github:tolerl1/tideline
```

The package name is `@tolerl1/tideline`.

## Use the tokens

Import the tokens (and, optionally, the Geist font) once, then pick a palette and mode on the
root element:

```css
@import "@tolerl1/tideline/fonts.css"; /* optional: Geist Variable */
@import "@tolerl1/tideline/tokens.css";
```

```html
<html data-palette="olympic-coast" data-theme="light">
```

Palettes: `olympic-coast` (default) and `puget-sound`. Modes: `light` (default) and `dark`.
Use the semantic tokens (`var(--card)`, `var(--accent)`, `var(--positive)`, `var(--space-4)`,
`var(--radius-lg)` and so on) and alias them for your app's own names. See
[the color guideline](docs/guidelines/color.md) for what each color means and when to use it.

## Use the components

Import the component styles after the tokens, then use the React components:

```css
@import "@tolerl1/tideline/tokens.css";
@import "@tolerl1/tideline/components.css";
```

```tsx
import { Button } from "@tolerl1/tideline";

<Button variant="accent" type="submit">
  Save
</Button>;
```

Each component has a guideline in [`docs/guidelines/`](docs/guidelines/) and a page with every
variant and its props in the catalog. Components so far: [Button](docs/guidelines/button.md),
[Icon](docs/guidelines/icon.md),
[Field, Input, Textarea and Select](docs/guidelines/inputs.md),
[Checkbox, RadioGroup and Switch](docs/guidelines/selection.md),
[Badge, MenuChip, ChoiceChip, ChoiceChipGroup and SegmentedControl](docs/guidelines/chips.md),
[Card](docs/guidelines/card.md), [List and ListRow](docs/guidelines/list.md),
[Meter](docs/guidelines/meter.md), [Sheet and PickerSheet](docs/guidelines/sheet.md),
[Toast](docs/guidelines/toast.md), [Alert](docs/guidelines/alert.md),
[EmptyState](docs/guidelines/empty-state.md),
[Skeleton and Loading](docs/guidelines/skeleton.md), [Tabs](docs/guidelines/tabs.md), [Menu](docs/guidelines/menu.md),
[StatTile and StatRow](docs/guidelines/stat.md), [Tooltip](docs/guidelines/tooltip.md), and [Sidebar and BottomNav](docs/guidelines/nav.md).

## Theme: palette and mode per device

tideline can save each device's choice (mode `system`, `light` or `dark`, plus a palette) and
show it with no flash of the wrong mode.

1. Serve `node_modules/@tolerl1/tideline/dist/theme/theme-boot.js` as a static file (copy it into
   your public folder), and load it in `<head>` right after your stylesheet. It's a separate
   file, not inline, so it works under a Content-Security-Policy that blocks inline scripts:

   ```html
   <meta name="theme-color" content="#ffffff" />
   <link rel="stylesheet" href="/styles.css" />
   <script src="/theme-boot.js" data-storage-key="my-app.theme"></script>
   ```

   It sets `data-theme` and `data-palette` from the saved choice before the first paint, and
   colors the browser's bar with `--card`.

2. When the app starts, hand over to the runtime with the same key. In `system` mode it follows
   the device's setting live:

   ```ts
   import { startTheme } from "@tolerl1/tideline";

   startTheme({ storageKey: "my-app.theme" });
   ```

3. Read and change the choice from React:

   ```tsx
   import { useTheme } from "@tolerl1/tideline";

   function AppearancePicker() {
     const [choice, setChoice] = useTheme();
     return (
       <select
         value={choice.mode}
         onChange={(event) =>
           setChoice({ ...choice, mode: event.target.value as "system" | "light" | "dark" })
         }
       >
         <option value="system">Match device</option>
         <option value="light">Light</option>
         <option value="dark">Dark</option>
       </select>
     );
   }
   ```

Both default to the key `tideline.theme`. React 19 is a peer dependency. `useTheme` reads the
saved choice on the client, so in server-rendered apps use it only in client components.

With Tailwind v4, add the optional theme after the tokens to get utilities such as `bg-card`,
`text-accent-text` and `rounded-lg`:

```css
@import "tailwindcss";
@import "@tolerl1/tideline/tokens.css";
@import "@tolerl1/tideline/tailwind.css";
```

## Develop

Develop on Node 26 (see `.nvmrc`); apps installing the package need Node 22 or newer and pnpm 12 (the exact version is pinned in `package.json`).

```sh
pnpm install     # also builds dist/ through the prepare script
pnpm build       # compile src/ to dist/ and copy the CSS
pnpm test        # run the Node tests, and the browser tests in Chromium
pnpm test:webkit # the browser tests in WebKit, Safari's engine
pnpm test:iphone # the browser tests in WebKit as an iPhone
pnpm test:catalog # check every docs page of the built catalog (or test:catalog:webkit)
pnpm format      # format everything with oxfmt
pnpm storybook   # the catalog at http://localhost:6006
pnpm check       # format check, lint, type check, build, catalog build, Chromium tests, catalog check
```

Browser tests run in Playwright's browsers. Install them once with
`pnpm exec playwright install --with-deps --only-shell chromium webkit`. Each command starts one
browser, with at most four workers; run them one at a time.

Run `pnpm check` before pushing. CI runs it on every pull request, then the
WebKit and iPhone commands.

## License

[MIT](LICENSE)
