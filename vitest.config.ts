import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["test/**/*.test.ts"],
    // The package test packs a real tarball, which takes a few seconds.
    testTimeout: 60_000,
  },
});
