import addonDocs from "@storybook/addon-docs";
import { definePreview } from "@storybook/react-vite";
import { GLOBALS_UPDATED, SET_GLOBALS } from "storybook/internal/core-events";
import { addons } from "storybook/preview-api";
import "../src/fonts.css";
import "../src/tokens.css";
import "../src/components.css";
import "./preview.css";
import { spellOutOptionsEnhancer } from "../stories/support/arg-types.js";
import { ThemedDocsContainer, followDocsMode } from "../stories/support/docs-theme.js";
import { scrollingBlocks } from "../stories/support/scroll-box.js";
import { applyGlobals, globalTypes, initialGlobals } from "../stories/support/globals.js";

// Docs pages have no story to decorate, so follow toolbar changes from the channel as well.
const channel = addons.getChannel();
for (const event of [SET_GLOBALS, GLOBALS_UPDATED]) {
  channel.on(event, ({ globals }: { globals: Record<string, unknown> }) => {
    applyGlobals(globals);
    followDocsMode(globals);
  });
}

// Storybook reads `components` but its types leave it out, so this isn't written in place.
const docs = { container: ThemedDocsContainer, components: scrollingBlocks };

export default definePreview({
  addons: [addonDocs()],
  globalTypes,
  initialGlobals,
  argTypesEnhancers: [spellOutOptionsEnhancer],
  decorators: [
    (Story, { globals }) => {
      applyGlobals(globals);
      return <Story />;
    },
  ],
  parameters: {
    layout: "padded",
    backgrounds: { disable: true },
    docs,
  },
});
