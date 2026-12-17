import preview from "../../.storybook/preview.js";
import { toChoice } from "../support/globals.js";
import { ContrastPairs } from "./token-pages.js";

const meta = preview.meta({
  title: "Tokens/Contrast",
  parameters: { layout: "padded" },
});

/** Named like its page, so Storybook lists it once. */
export const Contrast = meta.story({
  name: "Contrast",
  render: (_args, { globals }) => <ContrastPairs choice={toChoice(globals)} />,
});
