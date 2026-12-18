// Docs pages follow the toolbar's mode with Storybook's whole docs theme.
import { describe, expect, it } from "vitest";
import { docsMode, followDocsMode } from "./docs-theme.js";

describe("the docs mode", () => {
  it("follows the toolbar to dark and back to light", () => {
    followDocsMode({ palette: "puget-sound", theme: "dark" });
    expect(docsMode()).toBe("dark");
    followDocsMode({ theme: "light" });
    expect(docsMode()).toBe("light");
  });

  it("falls back to dark, Storybook's default, for an unknown mode", () => {
    followDocsMode({ theme: "light" });
    followDocsMode({ theme: "sepia" });
    expect(docsMode()).toBe("dark");
  });
});
