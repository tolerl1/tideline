import preview from "../../.storybook/preview.js";
import { toChoice } from "../support/globals.js";
import { ColorTokens, ContrastPairs, Scales } from "./token-pages.js";

const meta = preview.meta({
  title: "Tokens",
  parameters: { layout: "padded" },
});

export const Colors = meta.story({
  render: (_args, { globals }) => <ColorTokens choice={toChoice(globals)} />,
});

export const ScalesAndType = meta.story({
  name: "Scales and type",
  render: (_args, { globals }) => <Scales choice={toChoice(globals)} />,
});

export const Contrast = meta.story({
  render: (_args, { globals }) => <ContrastPairs choice={toChoice(globals)} />,
});
