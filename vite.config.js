/** @format */

import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const manualChunks = (id) => {
  const normalizedId = id.replace(/\\/g, "/");
  if (!normalizedId.includes("/node_modules/")) return undefined;

  if (
    normalizedId.includes("/@tiptap/") ||
    normalizedId.includes("/prosemirror-") ||
    normalizedId.includes("/tippy.js/") ||
    normalizedId.includes("/tiptap-extension-global-drag-handle/")
  ) {
    return "editor-vendor";
  }

  if (normalizedId.includes("/reactflow/")) {
    return "canvas-vendor";
  }

  if (
    normalizedId.includes("/react-markdown/") ||
    normalizedId.includes("/remark-gfm/") ||
    normalizedId.includes("/mdast-util-") ||
    normalizedId.includes("/micromark")
  ) {
    return "markdown-vendor";
  }

  if (normalizedId.includes("/lucide-react/")) {
    return "icons-vendor";
  }

  // Removed "state-vendor" to avoid circular dependency errors with use-sync-external-store

  return "vendor";
};

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  base: "./",
  build: {
    rollupOptions: {
      output: {
        manualChunks,
      },
    },
  },
  server: {
    port: 5173,
    strictPort: true,
  },
});
