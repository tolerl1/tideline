// Docs pages follow the toolbar's mode with Storybook's whole docs theme.
import type { DocsContainerProps } from "@storybook/addon-docs/blocks";
import { Channel } from "storybook/internal/channels";
import { themes } from "storybook/theming";
import { render } from "vitest-browser-react";
import { describe, expect, it } from "vitest";
import { paint } from "../../test/states.js";
import { ThemedDocsContainer, docsMode, followDocsMode } from "./docs-theme.js";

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

describe("the docs container", () => {
  // All the container asks of Storybook on a page without a table of contents.
  const context: DocsContainerProps["context"] = Object.assign(Object.create(null), {
    channel: new Channel({}),
  });

  it("draws an open page in Storybook's theme for the mode, and again when it changes", async () => {
    followDocsMode({ theme: "dark" });
    const screen = await render(
      <ThemedDocsContainer context={context}>
        <p>A guideline</p>
      </ThemedDocsContainer>,
    );
    const page = screen.getByText("A guideline").element().closest(".sbdocs-wrapper");
    if (page === null) {
      throw new Error("no docs page");
    }
    const fill = (): string => paint(getComputedStyle(page).backgroundColor).join();
    const [dark, light] = [themes.dark, themes.light].map((theme) =>
      paint(theme.appContentBg).join(),
    );
    expect(dark).not.toBe(light);
    expect(fill()).toBe(dark);
    followDocsMode({ theme: "light" });
    await expect.poll(fill).toBe(light);
    followDocsMode({ theme: "dark" });
    await expect.poll(fill).toBe(dark);
  });
});
