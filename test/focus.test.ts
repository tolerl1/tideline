// Every focus move goes through `moveFocus`, which decides whether its ring shows (D-452): a bare
// `.focus()` would show one after a tap in Safari.
import { globSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";

const src = join(import.meta.dirname, "..", "src");

/** The lines that call `.focus(` in code, not in a comment. */
function bareCalls(code: string): string[] {
  return code
    .split("\n")
    .filter((line) => !/^\s*(\/\/|\/?\*)/.test(line))
    .filter((line) => /\.focus\(/.test(line))
    .map((line) => line.trim());
}

it("finds a bare call, and not a comment about one", () => {
  expect(bareCalls("button.focus();\nref.current?.focus({ preventScroll: true });")).toHaveLength(
    2,
  );
  expect(bareCalls("// never `.focus()`\n * `.focus()`\nmoveFocus(button);")).toEqual([]);
});

it("components move focus only through the helper", () => {
  const files = globSync("**/*.{ts,tsx}", { cwd: src }).filter(
    (file) => !file.includes(".browser.test.") && !file.endsWith(join("components", "focus.ts")),
  );
  expect(files.length).toBeGreaterThan(40);
  const found = files.flatMap((file) =>
    bareCalls(readFileSync(join(src, file), "utf8")).map((line) => `${file}: ${line}`),
  );
  expect(found).toEqual([]);
});
