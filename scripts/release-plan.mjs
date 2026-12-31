// Works out whether main warrants a release, says so on the run's summary page, and writes `version`
// (empty for none, and for a dry run) for the Release workflow's later steps.
import { execFileSync } from "node:child_process";
import { appendFileSync } from "node:fs";

/** Runs a command and returns what it prints. A failure stops the script. */
const run = (command, ...args) =>
  execFileSync(command, args, { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] }).trim();

const isVersionTag = (tag) => /^v\d+\.\d+\.\d+$/.test(tag);

/**
 * The next version and its changelog, or why there isn't one.
 *
 * @returns `{ version, notes }` or `{ reason }`.
 */
function plan() {
  // The workflow file comes from the branch a run starts on, so this stops mistakes, not people
  // with write access (D-324).
  const ref = process.env["GITHUB_REF"] ?? "";
  if (ref !== "refs/heads/main") {
    throw new Error(`Start a release from main, not ${ref || "an unknown ref"}.`);
  }
  const [tip] = run("git", "ls-remote", "origin", "refs/heads/main").split(/\s/);
  if (!tip) {
    throw new Error("Couldn't read the tip of main.");
  }
  const head = process.env["GITHUB_SHA"];
  if (tip !== head) {
    return { reason: "main has moved on, so start a new run to release its newer commit" };
  }
  const tags = run("git", "tag", "--merged", "HEAD", "--sort=-version:refname")
    .split("\n")
    .filter(isVersionTag);
  if (tags.length === 0) {
    return { reason: "there's no version tag yet; the first version is published by hand" };
  }
  const next = run("git-cliff", "--bumped-version", "--unreleased");
  if (!isVersionTag(next)) {
    throw new Error(`git-cliff gave "${next}", which isn't a version.`);
  }
  if (next === tags[0]) {
    return { reason: `nothing since ${next} warrants a release` };
  }
  // The same command and range the publish script writes the release notes with.
  const notes = run("git-cliff", "--tag", next, "--strip", "all", `${tags[0]}..${head}`);
  return { version: next.slice(1), notes };
}

const dryRun = process.env["DRY_RUN"] === "true";
const { version = "", notes = "", reason } = plan();
const lines = [
  ...(dryRun ? ["Dry run: nothing was published.", ""] : []),
  ...(version ? [`Next version: ${version}`, "", notes] : [`No release: ${reason}.`]),
];
const summary = `${lines.join("\n").trim()}\n`;
console.log(summary);
const page = process.env["GITHUB_STEP_SUMMARY"];
if (page) {
  appendFileSync(page, summary);
}
appendFileSync(process.env["GITHUB_OUTPUT"], `version=${dryRun ? "" : version}\n`);
