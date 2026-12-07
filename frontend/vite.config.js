import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import { defineConfig } from "vite";

const routeTreePath = path.resolve(import.meta.dirname, "src/routeTree.gen.js");

let lastCleanContent = null;

function stripTypeScriptFooter(code) {
  return code.replace(
    /(?:\r?\n)+import type \{[\s\S]*declare module ['"]@tanstack\/[^'"]+['"][\s\S]*$/,
    "\n",
  );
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
  lastCleanContent = res.cleaned;
  return res.cleaned;
}

// TanStack Start unconditionally appends `import type` / `declare module` to routeTree.gen.js even
// when `disableTypes: true`. Wrap `tanstack:router-generator` so disk cleanup runs immediately
// after generation and our clean rewrite does not re-trigger TanStack's own watcher loop.
function wrapTanStackRouterGenerator(plugin) {
  if (!plugin) return plugin;
  if (Array.isArray(plugin)) return plugin.map(wrapTanStackRouterGenerator);
  if (typeof plugin !== "object" || plugin.name !== "tanstack:router-generator") return plugin;

  const origConfigResolved = plugin.configResolved;
  const origWatchChange = plugin.watchChange;

  return {
    ...plugin,
    async configResolved(...args) {
      await origConfigResolved?.apply(this, args);
      await cleanGeneratedRouteTreeFile();
    },
    async watchChange(id, meta) {
      if (path.resolve(id) === routeTreePath && lastCleanContent !== null) {
        try {
          const current = await readFile(routeTreePath, "utf8");
          if (current === lastCleanContent) {
            return;
          }
        } catch {
          // File missing or unreadable; allow TanStack Router to regenerate it.
        }
      }
      await origWatchChange?.call(this, id, meta);
      await cleanGeneratedRouteTreeFile();
    },
  };
}

const routeTreeJsLoadPlugin = {
  name: "route-tree-js-load",
  enforce: "pre",
  async load(id) {
    if (path.resolve(id) === routeTreePath) {
      const res = await readCleanRouteTree();
      if (res && res.cleaned !== res.content) {
        return { code: res.cleaned, map: null };
      }
    }
    return null;
  },
};

// Safety net during `build` and `dev` startup so disk copies remain valid JS.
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
    wrapTanStackRouterGenerator(
      tanstackStart({
        // Redirect TanStack Start's bundled server entry to src/server.js (our SSR error wrapper).
        server: { entry: "server" },
        router: {
          disableTypes: true,
          generatedRouteTree: "routeTree.gen.js",
        },
      }),
    ),
    routeTreeJsCleanPlugin,
    command === "build" && nitro(),
    viteReact(),
  ],
}));
