import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { LiveRelay, syncAlarm } from "../apps/web/src/worker/realtime.ts";

function stripCommentsAndStrings(source: string): string {
  let out = "";
  let i = 0;
  while (i < source.length) {
    const ch = source[i];
    const next = source[i + 1];
    if (ch === "/" && next === "/") {
      while (i < source.length && source[i] !== "\n") i++;
      continue;
    }
    if (ch === "/" && next === "*") {
      i += 2;
      while (i < source.length && !(source[i] === "*" && source[i + 1] === "/"))
        i++;
      i += 2;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === "`") {
      const quote = ch;
      out += quote;
      i++;
      while (i < source.length) {
        if (source[i] === "\\") {
          i += 2;
          continue;
        }
        if (source[i] === quote) {
          out += quote;
          i++;
          break;
        }
        if (source[i] === "\n") out += "\n";
        i++;
      }
      continue;
    }
    out += ch;
    i++;
  }
  return out;
}

test("MachineState, LiveRelay and MachineDirectory stay strictly hibernation-safe", () => {
  const doFiles = [
    "apps/web/src/worker/machine.ts",
    "apps/web/src/worker/realtime.ts",
    "apps/web/src/worker/directory.ts",
  ];
  for (const file of doFiles) {
    const code = stripCommentsAndStrings(readFileSync(file, "utf8"));
    assert.doesNotMatch(
      code,
      /\b(?:setTimeout|setInterval)\s*\(/,
      `${file} must not schedule JS timers that pin Durable Objects awake`,
    );
    assert.doesNotMatch(
      code,
      /\.accept\s*\(/,
      `${file} must use ctx.acceptWebSocket() instead of standard socket.accept()`,
    );
    for (const line of code.split("\n")) {
      if (/^\s*(?:async\s+)?fetch\s*\(/.test(line)) continue;
      assert.doesNotMatch(
        line,
        /(?<![.\w])fetch\s*\(/,
        `${file} must not keep outbound fetch() open inside a hibernatable Durable Object`,
      );
    }
  }
  const machine = readFileSync("apps/web/src/worker/machine.ts", "utf8");
  for (const required of [
    "setWebSocketAutoResponse",
    "WebSocketRequestResponsePair",
    "webSocketMessage(",
    "webSocketClose(",
    "webSocketError(",
  ])
    assert(
      machine.includes(required),
      `machine.ts must keep ${required} for WebSocket hibernation`,
    );

  const realtime = readFileSync("apps/web/src/worker/realtime.ts", "utf8");
  for (const required of [
    "acceptWebSocket",
    "serializeAttachment",
    "deserializeAttachment",
    "getWebSocketAutoResponseTimestamp",
  ])
    assert(
      realtime.includes(required),
      `realtime.ts must keep ${required} for WebSocket hibernation`,
    );

  const cfConfig = readFileSync("apps/web/cloudflare.config.ts", "utf8");
  assert.match(
    cfConfig,
    /invocationLogs:\s*false/,
    "cloudflare.config.ts must disable automatic invocationLogs to keep log volume bounded",
  );
});

class MockWebSocket {
  readyState: number = WebSocket.OPEN;
  attachment: unknown = null;
  sent: string[] = [];
  closed: { code?: number; reason?: string } | null = null;
  serializeAttachment(value: unknown) {
    this.attachment = structuredClone(value);
  }
  deserializeAttachment() {
    return structuredClone(this.attachment);
  }
  send(payload: string) {
    this.sent.push(payload);
  }
  close(code?: number, reason?: string) {
    this.readyState = WebSocket.CLOSED;
    this.closed = { code, reason };
  }
}

function mockState() {
  let alarm: number | null = null;
  const sockets: MockWebSocket[] = [];
  const autoTimestamps = new WeakMap<object, Date>();
  const pending: Promise<unknown>[] = [];
  const ctx = {
    getWebSockets: () => sockets as unknown as WebSocket[],
    acceptWebSocket: (socket: WebSocket) => {
      sockets.push(socket as unknown as MockWebSocket);
    },
    getWebSocketAutoResponseTimestamp: (socket: WebSocket) =>
      autoTimestamps.get(socket as unknown as object) ?? null,
    waitUntil: (promise: Promise<unknown>) => {
      pending.push(promise);
    },
    storage: {
      getAlarm: async () => alarm,
      setAlarm: async (when: number) => {
        alarm = when;
      },
      deleteAlarm: async () => {
        alarm = null;
      },
    },
  } as unknown as DurableObjectState;
  return {
    ctx,
    sockets,
    alarm: () => alarm,
    setAutoTimestamp: (socket: MockWebSocket, at: number) => {
      autoTimestamps.set(socket, new Date(at));
    },
    flush: async () => {
      await Promise.all(pending.splice(0));
    },
  };
}

test("LiveRelay disables periodic idle alarms without viewers and respects auto-response and protocol keepalive", async () => {
  const globalScope = globalThis as unknown as {
    WebSocketPair?: unknown;
    Response: unknown;
  };
  const OriginalPair = globalScope.WebSocketPair;
  const OriginalResponse = globalScope.Response;
  let lastServer: MockWebSocket | undefined;
  globalScope.WebSocketPair = class MockPair {
    0 = new MockWebSocket();
    1 = new MockWebSocket();
    constructor() {
      lastServer = this[1];
    }
  };
  globalScope.Response = class MockResponse {
    status: number;
    webSocket?: unknown;
    constructor(
      _body: unknown,
      init?: { status?: number; webSocket?: unknown },
    ) {
      this.status = init?.status ?? 200;
      this.webSocket = init?.webSocket;
    }
  };
  try {
    const state = mockState();
    const relay = new LiveRelay(state.ctx, () => true);
    const now = Date.now();
    const agentExpires = now + 24 * 60 * 60_000;

    // 1. Legacy agent connects alone: alarm is scheduled at 24h expiry, not seen + 90s.
    const res1 = relay.connect(
      "agent",
      agentExpires,
      "cred-1",
      undefined,
      true,
      false,
    );
    assert.equal(res1.status, 101);
    const legacyAgent = lastServer!;
    await state.flush();
    assert.equal(state.alarm(), agentExpires);

    // 2. Auto-response timestamp keeps legacy agent alive past initial a.seen + 90s.
    const meta = legacyAgent.deserializeAttachment() as { seen: number };
    meta.seen = now - 120_000;
    legacyAgent.serializeAttachment(meta);
    state.setAutoTimestamp(legacyAgent, Date.now() - 10_000);
    relay.sweep();
    assert.equal(legacyAgent.readyState, WebSocket.OPEN);

    // 3. Viewer joins: alarm tightens to viewer heartbeat window (~90s).
    const viewerExpires = Date.now() + 15 * 60_000;
    const res2 = relay.connect(
      "viewer",
      viewerExpires,
      null,
      "default:w1",
      true,
    );
    assert.equal(res2.status, 101);
    const viewerSocket = lastServer!;
    await state.flush();
    const viewerAlarm = state.alarm();
    assert(viewerAlarm !== null && viewerAlarm < Date.now() + 95_000);

    // 4. Viewer leaves: alarm relaxes back to agent 24h expiry instead of firing at 90s.
    viewerSocket.close(1000, "left");
    relay.close(viewerSocket as unknown as WebSocket);
    await state.flush();
    assert.equal(state.alarm(), agentExpires);

    // 5. Stale legacy agent (>90s since both seen and auto-response) is pruned with 4000.
    state.setAutoTimestamp(legacyAgent, Date.now() - 95_000);
    relay.sweep();
    assert.equal(legacyAgent.closed?.code, 4000);
    relay.close(legacyAgent as unknown as WebSocket);
    await state.flush();
    assert.equal(state.alarm(), null);

    // 6. Protocol-keepalive agent stays open even when a.seen is old and no auto-response fired.
    const res3 = relay.connect(
      "agent",
      agentExpires,
      "cred-1",
      undefined,
      true,
      true,
    );
    assert.equal(res3.status, 101);
    const protoAgent = lastServer!;
    const protoMeta = protoAgent.deserializeAttachment() as { seen: number };
    protoMeta.seen = Date.now() - 10 * 60_000;
    protoAgent.serializeAttachment(protoMeta);
    relay.sweep();
    assert.equal(protoAgent.readyState, WebSocket.OPEN);
    await relay.schedule(true);
    assert.equal(state.alarm(), agentExpires);

    // 7. syncAlarm deletes alarm on non-finite timestamp when reconciling.
    await syncAlarm(state.ctx, Number.POSITIVE_INFINITY, true);
    assert.equal(state.alarm(), null);
  } finally {
    globalScope.WebSocketPair = OriginalPair;
    globalScope.Response = OriginalResponse;
  }
});
