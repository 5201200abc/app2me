export async function mountSettingsPluginEnablementFixture(cwd) {
  const { React, createRoot } = window.__bootstrap;
  const h = React.createElement;
  const load = (path) => import(`/@fs${cwd}/packages/ui/src/${path}`);
  const { PluginsSection } = await load("settings/PluginsSection.tsx");
  const { LocalModelsPanel } = await load("settings/model-provider-section/LocalModelsPanel.tsx");
  const { ShortcutSettingsSection } = await load("settings/ShortcutSettingsSection.tsx");
  const { ComputerUseSection } = await load("settings/ComputerUseSection.tsx");
  const { BrowserSettingsSection } = await load("settings/BrowserSettingsSection.tsx");
  const { SettingsSidebarNavigation } = await load("settings/SettingsSidebarNavigation.tsx");
  const { createSettingsPageConfig } = await load("settings/settingsPageConfig.ts");
  const { MyCodeIntlProvider, useMyCodeIntl } = await load("i18n/IntlProvider.tsx");
  const { PlatformProvider } = await load("hooks/usePlatform.tsx");
  const { ServiceProvider } = await load("hooks/useServices.tsx");
  const { TabStoreProvider } = await load("store/TabStoreProvider.tsx");
  const { TooltipProvider } = await load("components/ui/tooltip.tsx");
  const { usePluginManagementStore } = await load("store/pluginManagementStore.ts");
  const { applyTheme } = await load("useTheme.ts");
  const path = "/fixture/project";
  const state = {
    locale: "zh-CN",
    mode: "plugins",
    scope: "user",
    calls: [],
    pickerCalls: 0,
    imports: 0,
    fail: false,
  };
  const persisted = { user: new Map(), workspace: new Map() };
  const names = [
    "documents",
    "pdf",
    "spreadsheets",
    "presentations",
    "browser-use",
    "computer-use",
    "node-repl-host",
    "missing-fixture",
  ];
  const plugins = (scope = state.scope) =>
    names.map((name) => {
      const id = `${name}@mycode-plugins-official`;
      const hasWorkspace = scope === "workspace" && persisted.workspace.has(id);
      return {
        id,
        name,
        marketplace: "mycode-plugins-official",
        source: "official",
        description: "Fixture plugin",
        enabled: hasWorkspace ? persisted.workspace.get(id) : (persisted.user.get(id) ?? true),
        enabledSource: hasWorkspace ? "workspace" : persisted.user.has(id) ? "user" : undefined,
        packageStatus: name === "missing-fixture" ? "missing" : "ready",
        rootPath: `/fixture/plugins/${name}`,
        skillRootCount: 1,
        commandRootCount: 0,
        mcpServerNames: [],
      };
    });
  const pluginService = {
    listPlugins: async ({ configScope }) => ({ plugins: plugins(configScope), diagnostics: [] }),
    getPluginsOverview: async () => ({
      marketplaces: [],
      availablePlugins: [],
      installedPlugins: [],
      restorableBuiltins: [],
      diagnostics: [],
    }),
    setPluginEnabled: async (input) => {
      state.calls.push(input);
      if (state.fail) throw Error("Fixture save rejection");
      persisted[input.scope].set(input.pluginId, input.enabled);
      return {
        enabled: input.enabled,
        plugin: plugins(input.scope).find((plugin) => plugin.id === input.pluginId),
      };
    },
  };
  const services = {
    pluginManagementService: pluginService,
    mycodeSessionService: { closeSession: async () => {} },
    settingService: { get: async () => ({}), update: async () => {} },
  };
  const platform = {
    selectFiles: async () => {
      state.pickerCalls++;
      return [];
    },
  };
  const root = createRoot(document.getElementById("fixture"));
  function ControlPages() {
    const { intl } = useMyCodeIntl();
    const sections = createSettingsPageConfig({ isDesktop: true }).settingsSections;
    return h(
      "div",
      { "data-control-pages": "", className: "space-y-6" },
      ["computerUse", "browser"].map((id) =>
        h(
          "section",
          { key: id },
          h(
            "h2",
            { className: "text-ui-lg mb-3" },
            intl.formatMessage({
              id: sections.find((section) => section.id === id).contentTitleId,
            }),
          ),
          h(id === "computerUse" ? ComputerUseSection : BrowserSettingsSection, {
            isDesktop: true,
            isWindowsDesktop: true,
            workspacePath: path,
          }),
        ),
      ),
    );
  }
  function ShortcutsPage() {
    const { intl } = useMyCodeIntl();
    return h(
      "div",
      null,
      h(
        "h2",
        { className: "text-ui-xl mb-3" },
        intl.formatMessage({ id: "settings.shortcuts.title" }),
      ),
      h(ShortcutSettingsSection, { isDesktop: true }),
    );
  }
  const layoutStyle = document.createElement("style");
  layoutStyle.textContent =
    ".settings-plugin-fixture{display:grid;grid-template-columns:200px minmax(0,1fr);min-height:100vh}@media(max-width:1023px){.settings-plugin-fixture{grid-template-columns:64px minmax(0,1fr)}}";
  document.head.append(layoutStyle);
  const render = (options = {}) => {
    Object.assign(state, options);
    applyTheme(state.theme ?? "mycode-dark", null);
    root.render(
      h(
        MyCodeIntlProvider,
        { key: state.locale, initialLocale: state.locale },
        h(
          PlatformProvider,
          { platform },
          h(
            ServiceProvider,
            { services },
            h(
              TabStoreProvider,
              null,
              h(
                TooltipProvider,
                null,
                h(
                  "div",
                  {
                    className:
                      "settings-compact settings-plugin-fixture bg-background text-foreground",
                    "data-settings-section": state.mode === "shortcuts" ? "shortcuts" : "plugin",
                    "data-settings-group":
                      state.mode === "models" || state.mode === "shortcuts"
                        ? "basics"
                        : "integrations",
                  },
                  h(
                    "aside",
                    { className: "pt-5 border-r border-border" },
                    h(SettingsSidebarNavigation, {
                      groups: createSettingsPageConfig({ isDesktop: true }).settingsSectionGroups,
                      activeSection: "plugin",
                      onSectionChange() {},
                    }),
                  ),
                  h(
                    "main",
                    { className: "min-w-0 p-6 max-sm:p-3" },
                    state.mode === "control"
                      ? h(ControlPages)
                      : state.mode === "shortcuts"
                        ? h(ShortcutsPage)
                        : state.mode === "models"
                          ? h(LocalModelsPanel, {
                              provider: {
                                providerId: "local-llama-models",
                                providerName: "HuggingFace",
                                config: {},
                                models: [],
                                enabled: true,
                              },
                              scan: null,
                              onSave: async () => {},
                              onImport: async () => state.imports++,
                            })
                          : h(PluginsSection, {
                              mode: "plugin",
                              workspacePath: path,
                              initialScopeKey: state.scope === "workspace" ? path : "user",
                              isDesktop: true,
                              isMacDesktop: true,
                              onOpenPluginStore() {},
                            }),
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  };
  window.__settingsPlugins = {
    state,
    persisted,
    render,
    pluginService,
    store: usePluginManagementStore,
  };
  render();
}
