// Makes the tests' browser say it's an Android device's, whose date fields are its own (D-564).
import { vi } from "vitest";

/** Until the test's `vi.restoreAllMocks()`. */
export function pretendAndroid(): void {
  vi.spyOn(navigator, "userAgent", "get").mockReturnValue(
    "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36",
  );
}
