// Test runs stay light: one browser engine at a time, and a fixed cap on workers (D-124).
import { afterEach, describe, expect, it, vi } from "vitest";
import manifest from "../package.json" with { type: "json" };
import { ENGINES, chosenEngine } from "./engines.js";

const { scripts } = manifest;

/** The real Vitest config, as a run with this `TIDELINE_BROWSER` would load it. */
async function configFor(engine: string) {
  vi.stubEnv("TIDELINE_BROWSER", engine);
  vi.resetModules();
  const { default: config } = await import("../vitest.config.js");
  const browsers = JSON.stringify(config).matchAll(/"browser":"(\w+)"/g);
  return { maxWorkers: config.test?.maxWorkers, browsers: [...browsers].map(([, name]) => name) };
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("a test run", () => {
  it.each([
    ["", "chromium"],
    ["chromium", "chromium"],
    ["webkit", "webkit"],
    ["iphone", "webkit"],
  ])(
    "with TIDELINE_BROWSER=%o starts one browser and at most 4 workers",
    async (engine, browser) => {
      expect(await configFor(engine)).toEqual({ maxWorkers: 4, browsers: [browser] });
    },
  );

  it("uses Chromium unless told otherwise, and refuses an unknown engine", () => {
    expect(chosenEngine("")).toBe("chromium");
    expect(ENGINES.map((engine) => chosenEngine(engine))).toEqual([...ENGINES]);
    expect(() => chosenEngine("all")).toThrow(/Use one of: chromium, webkit, iphone/);
  });

  it("has a script per engine, and none that starts Storybook's server", () => {
    expect(scripts.test).toBe("vitest run");
    expect(scripts["test:webkit"]).toMatch(/^TIDELINE_BROWSER=webkit vitest run/);
    expect(scripts["test:iphone"]).toMatch(/^TIDELINE_BROWSER=iphone vitest run/);
    expect(scripts.check).not.toMatch(/webkit|iphone/);
    const tests = Object.entries(scripts).filter(([name]) => /^(test|check)/.test(name));
    expect(tests.filter(([, command]) => /storybook dev|pnpm run storybook/.test(command))).toEqual(
      [],
    );
  });
});
