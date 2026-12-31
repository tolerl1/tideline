// Runs the real git-cliff with cliff.toml on throwaway repos. CI installs it; elsewhere these are
// skipped unless git-cliff is on the PATH.
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";

const config = join(import.meta.dirname, "..", "cliff.toml");
const installed = spawnSync("git-cliff", ["--version"]).status === 0;
const dirs: string[] = [];

afterEach(() => {
  for (const dir of dirs.splice(0)) {
    rmSync(dir, { recursive: true, force: true });
  }
});

/** A repo tagged v0.1.0 with these commits after it, and a way to run git-cliff there. */
function repo(...messages: string[]): (...args: string[]) => string {
  const cwd = mkdtempSync(join(tmpdir(), "tideline-cliff-"));
  dirs.push(cwd);
  const git = (...args: string[]): string =>
    execFileSync("git", ["-c", "user.name=Test", "-c", "user.email=test@example.com", ...args], {
      cwd,
      encoding: "utf8",
    });
  git("init", "--quiet");
  git("commit", "--quiet", "--allow-empty", "-m", "feat: start");
  git("tag", "v0.1.0");
  for (const message of messages) {
    git("commit", "--quiet", "--allow-empty", "-m", message);
  }
  return (...args) =>
    execFileSync("git-cliff", ["--config", config, ...args], {
      cwd,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    }).trim();
}

describe.skipIf(!installed && !process.env["CI"])("cliff.toml", () => {
  it.each([
    ["v0.1.1", ["fix: a"]],
    ["v0.1.1", ["perf: a"]],
    ["v0.2.0", ["feat(components): a"]],
    ["v0.2.0", ["fix: a", "feat: b", "docs: c"]],
    ["v1.0.0", ["feat!: a"]],
    ["v1.0.0", ["fix(theme)!: a"]],
    ["v1.0.0", ["chore!: a"]],
    ["v1.0.0", ["fix: a\n\nBREAKING CHANGE: b"]],
  ])("releases %s after %j", (version, messages) => {
    expect(repo(...messages)("--bumped-version", "--unreleased")).toBe(version);
  });

  it.each(["docs", "test", "ci", "build", "chore", "refactor(theme)"])(
    "doesn't release for %s",
    (type) => {
      expect(repo(`${type}: a`)("--bumped-version", "--unreleased")).toBe("v0.1.0");
    },
  );

  it("doesn't release for a title that isn't conventional", () => {
    expect(repo("Update a thing")("--bumped-version", "--unreleased")).toBe("v0.1.0");
  });

  it("writes a changelog of what changed for apps, breaking changes first", () => {
    const cliff = repo(
      "fix(theme): keep the mode (#3)",
      "docs: explain it (#4)",
      "feat(components): add a thing (#5)",
      "refactor!: drop the old name (#6)",
      "perf: draw less (#7)",
    );
    const notes = cliff("--tag", "v1.0.0", "--strip", "all", "v0.1.0..HEAD");
    expect(notes.replaceAll(/\n+/g, "\n")).toBe(
      [
        "### Breaking changes",
        "- Drop the old name (#6)",
        "### Added",
        "- Add a thing (#5)",
        "### Fixed",
        "- Keep the mode (#3)",
        "### Faster",
        "- Draw less (#7)",
      ].join("\n"),
    );
  });
});
