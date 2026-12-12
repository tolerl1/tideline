// Guards the repo-level settings that every feature relies on.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const root = join(import.meta.dirname, "..");
const read = (path: string): string => readFileSync(join(root, path), "utf8");

describe("the check command", () => {
  it("chains format check, lint, type check, build, Storybook build and tests so any failure fails it", () => {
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
      "pnpm run test",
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

describe("the agent settings", () => {
  it("turn off AI attribution and keep the factory plugin enabled", () => {
    expect(JSON.parse(read(".claude/settings.json"))).toMatchObject({
      attribution: { commit: "", pr: "", sessionUrl: false },
      enabledPlugins: { "factory@claude-factory": true },
    });
  });
});
