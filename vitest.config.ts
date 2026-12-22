import { playwright } from "@vitest/browser-playwright";
import { devices } from "playwright";
import { defineConfig } from "vitest/config";
import { browserCommands } from "./test/browser-commands.js";
import { MAX_WORKERS, chosenEngine } from "./test/engines.js";
import { isLateRun } from "./test/late.js";

// One engine per run, from TIDELINE_BROWSER (see test/engines.ts).
const engine = chosenEngine();
// A late run makes the browser's late events later still (see test/late.ts).
const late = isLateRun();
const { defaultBrowserType: _, ...iphone } = devices["iPhone 15"];

export default defineConfig({
  test: {
    maxWorkers: MAX_WORKERS,
    projects: [
      {
        test: {
          name: "node",
          include: ["test/**/*.test.ts"],
          exclude: ["**/*.browser.test.ts"],
          // The package test packs a real tarball, which takes a few seconds.
          testTimeout: 60_000,
        },
      },
      {
        test: {
          name: "browser",
          include: [
            "src/**/*.browser.test.{ts,tsx}",
            "stories/**/*.browser.test.{ts,tsx}",
            ...(late ? ["test/late.browser.test.ts"] : []),
          ],
          setupFiles: [...(late ? ["test/late-setup.ts"] : []), "test/browser-setup.ts"],
          // How long `expect.poll` and `expect.element` retry; a busy CI machine can need it.
          expect: { poll: { timeout: 5000 } },
          browser: {
            enabled: true,
            headless: true,
            provider: playwright(engine === "iphone" ? { contextOptions: iphone } : {}),
            instances: [{ browser: engine === "chromium" ? "chromium" : "webkit" }],
            commands: browserCommands,
          },
        },
      },
    ],
  },
});
