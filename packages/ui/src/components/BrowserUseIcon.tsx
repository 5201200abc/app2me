import { BrowserIcon } from "@/components/icons/tabler.js";
import { cn } from "@/components/lib/utils.js";
import "./browser-use-icon.css";

/** 浏览器能力的蓝白图形；沿用侧栏 Browser 的同一轮廓。 */
export function BrowserUseIcon({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "browser-use-icon inline-flex size-10 shrink-0 items-center justify-center",
        className,
      )}
      aria-hidden="true"
    >
      <BrowserIcon className="size-2/3" strokeWidth={1.8} />
    </span>
  );
}
