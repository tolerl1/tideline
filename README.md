# tideline

[![npm version](https://img.shields.io/npm/v/@tolerl1/tideline)](https://www.npmjs.com/package/@tolerl1/tideline)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

tideline is a personal design system. It provides domain-neutral design tokens, two palettes (Olympic
Coast and Puget Sound, each with light and dark modes), React components that use only semantic tokens,
and usage guidelines.

**Status:** The components are in place, and tideline is available on npm. To see what changed in each
version, see the [releases](https://github.com/tolerl1/tideline/releases).

**Storybook:** https://tolerl1.github.io/tideline/ shows every token and component in each palette and
mode, with the usage guidelines.

**Example app:** https://tolerl1.github.io/tideline/example/ is a small task app that uses every
component, built from the packed package the way your app would install it. Its code is in
[examples/basic](examples/basic).

## Requirements

- **React:** React 19. `react` and `react-dom` are peer dependencies.
- **Package manager:** You can use any package manager.
- **Browsers:** Chrome and Edge 120 or later, Firefox 125 or later, and Safari 17 or later. In older
  supported versions, menus, popovers and tooltips use simpler fallbacks.

## Install in an app

Install tideline from npm:

```sh
pnpm add @tolerl1/tideline
```

## Use the tokens

Import the tokens once, and optionally the Geist font. Then set a palette and mode on the root
element:

```css
@import "@tolerl1/tideline/fonts.css"; /* optional: Geist Variable */
@import "@tolerl1/tideline/tokens.css";
```

```html
<html data-palette="olympic-coast" data-theme="light">
```

Give the page its basic styles too. tideline sets none on `body`, and its components take their font from
the page:

```css
body {
  margin: 0;
  background: var(--background);
  color: var(--foreground);
  font-family: var(--font-sans);
}
```

The palettes are `olympic-coast` (the default) and `puget-sound`. The modes are `light` (the default)
and `dark`.

In your CSS, use the semantic tokens, such as `var(--card)`, `var(--accent)`, `var(--space-4)`, and
`var(--radius-lg)`. To use your app's own names, define them as aliases of these tokens. For what each
color means and when to use it, see [Using color](docs/guidelines/color.md).

## Use the components

Import the component styles after the tokens:

```css
@import "@tolerl1/tideline/tokens.css";
@import "@tolerl1/tideline/components.css";
```

Then use the React components:

```tsx
import { Button } from "@tolerl1/tideline";

<Button variant="accent" type="submit">
  Save
</Button>;
```

The following table lists the components. Storybook has a page for each row, with live examples, the
props, and the guideline.

| Component                       | Use it to                                                                        | Guideline                                                |
| ------------------------------- | -------------------------------------------------------------------------------- | -------------------------------------------------------- |
| `Alert`                         | Show a message that stays until it no longer applies                             | [Alert](docs/guidelines/alert.md)                        |
| `Badge`                         | Label an item, such as its type or a count                                       | [Badge](docs/guidelines/badge.md)                        |
| `BottomNav`                     | Move between an app's main pages on phones                                       | [BottomNav](docs/guidelines/bottom-nav.md)               |
| `Button`                        | Start an action, such as saving a form or opening a sheet                        | [Button](docs/guidelines/button.md)                      |
| `Calendar`                      | Pick a day from a month, on a page or in a card                                  | [Calendar](docs/guidelines/calendar.md)                  |
| `Card`                          | Group related content on a raised panel                                          | [Card](docs/guidelines/card.md)                          |
| `Checkbox`                      | Say yes or no to one thing, or choose any number from a list                     | [Checkbox](docs/guidelines/checkbox.md)                  |
| `ChoiceChip`, `ChoiceChipGroup` | Turn one choice on or off, such as a filter, or choose one from a set of chips   | [ChoiceChip](docs/guidelines/choice-chip.md)             |
| `DataTable`                     | Show many records to sort, search, filter and select, on wide screens and phones | [DataTable](docs/guidelines/data-table.md)               |
| `DateField`                     | Ask for a date in a form, typed or picked from a calendar                        | [DateField](docs/guidelines/date-field.md)               |
| `EmptyState`                    | Say that there's nothing to show yet, and help people add the first item         | [Empty state](docs/guidelines/empty-state.md)            |
| `Field`                         | Give a control a label, hint, and error                                          | [Field](docs/guidelines/field.md)                        |
| `FieldGroup`                    | Space fields evenly, or put short ones side by side                              | [FieldGroup](docs/guidelines/field-group.md)             |
| `FieldSeparator`                | Draw a line between parts of a form, with optional text                          | [FieldSeparator](docs/guidelines/field-separator.md)     |
| `FieldSet`                      | Group related fields or checkboxes under a legend                                | [FieldSet](docs/guidelines/field-set.md)                 |
| `Icon`                          | Show a common action or place, such as search or settings                        | [Icon](docs/guidelines/icon.md)                          |
| `Input`, `InputButton`          | Collect one line of text, with an icon or a button inside, such as a search      | [Input](docs/guidelines/input.md)                        |
| `List`, `ListRow`               | Show a short set of items, such as files or tasks                                | [List](docs/guidelines/list.md)                          |
| `Loading`, `Skeleton`           | Hold the layout while content loads, and tell screen readers                     | [Skeleton](docs/guidelines/skeleton.md)                  |
| `Menu`                          | Open a short list of actions from a button                                       | [Menu](docs/guidelines/menu.md)                          |
| `Meter`                         | Show an amount within a known limit, such as storage used                        | [Meter](docs/guidelines/meter.md)                        |
| `Popover`                       | Open a small panel of controls from a button, such as a column's filter          | [Popover](docs/guidelines/popover.md)                    |
| `PickerChip`                    | Show a choice's value, and open a sheet to change it                             | [PickerChip](docs/guidelines/picker-chip.md)             |
| `PickerSheet`                   | Choose one option from a handful in a modal panel                                | [PickerSheet](docs/guidelines/picker-sheet.md)           |
| `RadioGroup`                    | Choose one from a few options that are all in view                               | [RadioGroup](docs/guidelines/radio-group.md)             |
| `SegmentedControl`              | Switch a view or an order between two to four options                            | [SegmentedControl](docs/guidelines/segmented-control.md) |
| `Select`                        | Choose one from a longer list of options                                         | [Select](docs/guidelines/select.md)                      |
| `Sheet`                         | Focus on one short task in a modal panel                                         | [Sheet](docs/guidelines/sheet.md)                        |
| `Sidebar`                       | Move between an app's pages on wide screens                                      | [Sidebar](docs/guidelines/sidebar.md)                    |
| `StatRow`, `StatTile`           | Show key figures and how they changed                                            | [Stat tile](docs/guidelines/stat.md)                     |
| `Switch`                        | Turn a setting on or off right away                                              | [Switch](docs/guidelines/switch.md)                      |
| `Tabs`                          | Switch between panels on one page                                                | [Tabs](docs/guidelines/tabs.md)                          |
| `Textarea`                      | Collect several lines of text                                                    | [Textarea](docs/guidelines/textarea.md)                  |
| `Toast`                         | Confirm something that just happened, with an optional action                    | [Toast](docs/guidelines/toast.md)                        |
| `Tooltip`                       | Show what an icon-only button does                                               | [Tooltip](docs/guidelines/tooltip.md)                    |

To build a whole page, start with these:

- [Page layouts](docs/guidelines/layouts.md): an overview, a list, a form and a settings page
- [Spacing and type](docs/guidelines/spacing.md): which size tokens to use where
- [Choosing a control](docs/guidelines/choosing.md): for a form, a filter or a setting
- [Choosing feedback and overlays](docs/guidelines/feedback.md): a toast or an alert, a popover or a sheet
- [Charts](docs/guidelines/charts.md): tideline's colors in your own chart library
- [What tideline doesn't include](docs/guidelines/not-included.md), and what to use instead

For advice that several components share, see
[Form fields](docs/guidelines/inputs.md), [Selection controls](docs/guidelines/selection.md),
[Chips](docs/guidelines/chips.md), and [Page navigation](docs/guidelines/nav.md).

## Theme: palette and mode per device

tideline can save a palette and a mode (`system`, `light`, or `dark`) on each device, and apply them
before the page first appears, so the wrong mode never flashes.

1. Copy `node_modules/@tolerl1/tideline/dist/theme/theme-boot.js` into your public folder, and load it
   in `<head>` right after your stylesheet. Because it's a separate file, it works under a Content
   Security Policy that blocks inline scripts:

   ```html
   <meta name="theme-color" content="#ffffff" />
   <link rel="stylesheet" href="/styles.css" />
   <script src="/theme-boot.js" data-storage-key="my-app.theme"></script>
   ```

   Load it with a `<script>` tag, don't import it: an import runs too late to stop the flash, and can't
   read `data-storage-key`.

   The script sets `data-theme` and `data-palette` from the saved choice, and colors the browser's bar
   with `--card`.

   If your app is served under a sub-path, such as `https://example.com/my-app/`, `/theme-boot.js`
   points outside it. Load it by a relative path, such as `./theme-boot.js`, or through your bundler's
   base path, as the [example app](examples/basic/index.html) does. Some bundlers, Vite among them, add
   their stylesheet at the end of `<head>`, after the script: check the built page, since the script
   reads `--card` and must come after the stylesheet. The example's
   [`vite.config.ts`](examples/basic/vite.config.ts) moves it there.

2. When your app starts, call `startTheme` with the same key. In `system` mode, the theme then follows
   the device's setting as it changes:

   ```ts
   import { startTheme } from "@tolerl1/tideline";

   startTheme({ storageKey: "my-app.theme" });
   ```

3. To read and change the choice in React, use the `useTheme` hook:

   ```tsx
   import { Field, Select, useTheme } from "@tolerl1/tideline";

   function AppearancePicker() {
     const [choice, setChoice] = useTheme();
     return (
       <Field label="Mode">
         <Select
           value={choice.mode}
           onChange={(event) =>
             setChoice({ ...choice, mode: event.target.value as "system" | "light" | "dark" })
           }
         >
           <option value="system">Match device</option>
           <option value="light">Light</option>
           <option value="dark">Dark</option>
         </Select>
       </Field>
     );
   }
   ```

If you don't set a key, the script and `startTheme` both use `tideline.theme`. `useTheme` reads the saved
choice on the client, so in a server-rendered app, use it only in client components.

## Use Tailwind CSS

To get Tailwind CSS v4 utilities such as `bg-card`, `text-accent-text`, and `rounded-lg`, import the
optional theme after the tokens:

```css
@import "tailwindcss";
@import "@tolerl1/tideline/tokens.css";
@import "@tolerl1/tideline/tailwind.css";
```

## Help coding agents use it

The package includes its guidelines, the example app's code and a short
[guide for coding agents](docs/agent-guide.md), so what an agent reads always matches the version you
installed. Agents don't look in `node_modules` by themselves. To point them there, add this to your app's
`AGENTS.md`, or to the instructions file your agent reads:

```md
## UI

This app uses the `@tolerl1/tideline` design system. Before you build or change any UI, read
`node_modules/@tolerl1/tideline/docs/agent-guide.md` and the pages it names for the job. They match the
installed version. In a monorepo, look in the `node_modules` of the app's own folder.
```

tideline has no install script and never changes your app's files.

## Develop

To work on tideline itself, use Node.js 26, as set in `.nvmrc`, and the pnpm version that's pinned in
`package.json`.

1. Install the dependencies. This also builds `dist/`:

   ```sh
   pnpm install
   ```

2. Install the browsers that the tests use:

   ```sh
   pnpm exec playwright install --with-deps --only-shell chromium webkit
   ```

3. Start Storybook at `http://localhost:6006`:

   ```sh
   pnpm storybook
   ```

4. Before you push, run every check that uses Chromium:

   ```sh
   pnpm check
   ```

The following table lists the other commands:

| Command                    | What it does                                               |
| -------------------------- | ---------------------------------------------------------- |
| `pnpm build`               | Compiles `src/` to `dist/` and copies the CSS              |
| `pnpm format`              | Formats every file                                         |
| `pnpm test`                | Runs the Node.js tests, and the browser tests in Chromium  |
| `pnpm test:webkit`         | Runs the browser tests in WebKit, Safari's engine          |
| `pnpm test:iphone`         | Runs the browser tests in WebKit as an iPhone              |
| `pnpm test:catalog`        | Checks the built Storybook and example in Chromium         |
| `pnpm test:catalog:webkit` | Checks the built Storybook and example in WebKit           |
| `pnpm build-example`       | Packs the package and builds `examples/basic` from it      |
| `pnpm example:install`     | Refreshes the example's lockfile after a dependency change |

Each test command starts one browser with at most four workers. Run them one at a time.

On every pull request, CI runs all of these checks in two jobs: `ci` checks the code and runs the tests,
and `build` builds the package, the example and Storybook and checks them.

A merge doesn't publish anything by itself: its title decides what goes in the next release. A `fix` or
`perf` title asks for a patch version, `feat` a minor version, and a `!` before the colon, such as
`feat!: …`, a major version. Other types, such as `docs`, don't release. The owner starts a release from
Actions → Release → Run workflow on `main`. It publishes one version for every merge since the last
one, with their changelog. Tick Dry run to see the next version and its changelog without publishing.

## License

tideline is available under the [MIT License](LICENSE).
