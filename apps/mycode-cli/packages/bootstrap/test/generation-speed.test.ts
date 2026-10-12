import assert from "node:assert/strict";
import test from "node:test";
import type { ModelNetworkStatusPayload, SessionEvent } from "@mycode/contracts";
import {
  applyConversationDeltas,
  conversationSnapshotSchema,
} from "@mycode/shared/mycode-protocol-v4";
import {
  projectGenerationSpeed,
  projectStreamingGenerationSpeed,
} from "../src/mycode-protocol-v4/generation-speed.js";
import { ProjectionEngine } from "../src/mycode-protocol-v4/product-projection-engine.js";

const event = (type: string, extra: Record<string, unknown> = {}) =>
  ({ type, requestId: "r1", querySource: "main_turn", ...extra }) as ModelNetworkStatusPayload;

test("updates live speed before completion, counts reasoning and is invariant to chunk boundaries", () => {
  const start = projectGenerationSpeed(null, event("model_request_started"), 0, 1);
  const first = projectGenerationSpeed(start, event("model_first_content"), 1000, 2);
  const sample = (current: typeof start, delta: string, at: number, seq: number) =>
    projectStreamingGenerationSpeed(current, { kind: "reasoning_delta", delta }, at, seq);
  const live = sample(first, "a".repeat(72), 2000, 3);
  assert.equal(live?.phase, "generating");
  assert.equal(live?.outputTokens, 24);
  assert.equal(live?.generationDurationMs, 1000);
  assert.equal(live?.tokenCountSource, "estimated");
  const split = sample(sample(first, "a".repeat(31), 1500, 3), "a".repeat(41), 2000, 4);
  assert.equal(split?.outputTokens, live?.outputTokens);
  assert.equal(split?.generationDurationMs, live?.generationDurationMs);
  assert.equal(sample(live, "ignored", 2500, 3), live);
  assert.equal(sample(live, "ignored", 2500, 2), live);
  const next = sample(live, "一".repeat(18), 2500, 4);
  assert.equal(next?.outputTokens, 36);
  assert.equal(next?.generationDurationMs, 1500);
  const done = projectGenerationSpeed(
    next,
    event("model_request_completed", {
      usage: { outputTokens: 42 },
      durationMs: 3000,
      timeToFirstContentMs: 1000,
    }),
    3000,
    5,
  );
  assert.equal(done?.tokenCountSource, "provider");
  assert.equal(done?.outputTokens, 42);
  assert.equal(sample(done, "late", 4000, 6), done);
  const unknown = projectGenerationSpeed(
    next,
    event("model_request_completed", {
      durationMs: 3000,
      timeToFirstContentMs: 1000,
    }),
    3000,
    5,
  );
  assert.equal(unknown?.tokenCountSource, "estimated");
  assert.equal(unknown?.outputTokens, 36);
});

test("live projection publishes speed to replay clients and ignores stale stream turns", () => {
  const owner = new ProjectionEngine("s1", "epoch");
  owner.snapshot.control.phase = "running";
  owner.currentTurnId = "t1";
  let seq = 0;
  const make = (type: string, payload: unknown, at: number, turnId = "t1") =>
    ({
      id: String(++seq),
      sessionId: "s1",
      turnId,
      type,
      timestamp: new Date(at),
      traceId: "trace",
      sequenceNumber: seq,
      payload,
    }) as unknown as SessionEvent;
  owner.applyEvent(make("model_network_status", event("model_request_started"), 0));
  owner.applyEvent(make("model_network_status", event("model_first_content"), 1000));
  const before = structuredClone(owner.snapshot);
  const stream = make(
    "model_streaming",
    {
      kind: "text_delta",
      delta: "a".repeat(72),
      done: false,
      assistantMessageId: "m1",
    },
    2000,
  );
  const deltas = owner.applyEvent(stream);
  const replica = conversationSnapshotSchema.parse(applyConversationDeltas(before, deltas));
  assert.equal(replica.usage.generation?.outputTokens, 24);
  assert.deepEqual(replica.usage.generation, owner.snapshot.usage.generation);
  const measured = owner.snapshot.usage.generation;
  owner.applyEvent(stream);
  assert.deepEqual(owner.snapshot.usage.generation, measured);
  owner.applyEvent(
    make(
      "model_streaming",
      {
        kind: "text_delta",
        delta: "stale",
        done: false,
        assistantMessageId: "m0",
      },
      2500,
      "old-turn",
    ),
  );
  assert.deepEqual(owner.snapshot.usage.generation, measured);
  owner.applyEvent(make("turn_complete", { resultType: "cancelled", duration: 2000 }, 2800));
  assert.equal(owner.snapshot.usage.generation?.phase, "failed");
  assert.equal(owner.snapshot.usage.generation?.outputTokens, null);
  const stopped = owner.snapshot.usage.generation;
  owner.applyEvent(
    make("model_streaming", { kind: "text_delta", delta: "late", done: false }, 3000),
  );
  assert.deepEqual(owner.snapshot.usage.generation, stopped);
});

test("uses provider output tokens and excludes TTFT; missing counts remain unknown", () => {
  const start = projectGenerationSpeed(null, event("model_request_started"));
  assert.equal(start?.phase, "waiting");
  const content = projectGenerationSpeed(start, event("model_first_content"));
  assert.equal(content?.phase, "generating");
  const done = projectGenerationSpeed(
    content,
    event("model_request_completed", {
      durationMs: 3500,
      timeToFirstContentMs: 1500,
      usage: { outputTokens: 120 },
    }),
  );
  assert.equal(done?.outputTokens, 120);
  assert.equal(done?.generationDurationMs, 2000);
  assert.equal(projectGenerationSpeed(done, event("model_request_started")), done);
  assert.equal(
    projectGenerationSpeed(start, event("model_request_completed", { durationMs: 3500 }))
      ?.outputTokens,
    null,
  );
});

test("real projection preserves measurement through model usage and transport replay, rejects stale turns", () => {
  const owner = new ProjectionEngine("s1", "epoch");
  owner.snapshot.control.phase = "running";
  owner.currentTurnId = "t1";
  let sequence = 0;
  const sessionEvent = (payload: unknown, type = "model_network_status", turnId = "t1") =>
    ({
      id: String(++sequence),
      sessionId: "s1",
      turnId,
      type,
      timestamp: new Date(1000 + sequence),
      traceId: "trace",
      sequenceNumber: sequence,
      payload,
    }) as unknown as SessionEvent;
  owner.applyEvent(sessionEvent(event("model_request_started")));
  const before = structuredClone(owner.snapshot);
  const deltas = owner.applyEvent(
    sessionEvent(
      event("model_request_completed", {
        durationMs: 3500,
        timeToFirstContentMs: 1500,
        usage: { outputTokens: 120 },
      }),
    ),
  );
  const replica = conversationSnapshotSchema.parse(applyConversationDeltas(before, deltas));
  assert.deepEqual(replica.usage.generation, owner.snapshot.usage.generation);
  const measured = owner.snapshot.usage.generation;
  assert.equal(measured?.outputTokens, 120);
  owner.applyEvent(
    sessionEvent(
      { querySource: "main_turn", usage: { inputTokens: 50, outputTokens: 120 } },
      "model_complete",
    ),
  );
  assert.deepEqual(owner.snapshot.usage.generation, measured);
  owner.applyEvent(
    sessionEvent(
      event("model_request_started", { requestId: "stale" }),
      "model_network_status",
      "old-turn",
    ),
  );
  assert.deepEqual(owner.snapshot.usage.generation, measured);
  owner.snapshot.control.phase = "completed";
  owner.applyEvent(sessionEvent(event("model_request_started", { requestId: "late" })));
  assert.deepEqual(owner.snapshot.usage.generation, measured);
});

test("ignores other queries and late requests; retries discard previous measurements", () => {
  const start = projectGenerationSpeed(null, event("model_request_started"));
  assert.equal(
    projectGenerationSpeed(start, event("model_request_started", { querySource: "title" })),
    start,
  );
  const retry = projectGenerationSpeed(start, event("model_request_started", { requestId: "r2" }));
  assert.equal(retry?.requestId, "r2");
  assert.equal(
    projectGenerationSpeed(
      retry,
      event("model_request_completed", { usage: { outputTokens: 99 } }),
    ),
    retry,
  );
  const failed = projectGenerationSpeed(retry, event("model_request_failed", { requestId: "r2" }));
  assert.equal(failed?.phase, "failed");
  assert.equal(failed?.outputTokens, null);
});

test("rejects missing, negative, zero interval or nonfinite timing", () => {
  const start = projectGenerationSpeed(null, event("model_request_started"));
  for (const time of [undefined, -1, Infinity, NaN, 1000, 2000]) {
    const done = projectGenerationSpeed(
      start,
      event("model_request_completed", {
        durationMs: 1000,
        timeToFirstContentMs: time,
        usage: { outputTokens: -5 },
      }),
    );
    assert.equal(done?.outputTokens, null);
    assert.equal(done?.generationDurationMs, null);
  }
  assert.equal(
    projectGenerationSpeed(
      start,
      event("model_request_completed", {
        durationMs: 1000,
        timeToFirstContentMs: 0,
        usage: { outputTokens: 0 },
      }),
    )?.generationDurationMs,
    1000,
  );
});
