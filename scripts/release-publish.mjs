// Publishes VERSION to npm, then creates its tag and GitHub Release. Safe to run again: a version
// already on npm isn't published twice, and a missing release goes on the commit it came from.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const version = process.env["VERSION"] ?? "";
const head = process.env["GITHUB_SHA"] ?? "";
const tag = `v${version}`;

/** Runs a command and returns what it prints. A failure stops the script. */
const run = (command, args, options = {}) =>
  execFileSync(command, args, {
    encoding: "utf8",
    stdio: ["pipe", "pipe", "inherit"],
    ...options,
  }).trim();

/** Runs a command that may fail, and returns how it went. */
function attempt(command, args) {
  try {
    return { ok: true, out: run(command, args, { stdio: "pipe" }) };
  } catch (error) {
    return { ok: false, out: `${error.stdout ?? ""}${error.stderr ?? error.message}` };
  }
}

/** Trusted publishing needs npm 11.5.1 or later. */
function checkNpm() {
  const npm = run("npm", ["--version"]);
  const [major = 0, minor = 0, patch = 0] = npm.split(".").map((part) => Number.parseInt(part, 10));
  if (!(major > 11 || (major === 11 && (minor > 5 || (minor === 5 && patch >= 1))))) {
    throw new Error(`npm ${npm} is too old for trusted publishing, which needs 11.5.1 or later.`);
  }
}

/** The commit this version was published from, or undefined if it isn't on npm. */
function publishedFrom(name) {
  const { ok, out } = attempt("npm", [
    "view",
    `${name}@${version}`,
    "version",
    "gitHead",
    "--json",
  ]);
  if (!ok) {
    if (out.includes("E404")) {
      return undefined;
    }
    throw new Error(`Couldn't ask npm about ${name}@${version}:\n${out}`);
  }
  if (out === "") {
    return undefined;
  }
  const { gitHead } = JSON.parse(out);
  if (typeof gitHead !== "string") {
    throw new Error(`${name}@${version} is on npm without its commit. Tag it by hand.`);
  }
  return gitHead;
}

/** The newest vX.Y.Z tag this commit includes, other than this version's own: someone may have tagged it by hand. */
function lastTag(commit) {
  const last = run("git", ["tag", "--merged", commit, "--sort=-version:refname"])
    .split("\n")
    .find((name) => /^v\d+\.\d+\.\d+$/.test(name) && name !== tag);
  if (!last) {
    throw new Error("There's no version tag yet. The first version is published by hand.");
  }
  return last;
}

function hasRelease() {
  const { ok, out } = attempt("gh", ["release", "view", tag]);
  if (!ok && !out.includes("release not found")) {
    throw new Error(`Couldn't ask GitHub about ${tag}:\n${out}`);
  }
  return ok;
}

if (!/^\d+\.\d+\.\d+$/.test(version) || !/^[\da-f]{40}$/.test(head)) {
  throw new Error("VERSION and GITHUB_SHA are required.");
}
checkNpm();
const { name } = JSON.parse(readFileSync("package.json", "utf8"));
const published = publishedFrom(name);

// npm calls whatever is published last "latest", so retrying an old run mustn't publish.
const [tip] = run("git", ["ls-remote", "origin", "refs/heads/main"]).split(/\s/);
if (published === undefined && !tip) {
  throw new Error("Couldn't read the tip of main.");
}
if (published === undefined && tip !== head) {
  console.log(
    "Nothing published: main has moved on, so start a new run to release its newer commit.",
  );
  process.exit(0);
}

const commit = published ?? head;

if (!hasRelease()) {
  // Written before publishing, so a changelog problem can't leave a version without a release.
  const notes = run("git-cliff", ["--tag", tag, "--strip", "all", `${lastTag(commit)}..${commit}`]);
  if (published === undefined) {
    // Only this job's copy changes. `gitHead` lets a later run find the commit.
    run("npm", ["pkg", "set", `version=${version}`, `gitHead=${head}`]);
    run("npm", ["publish", "--ignore-scripts", "--access", "public"]);
    console.log(`Published ${name}@${version}.`);
  }
  run("gh", ["release", "create", tag, "--target", commit, "--title", tag, "--notes-file", "-"], {
    input: notes,
  });
  console.log(`Created ${tag} on ${commit}.`);
} else if (published === undefined) {
  throw new Error(`${tag} has a GitHub Release but isn't on npm. Check both by hand.`);
}

if (commit !== head) {
  throw new Error(
    `${version} was published from ${commit}, not this commit. ` +
      "Re-run all jobs to release anything newer.",
  );
}
