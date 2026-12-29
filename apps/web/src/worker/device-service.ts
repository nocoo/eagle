import pkg from "../../../../package.json" with { type: "json" };
import { DEVICE_PREFIX } from "../../../../packages/contracts/src/devices.ts";
import { DeviceExecution } from "./device-execution.ts";
import { DeviceRegistry, deviceJSON } from "./device-registry.ts";

export { DeviceExecution, DeviceRegistry };

export type DeviceServiceEnv = {
  DEVICE_REGISTRY: DurableObjectNamespace<DeviceRegistry>;
  DEVICE_EXECUTION: DurableObjectNamespace<DeviceExecution>;
  BUILD_REVISION: string;
};

export default {
  fetch(request, env) {
    const path = new URL(request.url).pathname;
    if (path === "/api/live") {
      if (request.method !== "GET") {
        const response = deviceJSON({ error: "method_not_allowed" }, 405);
        response.headers.set("Allow", "GET");
        return response;
      }
      const missing: string[] = [];
      if (!env.DEVICE_REGISTRY) missing.push("DEVICE_REGISTRY");
      if (!env.DEVICE_EXECUTION) missing.push("DEVICE_EXECUTION");
      const healthy = missing.length === 0;
      if (!healthy) {
        console.error("live_check_missing_binding", missing.join(","));
      }
      return new Response(
        JSON.stringify({
          status: healthy ? "ok" : "down",
          service: "eagle-devices",
          version: pkg.version,
          revision: env.BUILD_REVISION,
          checks: { bindings: healthy ? "ok" : "error" },
        }),
        {
          status: healthy ? 200 : 503,
          headers: {
            "Content-Type": "application/json; charset=utf-8",
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff",
            "X-Robots-Tag": "noindex",
          },
        },
      );
    }
    if (path === DEVICE_PREFIX || path.startsWith(`${DEVICE_PREFIX}/`)) {
      if (!env.DEVICE_REGISTRY)
        return deviceJSON({ error: "device_service_unavailable" }, 503);
      const execution = path.match(
        /^\/api\/devices\/v1\/execution\/([0-9a-fA-F-]{36})\/(agent|request)$/,
      );
      if (execution) {
        if (!env.DEVICE_EXECUTION)
          return deviceJSON({ error: "device_service_unavailable" }, 503);
        return env.DEVICE_EXECUTION.getByName(execution[1].toLowerCase()).fetch(
          request,
        );
      }
      return env.DEVICE_REGISTRY.getByName("registry").fetch(request);
    }
    return deviceJSON({ error: "not_found" }, 404);
  },
} satisfies ExportedHandler<DeviceServiceEnv>;
