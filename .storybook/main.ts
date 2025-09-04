import type { StorybookConfig } from "@storybook/react-vite";
import { nodePolyfills } from "vite-plugin-node-polyfills";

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
  viteFinal: async (cfg) => {
    cfg.plugins = cfg.plugins || [];
    cfg.plugins.push(nodePolyfills({ globals: { Buffer: true } }));
    cfg.optimizeDeps = { ...(cfg.optimizeDeps ?? {}), include: ["buffer"] };
    return cfg;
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
