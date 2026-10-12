import type { ProviderConfigObject } from "@mycode/provider";
import { PackageIcon } from "@/components/icons/tabler.js";
import { cn } from "@/components/lib/utils.js";
import deepseek from "@/assets/model-icons/deepseek.svg";
import qwen from "@/assets/model-icons/qwen.svg";
import openai from "@/assets/model-icons/openai.svg";
import anthropic from "@/assets/model-icons/anthropic.svg";
import kimi from "@/assets/model-icons/kimi.svg";
import minimax from "@/assets/model-icons/minimax.svg";
import grok from "@/assets/model-icons/grok.svg";
import mimo from "@/assets/model-icons/xiaomimimo.svg";
import alibaba from "@/assets/model-icons/alibabacloud.svg";
import openrouter from "@/assets/model-icons/openrouter.svg";
import opencode from "@/assets/model-icons/opencode.svg";

import huggingface from "@/assets/model-icons/huggingface.svg";

const LOGOS: Readonly<Record<string, { src: string; color?: string; native?: boolean }>> = {
  huggingface: { src: huggingface, color: "#d99a00" },
  deepseek: { src: deepseek, native: true },
  qwen: { src: qwen, native: true },
  openai: { src: openai, color: "#10a37f" },
  anthropic: { src: anthropic, color: "#d97757" },
  minimax: { src: minimax, color: "#f23f77" },
  openrouter: { src: openrouter, color: "#7c5cfc" },
  opencode: { src: opencode, color: "#3b82f6" },
  "moonshot-kimi": { src: kimi, color: "#4f6cff" },
  xai: { src: grok, color: "#6366f1" },
  "xiaomi-mimo": { src: mimo, color: "#ff6900" },
  "alibaba-model-studio": { src: alibaba, color: "#ff6a00" },
};

export function ModelLogo({
  logo,
  className,
}: {
  logo?: ProviderConfigObject["logo"];
  className?: string;
}) {
  const artwork = logo?.type === "builtin" ? LOGOS[logo.key] : undefined;
  if (!artwork)
    return (
      <PackageIcon
        aria-hidden="true"
        data-model-logo
        style={{ color: "var(--color-icon-blue)" }}
        className={cn("shrink-0", className)}
      />
    );
  // 官方原始 SVG 自带形状和颜色；遮罩重染会丢失品牌图形中的分段和原色。
  if (artwork.native)
    return (
      <img
        src={artwork.src}
        alt=""
        aria-hidden="true"
        data-model-logo
        className={cn("block shrink-0 object-contain", className)}
      />
    );
  // Vite 会内联小 SVG，data URL 内的引号会使无引号 url() 失效并露出方块底色。
  // 旧 bg-current 把所有系列变成文字色；系列颜色在这里统一供 Chat / Code 使用。
  return (
    <span
      aria-hidden="true"
      data-model-logo
      className={cn("block shrink-0", className)}
      style={{
        backgroundColor: artwork.color,
        maskImage: `url("${artwork.src}")`,
        maskSize: "contain",
        maskPosition: "center",
        maskRepeat: "no-repeat",
      }}
    />
  );
}
