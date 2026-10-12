import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { createRequire } from "node:module";
import { _electron } from "playwright-core";
import { createServer } from "vite";

const require = createRequire(new URL("../packages/desktop/package.json", import.meta.url));
const temporary = await mkdtemp(join(tmpdir(), "thought-strength-"));
const output = resolve(".artifacts/thought-strength");
await mkdir(output, { recursive: true });
const server = await createServer({
  root: resolve("packages/desktop/src/renderer"),
  configFile: resolve("packages/desktop/vite.config.ts"),
  cacheDir: join(temporary, "vite-cache"),
  server: { port: 5201, strictPort: true },
  plugins: [
    {
      name: "strength-fixture",
      configureServer(server) {
        server.middlewares.use(async (request, response, next) => {
          if (request.url !== "/__strength") return next();
          response.setHeader("Content-Type", "text/html");
          response.end(
            await server.transformIndexHtml(
              "/__strength",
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
  `const {app,BrowserWindow}=require('electron');app.setPath('userData',${JSON.stringify(join(temporary, "electron"))});app.whenReady().then(()=>new BrowserWindow({width:800,height:640,webPreferences:{backgroundThrottling:false}}).loadURL('http://localhost:5201/__strength'));app.on('window-all-closed',()=>app.quit());`,
);
let app;
const errors = [];
try {
  await server.listen();
  app = await _electron.launch({ executablePath: require("electron"), args: [entry] });
  const page = await app.firstWindow();
  page.setDefaultTimeout(10000);
  page.on("pageerror", (error) => errors.push(error.message));
  await page.waitForFunction(() => window.__bootstrap);
  await page.evaluate(async (cwd) => {
    const { React, createRoot } = window.__bootstrap;
    const h = React.createElement;
    const load = (path) => import(`/@fs${cwd}/packages/ui/src/${path}`);
    const { ThoughtLevelSlider } = await load("chat-input-toolbar/ThoughtLevelSlider.tsx");
    const { ModelConfigSelect } = await load("ModelConfigSelect.tsx");
    const { ModelLogo } = await load("components/ModelLogo.tsx");
    const { MyCodeIntlProvider } = await load("i18n/IntlProvider.tsx");
    const { TooltipProvider } = await load("components/ui/tooltip.tsx");
    const { applyTheme } = await load("useTheme.ts");
    const { applyUiFontSizePx } = await load("lib/uiFontSize.ts");
    const root = createRoot(document.getElementById("fixture"));
    window.__strength = { values: [], config: {} };
    function Fixture({ config }) {
      const [value, setValue] = React.useState(config.currentValue ?? "high");
      const [blocked, setBlocked] = React.useState(config.disabled);
      window.__strength.setDisabled = setBlocked;
      const option = {
        id: "thought_level",
        category: "thought_level",
        type: "select",
        currentValue: value,
        defaultValue: config.defaultValue ?? "high",
        options: (config.levels ?? ["disabled", "low", "high", "max"]).map((value) => ({
          value,
          name: value,
        })),
      };
      const slider = h(ThoughtLevelSlider, {
        option,
        disabled: blocked,
        presentation: config.presentation,
        onValueChange(value) {
          window.__strength.values.push(value);
          setValue(value);
        },
      });
      return h(
        "main",
        {
          style: {
            margin: "120px auto",
            width: "min(300px,calc(100vw - 32px))",
            fontSize: 20,
            color: "var(--color-foreground)",
          },
        },
        h("p", { "data-current": "" }, value),
        h(ModelLogo, { logo: { type: "builtin", key: "qwen" }, className: "size-8" }),
        h("span", { className: "text-ui-sm", "data-caption": "" }, "Caption"),
        config.presentation === "model-menu"
          ? h(ModelConfigSelect, {
              modelGroups: [
                {
                  key: "fixture",
                  label: "Models",
                  items: [
                    {
                      key: "qwen",
                      value: "qwen",
                      name: "Qwen3.8-27B",
                      logo: { type: "builtin", key: "qwen" },
                    },
                  ],
                },
              ],
              normalizedValue: "qwen",
              triggerLabel: "Qwen3.8-27B",
              showProviderLevel: false,
              showManageModelsAction: false,
              lockReasonMessage: "",
              isItemLocked: () => false,
              onValueChange() {},
              triggerTestId: "strength-model",
              menuControls: slider,
            })
          : slider,
      );
    }
    let revision = 0;
    window.__strength.render = (config = {}) => {
      window.__strength.config = config;
      window.__strength.values = [];
      applyTheme(config.theme ?? "mycode-dark", null);
      applyUiFontSizePx(config.fontSize ?? 16);
      document.body.style.background = "var(--color-background)";
      root.render(
        h(
          MyCodeIntlProvider,
          { initialLocale: config.locale ?? "zh-CN", key: ++revision },
          h(TooltipProvider, null, h(Fixture, { config })),
        ),
      );
    };
    window.__strength.render();
  }, process.cwd());
  const open = async (config = {}) => {
    await page.evaluate((config) => window.__strength.render(config), config);
    await page.locator("[data-current]").waitFor();
    if (config.presentation === "model-menu") await page.getByTestId("strength-model").click();
    await page.getByTestId("chat-thought-level-select-trigger").click();
    await page.getByTestId("thought-strength-popover").waitFor();
    await page.waitForFunction(
      () =>
        !document
          .querySelector('[data-testid="thought-strength-popover"]')
          .getAnimations()
          .some((animation) => animation.playState === "running"),
    );
  };
  const popup = page.getByTestId("thought-strength-popover");
  const range = popup.getByRole("slider");
  const speed = popup.locator('[data-strength-action="speed"]');
  const reset = popup.locator('[data-strength-action="reset"]');
  for (const presentation of ["popover", "model-menu"])
    for (const theme of ["mycode-dark", "mycode-light"]) {
      await open({ presentation, theme });
      const geometry = await popup.evaluate((node) => ({
        track: node.querySelector("input").getBoundingClientRect().height,
        label: getComputedStyle(node.querySelector("[data-strength-value]")).fontSize,
        caption: getComputedStyle(document.querySelector("[data-caption]")).fontSize,
        buttons: [...node.querySelectorAll("[data-strength-action]")].map(
          (button) => button.getBoundingClientRect().width,
        ),
        nativeLogo: document.querySelector("[data-model-logo]").tagName,
      }));
      assert.ok(geometry.track >= 14, JSON.stringify(geometry));
      assert.equal(geometry.label, geometry.caption);
      assert.ok(geometry.buttons.every((width) => width >= 24));
      assert.equal(geometry.nativeLogo, "IMG");
      assert.equal(await reset.isDisabled(), true);
      assert.equal(await speed.isDisabled(), true);
      assert.equal(await speed.getAttribute("aria-pressed"), "false");
      assert.equal(await speed.getAttribute("title"), "当前连接未提供生成加速能力");
      await speed.click({ force: true });
      assert.equal(await page.locator("[data-current]").innerText(), "high");
      assert.deepEqual(await page.evaluate(() => window.__strength.values), []);
      await page.evaluate(() => {
        const samples = [];
        let frame;
        const sample = () => {
          samples.push(
            parseFloat(
              getComputedStyle(document.querySelector(".thought-strength-slider")).getPropertyValue(
                "--thought-strength-position",
              ),
            ),
          );
          frame = requestAnimationFrame(sample);
        };
        frame = requestAnimationFrame(sample);
        window.__strength.finishFill = () => {
          cancelAnimationFrame(frame);
          return samples;
        };
      });
      await range.press("End");
      await page.waitForFunction(
        () => document.querySelector("[data-current]").textContent === "max",
      );
      await page.waitForFunction(
        () =>
          parseFloat(
            getComputedStyle(document.querySelector(".thought-strength-slider")).getPropertyValue(
              "--thought-strength-position",
            ),
          ) === 100,
      );
      const fillSamples = await page.evaluate(() => window.__strength.finishFill());
      assert.ok(
        fillSamples.some((position) => position > 0 && position < 100),
        JSON.stringify(fillSamples),
      );
      assert.equal(await reset.isDisabled(), false);
      await reset.click();
      await page.waitForFunction(
        () => document.querySelector("[data-current]").textContent === "high",
      );
      assert.deepEqual(await page.evaluate(() => window.__strength.values), ["max", "high"]);
      const box = await range.boundingBox();
      await page.mouse.move(box.x + 4, box.y + box.height / 2);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width - 4, box.y + box.height / 2, { steps: 8 });
      await page.mouse.up();
      await page.waitForFunction(
        () => document.querySelector("[data-current]").textContent === "max",
      );
      await page.waitForFunction(
        () =>
          parseFloat(
            getComputedStyle(document.querySelector(".thought-strength-slider")).getPropertyValue(
              "--thought-strength-position",
            ),
          ) === 100,
      );
      await page.screenshot({ path: join(output, `${presentation}-${theme}.png`) });
      await page.emulateMedia({ reducedMotion: "reduce" });
      assert.equal(await range.evaluate((node) => getComputedStyle(node).transitionDuration), "0s");
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await page.keyboard.press("Escape");
    }
  for (const levels of [
    ["off", "low", "high"],
    ["disabled", "low", "medium", "xhigh"],
  ]) {
    const defaultValue = levels.at(-1);
    await open({ levels, defaultValue, currentValue: defaultValue });
    await range.press("Home");
    await reset.click();
    await page.waitForFunction(
      (value) => document.querySelector("[data-current]").textContent === value,
      defaultValue,
    );
    await page.keyboard.press("Escape");
  }
  await open({ currentValue: "disabled", defaultValue: "disabled" });
  await range.press("Home");
  await range.press("End");
  await page.waitForFunction(() => document.querySelector("[data-current]").textContent === "max");
  await reset.click();
  await page.waitForFunction(
    () => document.querySelector("[data-current]").textContent === "disabled",
  );
  await page.keyboard.press("Escape");
  await open({ levels: ["low", "high", "max"] });
  assert.equal(await speed.isDisabled(), true);
  assert.ok(await speed.getAttribute("title"));
  await page.keyboard.press("Escape");
  await open({ currentValue: "low" });
  await page.evaluate(() => window.__strength.setDisabled(true));
  assert.equal(await speed.isDisabled(), true);
  assert.equal(await reset.isDisabled(), true);
  assert.equal(await range.isDisabled(), true);
  await speed.click({ force: true });
  await reset.click({ force: true });
  assert.deepEqual(await page.evaluate(() => window.__strength.values), []);
  await page.keyboard.press("Escape");
  await open({ levels: ["disabled", "enabled"], currentValue: "enabled", defaultValue: "enabled" });
  assert.equal(await range.count(), 0);
  await popup.getByRole("button", { name: "no thinking", exact: true }).click();
  await page.waitForFunction(
    () => document.querySelector("[data-current]").textContent === "disabled",
  );
  await reset.click();
  await page.waitForFunction(
    () => document.querySelector("[data-current]").textContent === "enabled",
  );
  await page.keyboard.press("Escape");
  for (const width of [375, 800])
    for (const fontSize of [11, 16]) {
      await page.setViewportSize({ width, height: 640 });
      await open({ fontSize, presentation: "model-menu", locale: "en-US" });
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        true,
      );
      const box = await popup.boundingBox();
      assert.ok(box.x >= 0 && box.x + box.width <= width);
      await page.keyboard.press("Escape");
    }
  assert.deepEqual(errors, []);
  console.log(
    "PASS: acceleration cannot alter reasoning, reset, pointer/keyboard, both presentations/themes, density, reduced motion, native Qwen",
  );
} catch (error) {
  const page = app ? await app.firstWindow() : null;
  if (page) {
    console.error(
      await page.evaluate(() => ({
        current: document.querySelector("[data-current]")?.textContent,
        range: document.querySelector("input[type=range]")?.value,
        values: window.__strength?.values,
        config: window.__strength?.config,
      })),
    );
    await page.screenshot({ path: join(output, "failure.png") });
  }
  throw error;
} finally {
  await app?.close();
  await server.close();
  await rm(temporary, { recursive: true, force: true });
}
