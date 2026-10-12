import type { MyCodeConfigOption } from "@mycode/shared";
import { isNoThoughtLevel } from "./thoughtLevelOptions.js";

const THOUGHT_STRENGTH_COLORS: Record<string, string> = {
  low: "#9CA3AF",
  medium: "#3B82F6",
  high: "#EAB308",
  xhigh: "#F97316",
  "extra-high": "#F97316",
  extra_high: "#F97316",
  max: "#DC2626",
};

/** 档位顺序由 Host 声明，滑杆只做离散索引投影，不创建 high 等别名。 */
export function resolveThoughtSlider(
  option: Pick<MyCodeConfigOption, "options" | "currentValue" | "defaultValue">,
) {
  const entries = option.options ?? [];
  // 原滑杆只识别 disabled，目录里的 off/none 等关闭值会被错误地当成强度档位。
  const off = entries.find(isNoThoughtLevel);
  const levels = entries.filter((entry) => !isNoThoughtLevel(entry));
  const selectedIndex = levels.findIndex((entry) => entry.value === option.currentValue);
  const defaultValue = entries.some((entry) => entry.value === option.defaultValue)
    ? option.defaultValue
    : levels.at(-1)?.value;
  return {
    off,
    levels,
    selectedIndex,
    // 颜色按原始等级语义派生；不能按槽位着色，否则 Qwen 三档会把 xhigh 误画成 High。
    color:
      selectedIndex < 0
        ? "#9CA3AF"
        : (THOUGHT_STRENGTH_COLORS[String(option.currentValue).trim().toLowerCase()] ??
          "var(--color-reasoning-accent)"),
    // DeepSeek 默认 high；恢复默认或重新开启不能无条件跳到最高档 max。
    defaultValue,
    enabled: selectedIndex >= 0,
    isToggle: levels.length <= 1,
  };
}
