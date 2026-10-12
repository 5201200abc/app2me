import type { ReactNode } from "react";
import { AppWindow, Pointer2Icon } from "@/components/icons/tabler.js";
import { ComputerUseIcon } from "@/components/ComputerUseIcon.js";
import "./settings-capability.css";

/** 能力开关共用行布局；Logo 是界面原生矢量，跟随主题与字号缩放。 */
export function SettingsCapabilityRow({
  kind,
  label,
  description,
  control,
  detail,
}: {
  kind: "computer" | "browser";
  label: ReactNode;
  description?: ReactNode;
  control: ReactNode;
  detail?: ReactNode;
}) {
  return (
    <div className="settings-capability-row" data-settings-capability={kind}>
      <div className="settings-capability-logo" aria-hidden="true">
        {kind === "computer" ? (
          <ComputerUseIcon className="size-full" />
        ) : (
          <>
            <AppWindow className="settings-capability-browser-window" />
            <Pointer2Icon className="settings-capability-browser-pointer" />
          </>
        )}
      </div>
      <div className="min-w-0">
        <div data-settings-title className="text-ui-lg font-normal text-foreground">
          {label}
        </div>
        {description ? (
          <div className="mt-0.5 text-ui-sm leading-relaxed text-foreground-subtle">
            {description}
          </div>
        ) : null}
      </div>
      <div className="flex shrink-0 items-center justify-end">{control}</div>
      {detail ? <div className="settings-capability-detail">{detail}</div> : null}
    </div>
  );
}
