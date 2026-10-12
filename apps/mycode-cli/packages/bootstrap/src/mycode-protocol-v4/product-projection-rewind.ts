import type { CheckpointCreatedPayload, SessionEvent } from "@mycode/contracts";

import type { ConversationDelta, ConversationRow } from "@mycode/shared/mycode-protocol-v4";

import { type ConversationEditTarget } from "./product-projection-session-config-seed.js";

import type { ProjectionEngine } from "./product-projection-engine.js";
export const projectionRewind = {
  onCheckpointCreated(this: ProjectionEngine, event: SessionEvent): ConversationDelta[] {
    // 工具执行中就替换权威净统计；停止后或旧 turn 的迟到事件不能覆盖当前行。
    if (!this.acceptsActiveModelEvent(event)) return [];
    const payload = event.payload as CheckpointCreatedPayload;
    if (payload.scope !== "workspace" && payload.scope !== "both") return [];
    if (!payload.fileChanges?.files) return [];
    const rowId = this.turnHeaderRowIdByTurnId.get(this.turnIdOf(event));
    const header = rowId === undefined ? undefined : this.findRow(rowId);
    if (header?.kind !== "turnHeader") return [];
    return [
      {
        op: "row.upserted",
        row: { ...header, fileChanges: { ...payload.fileChanges, state: "active" } },
      },
    ];
  },
  /**
   * rewind/edit/retry 的 live 投影截断（editUserQuery/retryTurn 的
   * `row.removed(target 起)`）。RewindTriggered 带 targetMessageId → 反查 rowId →
   * 从该行所属 turn 的首行（turnHeader）起整段移除，让 live 订阅者即时看到截断，
   * 后续 editRerun 新 turn 走既有事件路径追加。冷订阅/刷新的 truncated transcript
   * 由 transcript 合成 hydration 兜底重建。
   * messageId 反查不到（user 行暂无 messageId、或迟到）时返回空，不误删。
   */
  onRewindTriggered(this: ProjectionEngine, event: SessionEvent): ConversationDelta[] {
    const payload = event.payload as {
      targetMessageId?: string;
      scope?: string;
      branchCutAfterMessageId?: string;
      branchGeneration?: number;
      createdMessageId?: string;
      reason?: string;
    };
    if (payload.scope === "workspace" && payload.reason === "file_summary_rewind") {
      const targetMessageId = payload.targetMessageId;
      if (!targetMessageId) return [];
      const targetRowId = this.rowIdForMessageId(targetMessageId);
      if (targetRowId === null) return [];
      const targetRow = this.findRow(targetRowId);
      if (!targetRow) return [];
      const headerRowId = this.turnHeaderRowIdByTurnId.get(targetRow.turnId);
      const headerRow = headerRowId !== undefined ? this.findRow(headerRowId) : undefined;
      if (headerRow?.kind !== "turnHeader" || !headerRow.fileChanges) return [];
      return [
        {
          op: "row.upserted",
          row: {
            ...headerRow,
            fileChanges: {
              ...headerRow.fileChanges,
              state: "reverted",
            },
          },
        },
      ];
    }
    // 新语义只消费带 branchGeneration/cut 的已提交 conversation rewind；createdMessageId
    // 仅兼容旧 transcript。失败/冲突不发事件，因此不会制造 UI 假截断。
    const applied =
      (payload.branchGeneration !== undefined && payload.branchCutAfterMessageId !== undefined) ||
      payload.createdMessageId !== undefined;
    if ((payload.scope !== "conversation" && payload.scope !== "both") || !applied) return [];
    const targetMessageId = payload.targetMessageId;
    if (!targetMessageId) return [];
    const targetRowId = this.rowIdForMessageId(targetMessageId);
    if (targetRowId === null) return [];
    const targetRow = this.findRow(targetRowId);
    if (!targetRow) return [];
    // 从该行所属 turn 的首行起移除（整段 turn 被 rewind/edit/retry 替换）。
    const turnHeaderRowId = this.turnHeaderRowIdByTurnId.get(targetRow.turnId) ?? targetRowId;
    const fromRowId = Math.min(turnHeaderRowId, targetRowId);
    // 清理被移除行的 messageId/tool 索引，避免悬挂映射。
    for (const [rowId] of this.messageIdByRowId) {
      if (rowId >= fromRowId) this.messageIdByRowId.delete(rowId);
    }
    for (const [messageId, rowId] of this.outputContinuationRowIdByMessageId) {
      if (rowId >= fromRowId) this.outputContinuationRowIdByMessageId.delete(messageId);
    }
    for (const [rowId, entityId] of this.entityIdByRowId) {
      if (rowId >= fromRowId) {
        this.entityIdByRowId.delete(rowId);
        this.editTargetByEntityId.delete(entityId);
      }
    }
    for (const [hookInvocationId, rowId] of this.hookRowIdByInvocationId) {
      if (rowId >= fromRowId) {
        this.rewoundHookInvocationIds.add(hookInvocationId);
        this.hookRowIdByInvocationId.delete(hookInvocationId);
      }
    }
    return [
      { op: "row.removed", fromRowId },
      ...(this.snapshot.usage.generation
        ? [
            {
              op: "state.updated" as const,
              patch: { usage: { ...this.snapshot.usage, generation: null } },
            },
          ]
        : []),
    ];
  },
  /** messageId → rowId 反查（messageIdByRowId 的逆向线性扫描；行数有界，无需额外索引）。 */
  rowIdForMessageId(this: ProjectionEngine, messageId: string): number | null {
    const continuationRowId = this.outputContinuationRowIdByMessageId.get(messageId);
    if (continuationRowId !== undefined) return continuationRowId;
    for (const [rowId, mid] of this.messageIdByRowId) {
      if (mid === messageId) return rowId;
    }
    return null;
  },
  /**
   * 任意 rowId → 其所属 turn 的 rewind 锚点 messageId。新 live/cold user row 都应
   * 直接携持久 user messageId；同 turn assistant 只保留为旧事件兼容 fallback。
   * `canEdit` 不允许依赖该 fallback，必须由 user row 自身的 exact target 驱动。
   */
  getTurnRewindAnchor(this: ProjectionEngine, rowId: number): string | null {
    return this.rewindAnchorForRows(this.snapshot.rows.window, rowId);
  },
  rewindAnchorForRows(
    this: ProjectionEngine,
    rows: readonly ConversationRow[],
    rowId: number,
  ): string | null {
    const row = rows.find((candidate) => candidate.rowId === rowId);
    if (!row) return null;
    const turnId = row.turnId;
    for (const [candidateRowId, messageId] of this.messageIdByRowId) {
      const candidate = rows.find((item) => item.rowId === candidateRowId);
      if (candidate && candidate.turnId === turnId) return messageId;
    }
    return null;
  },
  /**
   * real-user row 的展示身份与命令身份必须原子登记。
   * TurnSteerDrained 曾只写 messageId/entityId，漏写 edit target，
   * 导致 UI action 与 editUserQuery resolver 对同一行得出相反结论。
   */
  registerCanonicalUserRowTarget(
    this: ProjectionEngine,
    rowId: number,
    entityId: string,
    editTarget?: ConversationEditTarget,
  ): void {
    this.entityIdByRowId.set(rowId, entityId);
    if (!editTarget) return;
    this.messageIdByRowId.set(rowId, editTarget.transcriptMessageId);
    this.editTargetByEntityId.set(entityId, editTarget);
  },
};
export type ProjectionRewindMethods = typeof projectionRewind;
