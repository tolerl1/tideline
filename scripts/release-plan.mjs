// Works out whether this commit warrants a release, and writes `version` (empty for none) for the
// Release workflow's later steps.
import { execFileSync } from "node:child_process";
import { appendFileSync } from "node:fs";

/** Runs a command and returns what it prints. A failure stops the script. */
const run = (command, ...args) =>
  execFileSync(command, args, { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] }).trim();

const isVersionTag = (tag) => /^v\d+\.\d+\.\d+$/.test(tag);

/** The next version, or why there isn't one. */
function plan() {
  const [tip] = run("git", "ls-remote", "origin", "refs/heads/main").split(/\s/);
  if (!tip) {
    throw new Error("Couldn't read the tip of main.");
  }
  if (tip !== process.env["GITHUB_SHA"]) {
    return { reason: "main has moved on, so the newer commit's run covers this one" };
  }
  const tags = run("git", "tag", "--merged", "HEAD", "--sort=-version:refname")
    .split("\n")
    .filter(isVersionTag);
  if (tags.length === 0) {
    return { reason: "there's no version tag yet; the first version is published by hand" };
  }
  const next = run("git-cliff", "--bumped-version");
  if (!isVersionTag(next)) {
    throw new Error(`git-cliff gave "${next}", which isn't a version.`);
  }
  return next === tags[0]
    ? { reason: `nothing since ${next} warrants a release` }
    : { version: next.slice(1) };
}

const { version = "", reason } = plan();
console.log(version ? `Next version: ${version}` : `No release: ${reason}.`);
appendFileSync(process.env["GITHUB_OUTPUT"], `version=${version}\n`);
