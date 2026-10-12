import { useState } from "react";
import { ArrowLeft, Plus } from "@/components/icons/tabler.js";
import { Button } from "@/components/ui/button.js";
import { PluginInstallEmptyState } from "@/settings/PluginInstallEmptyState.js";
import { WebRemoteControlDialog } from "@/WebRemoteControlDialog.js";
import { useMyCodeIntl } from "@/i18n/IntlProvider.js";

/** 仅拥有当前可见标签；连接流程仍由 Root 中唯一的向导实例管理。 */
export function ConnectionsSection({
  workspacePath,
  workspaceIdentity,
  onConnectionPanelMount,
}: {
  workspacePath?: string;
  workspaceIdentity?: string;
  onConnectionPanelMount?: (container: HTMLDivElement | null) => void;
}) {
  const { intl } = useMyCodeIntl();
  const [tab, setTab] = useState<"mobile" | "remote">("mobile");
  const [adding, setAdding] = useState(false);
  const mobileUnavailable = tab === "mobile" && !workspacePath;
  const label = intl.formatMessage({
    id: tab === "mobile" ? "webRemoteControl.trigger" : "remote.trigger",
  });
  return (
    <section className="space-y-5" data-testid="settings-connections">
      <div
        role="tablist"
        aria-label={intl.formatMessage({ id: "settings.connections.title" })}
        className="flex flex-wrap gap-2"
      >
        {(["mobile", "remote"] as const)
          .filter((id) => id === "mobile" || onConnectionPanelMount)
          .map((id) => (
            <Button
              key={id}
              id={`connections-tab-${id}`}
              role="tab"
              aria-selected={tab === id}
              aria-controls={`connections-panel-${id}`}
              variant={tab === id ? "secondary" : "ghost"}
              onClick={() => {
                setTab(id);
                setAdding(false);
              }}
            >
              {intl.formatMessage({
                id: id === "mobile" ? "webRemoteControl.trigger" : "remote.trigger",
              })}
            </Button>
          ))}
      </div>
      <div
        role="tabpanel"
        id={`connections-panel-${tab}`}
        aria-labelledby={`connections-tab-${tab}`}
      >
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="flex h-7 items-center text-ui-base font-medium">{label}</h3>
            {adding ? (
              <Button
                variant="ghost"
                size="sm"
                data-testid="connections-back"
                onClick={() => setAdding(false)}
              >
                <ArrowLeft className="size-4" />
                {intl.formatMessage({ id: "common.back" })}
              </Button>
            ) : null}
          </div>
          {/* 旧侧栏直接挂载配置/向导；仅 Add 才挂载，保持 Root 的唯一远程请求 owner。 */}
          {!adding ? (
            <PluginInstallEmptyState
              title={intl.formatMessage({ id: "settings.connections.add" })}
              description={intl.formatMessage({
                id: mobileUnavailable
                  ? "settings.connections.workspaceRequired"
                  : tab === "mobile"
                    ? "settings.connections.mobileDescription"
                    : "settings.connections.remoteDescription",
              })}
              actions={
                <Button
                  data-testid="connections-add"
                  disabled={mobileUnavailable}
                  onClick={() => setAdding(true)}
                >
                  <Plus data-icon="inline-start" />
                  {intl.formatMessage({ id: "settings.connections.add" })}
                </Button>
              }
            />
          ) : tab === "mobile" ? (
            workspacePath ? (
              <WebRemoteControlDialog
                open
                onOpenChange={() => {}}
                workspacePath={workspacePath}
                workspaceIdentity={workspaceIdentity}
                inline
              />
            ) : (
              <p className="rounded-xl border border-border bg-card p-5 text-ui-base text-foreground-subtle">
                {intl.formatMessage({ id: "settings.connections.workspaceRequired" })}
              </p>
            )
          ) : (
            <div
              ref={onConnectionPanelMount}
              data-testid="settings-connection-panel"
              className="min-h-120 rounded-xl border border-border bg-card"
            />
          )}
        </div>
      </div>
    </section>
  );
}
