import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

const envDir = fileURLToPath(new URL("../", import.meta.url));
const host = process.env.TAURI_DEV_HOST;

export default defineConfig({
  plugins: [react()],
  envDir,
  clearScreen: false,

  server: {
    host: host || "0.0.0.0",
    port: 1421,
    strictPort: true,

    hmr: host
      ? {
          protocol: "ws",
          host,
          port: 1421,
        }
      : undefined,

    watch: {
      ignored: [
        "**/src-tauri/gen/**",
        "**/src-tauri/target/**",
        "**/target/**",
        "**/.gradle/**",
        "**/build/**",
      ],
    },
  },
});
