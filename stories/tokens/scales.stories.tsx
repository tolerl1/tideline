import preview from "../../.storybook/preview.js";
import { toChoice } from "../support/globals.js";
import { Scales } from "./token-pages.js";

const meta = preview.meta({
  title: "Tokens/Scales and type",
  parameters: { layout: "padded" },
});

/** Named like its page, so Storybook lists it once. */
export const ScalesAndType = meta.story({
  name: "Scales and type",
  render: (_args, { globals }) => <Scales choice={toChoice(globals)} />,
});
