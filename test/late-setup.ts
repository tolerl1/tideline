// Runs first in every browser test file of a late run (see vitest.config.ts), before React loads.
import { beforeEach } from "vitest";
import { LATE, comeLate } from "./late.js";

comeLate(LATE);

/**
 * Tests that wait as they should, and still fail when an event comes late, because the component is
 * wrong. One that a person could run into in normal use has its entry in TASKS.md too. A late run expects them to fail, and says so once one
 * passes: then take it off this list. Any other run expects them to pass. Each is its file, then its
 * full name.
 */
const COMPONENT_PROBLEMS: ReadonlySet<string> = new Set([]);

beforeEach(({ task }) => {
  if (COMPONENT_PROBLEMS.has(task.fullName)) {
    // As `it.fails` does, without changing the test.
    Object.assign(task, { fails: true });
  }
});
