export async function mountInterfaceDetailFixture(cwd) {
  const { React, createRoot } = window.__bootstrap;
  const h = React.createElement;
  const load = (path) => import(`/@fs${cwd}/packages/ui/src/${path}`);
  const { ChatPromptEditor } = await load("prompt-editor/ChatPromptEditor.tsx");
  const { Composer } = await load("mychat/chat/components/Composer.tsx");
  await load("mychat/MyChatWorkspace.tsx");
  const { MyChatApiContext } = await load("mychat/MyChatApiContext.tsx");
  const { ModelLogo } = await load("components/ModelLogo.tsx");
  const { ModelConfigSelect } = await load("ModelConfigSelect.tsx");
  const { V4ComposerContextUsage } = await load("v4/composer/V4ComposerSubmitControls.tsx");
  const { PluginStoreAvatar } = await load("settings/PluginStoreAvatar.tsx");
  const { LocalModelsPanel } = await load("settings/model-provider-section/LocalModelsPanel.tsx");
  const { MyCodeIntlProvider } = await load("i18n/IntlProvider.tsx");
  const { PlatformProvider } = await load("hooks/usePlatform.tsx");
  const { ServiceProvider } = await load("hooks/useServices.tsx");
  const { TabStoreProvider } = await load("store/TabStoreProvider.tsx");
  const { TooltipProvider } = await load("components/ui/tooltip.tsx");
  const { applyTheme } = await load("useTheme.ts");
  const { applyUiFontSizePx } = await load("lib/uiFontSize.ts");
  const state = {
    mode: "composer",
    locale: "zh-CN",
    theme: "mycode-dark",
    fontSize: 16,
    sends: 0,
    model: "Qwen3.8-27B",
  };
  const families = [
    "huggingface",
    "deepseek",
    "qwen",
    "openai",
    "anthropic",
    "minimax",
    "openrouter",
    "opencode",
    "moonshot-kimi",
    "xai",
    "xiaomi-mimo",
    "alibaba-model-studio",
  ];
  const models = families.map((key) => ({
    key,
    value: key,
    name: key,
    logo: { type: "builtin", key },
  }));
  const plugins = [
    "pdf",
    "presentations",
    "spreadsheets",
    "documents",
    "computer-use",
    "browser-use",
  ];
  const platform = {
    selectFiles: async () => [],
    getShortcutBindings: async () => [],
    onShortcutBindingsChanged: () => () => {},
  };
  const services = {
    providerSettingsService: { resolveModelConfig: async () => ({}) },
    subagentsService: { list: async () => ({ agents: [] }) },
    settingService: { get: async () => ({}), update: async () => {} },
  };
  function Pair() {
    const [value, setValue] = React.useState("");
    const [model, setModel] = React.useState(state.model);
    const [effort, setEffort] = React.useState("xhigh");
    return h(
      "div",
      { "data-composer-pair": "" },
      h(
        "section",
        { "data-code-composer": "", style: { marginBottom: 24 } },
        h("p", null, "MyCode"),
        h(ChatPromptEditor, {
          workspacePath: "/fixture/project",
          taskId: null,
          uniformToolbar: true,
          submitLabel: "Send",
          inputTestId: "detail-code-input",
          enableMentionPanel: false,
          onSubmit() {},
        }),
      ),
      h(
        "section",
        { className: "mychat-surface", "data-chat-composer": "" },
        h("p", null, "MyChat"),
        h(
          MyChatApiContext.Provider,
          { value: { attachments: { pickFilesAndFolders: async () => [] } } },
          h(
            "div",
            { "data-mychat-empty": "" },
            h(Composer, {
              model,
              models: ["Qwen3.8-27B", "DeepSeek-V4-Pro", "GPT-4.1"],
              effort,
              value,
              streaming: false,
              language: state.locale === "zh-CN" ? "zh" : "en",
              webSearch: false,
              attachments: [],
              reasoningControl: "effort",
              reasoningEfforts: ["low", "medium", "xhigh"],
              onChange: setValue,
              onModel: setModel,
              onEffort: setEffort,
              onSend: () => {
                state.sends++;
                setValue("");
              },
              onStop() {},
              onAttach() {},
              onRemove() {},
              onWebSearch() {},
            }),
          ),
        ),
      ),
    );
  }
  function Models() {
    const [value, setValue] = React.useState("qwen");
    return h(
      "div",
      { "data-logo-atlas": "" },
      h(
        "div",
        { style: { display: "flex", gap: 16, flexWrap: "wrap", marginBottom: 24 } },
        [...families, "unknown"].map((key) =>
          h(
            "span",
            { key, "data-logo-family": key },
            h(ModelLogo, { logo: { type: "builtin", key }, className: "size-6" }),
            h("small", null, key),
          ),
        ),
      ),
      h(ModelConfigSelect, {
        modelGroups: [{ key: "fixture", label: "Models", items: models }],
        normalizedValue: value,
        triggerLabel: value,
        showProviderLevel: false,
        showManageModelsAction: false,
        lockReasonMessage: "",
        isItemLocked: () => false,
        onValueChange: setValue,
        triggerTestId: "detail-model-picker",
      }),
    );
  }
  const root = createRoot(document.getElementById("fixture"));
  const render = (options = {}) => {
    Object.assign(state, options);
    applyTheme(state.theme, null);
    document.documentElement.style.setProperty(
      "background",
      "var(--color-background)",
      "important",
    );
    document.body.style.background = "var(--color-background)";
    applyUiFontSizePx(state.fontSize);
    const body =
      state.mode === "composer"
        ? h(Pair)
        : state.mode === "models"
          ? h(Models)
          : state.mode === "generation"
            ? h(V4ComposerContextUsage, {
                disabled: false,
                usage: {
                  contextWindow: {
                    usedTokens: 10000,
                    maxTokens: 200000,
                    autoCompactThresholdTokens: null,
                  },
                  cumulative: {
                    inputTokens: 0,
                    outputTokens: 0,
                    cacheReadTokens: 0,
                    cacheWriteTokens: 0,
                  },
                  generation: state.generation,
                },
              })
            : state.mode === "store"
              ? h(
                  "div",
                  { "data-avatar-atlas": "", style: { display: "flex", gap: 16 } },
                  plugins.map((name) =>
                    h(PluginStoreAvatar, {
                      key: name,
                      item: { id: `${name}@mycode-plugins-official`, name },
                      className: "size-10",
                    }),
                  ),
                )
              : h(LocalModelsPanel, {
                  provider: {
                    providerId: "local-llama-models",
                    providerName: "HuggingFace",
                    config: {},
                    models: [],
                    enabled: true,
                  },
                  scan: {
                    models: [
                      {
                        id: "fixture-model",
                        name: "Fixture-27B",
                        path: "/fixture/models/Fixture-27B.gguf",
                        sizeBytes: 9.74 * 1024 ** 3,
                        vision: true,
                        mmprojPath: "/fixture/models/mmproj-Fixture.gguf",
                      },
                    ],
                    warnings: [],
                    directoryExists: true,
                    source: "/fixture/models",
                  },
                  onSave: async () => {},
                  onImport: async () => {},
                });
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
                  "main",
                  {
                    className: state.mode === "local" ? "settings-compact" : "",
                    style: {
                      maxWidth: 760,
                      margin: "auto",
                      padding: 20,
                      background: "var(--color-background)",
                      color: "var(--color-foreground)",
                    },
                  },
                  body,
                ),
              ),
            ),
          ),
        ),
      ),
    );
  };
  window.__details = { state, render };
  render();
}
