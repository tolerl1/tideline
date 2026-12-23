// The README is the first thing people read, so its component table and requirements stay true.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import packageJson from "../package.json" with { type: "json" };

const root = join(import.meta.dirname, "..");
const readme = readFileSync(join(root, "README.md"), "utf8");
const index = readFileSync(join(root, "src", "index.ts"), "utf8");

/** A section's text, by its heading, with line breaks as spaces. */
function section(heading: string): string {
  const text = readme.split(`\n## ${heading}\n`)[1]?.split("\n## ")[0] ?? "";
  return text.replaceAll(/\s+/g, " ");
}

/** Every component the package exports: its value exports from src/components/. */
const components = [...index.matchAll(/^export \{([^}]+)\} from "\.\/components\//gm)]
  .flatMap(([, names]) => names?.split(",") ?? [])
  .map((name) => name.trim())
  .filter(Boolean);

/** Alphabetical order. */
const byName = (a = "", b = ""): number => a.localeCompare(b);

/** The component table's rows: the components each one names, what it says, and its link. */
const rows = [...readme.matchAll(/^\| (`[A-Z].*?) +\| (.+?) +\| \[[^\]]+\]\(([^)]+)\) +\|$/gm)].map(
  ([, names = "", use = "", link = ""]) => ({
    names: [...names.matchAll(/`(\w+)`/g)].map(([, name]) => name),
    use,
    link,
  }),
);

describe("README.md", () => {
  it("lists every exported component once, with what it's for", () => {
    expect(components.length).toBeGreaterThan(20);
    expect(rows.flatMap(({ names }) => names).toSorted(byName)).toEqual(
      components.toSorted(byName),
    );
    expect(rows.filter(({ use }) => use.length < 10)).toEqual([]);
  });

  it("links only to files that exist", () => {
    const links = [...readme.matchAll(/\]\((?!https?:|#)([^)]+)\)/g)].map(([, link = ""]) => link);
    expect(links.length).toBeGreaterThan(rows.length);
    expect(links.filter((link) => !existsSync(join(root, link)))).toEqual([]);
    expect(rows.filter(({ link }) => !link.startsWith("docs/guidelines/"))).toEqual([]);
  });

  it("links to the guidelines for whole pages", () => {
    for (const name of ["layouts", "spacing", "choosing", "feedback", "charts", "not-included"]) {
      expect(readme).toContain(`](docs/guidelines/${name}.md)`);
    }
  });

  it("has one row per component page, linking to its own guideline", () => {
    expect(new Set(rows.map(({ link }) => link)).size).toBe(rows.length);
    expect(rows.filter(({ names }) => names.length > 1).map(({ names }) => names)).toEqual([
      ["ChoiceChip", "ChoiceChipGroup"],
      ["Input", "InputButton"],
      ["List", "ListRow"],
      ["Loading", "Skeleton"],
      ["StatRow", "StatTile"],
    ]);
  });

  it("keeps the shared guidelines that the README on npm links to", () => {
    for (const name of ["inputs", "selection", "chips", "nav"]) {
      expect(readme).toContain(`](docs/guidelines/${name}.md)`);
    }
  });

  it("links to the guide to choosing a control", () => {
    expect(readme).toContain("[Choosing a control](docs/guidelines/choosing.md)");
  });

  it("says tideline is on npm and links to the releases", () => {
    expect(readme).toMatch(/components are in place.*available on npm/s);
    expect(readme).toContain("](https://github.com/tolerl1/tideline/releases)");
    expect(readme).not.toMatch(/status: early|v0\.1\.0/i);
  });

  it("describes releases started by hand", () => {
    const text = readme.replaceAll(/\s+/g, " ");
    for (const phrase of [
      "A merge doesn't publish anything by itself: its title decides what goes in the next release.",
      "The owner starts a release from Actions → Release → Run workflow on `main`.",
      "one version for every merge since the last one",
      "Tick Dry run to see the next version and its changelog without publishing.",
    ]) {
      expect(text).toContain(phrase);
    }
    expect(text).not.toMatch(/when a pull request merges, its title decides whether/i);
  });

  it("shows the page's basic styles, which tideline leaves to the app", () => {
    for (const style of [
      "margin: 0;",
      "background: var(--background);",
      "color: var(--foreground);",
      "font-family: var(--font-sans);",
    ]) {
      expect(section("Use the tokens")).toContain(style);
    }
  });

  it("uses tideline's own Select in its theme sample", () => {
    expect(section("Theme: palette and mode per device")).toContain("<Select value={choice.mode}");
    expect(readme).not.toContain("<select");
  });

  it("links to Storybook by name", () => {
    expect(readme).toMatch(/^\*\*Storybook:\*\* https:\/\/tolerl1\.github\.io\/tideline\/ \w/m);
    // Once, not counting the example app below it.
    expect(readme.split(/https:\/\/tolerl1\.github\.io\/tideline\/(?!example\/)/)).toHaveLength(2);
  });

  it("links to the live example app and its code", () => {
    expect(readme).toMatch(
      /^\*\*Example app:\*\* https:\/\/tolerl1\.github\.io\/tideline\/example\/ \w/m,
    );
    expect(readme).toContain("](examples/basic)");
  });

  it("says how to load the theme boot script under a sub-path, as the example does", () => {
    const steps = section("Theme: palette and mode per device");
    expect(steps).toMatch(/served under a sub-path/);
    expect(steps).toContain("`./theme-boot.js`");
    expect(steps).toContain("](examples/basic/index.html)");
  });

  it("installs from npm, with a version badge, and no longer from GitHub", () => {
    expect(section("Install in an app")).toContain("pnpm add @tolerl1/tideline");
    expect(readme).toContain("](https://img.shields.io/npm/v/@tolerl1/tideline)");
    expect(readme).not.toMatch(/github:tolerl1|from GitHub|on a registry/i);
  });

  it("has a license badge, and no CI badge, which an unmerged pull request could turn red", () => {
    expect(readme).toMatch(/\[!\[[^\]]*MIT[^\]]*\]\(https:\/\/[^)]+\)\]\(LICENSE\)/);
    expect(readme).not.toContain("badge.svg");
  });

  it("names the React peer dependency and the oldest supported browsers", () => {
    const requirements = section("Requirements");
    expect(packageJson.peerDependencies).toEqual({ react: "^19", "react-dom": "^19" });
    for (const phrase of ["React 19", "`react-dom`", "peer dependencies"]) {
      expect(requirements).toContain(phrase);
    }
    for (const version of ["Chrome and Edge 120", "Firefox 125", "Safari 17"]) {
      expect(requirements).toContain(version);
    }
    expect(requirements).toMatch(/menus, popovers and tooltips use simpler fallbacks/i);
  });

  it("keeps app requirements out of Develop", () => {
    expect(section("Requirements")).toContain("any package manager");
    expect(section("Requirements")).not.toMatch(/Node\.js|pnpm/);
    expect(section("Develop")).toContain("Node.js 26");
    expect(section("Develop")).not.toMatch(/\bapps?\b|22/);
  });
});
