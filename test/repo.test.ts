// Guards the repo-level settings that every feature relies on.
import { globSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const root = join(import.meta.dirname, "..");
const read = (path: string): string => readFileSync(join(root, path), "utf8");

describe("the check command", () => {
  it("chains format check, lint, type check, build, Storybook build, the example's build and tests so any failure fails it", () => {
    const manifest: unknown = JSON.parse(read("package.json"));
    const scripts =
      typeof manifest === "object" && manifest !== null && "scripts" in manifest
        ? manifest.scripts
        : undefined;
    const check =
      typeof scripts === "object" && scripts !== null && "check" in scripts
        ? scripts.check
        : undefined;
    expect(typeof check).toBe("string");
    const steps = String(check)
      .split("&&")
      .map((step) => step.trim());
    expect(steps).toEqual([
      "pnpm run format:check",
      "pnpm run lint",
      "pnpm run typecheck",
      "pnpm run build",
      "pnpm run build-storybook",
      "pnpm run build-example",
      "pnpm run test",
      "pnpm run test:late",
      "pnpm run test:catalog",
    ]);
  });
});

describe("the dependency cooldown", () => {
  it("refuses package versions public for less than 7 days", () => {
    expect(read("pnpm-workspace.yaml")).toMatch(/^minimumReleaseAge: 10080$/m);
  });
});

describe("dependency install scripts", () => {
  it("decides esbuild's install script, so installs in CI don't fail on an undecided build", () => {
    expect(read("pnpm-workspace.yaml")).toMatch(/^allowBuilds:\n {2}esbuild: false$/m);
  });
});

describe("the old name of PickerChip", () => {
  it("is only in the history: DECISIONS.md, docs/PLAN.md and docs/features/", () => {
    const files = globSync(
      ["*.md", "{src,stories,test,scripts,.storybook}/**/*.*", "docs/guidelines/*.md"],
      { cwd: root },
    ).filter((file) => file !== "DECISIONS.md");
    expect(files.length).toBeGreaterThan(100);
    expect(files).toContain("README.md");
    // The brackets keep this file from matching itself.
    const old = /menu[C]hip|menu[- ][c]hip/i;
    expect(files.filter((file) => old.test(file) || old.test(read(file)))).toEqual([]);
  });
});
