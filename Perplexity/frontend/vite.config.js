import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        // Split heavy libraries so the app shell loads and caches faster
        manualChunks: {
          react: ["react", "react-dom", "react-router", "react-redux", "@reduxjs/toolkit"],
          markdown: ["react-markdown", "remark-gfm", "highlight.js/lib/common"],
          network: ["axios", "socket.io-client"],
        },
      },
    },
  },
});
