// A catalog check leaves nothing running, however it ends: a browser left open keeps using memory.
import { execFileSync, spawn } from "node:child_process";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const root = join(import.meta.dirname, "..", "..");

/** Every running process below one, as ids. */
function descendants(of: number): number[] {
  const rows = execFileSync("ps", ["-eo", "pid=,ppid="], { encoding: "utf8" })
    .trim()
    .split("\n")
    .map((row) => row.trim().split(/\s+/).map(Number));
  const below = (parent: number): number[] => {
    const children = rows.filter(([, ppid]) => ppid === parent).map(([pid = 0]) => pid);
    return children.concat(children.flatMap(below));
  };
  return below(of);
}

/** The command lines of those of `pids` still running. */
function running(pids: Iterable<number>): string[] {
  const wanted = new Set(pids);
  return execFileSync("ps", ["-eo", "pid=,stat=,args="], { encoding: "utf8" })
    .split("\n")
    .filter((row) => {
      const [pid, state = ""] = row.trim().split(/\s+/);
      return wanted.has(Number(pid)) && !state.startsWith("Z");
    });
}

describe("a catalog check", () => {
  it.each([
    { how: "passes", args: [], interrupt: false, ok: true },
    { how: "fails", args: ["--testTimeout=300"], interrupt: false, ok: false },
    { how: "is interrupted", args: [], interrupt: true, ok: false },
  ])("closes its browser and server when it $how", async ({ args, interrupt, ok }) => {
    const run = spawn(
      process.execPath,
      [
        join(root, "node_modules", "vitest", "vitest.mjs"),
        "run",
        "--config",
        "vitest.catalog.config.ts",
        "docs-pages",
        "-t",
        "fill their frame",
        ...args,
      ],
      // Its own process group, so it can be interrupted the way Ctrl+C does.
      { cwd: root, detached: true, stdio: "ignore" },
    );
    const { pid } = run;
    if (pid === undefined) {
      throw new Error("the check didn't start");
    }
    const ended = new Promise<number | null>((resolve) => {
      run.on("exit", resolve);
    });
    const seen = new Set<number>([pid]);
    let sawBrowser = false;
    const watch = setInterval(() => {
      for (const child of descendants(pid)) {
        seen.add(child);
      }
      sawBrowser ||= running(seen).some((row) => row.includes("ms-playwright"));
    }, 50);
    try {
      await expect.poll(() => sawBrowser, { timeout: 30_000 }).toBe(true);
      if (interrupt) {
        process.kill(-pid, "SIGINT");
      }
      expect((await ended) === 0).toBe(ok);
      await expect.poll(() => running(seen), { timeout: 10_000 }).toEqual([]);
    } finally {
      clearInterval(watch);
      if (run.exitCode === null && run.signalCode === null) {
        process.kill(-pid, "SIGKILL");
      }
    }
  });
});
