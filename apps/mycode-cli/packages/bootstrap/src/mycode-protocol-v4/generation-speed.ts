import type { ModelNetworkStatusPayload, ModelStreamingPayload } from "@mycode/contracts";
import { ESTIMATED_TOKEN_CHAR_DIVISOR } from "@mycode/shared";
import type { GenerationMeasurement } from "@mycode/shared/mycode-protocol-v4";

export function projectGenerationSpeed(
  current: GenerationMeasurement | null,
  payload: ModelNetworkStatusPayload,
  occurredAtMs?: number,
  sequence?: number,
): GenerationMeasurement | null {
  if (payload.querySource !== "main_turn") return current;
  if (payload.type === "model_request_started") {
    if (current?.requestId === payload.requestId) return current;
    return {
      requestId: payload.requestId,
      phase: "waiting",
      outputTokens: null,
      generationDurationMs: null,
      ...(sequence === undefined ? {} : { lastStreamSequence: sequence }),
    };
  }
  if (
    !current ||
    current.requestId !== payload.requestId ||
    current.phase === "completed" ||
    current.phase === "failed"
  )
    return current;
  switch (payload.type) {
    case "model_first_content":
      return current.phase === "generating"
        ? current
        : {
            ...current,
            phase: "generating",
            ...(occurredAtMs === undefined ? {} : { firstContentAtMs: occurredAtMs }),
          };
    case "model_request_completed": {
      const tokens = payload.usage?.outputTokens;
      const first = payload.timeToFirstContentMs;
      const duration = payload.durationMs;
      const hasTokens = tokens !== undefined && Number.isSafeInteger(tokens) && tokens >= 0;
      return {
        ...current,
        phase: "completed",
        outputTokens: hasTokens ? tokens : current.outputTokens,
        ...(hasTokens ? { tokenCountSource: "provider" as const } : {}),
        generationDurationMs:
          first !== undefined &&
          Number.isFinite(first) &&
          first >= 0 &&
          Number.isFinite(duration) &&
          duration > first
            ? duration - first
            : hasTokens
              ? null
              : current.generationDurationMs,
      };
    }
    case "model_request_failed":
      return { ...current, phase: "failed", outputTokens: null, generationDurationMs: null };
    default:
      return current;
  }
}

export function projectStreamingGenerationSpeed(
  current: GenerationMeasurement | null,
  stream: Pick<ModelStreamingPayload, "kind" | "delta">,
  occurredAtMs: number,
  sequence: number,
): GenerationMeasurement | null {
  if (
    !current ||
    (current.phase !== "waiting" && current.phase !== "generating") ||
    !["text_delta", "reasoning_delta", "tool_input_delta"].includes(stream.kind ?? "") ||
    !stream.delta ||
    !Number.isFinite(occurredAtMs) ||
    sequence <= (current.lastStreamSequence ?? -1)
  )
    return current;
  const first = current.firstContentAtMs ?? occurredAtMs;
  if (occurredAtMs < first) return current;
  // 之前仅在 completed 分支算速度，流式阶段必然一直是空值。
  // 累加加权字符后统一取整，避免把每个网络片段当成 token；与现有上下文估算公式一致。
  const weightedCharacters =
    (current.weightedCharacters ?? 0) +
    stream.delta.length +
    (stream.delta.match(/[一-鿿]/g)?.length ?? 0);
  return {
    ...current,
    phase: "generating",
    firstContentAtMs: first,
    weightedCharacters,
    lastStreamSequence: sequence,
    tokenCountSource: "estimated",
    outputTokens: Math.ceil(weightedCharacters / ESTIMATED_TOKEN_CHAR_DIVISOR),
    generationDurationMs: occurredAtMs > first ? occurredAtMs - first : null,
  };
}
