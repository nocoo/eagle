import assert from "node:assert/strict";
import { test } from "node:test";
import { parseConfig } from "../packages/agent/config.ts";

const secure = {
  url: "https://eagle.example.test",
  token: "x".repeat(32),
  machineId: "mac-one",
  machineName: "Mac One",
};

test("a secure config keeps starting after a feature it named is retired", () => {
  const parsed = parseConfig({
    ...secure,
    manager: { id: "manager", command: ["hermes"] },
    evidenceFile: "/tmp/evidence.json",
  });
  assert.equal(parsed.machineId, "mac-one");
  assert.equal(parsed.intervalSeconds, 120);
  assert.deepEqual(parsed.watchPorts, []);
  assert.equal("manager" in parsed, false);
  assert.equal("evidenceFile" in parsed, false);
  assert.equal(
    parseConfig({ ...secure, intervalSeconds: 30 }).intervalSeconds,
    30,
  );
  assert.equal(
    parseConfig({ ...secure, intervalSeconds: 600 }).intervalSeconds,
    600,
  );
});

test("an invalid credential, cadence or endpoint still fails closed", () => {
  assert.throws(() => parseConfig({ ...secure, token: "short" }));
  assert.throws(() => parseConfig({ ...secure, url: "not-a-url" }));
  assert.throws(() => parseConfig({ ...secure, intervalSeconds: 15 }));
  assert.throws(() => parseConfig({ ...secure, intervalSeconds: 601 }));
  assert.throws(() => parseConfig({ ...secure, intervalSeconds: 120.5 }));
  assert.throws(() => parseConfig({ ...secure, machineId: "Mac One" }));
});
