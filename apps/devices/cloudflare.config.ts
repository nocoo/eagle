import { resolve } from "node:path";
import { bindings, defineConfig, exports } from "cf/config";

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

export default defineConfig({
  worker: {
    name: "eagle-devices",
    entrypoint: "../web/src/worker/device-service.ts",
    compatibilityDate: "2026-09-19",
    compatibilityFlags: ["nodejs_compat"],
    workersDev: false,
    previewUrls: false,
    domains: splitList(process.env.EAGLE_DEVICE_DOMAINS, [
      "eagle-devices.hexly.ai",
    ]),
    exports: {
      DeviceRegistry: exports.durableObject({ storage: "sqlite" }),
      DeviceExecution: exports.durableObject({ storage: "sqlite" }),
    },
    env: {
      DEVICE_REGISTRY: bindings.durableObject({
        worker: "eagle-devices",
        exportName: "DeviceRegistry",
      }),
      DEVICE_EXECUTION: bindings.durableObject({
        worker: "eagle-devices",
        exportName: "DeviceExecution",
      }),
      BUILD_REVISION: bindings.text(
        process.env.BUILD_REVISION?.trim() || "development",
      ),
    },
  },
});
