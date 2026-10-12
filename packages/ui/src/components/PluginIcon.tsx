import { useState, type ReactNode } from "react";
import { Blocks } from "@/components/icons/tabler.js";
import { cn } from "@/components/lib/utils.js";
import { resolvePluginIconSource } from "@/lib/pluginIconSource.js";
import { ComputerUseIcon } from "@/components/ComputerUseIcon.js";
import { BrowserUseIcon } from "@/components/BrowserUseIcon.js";
import { OFFICIAL_BROWSER_USE_PLUGIN_ID } from "@/lib/controlCapabilityIdentity.js";
import { MYCODE_CUA_OFFICIAL_PLUGIN_ID } from "@mycode/shared";

/** Plugin 原始图标；支持官方内置图标与 HTTPS，缺失或失败时使用调用方兜底，默认回退 Blocks。 */
export function PluginIcon({
  src,
  pluginId,
  className,
  iconClassName,
  fallbackIcon,
  insetArtwork = false,
}: {
  src?: string;
  pluginId?: string;
  className?: string;
  iconClassName?: string;
  fallbackIcon?: ReactNode;
  insetArtwork?: boolean;
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const resolvedSrc = resolvePluginIconSource(pluginId, src);
  const showImage = Boolean(resolvedSrc) && !imageFailed;
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex shrink-0 select-none items-center justify-center rounded-xl bg-surface",
        !showImage && "text-sky-500",
        className,
      )}
    >
      {pluginId === MYCODE_CUA_OFFICIAL_PLUGIN_ID ? (
        <ComputerUseIcon className={insetArtwork ? "size-2/3" : "size-full"} />
      ) : pluginId === OFFICIAL_BROWSER_USE_PLUGIN_ID ? (
        <BrowserUseIcon className={insetArtwork ? "size-2/3" : "size-full"} />
      ) : showImage ? (
        <img
          src={resolvedSrc}
          alt=""
          draggable={false}
          className="h-2/3 w-2/3 object-contain"
          onError={() => setImageFailed(true)}
        />
      ) : fallbackIcon ? (
        fallbackIcon
      ) : (
        <Blocks className={cn("size-4", iconClassName)} />
      )}
    </span>
  );
}
