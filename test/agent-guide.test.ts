// The entry page for coding agents (docs/agent-guide.md) names everything the package has, and which
// parts of the example not to copy. package.test.ts checks that it ships and that its links work.
import { globSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { describe, expect, it } from "vitest";

const root = join(import.meta.dirname, "..");
const read = (path: string): string => readFileSync(join(root, path), "utf8");
const guide = read("docs/agent-guide.md");
/** The guide on one line, so a phrase can cross a line break. */
const flat = guide.replaceAll(/\s+/g, " ");

/** A section's text, by its heading. */
function section(heading: string): string {
  return guide.split(`\n## ${heading}\n`)[1]?.split("\n## ")[0] ?? "";
}

/** Every component the package exports: its value exports from src/components/. */
const components = [
  ...read("src/index.ts").matchAll(/^export \{([^}]+)\} from "\.\/components\//gm),
]
  .flatMap(([, names]) => names?.split(",") ?? [])
  .map((name) => name.trim())
  .filter(Boolean);

describe("docs/agent-guide.md", () => {
  it("is short", () => {
    expect(guide.trimEnd().split("\n").length).toBeLessThanOrEqual(150);
  });

  it("links to every guideline", () => {
    const guidelines = globSync("docs/guidelines/*.md", { cwd: root }).map((path) =>
      basename(path),
    );
    expect(guidelines.length).toBeGreaterThan(40);
    expect(guidelines.filter((name) => !guide.includes(`](guidelines/${name})`))).toEqual([]);
  });

  it("names every exported component, beside the page to read for it", () => {
    const table = section("Which page to read");
    expect(components.length).toBeGreaterThan(30);
    expect(components.filter((name) => !table.includes(`\`${name}\``))).toEqual([]);
  });

  it("sends agents to the four pages for whole pages first", () => {
    const first = [...section("Before you build a page").matchAll(/^\d\. .*?\]\(([^)]+)\)/gm)];
    expect(first.map(([, link]) => link)).toEqual([
      "guidelines/layouts.md",
      "guidelines/spacing.md",
      "guidelines/choosing.md",
      "guidelines/feedback.md",
    ]);
  });

  it("says the rules that matter most", () => {
    for (const rule of [
      "Use the components.",
      "Never restyle or copy a component.",
      "Use tokens",
    ]) {
      expect(section("Rules")).toContain(`**${rule}`);
    }
  });

  it("covers styles, fonts, page basics, the theme and where the props are", () => {
    const { exports }: { exports: Record<string, unknown> } = JSON.parse(read("package.json"));
    const styles = [...section("Setup").matchAll(/@import "@tolerl1\/tideline\/([\w.-]+)";/g)].map(
      ([, name]) => name,
    );
    expect(styles).toEqual(["fonts.css", "tokens.css", "components.css"]);
    expect(styles.filter((name) => exports[`./${name}`] === undefined)).toEqual([]);
    // Page basics: tideline styles its components, not the page.
    for (const part of ["`body`", "](guidelines/layouts.md)", "](guidelines/nav.md)"]) {
      expect(section("Setup")).toContain(part);
    }
    for (const phrase of [
      "`viewport-fit=cover`",
      "`data-palette`",
      "`startTheme`",
      "`useTheme`",
      "`dist/index.d.ts`",
    ]) {
      expect(flat).toContain(phrase);
    }
    // The README's heading it sends people to.
    expect(flat).toContain('"Theme: palette and mode per device"');
    expect(read("README.md")).toContain("\n## Theme: palette and mode per device\n");
  });
});

describe("the agent guide on the example app (D-509)", () => {
  const text = section("The example app");
  const [learn = "", leaveOut = ""] = text.split("**Leave these out of your app.**");

  it("says of every source file whether to learn from it or leave it out", () => {
    const files = globSync("examples/basic/src/**/*.*", { cwd: root }).map((path) =>
      path.replace("examples/basic/", ""),
    );
    const demo = ["src/server.ts", "src/tasks.ts"];
    const useful = files.filter((path) => !demo.includes(path));
    expect(useful.length).toBeGreaterThan(5);
    expect(useful.filter((path) => !learn.includes(`[\`${path}\`]`))).toEqual([]);
    for (const path of demo) {
      expect(files).toContain(path);
      expect(learn).not.toContain(path);
      expect(leaveOut).toContain(`\`${path}\``);
    }
  });

  it("names each demo-only part, as the example's code has it", () => {
    const parts = {
      "Settings.tsx": ["Try the error states", "Make the next request fail"],
      "Tasks.tsx": ["Make the next request fail", "Reset sample tasks", "ResetTasks"],
      "TaskTable.tsx": ["By page", "As you scroll"],
      "Overview.tsx": ["Remind me about tasks due soon"],
      "../App.tsx": ["failNext"],
    };
    for (const [file, names] of Object.entries(parts)) {
      for (const name of names) {
        expect(leaveOut).toContain(name);
        expect(read(join("examples/basic/src/sections", file))).toContain(name);
      }
    }
  });
});
