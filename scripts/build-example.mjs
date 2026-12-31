// Builds examples/basic the way an outside app would get tideline: from the packed package (D-415).
//
//   node scripts/build-example.mjs           build, pack, install from the lockfile, lint, type-check, build
//   node scripts/build-example.mjs install   build, pack and install, refreshing the example's lockfile
//
// pnpm records a packed archive's checksum in a lockfile, and it changes with every build, so the
// archive is unpacked into examples/basic/.tideline/ and the example installs from that folder: the
// files are exactly the archive's.
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const root = join(import.meta.dirname, "..");
const example = join(root, "examples", "basic");
const unpacked = join(example, ".tideline");

/** Runs a command, showing its output; a failure stops the script with `hint` if given. */
function run(command, args, cwd, hint) {
  console.log(`\n> ${command} ${args.join(" ")}  (in ${cwd === root ? "." : "examples/basic"})`);
  const { status, error } = spawnSync(command, args, { cwd, stdio: "inherit" });
  if (status !== 0) {
    console.error(`\n${command} ${args[0] ?? ""} failed${error ? `: ${error.message}` : ""}.`);
    if (hint) {
      console.error(hint);
    }
    process.exit(status || 1);
  }
}

const refresh = process.argv[2] === "install";

const packs = mkdtempSync(join(tmpdir(), "tideline-example-"));
try {
  // Packing builds dist/ through the package's prepare script.
  run("pnpm", ["pack", "--pack-destination", packs], root);
  const archive = readdirSync(packs).find((name) => name.endsWith(".tgz"));
  if (archive === undefined) {
    console.error("\npnpm pack made no archive.");
    process.exit(1);
  }
  rmSync(unpacked, { recursive: true, force: true });
  mkdirSync(unpacked);
  run("tar", ["-xzf", join(packs, archive), "-C", unpacked, "--strip-components=1"], root);
} finally {
  rmSync(packs, { recursive: true, force: true });
}

if (refresh) {
  run("pnpm", ["install"], example);
} else {
  run(
    "pnpm",
    ["install", "--frozen-lockfile"],
    example,
    "If tideline's dependencies changed, refresh the example's lockfile with `pnpm example:install`.",
  );
  // Linted here, not by the root lint: its type-aware rules need the example's packages installed.
  run(
    "pnpm",
    [
      "exec",
      "oxlint",
      "-c",
      "examples/basic/.oxlintrc.json",
      "--type-aware",
      "--deny-warnings",
      "examples/basic",
    ],
    root,
  );
  run("pnpm", ["run", "typecheck"], example);
  run("pnpm", ["run", "build"], example);
}
