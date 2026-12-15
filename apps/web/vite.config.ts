import { resolve } from "node:path";
import { cloudflare } from "@cloudflare/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import pkg from "../../package.json" with { type: "json" };
import { productionProxy } from "../../scripts/environment-proxy.ts";

const appRoot = import.meta.dirname;
const repoRoot = resolve(appRoot, "../..");

process.env.MINIFLARE_CACHE_DIR ??= resolve(appRoot, ".cloudflare/cache");

export default defineConfig(({ mode, command, isPreview }) => {
  const prodProxy =
    mode === "test" || command !== "serve" || isPreview
      ? undefined
      : productionProxy();

  return {
    cacheDir:
      mode === "test"
        ? resolve(repoRoot, ".local/vite-test")
        : resolve(repoRoot, ".local/vite-dev"),
    // Basalt's Radix portals discover this peer after the initial import scan.
    optimizeDeps: { include: ["react-dom"] },
    plugins: [
      react(),
      tailwindcss(),
      cloudflare({
        persistState: process.env.EAGLE_PERSIST_STATE
          ? { path: process.env.EAGLE_PERSIST_STATE }
          : true,
      }),
      {
        name: "local-environment",
        apply: "serve",
        transformIndexHtml: () =>
          mode === "test"
            ? []
            : [
                {
                  tag: "script",
                  children: "window.__EAGLE_LOCAL__ = true;",
                  injectTo: "head-prepend",
                },
              ],
      },
    ],
    define: {
      __APP_VERSION__: JSON.stringify(pkg.version),
      __PUBLISHED_AGENT_VERSION__: JSON.stringify(
        pkg.config.publishedAgentVersion,
      ),
    },
    preview: { proxy: {} },
    server: {
      host: "127.0.0.1",
      port: 7053,
      strictPort: true,
      // A development hostname is named by the machine, never committed.
      allowedHosts: (process.env.EAGLE_DEV_HOST?.trim() ?? "")
        .split(",")
        .map((entry) => entry.trim())
        .filter((entry) => entry.length > 0),
      proxy:
        prodProxy === undefined ? undefined : { "/__local/prod/": prodProxy },
    },
  };
});
