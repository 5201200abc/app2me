import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { createRequire } from "node:module";
import { _electron } from "playwright-core";
import { createServer } from "vite";

const require = createRequire(new URL("../packages/desktop/package.json", import.meta.url));
const temporary = await mkdtemp(join(tmpdir(), "navigation-settings-"));
const output = resolve(".artifacts/navigation-settings-typography");
await mkdir(output, { recursive: true });
const server = await createServer({
  root: resolve("packages/desktop/src/renderer"),
  configFile: resolve("packages/desktop/vite.config.ts"),
  server: { port: 5197, strictPort: true },
  plugins: [
    {
      name: "navigation-settings-fixture",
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
  `const {app,BrowserWindow}=require('electron');app.setPath('userData',${JSON.stringify(join(temporary, "electron"))});app.whenReady().then(()=>new BrowserWindow({width:1180,height:900,webPreferences:{backgroundThrottling:false}}).loadURL('http://localhost:5197/__navigation-settings'));app.on('window-all-closed',()=>app.quit());`,
);
let app;
const errors = [];
try {
  await server.listen();
  app = await _electron.launch({
    executablePath: require("electron"),
    args: [entry],
    env: { ...process.env, MYCODE_DISABLE_FIXED_REMOTE_DEBUGGING_PORT: "1" },
  });
  const page = await app.firstWindow();
  page.setDefaultTimeout(15000);
  page.on("pageerror", (error) => errors.push(error.message));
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
    const { SettingsSidebarNavigation } = await load("settings/SettingsSidebarNavigation.tsx");
    const { createSettingsPageConfig } = await load("settings/settingsPageConfig.ts");
    const { SettingsRow } = await load("settings/SettingsPageParts.tsx");
    const { SettingsCapabilityRow } = await load("settings/SettingsCapabilityRow.tsx");
    const { CardTitle } = await load("components/ui/card.tsx");
    const { NewTaskButtonGroup } = await load("NewTaskButtonGroup.tsx");
    const { Sidebar: MyChatSidebar } = await load("mychat/chat/components/Sidebar.tsx");
    const { DesktopTopOverlay } = await load("DesktopTopOverlay.tsx");
    await load("mychat/desktop.css");
    await load("mychat/chat/styles.css");
    const { WorkspaceSidebarFooter } = await load("WorkspaceSidebarFooter.tsx");
    const { Button } = await load("components/ui/button.tsx");
    const { CalendarClock, Blocks } = await load("components/icons/tabler.tsx");
    const { applyTheme } = await load("useTheme.ts");
    const font = await load("lib/uiFontSize.ts");
    const root = createRoot(document.getElementById("fixture"));
    const counts = { remote: 0, sections: [] };
    const platform = {
      getDesktopZoomLevel: async () => ({ zoomLevel: 0 }),
      getShortcutBindings: async () => [],
      onShortcutBindingsChanged: () => () => {},
    };
    const render = ({
      locale = "zh-CN",
      desktop = true,
      theme = "mycode-dark",
      fontSize = 16,
    } = {}) => {
      applyTheme(theme);
      font.applyUiFontSizePx(fontSize);
      const groups = createSettingsPageConfig({ isDesktop: desktop }).settingsSectionGroups;
      root.render(
        h(
          MyCodeIntlProvider,
          { initialLocale: locale, key: locale },
          h(
            PlatformProvider,
            { platform },
            h(
              ServiceProvider,
              { services: {} },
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
                        "grid grid-cols-[240px_1fr] min-h-screen bg-background text-foreground",
                      "data-test-layout": "",
                      style: {
                        display: "grid",
                        gridTemplateColumns: "240px minmax(0, 1fr)",
                        minHeight: "100vh",
                      },
                    },
                    h(
                      "aside",
                      {
                        className: "flex flex-col bg-sidebar",
                        "data-test-settings-navigation": "",
                      },
                      h(SettingsSidebarNavigation, {
                        groups,
                        activeSection: "appearance",
                        onSectionChange: (id) => counts.sections.push(id),
                      }),
                    ),
                    h(
                      "section",
                      { className: "p-5 space-y-5", "data-test-content": "" },
                      ...["mycode", "mychat"].map((mode) =>
                        mode === "mychat"
                          ? h(
                              "div",
                              {
                                key: mode,
                                className: "mychat-surface",
                                style: { width: 256, height: 260 },
                              },
                              h(MyChatSidebar, {
                                chats: [],
                                activeId: null,
                                query: "",
                                onQuery() {},
                                onSelect() {},
                                onNew() {},
                                onDelete() {},
                                onSettings() {},
                                searchRef: { current: null },
                                language: locale === "zh-CN" ? "zh" : "en",
                                headerSearch: false,
                                footer: h(WorkspaceSidebarFooter, {
                                  theme,
                                  localeMenuValue: locale,
                                  onLocaleChange() {},
                                  onThemeChange() {},
                                  workspacePath: "/fixture/project",
                                  isDesktop: desktop,
                                }),
                              }),
                            )
                          : h(
                              "aside",
                              {
                                key: mode,
                                className: "workspace-sidebar w-64",
                                "data-test-primary-mode": mode,
                                style: {
                                  width: 256,
                                  minHeight: 200,
                                  position: "relative",
                                  paddingTop: 56,
                                  "--workspace-sidebar-panel-width": "256px",
                                },
                              },
                              h(DesktopTopOverlay, {
                                isDesktop: true,
                                isMacDesktop: true,
                                isSidebarVisible: true,
                                onToggleSidebar() {},
                                onOpenSearch() {},
                                onGoBack() {},
                                onGoForward() {},
                                macWindowControlsLeftPaddingPx: 80,
                                platform,
                              }),
                              h(
                                "div",
                                { "data-sidebar-primary-actions": "" },
                                h(NewTaskButtonGroup, { onCreateTask() {} }),
                                ...[
                                  [CalendarClock, "Automations"],
                                  [Blocks, "Plugins"],
                                ].map(([Icon, text]) =>
                                  h(
                                    Button,
                                    {
                                      key: text,
                                      size: "lg",
                                      variant: "ghost",
                                      className: "w-full justify-start",
                                    },
                                    h(Icon, { className: "size-4" }),
                                    text,
                                  ),
                                ),
                              ),
                              h(WorkspaceSidebarFooter, {
                                theme,
                                localeMenuValue: locale,
                                onLocaleChange() {},
                                onThemeChange() {},
                                workspacePath: "/fixture/project",
                                isDesktop: desktop,
                              }),
                            ),
                      ),
                      ...groups.map((group) =>
                        h(
                          "section",
                          {
                            key: group.id,
                            className: "settings-compact",
                            "data-settings-group": group.id,
                          },
                          h(
                            "h2",
                            { className: "text-ui-xl", "data-test-page-title": "" },
                            group.id,
                          ),
                          h(
                            "h3",
                            { className: "text-ui-caption", "data-test-subsection-title": "" },
                            "Section title",
                          ),
                          h(CardTitle, null, "Card title"),
                          h(SettingsRow, {
                            label: "Setting label",
                            description: "Supporting description",
                            control: h("span", null, "Control"),
                          }),
                          h(SettingsCapabilityRow, {
                            kind: "browser",
                            label: "Browser",
                            control: h("span", null, "Control"),
                          }),
                        ),
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
      );
    };
    window.__navigationFixture = { render, counts, font };
    render();
  }, process.cwd());
  await page.getByTestId("settings-section-nav-connections").waitFor();
  const integration = page.locator('[aria-labelledby="settings-sidebar-group-integrations"]');
  const coding = page.locator('[aria-labelledby="settings-sidebar-group-coding"]');
  assert.equal(await integration.getByTestId("settings-section-nav-connections").count(), 0);
  assert.equal(await page.getByTestId("settings-remote-connection").count(), 0);
  assert.equal(await page.getByTestId("settings-remote-control").count(), 0);
  assert.equal(await page.locator('footer button[aria-label="移动端远程控制"]').count(), 0);
  await coding.getByTestId("settings-section-nav-connections").click();
  await integration.getByTestId("settings-section-nav-browser").click();
  assert.deepEqual(await page.evaluate(() => window.__navigationFixture.counts.sections), [
    "connections",
    "browser",
  ]);
  const metrics = [];
  for (const locale of ["zh-CN", "en-US"])
    for (const theme of ["mycode-dark", "mycode-light"])
      for (const fontSize of [11, 16]) {
        await page.evaluate((config) => window.__navigationFixture.render(config), {
          locale,
          theme,
          fontSize,
        });
        await page.getByTestId("settings-section-nav-connections").waitFor();
        const metric = await page.evaluate(() => {
          const root = getComputedStyle(document.documentElement);
          const base =
            parseFloat(root.fontSize) * parseFloat(root.getPropertyValue("--ui-font-size"));
          const actions = [...document.querySelectorAll("[data-sidebar-primary-actions]")].map(
            (node) => ({
              label: parseFloat(
                getComputedStyle(node.querySelector('[data-testid="task-new-button"] > div'))
                  .fontSize,
              ),
              buttons: [...node.querySelectorAll('[data-size="lg"]')].map((button) =>
                parseFloat(getComputedStyle(button).fontSize),
              ),
              icons: [...node.querySelectorAll("svg")].map(
                (icon) => icon.getBoundingClientRect().width,
              ),
            }),
          );
          const titles = [
            ...document.querySelectorAll(
              "[data-test-page-title], [data-test-subsection-title], [data-settings-title], [data-slot='card-title']",
            ),
          ].map((title) => parseFloat(getComputedStyle(title).fontSize));
          const toolbarIcons = [
            ...document.querySelectorAll('[data-testid="desktop-top-overlay"] svg'),
          ].map((icon) => icon.getBoundingClientRect().width);
          return { root: root.fontSize, base, actions, titles, toolbarIcons };
        });
        for (const action of metric.actions) {
          assert.ok(Math.abs(action.label - metric.base * 1.125) < 0.02, JSON.stringify(metric));
          for (const size of action.buttons) assert.ok(Math.abs(size - action.label) < 0.02);
          for (const size of action.icons)
            assert.ok(Math.abs(size - metric.base * 0.2666666667 * 5) < 0.05);
        }
        assert.equal(metric.actions.length, 2);
        assert.equal(metric.actions[0].label, metric.actions[1].label);
        assert.equal(metric.actions[0].icons[0], metric.actions[1].icons[0]);
        assert.ok(metric.toolbarIcons.length >= 3);
        for (const size of metric.toolbarIcons)
          assert.ok(Math.abs(size - metric.base * 0.2666666667 * 5) < 0.05, JSON.stringify(metric));
        assert.ok(metric.titles.length >= 16);
        for (const size of metric.titles)
          assert.ok(Math.abs(size - metric.base * 1.125) < 0.02, JSON.stringify(metric));
        assert.equal(metric.root, "15px");
        metrics.push({ locale, theme, fontSize, ...metric });
        if (fontSize === 16)
          await page.screenshot({ path: join(output, `${locale}-${theme}.png`), fullPage: true });
      }
  for (const desktop of [true, false]) {
    await app.browserWindow(page).then((window) => window.evaluate((win) => win.setSize(760, 850)));
    await page.evaluate((config) => window.__navigationFixture.render(config), {
      desktop,
      workspace: false,
    });
    await page.getByTestId("settings-section-nav-appearance").waitFor();
    assert.equal(await page.getByTestId("settings-remote-control").count(), 0);
    assert.equal(
      await page.getByTestId("settings-section-nav-connections").count(),
      desktop ? 1 : 0,
    );
    const buttons = await page
      .locator("[data-test-settings-navigation] button")
      .evaluateAll((buttons) =>
        buttons.map((button) => ({
          name: button.getAttribute("aria-label"),
          width: button.getBoundingClientRect().width,
        })),
      );
    for (const button of buttons) {
      assert.ok(button.name);
      assert.ok(button.width > 0);
    }
  }
  assert.deepEqual(errors, []);
  await writeFile(join(output, "result.json"), JSON.stringify({ passed: true, metrics }, null, 2));
  console.log(
    "PASS: sidebar sizes, settings title sizes, Integrations navigation, both themes/locales and narrow layouts",
  );
} finally {
  if (app) await app.close();
  await server.close();
  await rm(temporary, { recursive: true, force: true });
}
