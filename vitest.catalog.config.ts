// Checks the built catalog's docs pages (`pnpm build-storybook` first), one page at a time.
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["test/catalog/**/*.check.ts"],
    maxWorkers: 1,
    testTimeout: 60_000,
    hookTimeout: 60_000,
    // Room for two of the example's fake server's round trips (up to 600 ms each) and the redraw, on a
    // busy CI machine: the default is one second.
    expect: { poll: { timeout: 5000 } },
  },
});
