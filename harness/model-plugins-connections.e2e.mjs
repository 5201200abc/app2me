import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { createRequire } from "node:module";
import { _electron } from "playwright-core";
import { createServer } from "vite";
import { importLocalModels } from "../packages/provider-node/src/local-model-importer.js";
import { verifyControlMenu, verifyConnectionEntry } from "./settings-control-assertions.mjs";

const require = createRequire(new URL("../packages/desktop/package.json", import.meta.url));
const temporary = await mkdtemp(join(tmpdir(), "model-plugins-connections-"));
const output = resolve(".artifacts/model-plugins-connections");
await mkdir(output, { recursive: true });
const server = await createServer({
  root: resolve("packages/desktop/src/renderer"),
  configFile: resolve("packages/desktop/vite.config.ts"),
  server: { port: 5198, strictPort: true },
  plugins: [
    {
      name: "model-plugins-connections-fixture",
      configureServer(server) {
        server.middlewares.use(async (request, response, next) => {
          if (request.url !== "/__navigation-settings") return next();
          response.setHeader("Content-Type", "text/html");
          response.end(
            await server.transformIndexHtml(
              "/__navigation-settings",
              `<!doctype html><html><head></head><body><div id="fixture"></div><script type="module">import React from 'react';import {createRoot} from 'react-dom/client';import '@mycode/ui/styles.css';window.__bootstrap={React,createRoot};</script></body></html>`,
            ),
          );
        });
      },
    },
  ],
});
const entry = join(temporary, "main.cjs");
await writeFile(
  entry,
  `const {app,BrowserWindow}=require('electron');app.setPath('userData',${JSON.stringify(join(temporary, "electron"))});app.whenReady().then(()=>new BrowserWindow({width:1180,height:900,webPreferences:{backgroundThrottling:false}}).loadURL('http://localhost:5198/__navigation-settings'));app.on('window-all-closed',()=>app.quit());`,
);
let app;
const errors = [];
try {
  await server.listen();
  app = await _electron.launch({ executablePath: require("electron"), args: [entry] });
  const page = await app.firstWindow();
  page.setDefaultTimeout(15000);
  page.on("pageerror", (error) => errors.push(error.message));
  const source = join(temporary, "source");
  await mkdir(source);
  const gguf = Buffer.alloc(24);
  gguf.write("GGUF");
  gguf.writeUInt32LE(3, 4);
  for (const name of ["Fixture-A.gguf", "Fixture-B.gguf", "mmproj-Fixture.gguf"])
    await writeFile(join(source, name), gguf);
  await page.exposeFunction("__importLocalModels", (paths, modelId) =>
    importLocalModels({ paths, ...(modelId ? { modelId } : {}) }, join(temporary, "models")),
  );
  await page.waitForFunction(() => window.__bootstrap);
  await page.evaluate(async (cwd) => {
    const { React, createRoot } = window.__bootstrap;
    const h = React.createElement;
    const load = (path) => import(`/@fs${cwd}/packages/ui/src/${path}`);
    const { MyCodeIntlProvider } = await load("i18n/IntlProvider.tsx");
    const { PlatformProvider } = await load("hooks/usePlatform.tsx");
    const { ServiceProvider } = await load("hooks/useServices.tsx");
    const { TabStoreProvider } = await load("store/TabStoreProvider.tsx");
    const { TooltipProvider } = await load("components/ui/tooltip.tsx");
    const { ConnectionsSection } = await load("settings/ConnectionsSection.tsx");
    const { SSHDialog } = await load("SSHDialog.tsx");
    const { ChatPromptActionMenu } = await load("prompt-editor/ChatPromptActionMenu.tsx");
    const { LocalModelsPanel } = await load("settings/model-provider-section/LocalModelsPanel.tsx");
    const { ProviderModelsSection } = await load(
      "settings/model-provider-section/ProviderCardSections.tsx",
    );
    const { ChatEmptyWorkspacePreviewMenu } = await load("ChatEmptyState.tsx");
    const { SettingsResourcePageHeader } = await load("settings/SettingsResourcePageHeader.tsx");
    const { applyTheme } = await load("useTheme.ts");
    const counts = { attachments: 0, mentions: [], requests: [], cancellations: [], queries: 0 };
    const names = [
      "documents",
      "pdf",
      "spreadsheets",
      "presentations",
      "node-repl-host",
      "browser-use",
      "computer-use",
    ];
    const services = {
      providerSettingsService: { resolveModelConfig: async () => ({}) },
      pluginManagementService: {
        getPluginReferenceCatalog: async () => (
          counts.queries++,
          {
            authority: "workspace",
            plugins: names.map((name) => ({
              pluginId: `${name}@mycode-plugins-official`,
              name,
              marketplace: "mycode-plugins-official",
              enabled: name !== "browser-use" || counts.browserEnabled === true,
              description: "Create and edit files",
              conflictingPluginIds: [],
            })),
          }
        ),
      },
    };
    const platform = {
      selectFiles: async () => window.__features.files,
      getDesktopZoomLevel: async () => ({ zoomLevel: 0 }),
      getShortcutBindings: async () => [],
      onShortcutBindingsChanged: () => () => {},
      onRemoteConnectionLog: () => () => {},
      listSSHConfigAliases: async () => [],
      listWSLDistros: async () => [{ name: "Test Linux", isDefault: true }],
      isDockerAvailable: async () => true,
      listDockerContainers: async () => [
        { id: "test-container", name: "test-container", image: "fixture", status: "running" },
      ],
    };
    const root = createRoot(document.getElementById("fixture"));
    function LocalFixture() {
      const [provider, setProvider] = React.useState({
        providerId: "local-llama-models",
        providerName: counts.savedName || "HuggingFace",
        config: {},
        personalConfig: {},
        models: [],
        enabled: true,
      });
      const [scan, setScan] = React.useState(null);
      return h(
        "main",
        {
          className: "settings-compact bg-background text-foreground",
          "data-settings-group": "basics",
          style: { padding: 28, minHeight: "100vh" },
        },
        h(LocalModelsPanel, {
          provider,
          scan,
          onSave: async (next) => {
            counts.savedName = next.providerNameUpdate;
            setProvider({
              ...provider,
              providerName: next.providerNameUpdate || provider.providerName,
            });
          },
          onImport: async (paths, modelId) =>
            setScan(await window.__importLocalModels(paths, modelId)),
        }),
        h(ProviderModelsSection, {
          providerId: "fixture-deepseek",
          models: [],
          onModelCommit() {},
          onDeleteModel() {},
          onAddModel() {},
        }),
        h(ChatEmptyWorkspacePreviewMenu, {
          workspacePath: "",
          workspaceTabs: [],
          allowRemoteWorkspace: true,
          remoteConnectionPlacement: "inline",
          onSelectWorkspace() {},
          onSelectConversationWorkspace() {},
          onOpenFolder() {},
          onConnectRemote: async () => "fixture",
          onSelectRemoteProject: async () => {},
          onCancelRemoteProject: async () => {},
        }),
        h(SettingsResourcePageHeader, { title: "Plugins", actions: null }),
        h(
          "h2",
          { className: "text-ui-xl font-semibold", "data-test-other-heading": "" },
          "Appearance",
        ),
      );
    }
    function Fixture({ workspace, windows }) {
      const [container, setContainer] = React.useState(null);
      const api = React.useRef({
        getText: () => "existing draft",
        getEditorState: () => undefined,
        insertMention: (item) => counts.mentions.push(item.value),
        focus() {},
      });
      return h(
        "div",
        {
          style: { padding: 28, minHeight: "100vh" },
          className: "settings-compact bg-background text-foreground",
          "data-settings-group": "integrations",
        },
        h("h2", { className: "text-ui-xl font-semibold" }, "Connections"),
        h(ConnectionsSection, {
          workspacePath: workspace ? "/fixture/project" : undefined,
          workspaceIdentity: "fixture-isolated-workspace",
          onConnectionPanelMount: setContainer,
        }),
        h(SSHDialog, {
          inlineContainer: container,
          inlinePresentation: true,
          open: false,
          hideTriggerWhenClosed: true,
          isWindowsDesktop: windows,
          onConnect: async (target) => {
            counts.requests.push(target);
            throw new Error("Fixture connection rejection");
          },
          onSelectProject: async () => {},
          onCancelSession: async (id) => counts.cancellations.push(id),
        }),
        h(
          "div",
          { style: { position: "fixed", bottom: 28, left: 28 } },
          h(ChatPromptActionMenu, {
            actionMenuTitle: "Add",
            attachmentAction: {
              label: "Attachment",
              testId: "feature-plus",
              onSelect: () => counts.attachments++,
            },
            workspacePath: "/fixture/project",
            sessionId: null,
            inputApiRef: api,
            showPlugins: true,
          }),
        ),
      );
    }
    const render = ({
      locale = "en-US",
      theme = "mycode-dark",
      workspace = true,
      windows = false,
      local = false,
    } = {}) => {
      applyTheme(theme);
      root.render(
        h(
          MyCodeIntlProvider,
          { initialLocale: locale, key: locale },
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
                  local ? h(LocalFixture) : h(Fixture, { workspace, windows }),
                ),
              ),
            ),
          ),
        ),
      );
    };
    window.__features = { render, counts };
    render();
  }, process.cwd());
  await page.getByTestId("settings-connections").waitFor();
  assert.equal(await page.getByRole("dialog").count(), 0);
  await page.getByTestId("feature-plus").click();
  try {
    await page.locator('[data-option-id="plugin:documents@mycode-plugins-official"]').waitFor();
  } catch (error) {
    console.log(
      JSON.stringify({
        errors,
        counts: await page.evaluate(() => window.__features.counts),
        text: await page.locator("body").innerText(),
      }),
    );
    await page.screenshot({ path: join(output, "failure.png") });
    throw error;
  }
  assert.equal(await page.locator('[role="option"][aria-selected="true"]').count(), 0);
  assert.equal(await page.locator('[data-option-id*="node-repl-host"]').count(), 0);
  const menu = page.locator(".composer-action-menu");
  await menu.press("Enter");
  assert.equal(await page.evaluate(() => window.__features.counts.attachments), 0);
  await menu.press("ArrowDown");
  assert.equal(
    await page.locator('[role="option"][aria-selected="true"]').getAttribute("data-option-id"),
    "attach-files",
  );
  await menu.press("Enter");
  assert.equal(await page.evaluate(() => window.__features.counts.attachments), 1);
  await page.getByTestId("feature-plus").click();
  for (const name of ["documents", "pdf", "spreadsheets", "presentations"]) {
    const option = page.locator(`[data-option-id="plugin:${name}@mycode-plugins-official"]`);
    await option.waitFor();
    const loaded = await option
      .locator("img")
      .evaluate((img) => img.complete && img.naturalWidth > 0);
    assert.equal(loaded, true, name);
  }
  assert.ok(await menu.evaluate((node) => parseFloat(getComputedStyle(node).width) >= 350));
  await page.locator('[data-option-id="plugin:documents@mycode-plugins-official"]').click();
  await menu.waitFor({ state: "hidden" });
  assert.deepEqual(await page.evaluate(() => window.__features.counts.mentions), [
    "documents@mycode-plugins-official",
  ]);
  await verifyControlMenu(page, output);
  await verifyConnectionEntry(page, output);
  await page.evaluate(() => window.__features.render({ local: true, locale: "en-US" }));
  await page.getByTestId("local-models-panel").waitFor();
  await page.evaluate(
    (files) => (window.__features.files = files),
    [join(source, "Fixture-A.gguf"), join(source, "Fixture-B.gguf")],
  );
  await page.getByTestId("model-provider-actions-button").click();
  await page.getByTestId("local-model-upload").click();
  await page.waitForFunction(
    () => document.querySelectorAll('[data-testid="local-model-item"]').length === 2,
  );
  const models = page.getByTestId("local-model-item");
  await models.nth(0).locator("summary").click();
  assert.equal(await models.nth(0).evaluate((node) => node.open), false);
  assert.equal(await models.nth(1).evaluate((node) => node.open), true);
  await models.nth(0).locator("summary").click();
  await page.evaluate(
    (files) => (window.__features.files = files),
    [join(source, "mmproj-Fixture.gguf")],
  );
  await models.nth(0).getByTestId("local-model-projector-upload").click();
  await models.nth(0).getByText("Vision projector found", { exact: false }).waitFor();
  assert.equal(
    await models.nth(1).getByText("Vision projector found", { exact: false }).count(),
    0,
  );
  await page.getByTestId("local-model-list").locator(":scope > summary").click();
  assert.equal(await models.nth(0).isVisible(), false);
  await page.getByTestId("local-model-list").locator(":scope > summary").click();
  const providerListButton = page.locator(
    'button[aria-controls="provider-model-list-fixture-deepseek"]',
  );
  await providerListButton.click();
  assert.equal(await providerListButton.getAttribute("aria-expanded"), "false");
  assert.equal(await page.locator("#provider-model-list-fixture-deepseek").isVisible(), false);
  await providerListButton.click();
  await page.getByTestId("model-provider-actions-button").click();
  await page.getByRole("menuitem", { name: "Rename", exact: true }).click();
  const nameInput = page.locator('[data-testid="model-provider-name-input"]');
  const renamedName = "Fixture local models";
  await nameInput.fill(renamedName);
  await nameInput.press("Enter");
  await page.getByText(renamedName, { exact: true }).waitFor();
  assert.equal(await page.evaluate(() => window.__features.counts.savedName), renamedName);
  assert.equal(await page.locator('[data-testid="composer-remote-connection"]').count(), 0);
  const weights = await page.evaluate(() =>
    [
      document.querySelector("[data-settings-resource-page-header] h3"),
      document.querySelector("[data-test-other-heading]"),
    ].map((node) => getComputedStyle(node).fontWeight),
  );
  assert.deepEqual(weights, ["600", "600"]);
  await page.screenshot({ path: join(output, "local-models.png"), fullPage: true });
  assert.deepEqual(errors, []);
  console.log("PASS: models, plugins, menus and inline SSH/Docker Connections");
} finally {
  if (app) await app.close();
  await server.close();
  await rm(temporary, { recursive: true, force: true });
}
