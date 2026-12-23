import { defineMain } from "@storybook/react-vite/node";

export default defineMain({
  framework: "@storybook/react-vite",
  stories: ["../stories/**/*.mdx", "../stories/**/*.stories.tsx"],
  addons: ["@storybook/addon-docs"],
  // The sidebar's folders, in order. Pages inside a folder are alphabetical unless listed.
  storySorts: [
    {
      method: "alphabetical",
      order: [
        "Guidelines",
        [
          "Using color",
          "Spacing and type",
          "Page layouts",
          "Choosing a control",
          "Choosing feedback and overlays",
          "Form fields",
          "Selection controls",
          "Chips",
          "Page navigation",
          "Table patterns",
          "Charts",
          "What tideline doesn't include",
        ],
        "Tokens",
        ["Colors", "Scales and type", "Contrast"],
        "Actions",
        "Forms",
        "Data display",
        "Feedback",
        "Overlays",
        "Navigation",
      ],
    },
  ],
  // Props tables come from react-docgen, which reads components without the TypeScript compiler
  // (TypeScript 7 has no JS API for the default react-docgen-typescript).
  typescript: { reactDocgen: "react-docgen" },
  core: {
    // The catalog is public and static: send nothing to Storybook's servers.
    disableTelemetry: true,
    disableWhatsNewNotifications: true,
  },
});
