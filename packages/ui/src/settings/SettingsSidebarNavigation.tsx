import type { ButtonHTMLAttributes, ReactNode } from "react";
import { type UiIcon } from "@/components/icons/tabler.js";
import { cn } from "@/components/lib/utils.js";
import { ControlHintTooltip } from "@/ControlHintTooltip.js";
import { useMyCodeIntl } from "@/i18n/IntlProvider.js";
import type { SettingsSectionId } from "@/lib/settingsNavigation.js";
import { TID_SETTINGS_SECTION_NAV, testId } from "@mycode/shared";
import type { createSettingsPageConfig } from "./settingsPageConfig.js";

function SettingsSidebarButton({
  icon: Icon,
  label,
  active,
  children,
  className,
  ...buttonProps
}: {
  icon: UiIcon;
  label: string;
  active?: boolean;
  children?: ReactNode;
  className?: string;
} & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <ControlHintTooltip title={label} side="right" align="center">
      <button
        {...buttonProps}
        type={buttonProps.type ?? "button"}
        aria-label={label}
        className={cn(
          "flex h-8 w-full items-center gap-2 rounded-lg px-2.5 text-left transition-colors",
          "max-lg:mx-auto max-lg:size-10 max-lg:justify-center max-lg:px-0",
          active
            ? "bg-surface-hover text-foreground"
            : "text-foreground-subtle hover:bg-surface-hover hover:text-foreground",
          className,
        )}
      >
        <span className="flex size-4 shrink-0 items-center justify-center text-current">
          <Icon className="size-4 text-foreground" />
        </span>
        <span className="min-w-0 flex-1 max-lg:sr-only">
          {children ?? <span className="truncate text-ui-caption text-foreground">{label}</span>}
        </span>
      </button>
    </ControlHintTooltip>
  );
}

export function SettingsSidebarNavigation({
  groups,
  activeSection,
  onSectionChange,
}: {
  groups: ReturnType<typeof createSettingsPageConfig>["settingsSectionGroups"];
  activeSection: SettingsSectionId;
  onSectionChange: (id: SettingsSectionId) => void;
}) {
  const { intl } = useMyCodeIntl();
  return (
    <nav
      aria-label={intl.formatMessage({ id: "settings.navLabel" })}
      className="flex-1 overflow-y-auto px-2 pb-3"
    >
      <div className="space-y-4">
        {groups.map((group, groupIndex) => {
          const groupLabelId = `settings-sidebar-group-${group.id}`;
          return (
            <div
              key={group.id}
              role="group"
              aria-labelledby={groupLabelId}
              className={cn(
                "space-y-1",
                groupIndex > 0 && "max-lg:border-t max-lg:border-border max-lg:pt-3",
              )}
            >
              <div
                id={groupLabelId}
                className="px-2.5 pb-1 text-ui-sm font-medium text-foreground-subtlest max-lg:sr-only"
              >
                {intl.formatMessage({ id: group.titleId })}
              </div>
              {group.sections.map(({ id, icon, titleId }) => (
                <SettingsSidebarButton
                  key={id}
                  icon={icon}
                  label={intl.formatMessage({ id: titleId })}
                  active={activeSection === id}
                  aria-current={activeSection === id ? "page" : undefined}
                  data-testid={testId(TID_SETTINGS_SECTION_NAV, id)}
                  onClick={() => onSectionChange(id)}
                />
              ))}
            </div>
          );
        })}
      </div>
    </nav>
  );
}
