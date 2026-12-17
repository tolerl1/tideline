import preview from "../../.storybook/preview.js";
import { toChoice } from "../support/globals.js";
import { ColorTokens } from "./token-pages.js";

const meta = preview.meta({
  title: "Tokens/Colors",
  parameters: { layout: "padded" },
});

/** Named like its page, so Storybook lists it once. */
export const Colors = meta.story({
  name: "Colors",
  render: (_args, { globals }) => <ColorTokens choice={toChoice(globals)} />,
});
