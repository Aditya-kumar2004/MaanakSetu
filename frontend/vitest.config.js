import { readFile } from "node:fs/promises";
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "node:path";

const routeTreePath = path.resolve(__dirname, "./src/routeTree.gen.js");

const routeTreeJsLoadPlugin = {
  name: "route-tree-js-load",
  enforce: "pre",
  async load(id) {
    if (path.resolve(id) === routeTreePath) {
      const content = await readFile(routeTreePath, "utf8");
      const cleaned = content.replace(/\n+import type \{[\s\S]*$/, "\n");
      if (cleaned.includes("export const routeTree")) {
        return { code: cleaned, map: null };
      }
    }
    return null;
  },
};

export default defineConfig({
  plugins: [routeTreeJsLoadPlugin, react()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/test/setup.js"],
    include: ["src/**/*.{test,spec}.{js,jsx}"],
  },
  resolve: {
    alias: { "@": path.resolve(__dirname, "./src") },
  },
});
