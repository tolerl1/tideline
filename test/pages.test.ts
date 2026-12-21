// Guards the Pages workflow's triggers and permissions: it should deploy only when Storybook
// changes, and only its deploy job may write to Pages.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const workflow = readFileSync(
  join(import.meta.dirname, "..", ".github", "workflows", "pages.yml"),
  "utf8",
);

/** The text of one top-level job. */
function job(name: string): string {
  const start = workflow.indexOf(`\n  ${name}:\n`);
  const next = workflow.slice(start + 1).search(/\n {2}\w[\w-]*:\n/);
  return next === -1 ? workflow.slice(start) : workflow.slice(start, start + 1 + next);
}

describe("the Pages workflow", () => {
  it("runs only on pushes to main that touch Storybook or example files, or by hand", () => {
    const on = workflow.slice(workflow.indexOf("\non:\n"), workflow.indexOf("\npermissions:"));
    const paths = [...on.matchAll(/^ {6}- "(.+)"$/gm)].map(([, path]) => path);
    expect(paths).toEqual([
      "src/**",
      "stories/**",
      ".storybook/**",
      "docs/guidelines/**",
      "test/color.ts",
      "test/token-names.ts",
      "package.json",
      "pnpm-lock.yaml",
      "examples/**",
      "scripts/build-example.mjs",
      ".github/workflows/pages.yml",
    ]);
    expect(on).toMatch(/push:\n {4}branches: \[main\]/);
    expect(on).toMatch(/workflow_dispatch:/);
    expect(on).not.toMatch(/pull_request/);
  });

  it("names its jobs so neither is mistaken for CI's build check", () => {
    expect(job("build")).toMatch(/^ {4}name: build pages$/m);
    expect(job("deploy")).toMatch(/^ {4}name: deploy pages$/m);
  });

  it("is read-only except for the deploy job", () => {
    expect(workflow).toMatch(/^permissions: read-all$/m);
    expect(job("build")).not.toMatch(/permissions:/);
    expect(job("deploy")).toMatch(/permissions:\n {6}pages: write\n {6}id-token: write\n/);
    expect(job("deploy")).toMatch(/needs: build/);
  });

  it("caches pnpm and pins every action to a full commit SHA", () => {
    expect(job("build")).toMatch(/cache: pnpm/);
    const uses = [...workflow.matchAll(/uses: (\S+)/g)].map(([, action = ""]) => action);
    expect(uses.length).toBeGreaterThan(0);
    expect(uses.filter((action) => !/@[\da-f]{40}$/.test(action))).toEqual([]);
  });

  it("publishes the Storybook build, with the example app at example/", () => {
    const runs = [...job("build").matchAll(/^ {6}- run: (.+)$/gm)].map(([, command]) => command);
    expect(runs).toEqual([
      "pnpm install --frozen-lockfile",
      "pnpm run build-storybook",
      "pnpm run build-example",
      "cp -R examples/basic/dist storybook-static/example",
    ]);
    expect(job("build")).toMatch(/path: storybook-static/);
  });
});
