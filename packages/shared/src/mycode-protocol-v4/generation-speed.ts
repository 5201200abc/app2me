import { z } from "zod";

/** 同一次请求的 runtime 测量；流式估算与服务端实测必须显式区分。 */
export const generationMeasurementSchema = z
  .object({
    requestId: z.string().min(1),
    phase: z.enum(["waiting", "generating", "completed", "failed"]),
    outputTokens: z.number().int().nonnegative().nullable(),
    generationDurationMs: z.number().finite().positive().nullable(),
    tokenCountSource: z.enum(["estimated", "provider"]).optional(),
    firstContentAtMs: z.number().finite().optional(),
    weightedCharacters: z.number().int().nonnegative().optional(),
    lastStreamSequence: z.number().int().nonnegative().optional(),
  })
  .strict();
export type GenerationMeasurement = z.infer<typeof generationMeasurementSchema>;
