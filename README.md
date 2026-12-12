# tideline

A personal design system: domain-neutral design tokens, two palettes (Olympic Coast and Puget
Sound, each with light and dark modes), React components that use semantic tokens only, and usage
guidelines.

> Status: early. Tokens and palettes are in place; components and the Storybook catalog land
> feature by feature (see [docs/PLAN.md](docs/PLAN.md)).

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
pnpm test        # run the Node and browser tests
pnpm format      # format everything with oxfmt
pnpm check       # everything CI runs: format check, lint, type check, build, tests
```

Browser tests run in Playwright's headless Chromium. Install it once with
`pnpm exec playwright install --with-deps --only-shell chromium`.

Run `pnpm check` before pushing. CI runs the same command on every pull request.

## License

[MIT](LICENSE)
