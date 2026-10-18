/** @format */

import { defineConfig, searchForWorkspaceRoot } from "vite";
import react from "@vitejs/plugin-react";

import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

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

  // Let Rollup place all other third-party modules automatically.
  // Forcing everything else into a single "vendor" chunk can create
  // circular chunk init order (vendor <-> editor-vendor) in production.
  return undefined;
};

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  base: "./",
  build: {
    rollupOptions: {
      output: {
        manualChunks,
      },
    },
  },
  server: {
    port: 5190,
    strictPort: true,
    host: "127.0.0.1",
    fs: {
      strict: false,
      allow: [searchForWorkspaceRoot(process.cwd())],
    },
    watch: {
      ignored: ["**/src-tauri/**"],
    },
  },
  test: {
    environment: "jsdom",
    globals: true,
    server: {
      deps: {
        inline: true,
      },
    },
  },
});
