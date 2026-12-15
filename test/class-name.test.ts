// The class-name helper every component uses to join its class with the caller's.
import { describe, expect, it } from "vitest";
import { withClass } from "../src/components/class-name.js";

describe("withClass", () => {
  it("keeps the component's class alone when the caller passes none", () => {
    expect(withClass("tl-x", undefined)).toBe("tl-x");
  });

  it("adds nothing for an empty caller class", () => {
    expect(withClass("tl-x", "")).toBe("tl-x");
  });

  it("appends the caller's classes after the component's", () => {
    expect(withClass("tl-x", "a b")).toBe("tl-x a b");
  });
});
