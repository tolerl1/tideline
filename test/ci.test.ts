// Guards the CI workflow's cost and safety settings, which nothing else would notice breaking.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const ci = readFileSync(join(import.meta.dirname, "..", ".github", "workflows", "ci.yml"), "utf8");

/** The steps of the check job, each as its own block of text. */
const steps = ci.split(/\n(?= {6}- )/).slice(1);

describe("the CI workflow", () => {
  it("runs on pull requests only, read-only, cancelling superseded runs", () => {
    expect(ci).toMatch(/^on:\n {2}pull_request:\n\n/m);
    expect(ci).toMatch(/^permissions: read-all$/m);
    expect(ci).toMatch(/cancel-in-progress: true/);
  });

  it("pins every action to a full commit SHA", () => {
    const uses = [...ci.matchAll(/uses: (\S+)/g)].map(([, action = ""]) => action);
    expect(uses.length).toBeGreaterThan(0);
    expect(uses.filter((action) => !/@[\da-f]{40}$/.test(action))).toEqual([]);
  });

  it("installs both browsers' system libraries whether or not the browser cache hits", () => {
    const miss = steps.find((step) => step.includes("cache-hit != 'true'"));
    const hit = steps.find((step) => step.includes("cache-hit == 'true'"));
    expect(miss).toMatch(/playwright install --with-deps --only-shell chromium webkit$/m);
    expect(hit).toMatch(/playwright install-deps chromium webkit$/m);
  });

  it("caches both browsers under a key of their own", () => {
    expect(ci).toMatch(/key: playwright-chromium-webkit-/);
  });

  it("runs the check, then the other engines one after another, once the browsers are ready", () => {
    expect(ci.match(/^ {2}\w+:\n {4}runs-on:/gm)).toHaveLength(1);
    const commands = steps.slice(-4).map((step) => /- run: (.+)/.exec(step)?.[1]);
    expect(commands).toEqual([
      "pnpm check",
      "pnpm test:webkit",
      "pnpm test:iphone",
      "pnpm test:catalog:webkit",
    ]);
  });
});
