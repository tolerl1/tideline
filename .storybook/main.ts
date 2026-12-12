import { defineMain } from "@storybook/react-vite/node";

export default defineMain({
  framework: "@storybook/react-vite",
  stories: ["../stories/**/*.mdx", "../stories/**/*.stories.tsx"],
  addons: ["@storybook/addon-docs"],
  // Props tables come from react-docgen, which reads components without the TypeScript compiler
  // (TypeScript 7 has no JS API for the default react-docgen-typescript).
  typescript: { reactDocgen: "react-docgen" },
  core: {
    // The catalog is public and static: send nothing to Storybook's servers.
    disableTelemetry: true,
    disableWhatsNewNotifications: true,
  },
});
