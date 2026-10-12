import { useMemo } from "react";
import {
  sortPluginStoreEntries,
  isPublicStoreMarketplaceId,
  resolvePluginDisplayName,
  resolveLocalizedText,
  MYCODE_NODE_REPL_HOST_PLUGIN_ID,
  type MyCodePluginReferenceCatalogEntry,
} from "@mycode/shared";
import type { MentionCategoryResult, MentionItem } from "@/mentions/mentionTypes.js";
import { filterMentionItemsWithOptions } from "@/mentions/mentionSearch.js";
import { buildPluginMentionMarkdown } from "@/mentions/mentionMarkdown.js";
import { usePluginReferenceCatalog } from "@/hooks/usePluginReferenceCatalog.js";
import { useMyCodeIntl } from "@/i18n/IntlProvider.js";
import { isControlCapability } from "@/lib/controlCapabilityIdentity.js";

interface PluginMentionLabels {
  conflictReason: string;
  disabledCapabilityReason?: string;
}

// - @ 候选只展示 enabled Plugin；+ 菜单可展示关闭的官方能力，但禁止引用。
// - 同名 manifest 冲突（conflictingPluginIds 非空）保持可见但禁选，展示冲突原因（V1 fail closed）。
// - markdown 载体固定 `[@Label](plugin://stable-id)`；label 仅展示，身份在 destination。
//   面板展示名 displayLabel 按当前 locale 走全 app 统一的 resolvePluginDisplayName；label 与
//   载体 label 固定 entry.name，chip/canonical text/reminder 不随 locale 变化（chip 节点复用
//   item.label，若本地化 label 会与按 markdown 重建的消息气泡文案分裂）。
// - keywords 并入 listing 的全部语言显示名（无论当前 locale）：英文界面下打中文
//   也能搜到官方插件（插件 @ 引用中文搜索）。
function mapPluginCatalogToMentionItemsForTest(
  entries: MyCodePluginReferenceCatalogEntry[],
  labels: PluginMentionLabels,
  locale: string,
  includeDisabledCapabilities = false,
): MentionItem[] {
  const sorted = [
    ...sortPluginStoreEntries(
      entries.filter((entry) => isPublicStoreMarketplaceId(entry.marketplace)),
      (entry) => ({
        id: entry.pluginId,
        category: entry.category,
        displayName: resolvePluginDisplayName(
          {
            name: entry.name,
            listing: {
              displayName: entry.displayName,
              displayNameI18n: entry.displayNameI18n,
            },
          },
          locale,
        ),
      }),
      locale,
    ),
    ...entries.filter((entry) => !isPublicStoreMarketplaceId(entry.marketplace)),
  ];
  return (
    sorted
      // 内部宿主在 catalog 中服务运行时；用户引用候选必须沿用设置列表的隐藏规则。
      .filter(
        (entry) =>
          (entry.enabled || (includeDisabledCapabilities && isControlCapability(entry.pluginId))) &&
          entry.pluginId !== MYCODE_NODE_REPL_HOST_PLUGIN_ID,
      )
      .map((entry) => {
        const conflicted = entry.conflictingPluginIds.length > 0;
        return {
          id: `plugin:${entry.pluginId}`,
          category: "plugins" as const,
          label: entry.name,
          displayLabel: resolvePluginDisplayName(
            {
              name: entry.name,
              listing: {
                displayName: entry.displayName,
                displayNameI18n: entry.displayNameI18n,
              },
            },
            locale,
          ),
          description: resolveLocalizedText(locale, entry.description, entry.descriptionI18n) ?? "",
          value: entry.pluginId,
          markdown: buildPluginMentionMarkdown(entry.name, entry.pluginId),
          keywords: [
            entry.name,
            entry.pluginId,
            entry.marketplace,
            ...(entry.displayName ? [entry.displayName] : []),
            ...Object.values(entry.displayNameI18n ?? {}),
          ],
          data: {
            pluginId: entry.pluginId,
            ...(entry.icon ? { icon: entry.icon } : {}),
          },
          ...(!entry.enabled || conflicted
            ? {
                disabled: true,
                disabledReason: !entry.enabled
                  ? labels.disabledCapabilityReason
                  : labels.conflictReason,
              }
            : {}),
        };
      })
  );
}

export function usePluginsMentionProvider(
  workspacePath: string,
  workspaceIdentity: string | undefined,
  sessionId: string | null,
  query: string,
  enabled: boolean,
  emptyText: string,
  title: string,
  includeDisabledCapabilities = false,
): MentionCategoryResult {
  const { intl, locale } = useMyCodeIntl();
  const catalog = usePluginReferenceCatalog(workspacePath, workspaceIdentity, sessionId, enabled);

  const allItems = useMemo(
    () =>
      mapPluginCatalogToMentionItemsForTest(
        catalog.entries,
        {
          conflictReason: intl.formatMessage({ id: "chat.mention.plugins.conflict" }),
          disabledCapabilityReason: intl.formatMessage({ id: "chat.composer.controlDisabled" }),
        },
        locale,
        includeDisabledCapabilities,
      ),
    [catalog.entries, intl, locale, includeDisabledCapabilities],
  );

  const items = useMemo(
    () =>
      filterMentionItemsWithOptions(allItems, query, {
        requireQuery: false,
      }),
    [allItems, query],
  );

  return {
    items: enabled ? items : [],
    loading: catalog.loading,
    error: catalog.error ? new Error(catalog.error) : null,
    emptyText,
    title,
  };
}
