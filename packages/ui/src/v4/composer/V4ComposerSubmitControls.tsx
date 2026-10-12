import { useMemo, type ReactNode } from "react";
import { MYCODE_AGENT_PROVIDER, calculateOutputTps, type MyCodeProvider } from "@mycode/shared";
import type { SessionUsageState } from "@mycode/shared/mycode-protocol-v4";
import { ChatContextUsage } from "@/chat-input-toolbar/contextUsage.js";
import { useMyCodeIntl } from "@/i18n/IntlProvider.js";

/** 用量只消费同一 snapshot；位置由底栏拥有，不创建新的用量状态。 */
export function V4ComposerContextUsage({
  usage,
  provider,
  disabled,
  onSendCompressionCommand,
}: {
  usage: SessionUsageState | null;
  provider?: MyCodeProvider;
  disabled: boolean;
  onSendCompressionCommand?: (command: string) => void;
}) {
  const { intl, locale } = useMyCodeIntl();
  const taskUsage = useMemo(() => {
    const contextWindow = usage?.contextWindow;
    if (!contextWindow) return null;
    return {
      used: contextWindow.usedTokens,
      size: contextWindow.maxTokens,
      ...(contextWindow.cache ? { cache: contextWindow.cache } : {}),
      ...(contextWindow.breakdown ? { breakdown: contextWindow.breakdown } : {}),
    };
  }, [usage?.contextWindow]);
  const generation = usage?.generation;
  // 无输出时不渲染占位；旧逻辑无条件挂载速度节点，空会话也会长期显示破折号。
  const showSpeed =
    (generation?.outputTokens ?? 0) > 0 &&
    (generation?.phase === "generating" || generation?.phase === "completed");
  const tps =
    generation?.phase === "completed" || generation?.phase === "generating"
      ? calculateOutputTps(generation.outputTokens ?? undefined, generation.generationDurationMs)
      : null;
  const speedTitle = intl.formatMessage({
    id:
      tps === null
        ? "chat.toolbar.tps.unavailable"
        : generation?.tokenCountSource === "estimated"
          ? "chat.toolbar.tps.estimated"
          : "chat.toolbar.tps.measured",
  });

  return (
    <span className="inline-flex shrink-0 items-center gap-1.5" data-composer-generation-metrics>
      <ChatContextUsage
        taskUsage={taskUsage}
        selectedProvider={provider ?? MYCODE_AGENT_PROVIDER}
        intl={intl}
        locale={locale}
        onSendCompressionCommand={onSendCompressionCommand}
        compressionDisabled={disabled}
      />
      {showSpeed && (
        <span
          data-generation-tps
          data-token-count-source={generation?.tokenCountSource}
          className="whitespace-nowrap text-ui-sm tabular-nums text-foreground-subtle"
          title={speedTitle}
          aria-label={speedTitle}
        >
          {tps === null
            ? "·"
            : new Intl.NumberFormat(locale, {
                maximumFractionDigits: 0,
              }).format(tps)}{" "}
          t/s
        </span>
      )}
    </span>
  );
}

export function V4ComposerSubmitControls({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-w-0 items-center gap-1" data-composer-submit-controls>
      {children}
    </div>
  );
}
