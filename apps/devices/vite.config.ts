import { resolve } from "node:path";
import { cloudflare } from "@cloudflare/vite-plugin";
import { defineConfig } from "vite";

const appRoot = import.meta.dirname;
const repoRoot = resolve(appRoot, "../..");

process.env.MINIFLARE_CACHE_DIR ??= resolve(appRoot, ".cloudflare/cache");

export default defineConfig({
  cacheDir: resolve(repoRoot, ".local/vite-devices"),
  plugins: [cloudflare()],
});
