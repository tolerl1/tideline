// Runs before every browser test (see vitest.config.ts).
import { beforeEach } from "vitest";
import { parkPointer } from "./states.js";

// The mouse stays where the last test left it, even one in another file, and would hover whatever
// the next test draws there.
beforeEach(parkPointer);
