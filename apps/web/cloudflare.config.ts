import { resolve } from "node:path";
import { bindings, defineConfig, defineWorker, exports } from "cf/config";
import pkg from "../../package.json" with { type: "json" };
import * as entrypoint from "./src/worker/index.ts" with { type: "cf-worker" };

process.env.MINIFLARE_CACHE_DIR ??= resolve(
  import.meta.dirname,
  ".cloudflare/cache",
);

function splitList(value: string | undefined, fallback: string[]): string[] {
  if (!value) return fallback;
  return value
    .split(",")
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0);
}

const eagleWorker = defineWorker({
  name: "eagle",
  entrypoint,
  compatibilityDate: "2026-09-19",
  compatibilityFlags: ["nodejs_compat"],
  exports: {
    MachineState: exports.durableObject({ storage: "sqlite" }),
    MachineDirectory: exports.durableObject({ storage: "sqlite" }),
  },
});

export default defineConfig((ctx) => {
  const local = ctx.mode === "development" || ctx.mode === "test";
  const macosVersion =
    process.env.MACOS_VERSION ??
    (local ? undefined : pkg.config?.publishedMacosVersion);
  const macosReleaseUrl =
    process.env.MACOS_RELEASE_URL ??
    (local ? undefined : pkg.config?.macosReleaseUrl);

  return {
    worker: {
      ...eagleWorker,
      workersDev: false,
      previewUrls: false,
      observability: {
        logs: {
          enabled: true,
          invocationLogs: false,
          headSamplingRate: 1,
        },
      },
      assets: {
        notFoundHandling: "single-page-application",
        runWorkerFirst: true,
      },
      domains: local
        ? []
        : splitList(process.env.EAGLE_DOMAINS, [
            "eagle.hexly.ai",
            "eagle-ingest.hexly.ai",
          ]),
      env: {
        ASSETS: bindings.assets(),
        MACHINES: bindings.durableObject({
          worker: eagleWorker,
          exportName: "MachineState",
        }),
        DIRECTORY: bindings.durableObject({
          worker: eagleWorker,
          exportName: "MachineDirectory",
        }),
        BUILD_REVISION: bindings.text(
          process.env.BUILD_REVISION?.trim() || "development",
        ),
        LOCAL_DEV: bindings.text(
          local ? "true" : (process.env.EAGLE_LOCAL_DEV ?? "false"),
        ),
        ACCESS_TEAM_URL: bindings.text(
          process.env.EAGLE_ACCESS_TEAM_URL ??
            "https://nocoo.cloudflareaccess.com",
        ),
        ACCESS_AUD: bindings.text(
          process.env.EAGLE_ACCESS_AUD ??
            "d1ffdb7fe2787e2a9e8f957a68ed5feec2b944c44c6fdbfd54341887eab6f873",
        ),
        DEV_HOSTS: bindings.text(
          process.env.EAGLE_DEV_HOST ?? "eagle.dev.hexly.ai",
        ),
        INGEST_HOST: bindings.text(
          process.env.EAGLE_INGEST_HOST ?? "eagle-ingest.hexly.ai",
        ),
        ...(macosVersion === undefined
          ? {}
          : { MACOS_VERSION: bindings.text(macosVersion) }),
        ...(macosReleaseUrl === undefined
          ? {}
          : { MACOS_RELEASE_URL: bindings.text(macosReleaseUrl) }),
        AGENT_SIGNING_KEY: bindings.secret(),
      },
    },
  };
});
