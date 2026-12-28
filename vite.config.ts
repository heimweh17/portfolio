import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    host: "127.0.0.1",
    port: 49160,
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("gnvWideDem.json") || id.includes("gnvWideVectors.json") || id.includes("ufCampusGeo.json")) {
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
