import type { ConversationRow } from "@mycode/shared/mycode-protocol-v4";
import { stripDisplayEmoji } from "@/lib/compactConversationDisplay.js";

export interface ConversationInventoryPullRequest {
  url: string;
  title: string;
  rowId: number;
}

const MAX_STRUCTURED_DEPTH = 8;

export function conversationInventoryPullRequests(rows: readonly ConversationRow[]) {
  const requests = new Map<string, ConversationInventoryPullRequest>();
  const titled = new Set<string>();
  const add = (raw: string, rowId: number, title?: string) => {
    const parsed = parsePullRequestUrl(raw);
    if (!parsed) return;
    const previous = requests.get(parsed.url);
    const realTitle = title?.trim() ? stripDisplayEmoji(title.trim()) : undefined;
    requests.set(parsed.url, {
      url: parsed.url,
      rowId,
      title: realTitle ?? (titled.has(parsed.url) ? previous?.title : undefined) ?? parsed.label,
    });
    if (realTitle) titled.add(parsed.url);
  };
  const scanText = (text: string, rowId: number) => {
    for (const match of text.matchAll(/\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/gu))
      add(match[2]!, rowId, match[1]);
    for (const match of text.matchAll(/https?:\/\/[^\s<>"'`]+/gu))
      add(match[0].replace(/[)\].,;!?]+$/u, ""), rowId);
  };
  const scanStructured = (value: unknown, rowId: number, depth = 0): void => {
    if (depth > MAX_STRUCTURED_DEPTH || !value) return;
    if (typeof value === "string") {
      scanText(value, rowId);
      // MCP content.text 可能再次封装 JSON；读取同一结果载荷内的真实标题。
      if (value.trimStart().startsWith("{") || value.trimStart().startsWith("[")) {
        try {
          scanStructured(JSON.parse(value), rowId, depth + 1);
        } catch {
          /* 普通文本已提取。 */
        }
      }
      return;
    }
    if (typeof value !== "object") return;
    if (Array.isArray(value)) {
      value.forEach((item) => scanStructured(item, rowId, depth + 1));
      return;
    }
    const record = value as Record<string, unknown>;
    const title = typeof record.title === "string" ? record.title : undefined;
    for (const field of ["html_url", "url", "web_url"]) {
      if (typeof record[field] === "string") add(record[field], rowId, title);
    }
    for (const item of Object.values(record)) {
      scanStructured(item, rowId, depth + 1);
    }
  };
  for (const row of rows) {
    if (row.kind === "assistantText" || row.kind === "userInput") scanText(row.text, row.rowId);
    else if (row.kind === "toolCall" && row.status === "success" && row.output?.text) {
      // 工具返回可能是结构化 JSON 或普通文本；只投影已有 PR 证据，不推断创建结果。
      try {
        scanStructured(JSON.parse(row.output.text), row.rowId);
      } catch {
        // 非 JSON 输出仍按实际链接提取，非法网址由统一解析器忽略。
      }
      scanText(row.output.text, row.rowId);
    }
  }
  return [...requests.values()];
}

function parsePullRequestUrl(raw: string): { url: string; label: string } | undefined {
  try {
    const url = new URL(raw);
    if (!["http:", "https:"].includes(url.protocol) || url.username || url.password)
      return undefined;
    const match = /^\/([^/]+)\/([^/]+)\/pull\/([1-9]\d*)(?:\/.*)?$/u.exec(url.pathname);
    if (!match) return undefined;
    url.pathname = `/${match[1]}/${match[2]}/pull/${match[3]}`;
    url.search = "";
    url.hash = "";
    return { url: url.href, label: `${match[2]} #${match[3]}` };
  } catch {
    return undefined;
  }
}
