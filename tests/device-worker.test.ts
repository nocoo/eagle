import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { generateKeyPairSync, randomUUID, sign } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
} from "node:fs";
import { basename, join, resolve } from "node:path";
import { after, before, test } from "node:test";
import { convertV4MiniflareOptions, Miniflare } from "miniflare";
import { bundleWorker } from "./worker-bundle.ts";

const devicesDir = resolve("apps/devices");
const outputDir = join(devicesDir, ".cloudflare/output/v1/workers/default");
const workerConfigPath = join(outputDir, "worker.config.json");
const bundlePath = join(outputDir, "bundle/index.js");
const origin = "https://eagle-devices.mxhan.workers.dev";
const revision = "local-device-worker-revision";
mkdirSync(".local", { recursive: true });
const root = mkdtempSync(resolve(".local/device-worker-"));
let mf: Miniflare;
let workerConfig: {
  name: string;
  compatibilityDate: string;
  compatibilityFlags: string[];
  workersDev: boolean;
  previewUrls: boolean;
  domains: string[];
  exports: Record<string, { type: string; storage?: string }>;
  env: Record<
    string,
    | { type: "durable-object"; worker: string; exportName: string }
    | { type: "text"; value: string }
  >;
};
let moduleIds: string[] = [];
let bundleExports: string[] = [];

before(async () => {
  const childEnvironment: NodeJS.ProcessEnv = { ...process.env };
  for (const name of Object.keys(childEnvironment))
    if (name !== "PATH") delete childEnvironment[name];
  mkdirSync(join(root, "tmp"));
  Object.assign(childEnvironment, {
    CI: "true",
    TMPDIR: join(root, "tmp"),
    XDG_CONFIG_HOME: join(root, "config"),
    CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV: "false",
    BUILD_REVISION: revision,
  });
  const output = execFileSync(resolve("node_modules/.bin/cf"), ["build"], {
    cwd: devicesDir,
    encoding: "utf8",
    env: childEnvironment,
    timeout: 30000,
  });
  process.stdout.write(output);
  workerConfig = JSON.parse(readFileSync(workerConfigPath, "utf8"));
  const entryChunk = await bundleWorker(
    resolve("apps/web/src/worker/device-service.ts"),
    join(root, "inspect"),
    "device-service.js",
  );
  moduleIds = [...entryChunk.moduleIds];
  bundleExports = [...entryChunk.exports];
  const durableObjects = Object.fromEntries(
    Object.entries(workerConfig.env)
      .filter(
        (
          entry,
        ): entry is [
          string,
          { type: "durable-object"; worker: string; exportName: string },
        ] => entry[1].type === "durable-object",
      )
      .map(([name, binding]) => [
        name,
        {
          className: binding.exportName,
          useSQLite:
            workerConfig.exports[binding.exportName]?.storage === "sqlite",
        },
      ]),
  );
  const textBindings = Object.fromEntries(
    Object.entries(workerConfig.env)
      .filter(
        (entry): entry is [string, { type: "text"; value: string }] =>
          entry[1].type === "text",
      )
      .map(([name, binding]) => [name, binding.value]),
  );
  mf = new Miniflare({
    ...convertV4MiniflareOptions({
      workers: [
        {
          name: workerConfig.name,
          modules: true,
          scriptPath: bundlePath,
          compatibilityDate: workerConfig.compatibilityDate,
          compatibilityFlags: workerConfig.compatibilityFlags,
          durableObjects,
          bindings: textBindings,
        },
      ],
    }),
    resourcePersistencePath: join(root, "state"),
    resourceTmpPath: join(root, "tmp"),
  });
  await mf.ready;
});
after(async () => {
  await mf?.dispose();
  rmSync(root, { recursive: true, force: true });
});

test("the standalone deployment builds only device code and binds only its two SQLite DOs", async () => {
  assert.equal(existsSync(join(outputDir, "assets")), false);
  assert.deepEqual(
    {
      name: workerConfig.name,
      compatibilityDate: workerConfig.compatibilityDate,
      compatibilityFlags: workerConfig.compatibilityFlags,
      workersDev: workerConfig.workersDev,
      previewUrls: workerConfig.previewUrls,
      domains: workerConfig.domains,
      exports: workerConfig.exports,
      env: workerConfig.env,
    },
    {
      name: "eagle-devices",
      compatibilityDate: "2026-09-19",
      compatibilityFlags: ["nodejs_compat"],
      workersDev: false,
      previewUrls: false,
      domains: ["eagle-devices.hexly.ai"],
      exports: {
        DeviceRegistry: { type: "durable-object", storage: "sqlite" },
        DeviceExecution: { type: "durable-object", storage: "sqlite" },
      },
      env: {
        DEVICE_REGISTRY: {
          type: "durable-object",
          worker: "eagle-devices",
          exportName: "DeviceRegistry",
        },
        DEVICE_EXECUTION: {
          type: "durable-object",
          worker: "eagle-devices",
          exportName: "DeviceExecution",
        },
        BUILD_REVISION: { type: "text", value: revision },
      },
    },
  );
  assert.deepEqual(
    moduleIds
      .filter((path) => path.includes("src/worker/"))
      .map((path) => basename(path))
      .sort(),
    ["device-execution.ts", "device-registry.ts", "device-service.ts"],
  );
  assert.deepEqual(bundleExports.sort(), [
    "DeviceExecution",
    "DeviceRegistry",
    "default",
  ]);
  assert.deepEqual(Object.keys(await mf.getBindings()).sort(), [
    "BUILD_REVISION",
    "DEVICE_EXECUTION",
    "DEVICE_REGISTRY",
  ]);
});

test("standalone health reports the product version and exact supplied revision without legacy bindings", async () => {
  const response = await mf.dispatchFetch(`${origin}/api/live`);
  assert.equal(response.status, 200);
  assert.equal(
    response.headers.get("content-type"),
    "application/json; charset=utf-8",
  );
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.equal(response.headers.get("x-content-type-options"), "nosniff");
  assert.equal(response.headers.get("x-robots-tag"), "noindex");
  assert.deepEqual(await response.json(), {
    status: "ok",
    service: "eagle-devices",
    version: JSON.parse(readFileSync("package.json", "utf8")).version,
    revision,
    checks: { bindings: "ok" },
  });
});

test("standalone health returns 503 down when DO bindings are missing", async () => {
  const missingMf = new Miniflare(
    convertV4MiniflareOptions({
      workers: [
        {
          name: "eagle-devices-missing-do",
          scriptPath: bundlePath,
          modules: true,
          compatibilityDate: workerConfig.compatibilityDate,
          compatibilityFlags: workerConfig.compatibilityFlags,
          bindings: { BUILD_REVISION: revision },
        },
      ],
    }),
  );
  try {
    const response = await missingMf.dispatchFetch(`${origin}/api/live`);
    assert.equal(response.status, 503);
    assert.equal(
      response.headers.get("content-type"),
      "application/json; charset=utf-8",
    );
    assert.equal(response.headers.get("cache-control"), "no-store");
    assert.equal(response.headers.get("x-content-type-options"), "nosniff");
    assert.equal(response.headers.get("x-robots-tag"), "noindex");
    assert.deepEqual(await response.json(), {
      status: "down",
      service: "eagle-devices",
      version: JSON.parse(readFileSync("package.json", "utf8")).version,
      revision,
      checks: { bindings: "error" },
    });
  } finally {
    await missingMf.dispose();
  }
});

test("standalone health rejects every method except GET", async () => {
  for (const method of ["HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"]) {
    const response = await mf.dispatchFetch(`${origin}/api/live`, { method });
    assert.equal(response.status, 405, method);
    assert.equal(response.headers.get("allow"), "GET");
  }
});

test("standalone entry rejects unknown, legacy and near-prefix routes without assets or owner auth", async () => {
  for (const path of [
    "/",
    "/api/v1/machines",
    "/api/v1/reports",
    "/api/v1/realtime-agent",
    "/api/devices/v10/directory",
    "/api/live/",
  ])
    for (const method of ["GET", "POST"]) {
      const response = await mf.dispatchFetch(`${origin}${path}`, { method });
      assert.equal(response.status, 404, `${method} ${path}`);
      assert.deepEqual(await response.json(), { error: "not_found" });
    }
});

async function call(path: string, token?: string, value?: unknown) {
  return mf.dispatchFetch(`${origin}/api/devices/v1${path}`, {
    method: value === undefined ? "GET" : "POST",
    headers: {
      "content-type": "application/json",
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    ...(value === undefined ? {} : { body: JSON.stringify(value) }),
  });
}
async function identity(name: string) {
  const keys = generateKeyPairSync("ed25519");
  const deviceId = randomUUID();
  const publicKey = keys.publicKey
    .export({ type: "spki", format: "der" })
    .toString("base64url");
  const response = await call("/register/challenge", undefined, {
    deviceId,
    publicKey,
    name,
    platform: "darwin",
    arch: "arm64",
  });
  assert.equal(response.status, 200);
  const challenge = (await response.json()) as {
    challengeId: string;
    payload: string;
  };
  assert.equal(challenge.payload.split("\n")[1], origin);
  const registered = await call("/register/complete", undefined, {
    challengeId: challenge.challengeId,
    signature: sign(
      null,
      Buffer.from(challenge.payload),
      keys.privateKey,
    ).toString("base64url"),
  });
  assert.equal(registered.status, 200);
  const session = (await registered.json()) as { sessionToken: string };
  return { deviceId, token: session.sessionToken };
}

test(
  "standalone routes reach the existing Registry and canonical per-device relay",
  {
    timeout: 10000,
  },
  async () => {
    const [a, b] = await Promise.all([
      identity("local-a"),
      identity("local-b"),
    ]);
    assert.equal((await call("/directory")).status, 401);
    const invitation = await call("/pairings", a.token, {});
    assert.equal(invitation.status, 200);
    const { code } = (await invitation.json()) as { code: string };
    const paired = await call("/pairings/redeem", b.token, {
      requestId: randomUUID(),
      code,
    });
    assert.equal(paired.status, 200);
    const path = `/execution/${b.deviceId.toUpperCase()}`;
    assert.equal((await call(`${path}/agent`)).status, 426);
    const agentResponse = await mf.dispatchFetch(
      `${origin}/api/devices/v1${path}/agent`,
      { headers: { Upgrade: "websocket" } },
    );
    assert.equal(agentResponse.status, 101);
    const agent = agentResponse.webSocket;
    assert(agent);
    agent.accept();
    const ready = new Promise<string>((resolve) => {
      agent.addEventListener(
        "message",
        (event) => resolve(String(event.data)),
        {
          once: true,
        },
      );
    });
    agent.send(
      JSON.stringify({
        type: "authenticate",
        sessionToken: b.token,
        capabilities: ["command"],
        policy: { mode: "all-approve", version: 1 },
      }),
    );
    const authenticated = JSON.parse(await ready) as {
      type: string;
      expiresAt: number;
    };
    assert.equal(authenticated.type, "ready");
    assert.equal(authenticated.expiresAt > Date.now(), true);
    const directory = await call("/directory", a.token);
    const devices = (await directory.json()) as {
      devices: { deviceId: string; online: boolean | null }[];
    };
    assert.deepEqual(
      devices.devices.map((d) => d.deviceId).sort(),
      [a.deviceId, b.deviceId].sort(),
    );
    assert.equal(
      devices.devices.find((d) => d.deviceId === b.deviceId)?.online,
      true,
    );
    const callerResponse = await mf.dispatchFetch(
      `${origin}/api/devices/v1${path}/request`,
      { headers: { Upgrade: "websocket" } },
    );
    assert.equal(callerResponse.status, 101);
    const caller = callerResponse.webSocket;
    assert(caller);
    caller.accept();
    const request = {
      requestId: randomUUID(),
      operationId: randomUUID(),
      targetDeviceId: b.deviceId,
      action: "get",
    };
    const result = { status: "unknown", error: "operation_not_found" };
    const response = new Promise<string>((resolve) => {
      caller.addEventListener(
        "message",
        (event) => resolve(String(event.data)),
        {
          once: true,
        },
      );
    });
    agent.addEventListener(
      "message",
      (event) => {
        const frame = JSON.parse(String(event.data)) as {
          type: string;
          sourceDeviceId: string;
          request: typeof request;
        };
        assert.equal(frame.type, "operation");
        assert.equal(frame.sourceDeviceId, a.deviceId);
        assert.notEqual(frame.request.requestId, request.requestId);
        agent.send(
          JSON.stringify({
            type: "result",
            requestId: frame.request.requestId,
            operationId: request.operationId,
            targetDeviceId: b.deviceId,
            result,
          }),
        );
      },
      { once: true },
    );
    caller.send(
      JSON.stringify({ type: "request", sessionToken: a.token, request }),
    );
    assert.deepEqual(JSON.parse(await response), {
      type: "response",
      requestId: request.requestId,
      operationId: request.operationId,
      targetDeviceId: b.deviceId,
      result,
    });
    caller.close();
    agent.close();
  },
);
