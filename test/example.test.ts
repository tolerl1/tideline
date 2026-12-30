// Guards the example app in examples/basic: how it gets tideline, its pins, and its build script.
// The build itself, and the page it makes, are checked in test/catalog/ after `pnpm build-example`.
import { spawnSync } from "node:child_process";
import {
  chmodSync,
  copyFileSync,
  globSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { isDeepStrictEqual } from "node:util";
import { delimiter, join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { inDateFilter } from "../examples/basic/src/dates.js";
import { latestOnly } from "../examples/basic/src/latest.js";

const root = join(import.meta.dirname, "..");
const example = join(root, "examples", "basic");
const read = (path: string): string => readFileSync(join(root, path), "utf8");

interface Manifest {
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
  exports?: Record<string, unknown>;
  scripts?: Record<string, string>;
}
const parse = (path: string): Manifest => JSON.parse(read(path));
const rootManifest = parse("package.json");
const exampleManifest = parse("examples/basic/package.json");

/** Every place the example's own code names a module: imports, CSS @imports and resolves. */
function specifiers(): { file: string; specifier: string }[] {
  const files = globSync(["src/**/*.{ts,tsx,css}", "scripts/**/*.mjs", "*.ts", "index.html"], {
    cwd: example,
  });
  return files.flatMap((file) =>
    [
      ...readFileSync(join(example, file), "utf8").matchAll(
        /(?:from|import|@import|resolve\()\s*\(?\s*["']([^"']+)["']|\bsrc="([^"]+)"|\bhref="([^"]+)"/g,
      ),
    ].map((match) => ({ file, specifier: match[1] ?? match[2] ?? match[3] ?? "" })),
  );
}

/** The packages a lockfile entry lists under a field, with their versions. */
function listed(text: string, field: string): Record<string, string> {
  const section = new RegExp(`\\n {4}${field}:\\n((?: {6}.+\\n?)+)`).exec(text)?.[1] ?? "";
  return Object.fromEntries(
    [...section.matchAll(/^ {6}'?([^':]+)'?: (\S+)$/gm)].map(([, name = "", version = ""]) => [
      name,
      version.replace(/^'|'$/g, "").replace(/\(.*$/, ""),
    ]),
  );
}

describe("the example's way to tideline", () => {
  it("imports only the package's public exports, never its source or build folders", () => {
    const found = specifiers();
    const tideline = found.filter(({ specifier }) => specifier.startsWith("@tolerl1/tideline"));
    expect(tideline.length).toBeGreaterThan(3);
    const exported = new Set(
      Object.keys(rootManifest.exports ?? {}).map((key) => key.replace(/^\./, "@tolerl1/tideline")),
    );
    expect(tideline.filter(({ specifier }) => !exported.has(specifier))).toEqual([]);
    // Nothing reaches outside the example, or into the unpacked copy, by a path.
    expect(
      found.filter(({ specifier }) =>
        /^\.\.\/\.\.|(^|\/)(src\/(tokens|components|theme)|dist|\.tideline)\//.test(specifier),
      ),
    ).toEqual([]);
  });

  it("depends on tideline only as the unpacked packed package", () => {
    expect(exampleManifest.dependencies?.["@tolerl1/tideline"]).toBe("file:./.tideline");
    expect(exampleManifest.devDependencies?.["@tolerl1/tideline"]).toBeUndefined();
    expect(read(".gitignore")).toMatch(/^examples\/basic\/\.tideline\/$/m);
    expect(read(".gitignore")).toMatch(/^examples\/basic\/public\/theme-boot\.js$/m);
  });
});

/** Every component the package exports: its value exports from src/components/. */
const components = [
  ...read("src/index.ts").matchAll(/^export \{([^}]+)\} from "\.\/components\//gm),
]
  .flatMap(([, names]) => names?.split(",") ?? [])
  .map((name) => name.trim())
  .filter(Boolean);

describe("the example's page", () => {
  // Without it every safe area is 0 on an iPhone, and BottomNav's labels sit in the home indicator's space.
  // Chromium's pretend safe areas work either way, so only the tag itself shows it's there.
  it("asks for the full screen, so the phone reports its safe areas", () => {
    expect(read("examples/basic/index.html")).toMatch(
      /<meta name="viewport" content="[^"]*\bviewport-fit=cover\b[^"]*"/,
    );
  });
});

describe("the example's components", () => {
  it("uses every exported component, so a new one fails this until the example shows it", () => {
    const code = globSync("src/**/*.tsx", { cwd: example })
      .map((file) => readFileSync(join(example, file), "utf8"))
      .join("\n");
    expect(components.length).toBeGreaterThan(30);
    expect(components.filter((name) => !new RegExp(`<${name}[\\s/>]`).test(code))).toEqual([]);
  });
});

describe("the example's dependencies", () => {
  it("are pinned exactly, with the root's React, TypeScript and type versions", () => {
    const all = { ...exampleManifest.dependencies, ...exampleManifest.devDependencies };
    const pinned = Object.entries(all).filter(([name]) => name !== "@tolerl1/tideline");
    expect(pinned.length).toBeGreaterThan(4);
    expect(pinned.filter(([, version]) => !/^\d+\.\d+\.\d+$/.test(version))).toEqual([]);
    const shared = [
      "react",
      "react-dom",
      "typescript",
      "@types/react",
      "@types/react-dom",
      "@types/node",
    ];
    const rootDev = rootManifest.devDependencies ?? {};
    expect(Object.fromEntries(shared.map((name) => [name, all[name]]))).toEqual(
      Object.fromEntries(shared.map((name) => [name, rootDev[name]])),
    );
    expect(all["vite"]).toBeDefined();
  });

  it("refuse package versions public for less than 7 days", () => {
    expect(read("examples/basic/pnpm-workspace.yaml")).toMatch(/^minimumReleaseAge: 10080$/m);
  });

  it("match tideline's own in the example's lockfile, or say how to refresh it", () => {
    const lock = read("examples/basic/pnpm-lock.yaml");
    const block = (heading: string): string => {
      const start = lock.indexOf(`\n  ${heading}\n`);
      expect(start).toBeGreaterThan(-1);
      const rest = lock.slice(start + 1);
      const end = rest.slice(1).search(/\n\n|\n {2}\S/);
      return end === -1 ? rest : rest.slice(0, end + 1);
    };
    const hint = "The example's lockfile is out of date: run `pnpm example:install` and commit it.";
    const resolution = block("'@tolerl1/tideline@file:.tideline':");
    const peers = listed(resolution, "peerDependencies");
    const snapshot = /\n {2}'@tolerl1\/tideline@file:\.tideline\(.*\n(?: {4}.*\n?)+/.exec(
      lock,
    )?.[0];
    const installed = listed(snapshot ?? "", "dependencies");
    const wanted = rootManifest.dependencies ?? {};
    const found = {
      peers,
      dependencies: Object.fromEntries(Object.keys(wanted).map((name) => [name, installed[name]])),
    };
    // Says how to fix it, since the diff alone doesn't.
    if (!isDeepStrictEqual(found, { peers: rootManifest.peerDependencies, dependencies: wanted })) {
      throw new Error(`${hint}\n${JSON.stringify(found)}`);
    }
    expect(Object.keys(found.dependencies).length).toBeGreaterThan(0);
  });
});

describe("the example's fake server", () => {
  it("drops stale answers: only the latest call's result arrives", async () => {
    const answers: Array<(value: string) => void> = [];
    const call = latestOnly(
      async (label: string) =>
        new Promise<string>((resolve) => {
          answers.push((value) => resolve(`${label}: ${value}`));
        }),
    );
    const settled: string[] = [];
    void call("first").then((value) => settled.push(value));
    const second = call("second").then((value) => settled.push(value));
    answers[1]?.("answer");
    answers[0]?.("late answer");
    await second;
    await new Promise((done) => setTimeout(done, 10));
    expect(settled).toEqual(["second: answer"]);
  });

  it("drops a stale failure too, and passes on the latest one", async () => {
    const fails: Array<(error: Error) => void> = [];
    const call = latestOnly(
      async () =>
        new Promise<string>((_, reject) => {
          fails.push(reject);
        }),
    );
    const seen: string[] = [];
    void call().catch(() => seen.push("first"));
    const second = call().catch(() => seen.push("second"));
    fails[0]?.(new Error("old"));
    fails[1]?.(new Error("new"));
    await second;
    await new Promise((done) => setTimeout(done, 10));
    expect(seen).toEqual(["second"]);
  });
});

/** What this checks of the example's server: its types need the example's own install. */
interface ExampleServer {
  failNextRequest: (onFailed: (() => void) | null) => void;
  fetchSummary: (project: string | null, signal?: AbortSignal) => Promise<unknown>;
}

describe("the example's failing request", () => {
  it("is the next one still wanted, not one given up at once, as StrictMode's first is", async () => {
    const path = "../examples/basic/src/server.ts";
    const server: ExampleServer = await import(path);
    let failed = 0;
    server.failNextRequest(() => {
      failed += 1;
    });
    const stop = new AbortController();
    const first = server.fetchSummary(null, stop.signal);
    stop.abort();
    const second = server.fetchSummary(null, new AbortController().signal);
    await expect(first).rejects.toMatchObject({ name: "AbortError" });
    await expect(second).rejects.toThrow("The server didn't answer.");
    expect(failed).toBe(1);
    await expect(server.fetchSummary(null)).resolves.toBeDefined();
  });
});

const dirs: string[] = [];
afterEach(() => {
  for (const dir of dirs.splice(0)) {
    rmSync(dir, { recursive: true, force: true });
  }
});

/**
 * Runs a copy of the build script in a stand-in repo, with stand-in `pnpm` and `tar` that log their
 * calls and fail on the call whose words contain `failOn`.
 */
function runBuildScript(
  args: string[],
  failOn = "",
): { status: number | null; calls: string[]; stderr: string } {
  const dir = mkdtempSync(join(tmpdir(), "tideline-example-script-"));
  dirs.push(dir);
  const bin = join(dir, "bin");
  const repo = join(dir, "repo");
  const log = join(dir, "log");
  mkdirSync(bin);
  mkdirSync(join(repo, "scripts"), { recursive: true });
  mkdirSync(join(repo, "examples", "basic"), { recursive: true });
  copyFileSync(
    join(root, "scripts", "build-example.mjs"),
    join(repo, "scripts", "build-example.mjs"),
  );
  writeFileSync(log, "");
  const standIn = (name: string, body: string): void => {
    const file = join(bin, name);
    const fail = failOn === "" ? "" : `case "$line" in *"${failOn}"*) exit 3;; esac`;
    writeFileSync(
      file,
      `#!/bin/sh\nline="${name} $* @ $(basename "$PWD")"\necho "$line" >> "${log}"\n${fail}\n${body}\n`,
    );
    chmodSync(file, 0o755);
  };
  // `pnpm pack --pack-destination <dir>` leaves an archive there.
  standIn("pnpm", `if [ "$1" = pack ]; then touch "$3/tolerl1-tideline-0.0.0.tgz"; fi`);
  standIn("tar", "");
  const { status, stderr } = spawnSync(
    "node",
    [join(repo, "scripts", "build-example.mjs"), ...args],
    {
      encoding: "utf8",
      env: { ...process.env, PATH: `${bin}${delimiter}${process.env["PATH"]}` },
    },
  );
  const calls = readFileSync(log, "utf8")
    .trim()
    .split("\n")
    .filter(Boolean)
    .map((line) => line.replace(/\/\S*tideline-example-\w+/g, "<tmp>"));
  return { status, calls, stderr };
}

describe("the root lint", () => {
  // The example's own .oxlintrc.json would otherwise apply inside the root run, with type-aware
  // rules that need the example's install: CI's `ci` job has none, and a local run hides it.
  it("skips the example's nested config, which build-example lints on its own", () => {
    expect(rootManifest.scripts?.["lint"]).toMatch(/^oxlint .*--disable-nested-config\b/);
    expect(JSON.parse(read(".oxlintrc.json")).ignorePatterns).toContain("examples");
  });
});

describe("scripts/build-example.mjs", () => {
  it("builds, packs, unpacks, installs from the lockfile, lints, type-checks and builds, in order", () => {
    const { status, calls } = runBuildScript([]);
    expect(status).toBe(0);
    expect(calls).toEqual([
      "pnpm run build @ repo",
      "pnpm pack --pack-destination <tmp> @ repo",
      expect.stringMatching(
        /^tar -xzf <tmp>\/tolerl1-tideline-0\.0\.0\.tgz -C \S+\/examples\/basic\/\.tideline --strip-components=1 @ repo$/,
      ),
      "pnpm install --frozen-lockfile @ basic",
      "pnpm exec oxlint -c examples/basic/.oxlintrc.json --type-aware --deny-warnings examples/basic @ repo",
      "pnpm run typecheck @ basic",
      "pnpm run build @ basic",
    ]);
  });

  it.each([
    ["the package build", "run build @ repo", 1],
    ["the pack", "pack", 2],
    ["the unpacking", "tar", 3],
    ["the install", "install --frozen-lockfile", 4],
    ["the lint", "oxlint", 5],
    ["the type check", "typecheck", 6],
    ["the example's build", "run build @ basic", 7],
  ])("stops at %s when it fails", (_, failOn, calls) => {
    const result = runBuildScript([], failOn);
    expect(result.status).not.toBe(0);
    expect(result.calls).toHaveLength(calls);
  });

  it("names the refresh command when the frozen install fails", () => {
    const { stderr } = runBuildScript([], "install --frozen-lockfile");
    expect(stderr).toContain("pnpm example:install");
  });

  it("refreshes the lockfile with a plain install, and builds nothing after it, with install", () => {
    const { status, calls } = runBuildScript(["install"]);
    expect(status).toBe(0);
    expect(calls.slice(3)).toEqual(["pnpm install @ basic"]);
  });
});

describe("the example server's date filter (D-528, D-529, D-533)", () => {
  const TODAY = "2026-12-20";
  const keeps = (date: string, filter: { preset: string; from?: unknown; to?: unknown }): boolean =>
    inDateFilter(date, filter, TODAY);

  it.each([
    ["last7", "2026-12-14", "2026-12-20"],
    ["last14", "2026-12-07", "2026-12-20"],
    ["last30", "2026-11-21", "2026-12-20"],
    ["next7", "2026-12-20", "2026-12-26"],
    ["next30", "2026-12-20", "2027-01-18"],
    ["month", "2026-12-01", "2026-12-31"],
  ])("%s keeps %s to %s, today included, and nothing outside", (preset, first, last) => {
    const day = 24 * 60 * 60 * 1000;
    const before = new Date(Date.parse(first) - day).toISOString().slice(0, 10);
    const after = new Date(Date.parse(last) + day).toISOString().slice(0, 10);
    expect([before, first, TODAY, last, after].map((date) => keeps(date, { preset }))).toEqual([
      false,
      true,
      true,
      true,
      false,
    ]);
  });

  it("keeps custom dates' two ends, and either end alone", () => {
    const both = { preset: "custom", from: "2026-12-17", to: "2026-12-22" };
    expect(
      ["2026-12-16", "2026-12-17", "2026-12-22", "2026-12-23"].map((date) => keeps(date, both)),
    ).toEqual([false, true, true, false]);
    expect(keeps("2030-01-01", { preset: "custom", from: "2026-12-17" })).toBe(true);
    expect(keeps("2026-12-16", { preset: "custom", from: "2026-12-17" })).toBe(false);
    expect(keeps("2001-01-01", { preset: "custom", to: "2026-12-22" })).toBe(true);
    expect(keeps("2026-12-23", { preset: "custom", to: "2026-12-22" })).toBe(false);
  });

  it("ignores an end that isn't a real day, and keeps no rows for a preset it doesn't know", () => {
    for (const from of ["soon", "2026-02-31", "2026-12-25T00:00:00Z", 20261225, null, {}]) {
      expect(keeps("2026-12-20", { preset: "custom", from })).toBe(true);
      expect(keeps("2026-12-23", { preset: "custom", from, to: "2026-12-22" })).toBe(false);
    }
    expect(keeps("2026-12-20", { preset: "custom", to: "never" })).toBe(true);
    expect(keeps("2026-12-20", { preset: "quarter" })).toBe(false);
    expect(keeps("2026-12-20", { preset: "" })).toBe(false);
    // Nor for a name every object has.
    expect(keeps("2026-12-20", { preset: "constructor" })).toBe(false);
  });
});
