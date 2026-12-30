import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    host: "127.0.0.1",
    port: 49318,
    strictPort: true,
    // Read-only proxy to the local preview collector API (never touches PC-B or status-review)
    proxy: {
      "^/api/(status|instruments)$": {
        target: "http://127.0.0.1:49294",
        changeOrigin: true,
      },
    },
  },
  preview: {
    host: "127.0.0.1",
    port: 49318,
    strictPort: true,
    proxy: {
      "^/api/(status|instruments)$": {
        target: "http://127.0.0.1:49294",
        changeOrigin: true,
      },
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (
            id.includes("gnvWideDem.json") ||
            id.includes("gnvWideVectors.json") ||
            id.includes("ufCampusGeo.json") ||
            id.includes("worldLand.json") ||
            id.includes("usStates.json")
          ) {
            return "geo-data";
          }
          if (id.includes("node_modules")) {
            return "vendor";
          }
        },
      },
    },
  },
});
