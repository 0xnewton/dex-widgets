import type { StorybookConfig } from "@storybook/react-vite";

const config: StorybookConfig = {
  stories: ["../src/**/*.mdx", "../src/**/*.stories.@(js|jsx|mjs|ts|tsx)"],
  addons: [
    "@chromatic-com/storybook",
    "@storybook/addon-docs",
    "@storybook/addon-a11y",
    "@storybook/addon-vitest",
  ],
  framework: {
    name: "@storybook/react-vite",
    options: {},
  },
  staticDirs: ["../dist"],
  managerHead: (head) => `
    ${head}
    <script>
      // Allow messages from the preview iframe (same origin in SB)
      window.DEX_BRIDGE_CONFIG = {
        widgetOrigins: [window.location.origin],
        debug: true
      };
    </script>
    <script type="module" src="/bridge/wallet-bridge-host.js"></script>
  `,
};
export default config;
