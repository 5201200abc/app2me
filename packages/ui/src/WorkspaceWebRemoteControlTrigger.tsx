import { useState } from "react";
import { Smartphone } from "@/components/icons/tabler.js";
import { Button } from "@/components/ui/button.js";
import { cn } from "@/components/lib/utils.js";
import { ControlHintTooltip } from "@/ControlHintTooltip.js";
import { useMyCodeIntl } from "@/i18n/IntlProvider.js";
import { logger } from "@/logger.js";
import { WebRemoteControlDialog } from "@/WebRemoteControlDialog.js";

export function WorkspaceWebRemoteControlTrigger({
  workspacePath,
  workspaceIdentity,
  compact = false,
  settingsSidebar = false,
  className,
}: {
  workspacePath: string;
  workspaceIdentity?: string;
  compact?: boolean;
  settingsSidebar?: boolean;
  className?: string;
}) {
  const { intl } = useMyCodeIntl();
  const [webRemoteControlOpen, setWebRemoteControlOpen] = useState(false);
  return (
    <>
      <ControlHintTooltip
        title={intl.formatMessage({ id: "webRemoteControl.trigger" })}
        side={settingsSidebar ? "right" : "top"}
        align="center"
        triggerClassName={compact ? undefined : "w-full"}
      >
        <Button
          variant="ghost"
          onClick={() => {
            logger.info("[WorkspaceWebRemoteControlTrigger] 打开远程控制弹层", {
              workspacePath,
              workspaceIdentity: workspaceIdentity ?? "none",
            });
            setWebRemoteControlOpen(true);
          }}
          size={compact ? "icon-lg" : "lg"}
          data-testid={settingsSidebar ? "settings-remote-control" : undefined}
          aria-label={intl.formatMessage({ id: "webRemoteControl.trigger" })}
          className={cn(
            compact
              ? "text-foreground hover:bg-surface-hover hover:text-foreground"
              : "w-full justify-start gap-2 text-foreground hover:bg-surface-hover hover:text-foreground",
            className,
            settingsSidebar &&
              "h-8 rounded-lg border-0 px-2.5 text-ui-caption max-lg:mx-auto max-lg:size-10 max-lg:justify-center max-lg:px-0",
          )}
        >
          {/* 入口统一使用远程控制图标，具体 Bot 渠道在弹层内区分。 */}
          <Smartphone className="size-4 text-foreground-subtle" />
          {compact ? (
            <span className="sr-only">
              {intl.formatMessage({ id: "webRemoteControl.trigger" })}
            </span>
          ) : (
            <span
              className={cn(settingsSidebar && "min-w-0 flex-1 truncate text-left max-lg:sr-only")}
            >
              {intl.formatMessage({ id: "webRemoteControl.trigger" })}
            </span>
          )}
        </Button>
      </ControlHintTooltip>
      <WebRemoteControlDialog
        open={webRemoteControlOpen}
        onOpenChange={setWebRemoteControlOpen}
        workspacePath={workspacePath}
        workspaceIdentity={workspaceIdentity}
      />
    </>
  );
}
