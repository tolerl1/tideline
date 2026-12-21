// Runs before every browser test (see vitest.config.ts).
import { beforeEach } from "vitest";
import { setMedia, setSafeArea, setTouch } from "./emulate.js";
import { parkPointer } from "./states.js";

// The mouse stays where the last test left it, even one in another file, and would hover whatever
// the next test draws there.
beforeEach(parkPointer);

// Emulated touch, media features and safe areas belong to the browser page, which test files share:
// left on by one file, they'd change what the next one measures (D-430).
beforeEach(async () => {
  await setTouch(false);
  await setMedia({});
  await setSafeArea({});
});
