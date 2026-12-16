// Guards the CI workflow's cost and safety settings, which nothing else would notice breaking.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const github = join(import.meta.dirname, "..", ".github");
const ci = readFileSync(join(github, "workflows", "ci.yml"), "utf8");
const setup = readFileSync(join(github, "actions", "setup", "action.yml"), "utf8");

/** The text of each job, by its id. */
const jobs = Object.fromEntries(
  ci
    .slice(ci.indexOf("\njobs:\n"))
    .split(/\n(?= {2}\w+:\n)/)
    .slice(1)
    .map((text) => [/^ {2}(\w+):/.exec(text)?.[1], text]),
);
/** The commands a job runs, in order. */
const commands = (job = ""): string[] =>
  [...job.matchAll(/^ {6}- run: (.+)$/gm)].map(([, command = ""]) => command);

describe("the CI workflow", () => {
  it("runs on pull requests only, read-only, cancelling superseded runs", () => {
    expect(ci).toMatch(/^on:\n {2}pull_request:\n\n/m);
    expect(ci).toMatch(/^permissions: read-all$/m);
    expect(ci).toMatch(/cancel-in-progress: true/);
  });

  it("pins every action to a full commit SHA, or uses one of this repo's own", () => {
    const uses = [...`${ci}${setup}`.matchAll(/uses: (\S+)/g)].map(([, action = ""]) => action);
    expect(uses.length).toBeGreaterThan(0);
    expect(uses.filter((action) => !/^\.\/|@[\da-f]{40}$/.test(action))).toEqual([]);
  });

  it("has two jobs, named for the checks that main requires", () => {
    expect(Object.keys(jobs)).toEqual(["ci", "build"]);
    expect(jobs["ci"]).toMatch(/^ {4}name: ci$/m);
    expect(jobs["build"]).toMatch(/^ {4}name: Build$/m);
  });

  it("checks the code and runs every test in ci, one engine after another", () => {
    expect(commands(jobs["ci"])).toEqual([
      "pnpm format:check",
      "pnpm lint",
      "pnpm typecheck",
      "pnpm test",
      "pnpm test:webkit",
      "pnpm test:iphone",
    ]);
  });

  it("builds the package and the catalog, then checks the catalog, in Build", () => {
    expect(commands(jobs["build"])).toEqual([
      "pnpm build",
      "pnpm build-storybook",
      "pnpm test:catalog",
      "pnpm test:catalog:webkit",
    ]);
  });

  it("passes no files between the jobs", () => {
    expect(ci).not.toMatch(/-artifact@|needs:/);
  });
});

describe("the shared setup", () => {
  const steps = setup.split(/\n(?= {4}- )/).slice(1);

  it("is used by both jobs, and caches pnpm and both browsers", () => {
    expect(jobs["ci"]).toContain("uses: ./.github/actions/setup");
    expect(jobs["build"]).toContain("uses: ./.github/actions/setup");
    expect(setup).toMatch(/cache: pnpm/);
    expect(setup).toMatch(/key: playwright-chromium-webkit-/);
  });

  it("installs both browsers' system libraries whether or not the browser cache hits", () => {
    const miss = steps.find((step) => step.includes("cache-hit != 'true'"));
    const hit = steps.find((step) => step.includes("cache-hit == 'true'"));
    expect(miss).toMatch(/playwright install --with-deps --only-shell chromium webkit$/m);
    expect(hit).toMatch(/playwright install-deps chromium webkit$/m);
  });
});
