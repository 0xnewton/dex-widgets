import { defineConfig } from "vite";

export default defineConfig({
  build: {
    lib: {
      entry: "src/lib/wallet-bridge/index.ts",
      name: "WalletBridge",
      formats: ["iife"],
      fileName: () => "wallet-bridge-host.js",
    },
    outDir: "public/bridge",
    rollupOptions: { output: { extend: true } },
    sourcemap: true,
    minify: "esbuild",
    emptyOutDir: false,
  },
});
