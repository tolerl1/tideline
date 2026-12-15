// Checks the built catalog's docs pages (`pnpm build-storybook` first), one page at a time.
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["test/catalog/**/*.check.ts"],
    maxWorkers: 1,
    testTimeout: 60_000,
    hookTimeout: 60_000,
  },
});
