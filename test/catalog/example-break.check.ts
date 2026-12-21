// Breaks the package the example installed (`pnpm build-example` first), and checks that the
// example's type check or build then fails: the reason the example is built in CI at all.
import { spawnSync } from "node:child_process";
import {
  mkdtempSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { chosenEngine } from "../engines.js";

const example = join(import.meta.dirname, "..", "..", "examples", "basic");
/** The installed copy of tideline, where pnpm put it. */
const installed = (): string =>
  realpathSync(join(example, "node_modules", "@tolerl1", "tideline", "dist"));

/** Runs one of the example's commands, and says whether it passed, with its output. */
function run(...args: string[]): { ok: boolean; output: string } {
  const { status, stdout, stderr } = spawnSync("pnpm", args, { cwd: example, encoding: "utf8" });
  return { ok: status === 0, output: `${stdout}${stderr}` };
}

/**
 * Runs `steps` with a file of the installed package replaced, or gone with `null`, then puts the
 * original back. The original is moved aside rather than edited, since pnpm may hard-link it to its
 * store.
 */
function withFile(path: string, content: string | null, steps: () => void): void {
  const aside = `${path}.original`;
  renameSync(path, aside);
  try {
    if (content !== null) {
      writeFileSync(path, content);
    }
    steps();
  } finally {
    rmSync(path, { force: true });
    renameSync(aside, path);
  }
}

// No browser here: the catalog's WebKit run would only repeat it.
describe.skipIf(chosenEngine() !== "chromium")("the example, on a broken package", () => {
  it("builds on the package as it is", () => {
    const out = mkdtempSync(join(tmpdir(), "tideline-example-out-"));
    try {
      expect(run("run", "typecheck").ok).toBe(true);
      expect(run("exec", "vite", "build", "--outDir", out, "--emptyOutDir").ok).toBe(true);
    } finally {
      rmSync(out, { recursive: true, force: true });
    }
  });

  it("fails its type check when an export it uses is gone", () => {
    const types = join(installed(), "index.d.ts");
    const without = readFileSync(types, "utf8").replace(/^export \{ DataTable \} from .*$/m, "");
    expect(without).not.toContain("export { DataTable }");
    withFile(types, without, () => {
      const { ok, output } = run("run", "typecheck");
      expect(ok).toBe(false);
      expect(output).toContain("DataTable");
    });
  });

  it("fails its build when a stylesheet it imports is gone", () => {
    const out = mkdtempSync(join(tmpdir(), "tideline-example-out-"));
    try {
      withFile(join(installed(), "components.css"), null, () => {
        const { ok, output } = run("exec", "vite", "build", "--outDir", out, "--emptyOutDir");
        expect(ok).toBe(false);
        expect(output).toContain("components.css");
      });
    } finally {
      rmSync(out, { recursive: true, force: true });
    }
  });
});
