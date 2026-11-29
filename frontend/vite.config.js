import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import { defineConfig } from "vite";

const routeTreePath = path.resolve(import.meta.dirname, "src/routeTree.gen.js");

function stripTypeScriptFooter(code) {
  return code.replace(/\n+import type \{[\s\S]*$/, "\n");
}

async function readCleanRouteTree() {
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const content = await readFile(routeTreePath, "utf8");
      const cleaned = stripTypeScriptFooter(content);
      if (cleaned.includes("export const routeTree")) {
        return { content, cleaned };
      }
    } catch {
      // File may be mid-write by TanStack Router generator
    }
    await new Promise((r) => setTimeout(r, 50));
  }
  return null;
}

async function cleanGeneratedRouteTreeFile() {
  const res = await readCleanRouteTree();
  if (!res) return null;
  if (res.cleaned !== res.content) {
    try {
      await writeFile(routeTreePath, res.cleaned, "utf8");
    } catch {
      // Ignore write races with dev server
    }
  }
  return res.cleaned;
}

const routeTreeJsLoadPlugin = {
  name: "route-tree-js-load",
  enforce: "pre",
  async load(id) {
    if (path.resolve(id) === routeTreePath) {
      const res = await readCleanRouteTree();
      if (res) {
        return { code: res.cleaned, map: null };
      }
    }
    return null;
  },
};

// Clean TanStack Start's TypeScript footer on disk during both `dev` and `build`
// so pure-JS tooling (VS Code, Vitest, Vite's dep scanner) never sees `import type` in routeTree.gen.js.
const routeTreeJsCleanPlugin = {
  name: "route-tree-js-clean",
  async configureServer() {
    await cleanGeneratedRouteTreeFile();
  },
  async buildStart() {
    await cleanGeneratedRouteTreeFile();
  },
  async closeBundle() {
    await cleanGeneratedRouteTreeFile();
  },
};

export default defineConfig(({ command }) => ({
  resolve: {
    alias: {
      "@": path.resolve(process.cwd(), "src"),
    },
    dedupe: [
      "react",
      "react-dom",
      "react/jsx-runtime",
      "react/jsx-dev-runtime",
      "@tanstack/react-query",
      "@tanstack/query-core",
    ],
  },
  optimizeDeps: {
    include: [
      "react",
      "react-dom",
      "react-dom/client",
      "react/jsx-runtime",
      "react/jsx-dev-runtime",
      "@tanstack/react-router",
      "@tanstack/react-query",
      "lucide-react",
      "react-hook-form",
      "@hookform/resolvers/zod",
      "zod",
      "sonner",
      "clsx",
      "tailwind-merge",
      "class-variance-authority",
      "@radix-ui/react-accordion",
      "@radix-ui/react-checkbox",
      "@radix-ui/react-label",
      "@radix-ui/react-popover",
      "@radix-ui/react-slot",
    ],
  },
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [
    routeTreeJsLoadPlugin,
    tailwindcss(),
    tanstackStart({
      // Redirect TanStack Start's bundled server entry to src/server.js (our SSR error wrapper).
      server: { entry: "server" },
      router: {
        disableTypes: true,
        generatedRouteTree: "routeTree.gen.js",
      },
    }),
    routeTreeJsCleanPlugin,
    command === "build" && nitro(),
    viteReact(),
  ],
}));
