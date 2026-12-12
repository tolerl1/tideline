# tideline

A personal design system: domain-neutral design tokens, two palettes (Olympic Coast and Puget
Sound, each with light and dark modes), React components that use semantic tokens only, and usage
guidelines.

> Status: early. The foundation is in place; tokens, components and the Storybook catalog land
> feature by feature (see [docs/PLAN.md](docs/PLAN.md)).

## Install in an app

tideline isn't on a registry yet. Install it straight from GitHub; the `prepare` script builds it
during install:

```sh
pnpm add github:tolerl1/tideline   # or: npm install github:tolerl1/tideline
```

The package name is `@tolerl1/tideline`.

## Develop

Develop on Node 26 (see `.nvmrc`); apps installing the package need Node 22 or newer and pnpm 12 (the exact version is pinned in `package.json`).

```sh
pnpm install     # also builds dist/ through the prepare script
pnpm build       # compile src/ to dist/ and copy the CSS
pnpm test        # run the tests
pnpm format      # format everything with oxfmt
pnpm check       # everything CI runs: format check, lint, type check, build, tests
```

Run `pnpm check` before pushing. CI runs the same command on every pull request.

## License

[MIT](LICENSE)
