// The Release workflow's safety settings, and its two scripts run in a throwaway repo against
// stand-ins for npm, gh and git-cliff that record how they're called.
import { execFileSync, spawnSync } from "node:child_process";
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";

const root = join(import.meta.dirname, "..");
const read = (...path: string[]): string => readFileSync(join(root, ...path), "utf8");
const workflow = read(".github", "workflows", "release.yml");
const cliffAction = read(".github", "actions", "git-cliff", "action.yml");
const [planJob = "", publishJob = ""] = workflow
  .slice(workflow.indexOf("\n  plan:\n"))
  .split(/\n(?= {2}publish:\n)/);

describe("the Release workflow", () => {
  it("runs only when started by hand, one at a time, and is never cancelled halfway", () => {
    const on = workflow.slice(workflow.indexOf("\non:\n"), workflow.indexOf("\npermissions:"));
    expect(on).toMatch(/^on:\n {2}workflow_dispatch:\n/m);
    expect(on).not.toMatch(/^ {2}(push|pull_request|schedule|workflow_run|release):/m);
    expect(workflow).toMatch(/^# Publishes a new version to npm when the owner starts it/m);
    expect(workflow).toMatch(
      /^concurrency:\n {2}group: release\n {2}cancel-in-progress: false\n\n/m,
    );
  });

  it("has a dry-run checkbox, off by default, passed to the plan script through its environment", () => {
    expect(workflow).toMatch(
      /^ {4}inputs:\n {6}dry_run:\n {8}description: .+\n {8}type: boolean\n {8}default: false\n/m,
    );
    expect(planJob).toMatch(
      /^ {8}run: node scripts\/release-plan\.mjs\n {8}env:\n {10}DRY_RUN: \$\{\{ inputs\.dry_run \}\}$/m,
    );
    // Never pasted into a command line.
    expect([...workflow.matchAll(/run: (.+)/g)].map(([, line]) => line).join("\n")).not.toContain(
      "inputs.",
    );
  });

  it("lets only the publish job write, and only to npm and this repo", () => {
    expect(workflow).toMatch(/^permissions: read-all$/m);
    expect(planJob).not.toMatch(/permissions:|: write/);
    expect(publishJob).toMatch(
      /^ {4}permissions:\n {6}contents: write\n {6}id-token: write\n {4}steps:/m,
    );
  });

  it("publishes only when there's a version", () => {
    expect(publishJob).toMatch(/^ {4}needs: plan\n {4}if: needs\.plan\.outputs\.version != ''$/m);
  });

  it("installs nothing and builds nothing in the publish job", () => {
    const commands = [...publishJob.matchAll(/run: (.+)/g)].map(([, command]) => command);
    expect(commands).toEqual(["node scripts/release-publish.mjs"]);
    expect(publishJob).not.toContain("pnpm");
  });

  it("caches nothing, so a cache written elsewhere can't reach a release", () => {
    expect(workflow).not.toMatch(/cache: pnpm|actions\/cache|actions\/setup$/m);
    expect(workflow.match(/package-manager-cache: false/g)).toHaveLength(2);
  });

  it("stores no npm token and no registry setting, here or in the package", () => {
    const files = [
      ...readdirSync(join(root, ".github", "workflows")).map((name) =>
        read(".github", "workflows", name),
      ),
      read("package.json"),
      read("pnpm-workspace.yaml"),
      read("scripts", "release-publish.mjs"),
    ];
    for (const text of files) {
      expect(text).not.toMatch(/NPM_TOKEN|NODE_AUTH_TOKEN|_authToken|registry-url|publishConfig/i);
      expect(text).not.toContain("secrets.");
    }
    expect(existsSync(join(root, ".npmrc"))).toBe(false);
  });

  it("replaces the built files when all jobs run again", () => {
    expect(planJob).toMatch(/^ {10}overwrite: true$/m);
  });

  it("pins every action to a commit SHA and git-cliff to a checksum", () => {
    const uses = [...workflow.matchAll(/uses: (\S+)/g)].map(([, action = ""]) => action);
    expect(uses.length).toBeGreaterThan(0);
    expect(uses.filter((action) => !/^\.\/|@[\da-f]{40}$/.test(action))).toEqual([]);
    expect(cliffAction).toMatch(/SHA256: [\da-f]{64}$/m);
    expect(cliffAction).toContain("sha256sum --check --strict");
  });
});

const dirs: string[] = [];
afterEach(() => {
  for (const dir of dirs.splice(0)) {
    rmSync(dir, { recursive: true, force: true });
  }
});

/** A clone of a small repo whose main has two commits, the first tagged unless `tag` is false. */
function sandbox({ tag = true } = {}) {
  const dir = mkdtempSync(join(tmpdir(), "tideline-release-"));
  dirs.push(dir);
  const cwd = join(dir, "repo");
  const bin = join(dir, "bin");
  const log = join(dir, "log");
  mkdirSync(cwd);
  mkdirSync(bin);
  writeFileSync(log, "");
  const git = (...args: string[]): string =>
    execFileSync("git", ["-c", "user.name=Test", "-c", "user.email=test@example.com", ...args], {
      cwd,
      encoding: "utf8",
      stdio: "pipe",
    }).trim();
  const commit = (message: string): string => {
    git("commit", "--quiet", "--allow-empty", "-m", message);
    return git("rev-parse", "HEAD");
  };
  git("init", "--quiet", "--initial-branch=main");
  writeFileSync(join(cwd, "package.json"), '{ "name": "@sample/kit", "version": "0.0.0" }\n');
  git("add", "package.json");
  commit("feat: start");
  if (tag) {
    git("tag", "v0.1.0");
  }
  const first = commit("fix: a");
  git("remote", "add", "origin", cwd);

  return {
    first,
    commit,
    tag: (name: string) => git("tag", name),
    manifest: (): unknown => JSON.parse(readFileSync(join(cwd, "package.json"), "utf8")),
    status: () => git("rev-parse", "HEAD"),
    /** Points `origin` at a repository without a main, so its tip can't be read. */
    loseMain() {
      const empty = join(dir, "empty.git");
      git("init", "--quiet", "--bare", empty);
      git("remote", "set-url", "origin", empty);
    },
    /** A PATH with only node, git and the stand-ins, so a command without one can't start. */
    barePath() {
      for (const name of ["node", "git"]) {
        const real = execFileSync("sh", ["-c", `command -v ${name}`], { encoding: "utf8" }).trim();
        symlinkSync(real, join(bin, name));
      }
      return bin;
    },
    /** Runs a script with stand-in commands; each is the body of a shell script. */
    run(script: string, env: Record<string, string>, commands: Record<string, string>) {
      for (const [name, body] of Object.entries(commands)) {
        const file = join(bin, name);
        writeFileSync(file, `#!/bin/sh\necho "${name} $*" >> "${log}"\n${body}\n`);
        chmodSync(file, 0o755);
      }
      const output = join(dir, "output");
      writeFileSync(output, "");
      const summary = join(dir, "summary");
      writeFileSync(summary, "");
      const { status, stdout, stderr } = spawnSync("node", [join(root, "scripts", script)], {
        cwd,
        encoding: "utf8",
        env: {
          ...process.env,
          PATH: `${bin}${delimiter}${process.env["PATH"]}`,
          GITHUB_OUTPUT: output,
          GITHUB_STEP_SUMMARY: summary,
          GITHUB_REF: "refs/heads/main",
          ...env,
        },
      });
      return {
        status,
        stdout,
        stderr,
        output: readFileSync(output, "utf8"),
        summary: readFileSync(summary, "utf8"),
        calls: readFileSync(log, "utf8").trim().split("\n").filter(Boolean),
      };
    },
  };
}

/** The changelog the git-cliff stand-in writes. */
const NOTES = "### Fixed\n\n- A";

/** Runs the plan script on a commit, with git-cliff answering `next` and writing NOTES. */
const runPlan = (
  repo: ReturnType<typeof sandbox>,
  sha: string,
  next = "v0.1.1",
  env: Record<string, string> = {},
) =>
  repo.run(
    "release-plan.mjs",
    { GITHUB_SHA: sha, ...env },
    {
      "git-cliff": `if [ "$1" = --bumped-version ]; then echo ${next}; else printf '${NOTES.replaceAll("\n", "\\n")}\\n'; fi`,
    },
  );

describe("release-plan.mjs", () => {
  it("gives the next version without its v", () => {
    const repo = sandbox();
    expect(runPlan(repo, repo.first)).toMatchObject({ status: 0, output: "version=0.1.1\n" });
  });

  it("writes the version and its changelog to the summary", () => {
    const repo = sandbox();
    const result = runPlan(repo, repo.first);
    expect(result.summary).toBe(`Next version: 0.1.1\n\n${NOTES}\n`);
    // The same command and range the publish script writes the release notes with.
    expect(result.calls).toEqual([
      "git-cliff --bumped-version --unreleased",
      `git-cliff --tag v0.1.1 --strip all v0.1.0..${repo.first}`,
    ]);
  });

  it("gives none when nothing warrants a release, and says why in the summary", () => {
    const repo = sandbox();
    const result = runPlan(repo, repo.first, "v0.1.0");
    expect(result).toMatchObject({ status: 0, output: "version=\n" });
    expect(result.summary).toBe("No release: nothing since v0.1.0 warrants a release.\n");
  });

  it("gives none before the first version tag, without asking git-cliff", () => {
    const repo = sandbox({ tag: false });
    const result = runPlan(repo, repo.first);
    expect(result).toMatchObject({ status: 0, output: "version=\n", calls: [] });
    expect(result.summary).toContain("No release: there's no version tag yet");
  });

  it("gives none when main has moved on", () => {
    const repo = sandbox();
    repo.commit("fix: newer");
    const result = runPlan(repo, repo.first);
    expect(result).toMatchObject({ status: 0, output: "version=\n", calls: [] });
    expect(result.summary).toBe(
      "No release: main has moved on, so start a new run to release its newer commit.\n",
    );
  });

  it("fails when it can't read the tip of main", () => {
    const repo = sandbox();
    repo.loseMain();
    const result = runPlan(repo, repo.first);
    expect(result).toMatchObject({ status: 1, output: "", summary: "", calls: [] });
    expect(result.stderr).toContain("Couldn't read the tip of main.");
  });

  it.each([
    ["a branch", "refs/heads/feature", "refs/heads/feature"],
    ["a tag", "refs/tags/v0.1.0", "refs/tags/v0.1.0"],
    ["unset", "", "an unknown ref"],
  ])("refuses to run anywhere but main: %s", (_, ref, named) => {
    const repo = sandbox();
    const result = runPlan(repo, repo.first, "v0.1.1", { GITHUB_REF: ref });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain(`Start a release from main, not ${named}.`);
    expect(result).toMatchObject({ output: "", summary: "", calls: [] });
  });

  it("a dry run shows the version and changelog but gives no version", () => {
    const repo = sandbox();
    const result = runPlan(repo, repo.first, "v0.1.1", { DRY_RUN: "true" });
    expect(result).toMatchObject({ status: 0, output: "version=\n" });
    expect(result.summary).toBe(
      `Dry run: nothing was published.\n\nNext version: 0.1.1\n\n${NOTES}\n`,
    );
  });

  it("a dry run with nothing to release says so", () => {
    const repo = sandbox();
    const result = runPlan(repo, repo.first, "v0.1.0", { DRY_RUN: "true" });
    expect(result).toMatchObject({ status: 0, output: "version=\n" });
    expect(result.summary).toBe(
      "Dry run: nothing was published.\n\nNo release: nothing since v0.1.0 warrants a release.\n",
    );
  });

  it("prints to the log only when there's no summary page", () => {
    const repo = sandbox();
    const result = runPlan(repo, repo.first, "v0.1.1", { GITHUB_STEP_SUMMARY: "" });
    expect(result).toMatchObject({ status: 0, output: "version=0.1.1\n", summary: "" });
    expect(result.stdout).toContain("Next version: 0.1.1");
  });

  it("fails on a version it can't read", () => {
    const repo = sandbox();
    expect(runPlan(repo, repo.first, "0.1.1").status).toBe(1);
  });
});

/** What npm says about a version published from this commit. */
const published = (commit: string): string =>
  `echo '{ "version": "0.1.1", "gitHead": "${commit}" }'`;
/** The calls that publish or tag something. */
const changes = (calls: string[]): string[] =>
  calls.filter((call) => /^(npm publish|gh release create)/.test(call));
const create = (commit: string): string =>
  `gh release create v0.1.1 --target ${commit} --title v0.1.1 --notes-file -`;

describe("release-publish.mjs", () => {
  const notFound = "echo 'npm error code E404' >&2; exit 1";
  const noRelease = "echo 'release not found' >&2; exit 1";
  function publish(
    repo: ReturnType<typeof sandbox>,
    { sha = repo.first, npm = "11.21.3", view = notFound, release = noRelease, publishes = ":" },
  ) {
    // `npm pkg set` runs for real; nothing else reaches npm or GitHub.
    const realNpm = execFileSync("sh", ["-c", "command -v npm"], { encoding: "utf8" }).trim();
    return repo.run(
      "release-publish.mjs",
      { GITHUB_SHA: sha, VERSION: "0.1.1" },
      {
        npm: `case "$1" in --version) echo ${npm};; view) ${view};; pkg) "${realNpm}" "$@";; publish) ${publishes};; esac`,
        gh: `case "$2" in view) ${release};; create) cat > notes.txt;; esac`,
        "git-cliff": "echo '- A fix'",
      },
    );
  }
  it("publishes, then tags the commit with a release that holds the changelog", () => {
    const repo = sandbox();
    const result = publish(repo, {});
    expect(result.stderr).toBe("");
    expect(changes(result.calls)).toEqual([
      "npm publish --ignore-scripts --access public",
      create(repo.first),
    ]);
    expect(result.calls).toContain(`git-cliff --tag v0.1.1 --strip all v0.1.0..${repo.first}`);
    expect(repo.manifest()).toMatchObject({ version: "0.1.1", gitHead: repo.first });
    expect(repo.status()).toBe(repo.first);
  });

  it("lists the changes since the version before when its own tag is already there", () => {
    const repo = sandbox();
    repo.tag("v0.1.1");
    const result = publish(repo, { view: published(repo.first) });
    expect(result.calls).toContain(`git-cliff --tag v0.1.1 --strip all v0.1.0..${repo.first}`);
    expect(changes(result.calls)).toEqual([create(repo.first)]);
  });

  it("publishes nothing once main has moved on, so an old retry can't become npm's latest", () => {
    const repo = sandbox();
    repo.commit("feat: newer");
    const result = publish(repo, {});
    expect(result.status).toBe(0);
    expect(result.stdout).toBe(
      "Nothing published: main has moved on, so start a new run to release its newer commit.\n",
    );
    expect(changes(result.calls)).toEqual([]);
  });

  it("stops with an error when it can't read the tip of main", () => {
    const repo = sandbox();
    repo.loseMain();
    const result = publish(repo, {});
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("Couldn't read the tip of main.");
    expect(changes(result.calls)).toEqual([]);
  });

  it("still adds a missing release then, since the version is already on npm", () => {
    const repo = sandbox();
    repo.loseMain();
    const result = publish(repo, { view: published(repo.first) });
    expect(result.status).toBe(0);
    expect(changes(result.calls)).toEqual([create(repo.first)]);
  });

  it.each([
    ["npm", {}, "spawnSync npm ENOENT"],
    [
      "gh",
      { npm: `case "$1" in --version) echo 11.21.3;; view) ${notFound};; esac` },
      "Couldn't ask GitHub about v0.1.1:\nspawnSync gh ENOENT",
    ],
  ])("changes nothing, and says which command, when %s can't start", (_, commands, message) => {
    const repo = sandbox();
    const env = { GITHUB_SHA: repo.first, VERSION: "0.1.1", PATH: repo.barePath() };
    const result = repo.run("release-publish.mjs", env, commands);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain(message);
    expect(changes(result.calls)).toEqual([]);
  });

  it("starts the changelog at the last version tag, not at other tags", () => {
    const repo = sandbox();
    repo.tag("v0.1.1-rc.1");
    expect(publish(repo, {}).calls).toContain(
      `git-cliff --tag v0.1.1 --strip all v0.1.0..${repo.first}`,
    );
  });

  it("doesn't tag a version that failed to publish", () => {
    const result = publish(sandbox(), { publishes: "exit 1" });
    expect(result.status).toBe(1);
    expect(changes(result.calls)).toEqual(["npm publish --ignore-scripts --access public"]);
  });

  it("adds only the missing release when the version is already on npm", () => {
    const repo = sandbox();
    const result = publish(repo, { view: published(repo.first) });
    expect(result.status).toBe(0);
    expect(changes(result.calls)).toEqual([create(repo.first)]);
  });

  it("does nothing when the version and its release both exist", () => {
    const repo = sandbox();
    const result = publish(repo, { view: published(repo.first), release: ":" });
    expect(result.status).toBe(0);
    expect(changes(result.calls)).toEqual([]);
  });

  it("puts a missing release on the commit that was published, then asks for a full re-run", () => {
    const repo = sandbox();
    const newer = repo.commit("fix: b");
    const result = publish(repo, { sha: newer, view: published(repo.first) });
    expect(changes(result.calls)).toEqual([create(repo.first)]);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("Re-run all jobs");
  });

  it.each([
    ["npm can't be reached", { view: "echo ECONNREFUSED >&2; exit 1" }, "Couldn't ask npm"],
    ["npm doesn't say which commit it has", { view: `echo '"0.1.1"'` }, "Tag it by hand"],
    ["GitHub can't be reached", { release: "echo timeout >&2; exit 1" }, "Couldn't ask GitHub"],
    ["there's a release but no package", { release: ":" }, "isn't on npm"],
    ["npm is too old", { npm: "11.5.0" }, "too old"],
  ])("changes nothing when %s", (_, options, message) => {
    const result = publish(sandbox(), options);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain(message);
    expect(changes(result.calls)).toEqual([]);
  });

  it.each(["11.5.1", "11.10.0", "12.0.0"])("accepts npm %s", (npm) => {
    expect(publish(sandbox(), { npm }).status).toBe(0);
  });
});
