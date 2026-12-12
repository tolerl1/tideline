import { defineMain } from "@storybook/react-vite/node";

export default defineMain({
  framework: "@storybook/react-vite",
  stories: ["../stories/**/*.mdx", "../stories/**/*.stories.tsx"],
  addons: ["@storybook/addon-docs"],
  core: {
    // The catalog is public and static: send nothing to Storybook's servers.
    disableTelemetry: true,
    disableWhatsNewNotifications: true,
  },
});
