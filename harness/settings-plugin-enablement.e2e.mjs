import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { createRequire } from "node:module";
import { _electron } from "playwright-core";
import { createServer } from "vite";
import { mountSettingsPluginEnablementFixture } from "./settings-plugin-enablement-fixture.mjs";
import { verifyShortcutAndControlSettings } from "./settings-shortcut-control-assertions.mjs";

const require = createRequire(new URL("../packages/desktop/package.json", import.meta.url));
const temporary = await mkdtemp(join(tmpdir(), "settings-plugin-enablement-"));
const output = resolve(".artifacts/settings-plugin-enablement");
await mkdir(output, { recursive: true });
const server = await createServer({
  root: resolve("packages/desktop/src/renderer"),
  configFile: resolve("packages/desktop/vite.config.ts"),
  server: { port: 5199, strictPort: true },
  plugins: [
    {
      name: "settings-plugin-enablement-fixture",
      configureServer(server) {
        server.middlewares.use(async (request, response, next) => {
          if (request.url !== "/__settings-plugin-enablement") return next();
          response.setHeader("Content-Type", "text/html");
          response.end(
            await server.transformIndexHtml(
              "/__settings-plugin-enablement",
              `<!doctype html><html><body><div id="fixture"></div><script type="module">import React from 'react';import {createRoot} from 'react-dom/client';import '@mycode/ui/styles.css';window.__bootstrap={React,createRoot};</script></body></html>`,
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
  `const {app,BrowserWindow}=require('electron');app.setPath('userData',${JSON.stringify(join(temporary, "electron"))});app.whenReady().then(()=>new BrowserWindow({width:1180,height:940,webPreferences:{backgroundThrottling:false}}).loadURL('http://localhost:5199/__settings-plugin-enablement'));app.on('window-all-closed',()=>app.quit());`,
);
let app;
const errors = [];
try {
  await server.listen();
  app = await _electron.launch({ executablePath: require("electron"), args: [entry] });
  const page = await app.firstWindow();
  page.setDefaultTimeout(15000);
  page.on("pageerror", (error) => errors.push(error.message));
  await page.waitForFunction(() => window.__bootstrap);
  await page.evaluate(mountSettingsPluginEnablementFixture, process.cwd());
  await page.waitForFunction(
    () =>
      window.__settingsPlugins.store.getState().configScope === "user" &&
      !window.__settingsPlugins.store.getState().loading,
  );
  const rows = page.getByTestId("plugin-settings-plugin-row");
  assert.equal(
    await rows.count(),
    4,
    "document inventory must be rendered, excluding capabilities/internal/missing packages",
  );
  assert.equal(await page.getByTestId("plugin-settings-enabled-switch").count(), 4);
  assert.equal(await page.getByText("Local computer", { exact: true }).count(), 0);
  await page.getByText("本地计算机", { exact: true }).first().waitFor();
  assert.equal(
    await page.locator('[data-plugin-id="node-repl-host@mycode-plugins-official"]').count(),
    0,
  );
  assert.equal(
    await page.locator('[data-plugin-id="missing-fixture@mycode-plugins-official"]').count(),
    0,
  );
  const computer = page.getByTestId("settings-section-nav-computerUse");
  assert.equal(await computer.getAttribute("aria-label"), "计算机使用");
  assert.equal(await computer.locator(".tabler-icon-pointer-2").count(), 1);
  assert.equal(
    await page.getByTestId("settings-section-nav-browser").locator(".tabler-icon-browser").count(),
    1,
  );
  const coding = page.locator('[aria-labelledby="settings-sidebar-group-coding"]');
  assert.equal(
    await coding.locator("button").first().getAttribute("data-testid"),
    "settings-section-nav-connections",
  );
  assert.equal(
    await coding
      .getByTestId("settings-section-nav-connections")
      .locator(".tabler-icon-world")
      .count(),
    1,
  );
  for (const id of ["computer-use", "browser-use"]) {
    assert.equal(await page.locator(`[data-plugin-id="${id}@mycode-plugins-official"]`).count(), 0);
  }
  const pdfSwitch = page.locator(
    '[data-testid="plugin-settings-enabled-switch"][data-plugin-id="pdf@mycode-plugins-official"]',
  );
  await pdfSwitch.click();
  await page.waitForFunction(
    () =>
      window.__settingsPlugins.store.getState().togglingPluginId === null &&
      window.__settingsPlugins.state.calls.length === 1,
  );
  assert.equal(await pdfSwitch.getAttribute("aria-checked"), "false");
  assert.equal(await page.evaluate(() => window.__settingsPlugins.state.calls[0].scope), "user");
  await page.evaluate(() =>
    window.__settingsPlugins.store.getState().refresh(window.__settingsPlugins.pluginService),
  );
  assert.equal(await pdfSwitch.getAttribute("aria-checked"), "false");
  await page.evaluate(() => window.__settingsPlugins.render({ scope: "workspace" }));
  await page.waitForFunction(
    () =>
      window.__settingsPlugins.store.getState().configScope === "workspace" &&
      !window.__settingsPlugins.store.getState().loading,
  );
  assert.equal(await rows.count(), 4);
  assert.equal(await pdfSwitch.getAttribute("aria-checked"), "false");
  await pdfSwitch.click();
  await page.waitForFunction(
    () =>
      window.__settingsPlugins.store.getState().togglingPluginId === null &&
      window.__settingsPlugins.state.calls.length === 2,
  );
  assert.equal(await pdfSwitch.getAttribute("aria-checked"), "true");
  assert.equal(
    await page.evaluate(() => window.__settingsPlugins.state.calls[1].scope),
    "workspace",
  );
  await page.evaluate(() => {
    window.__settingsPlugins.state.fail = true;
  });
  await pdfSwitch.click();
  await page.waitForFunction(
    () => window.__settingsPlugins.store.getState().error === "Fixture save rejection",
  );
  assert.equal(await pdfSwitch.getAttribute("aria-checked"), "true");
  await page.evaluate(() => {
    window.__settingsPlugins.state.fail = false;
  });
  await page.getByText("Fixture save rejection", { exact: true }).waitFor({ state: "hidden" });
  for (const locale of ["zh-CN", "en-US"])
    for (const theme of ["mycode-dark", "mycode-light"]) {
      await page.evaluate((options) => window.__settingsPlugins.render(options), {
        locale,
        theme,
        scope: "user",
      });
      await page.waitForFunction(
        () =>
          window.__settingsPlugins.store.getState().configScope === "user" &&
          !window.__settingsPlugins.store.getState().loading,
      );
      assert.equal(await rows.count(), 4);
      await page
        .getByText(locale === "zh-CN" ? "本地计算机" : "Local computer", { exact: true })
        .first()
        .waitFor();
      assert.equal(
        await page
          .getByText(locale === "zh-CN" ? "Local computer" : "本地计算机", { exact: true })
          .count(),
        0,
      );
      await page.screenshot({ path: join(output, `${locale}-${theme}.png`), fullPage: true });
    }
  const search = page.getByTestId("plugin-settings-search");
  await search.fill("PDF");
  assert.equal(await rows.count(), 1);
  assert.equal(await pdfSwitch.getAttribute("aria-checked"), "false");
  await search.fill("");
  await page.setViewportSize({ width: 480, height: 900 });
  assert.equal(await rows.count(), 4);
  assert.equal(
    await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    true,
  );
  await page.screenshot({ path: join(output, "narrow.png"), fullPage: true });
  await page.evaluate(() => window.__settingsPlugins.render({ mode: "models", locale: "en-US" }));
  await page.getByTestId("local-models-panel").waitFor();
  assert.equal(await page.getByTestId("local-model-upload").count(), 0);
  await page.getByTestId("model-provider-actions-button").click();
  const items = page.getByRole("menuitem");
  assert.deepEqual(await items.allTextContents(), ["Rename", "Upload local GGUF files"]);
  await page.getByRole("menuitem", { name: "Upload local GGUF files", exact: true }).click();
  assert.equal(await page.evaluate(() => window.__settingsPlugins.state.pickerCalls), 1);
  assert.equal(await page.evaluate(() => window.__settingsPlugins.state.imports), 0);
  await verifyShortcutAndControlSettings(page, output);
  assert.deepEqual(errors, []);
  console.log(
    "PASS: settings names/icons/groups, GGUF menu, built-in plugin rows and scoped switches",
  );
} finally {
  if (app) await app.close();
  await server.close();
  await rm(temporary, { recursive: true, force: true });
}
