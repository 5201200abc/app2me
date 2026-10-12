import { useId } from "react";
import { Pointer2Icon } from "@/components/icons/tabler.js";
import { cn } from "@/components/lib/utils.js";
import "./computer-use-icon.css";

/** 计算机使用的同一品牌图形供能力卡和控制候选复用。 */
export function ComputerUseIcon({ className }: { className?: string }) {
  const gradientId = useId();
  return (
    <span
      className={cn("computer-use-icon relative inline-flex size-10 shrink-0", className)}
      aria-hidden="true"
    >
      <svg viewBox="0 0 48 48" focusable="false">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="var(--color-icon-blue)" />
            <stop offset="0.55" stopColor="var(--color-white)" />
            <stop offset="1" stopColor="var(--color-fuchsia-500)" />
          </linearGradient>
        </defs>
        <Pointer2Icon x="9" y="9" width="30" height="30" fill={`url(#${gradientId})`} />
      </svg>
    </span>
  );
}
