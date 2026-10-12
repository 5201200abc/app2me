import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { createRequire } from "node:module";
import { _electron } from "playwright-core";
import { createServer } from "vite";
import { mountInterfaceDetailFixture } from "./interface-detail-fixture.mjs";

const require = createRequire(new URL("../packages/desktop/package.json", import.meta.url));
const temporary = await mkdtemp(join(tmpdir(), "interface-detail-"));
const hmrProbe = join(temporary, "hmr-probe.mjs");
await writeFile(hmrProbe, 'export default "before";');
const output = resolve(".artifacts/interface-detail");
await mkdir(output, { recursive: true });
const server = await createServer({
  root: resolve("packages/desktop/src/renderer"),
  configFile: resolve("packages/desktop/vite.config.ts"),
  // 回归测试与正在运行的 dev 共用优化缓存会互相重建依赖，造成过期 URL 和异常刷新。
  cacheDir: join(temporary, "vite-cache"),
  server: { port: 5200, strictPort: true, fs: { allow: [resolve("."), temporary] } },
  plugins: [
    {
      name: "interface-detail-fixture",
      configureServer(server) {
        server.middlewares.use(async (request, response, next) => {
          if (request.url !== "/__interface-detail") return next();
          response.setHeader("Content-Type", "text/html");
          response.end(
            await server.transformIndexHtml(
              "/__interface-detail",
              `<!doctype html><html><body><div id="fixture"></div><script type="module">import React from 'react';import {createRoot} from 'react-dom/client';import '@mycode/ui/styles.css';import probe from '/@fs${hmrProbe}';window.__detailsHmr=probe;window.__detailsHmrPageId=performance.timeOrigin;import.meta.hot.accept('/@fs${hmrProbe}',m=>window.__detailsHmr=m.default);window.__bootstrap={React,createRoot};</script></body></html>`,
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
  `const {app,BrowserWindow}=require('electron');app.setPath('userData',${JSON.stringify(join(temporary, "electron"))});app.whenReady().then(()=>new BrowserWindow({width:1180,height:940,webPreferences:{backgroundThrottling:false}}).loadURL('http://localhost:5200/__interface-detail'));app.on('window-all-closed',()=>app.quit());`,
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
  await page.waitForFunction(() => window.__detailsHmr === "before");
  const hmrPageId = await page.evaluate(() => window.__detailsHmrPageId);
  await writeFile(hmrProbe, 'export default "after";');
  await page.waitForFunction(() => window.__detailsHmr === "after");
  assert.equal(await page.evaluate(() => window.__detailsHmrPageId), hmrPageId);
  await page.evaluate(mountInterfaceDetailFixture, process.cwd());
  await page.locator("[data-composer-pair]").waitFor();
  const sizes = await page.evaluate(() =>
    Object.fromEntries(
      ["code", "chat"].map((kind) => {
        const shell = document.querySelector(`[data-${kind}-composer] [data-prompt-editor-shell]`);
        return [
          kind,
          {
            height: shell.getBoundingClientRect().height,
            text: shell
              .querySelector(kind === "chat" ? "textarea" : '[contenteditable="true"]')
              .getBoundingClientRect().height,
            padding: getComputedStyle(shell).padding,
            gap: getComputedStyle(shell).gap,
          },
        ];
      }),
    ),
  );
  console.log("composer geometry", sizes);
  await page.screenshot({ path: join(output, "composer.png"), fullPage: true });
  assert.ok(Math.abs(sizes.code.height - sizes.chat.height) <= 1, JSON.stringify(sizes));
  const area = page.locator("[data-chat-composer] textarea");
  await area.fill(Array.from({ length: 20 }, (_, i) => `Line ${i}`).join("\n"));
  assert.ok(await area.evaluate((node) => node.scrollHeight > node.clientHeight));
  await area.fill("");
  for (const theme of ["mycode-dark", "mycode-light"])
    for (const fontSize of [14, 16, 20])
      for (const width of [480, 1180]) {
        await page.setViewportSize({ width, height: 940 });
        await page.evaluate((config) => window.__details.render(config), {
          mode: "composer",
          theme,
          fontSize,
        });
        await page.waitForFunction(() => {
          const code = document.querySelector("[data-code-composer] [data-prompt-editor-shell]");
          const chat = document.querySelector("[data-chat-composer] [data-prompt-editor-shell]");
          return (
            code &&
            chat &&
            Math.abs(code.getBoundingClientRect().height - chat.getBoundingClientRect().height) <= 1
          );
        });
        assert.equal(
          await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
          true,
        );
      }
  await area.fill("Hello");
  await page.locator("[data-chat-composer] .send").click();
  assert.equal(await page.evaluate(() => window.__details.state.sends), 1);
  await page.locator("[data-chat-composer] .picker-trigger").click();
  await page.locator("[data-chat-composer] .picker-model-row").click();
  assert.equal(
    await page.locator("[data-chat-composer] .picker-sub-row [data-model-logo]").count(),
    3,
  );
  const chatLogoSources = {};
  for (const name of ["Qwen3.8-27B", "DeepSeek-V4-Pro"]) {
    const icon = page
      .locator("[data-chat-composer] .picker-sub-row")
      .filter({ hasText: name })
      .locator("img[data-model-logo]");
    assert.equal(await icon.count(), 1);
    chatLogoSources[name.startsWith("Qwen") ? "qwen" : "deepseek"] = await icon.getAttribute("src");
  }
  await page.screenshot({ path: join(output, "mychat-models.png"), fullPage: true });
  await page
    .locator("[data-chat-composer] .picker-sub-row")
    .filter({ hasText: "DeepSeek-V4-Pro" })
    .click();
  await page.locator("[data-chat-composer] .picker-trigger").click();
  for (const theme of ["mycode-dark", "mycode-light"]) {
    await page.evaluate((theme) => window.__details.render({ mode: "models", theme }), theme);
    await page.locator("[data-logo-atlas]").waitFor();
    await page.waitForFunction(() =>
      [...document.querySelectorAll("[data-logo-family] img")].every(
        (node) => node.complete && node.naturalWidth > 0,
      ),
    );
    const colors = await page.locator("[data-logo-family] [data-model-logo]").evaluateAll((nodes) =>
      nodes.map((node) => {
        if (node.tagName === "IMG") {
          const canvas = document.createElement("canvas");
          canvas.width = canvas.height = 32;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(node, 0, 0, 32, 32);
          const pixels = ctx.getImageData(0, 0, 32, 32).data;
          let whitePixels = 0;
          let transparentPixels = 0;
          for (let i = 0; i < pixels.length; i += 4) {
            if (pixels[i + 3] === 0) transparentPixels++;
            if (
              pixels[i + 3] === 255 &&
              pixels[i] === 255 &&
              pixels[i + 1] === 255 &&
              pixels[i + 2] === 255
            )
              whitePixels++;
          }
          if (whitePixels < 5 || transparentPixels < 5)
            throw new Error("Brand artwork needs white interiors and transparent exterior");
          const colorCounts = new Map();
          for (let i = 0; i < pixels.length; i += 4)
            if (pixels[i + 3] === 255 && pixels[i] !== 255) {
              const color = `rgb(${pixels[i]}, ${pixels[i + 1]}, ${pixels[i + 2]})`;
              colorCounts.set(color, (colorCounts.get(color) ?? 0) + 1);
            }
          const dominant = [...colorCounts].sort((a, b) => b[1] - a[1])[0];
          if (!dominant) throw new Error("Official model logo has no opaque pixels");
          return dominant[0];
        }
        return node.tagName === "svg"
          ? getComputedStyle(node).color
          : getComputedStyle(node).backgroundColor;
      }),
    );
    assert.equal(colors.length, 13);
    assert.equal(colors[1], "rgb(77, 107, 254)");
    assert.equal(colors[2], "rgb(97, 92, 237)");
    for (const color of colors) {
      const channels = color
        .match(/[\d.]+/g)
        .slice(0, 3)
        .map(Number);
      assert.ok(Math.max(...channels) > Math.min(...channels), color);
    }
    await page.getByTestId("detail-model-picker").click();
    await page.getByRole("menu").waitFor();
    assert.ok((await page.getByRole("menu").locator("[data-model-logo]").count()) >= 12);
    for (const family of ["qwen", "deepseek"]) {
      const icon = page
        .getByRole("menuitemradio")
        .filter({ hasText: family })
        .locator("img[data-model-logo]");
      assert.equal(await icon.count(), 1);
      assert.equal(await icon.getAttribute("src"), chatLogoSources[family]);
    }
    await page.screenshot({ path: join(output, `model-colors-${theme}.png`), fullPage: true });
    await page.keyboard.press("Escape");
  }
  for (const theme of ["mycode-dark", "mycode-light"]) {
    await page.setViewportSize({ width: 375, height: 700 });
    await page.evaluate(
      (theme) => window.__details.render({ mode: "generation", theme, generation: null }),
      theme,
    );
    const speed = page.locator("[data-generation-tps]");
    assert.equal(await speed.count(), 0);
    await page.evaluate(() =>
      window.__details.render({
        generation: {
          requestId: "r1",
          phase: "generating",
          outputTokens: null,
          generationDurationMs: null,
        },
      }),
    );
    assert.equal(await speed.count(), 0);
    await page.evaluate(() =>
      window.__details.render({
        generation: {
          requestId: "r1",
          phase: "generating",
          outputTokens: 1,
          generationDurationMs: null,
          tokenCountSource: "estimated",
        },
      }),
    );
    await page.waitForFunction(
      () => document.querySelector("[data-generation-tps]")?.textContent === "· t/s",
    );
    await page.evaluate(() =>
      window.__details.render({
        generation: {
          requestId: "r1",
          phase: "generating",
          outputTokens: 24,
          generationDurationMs: 1000,
          tokenCountSource: "estimated",
        },
      }),
    );
    await page.waitForFunction(
      () => document.querySelector("[data-generation-tps]")?.textContent === "24 t/s",
    );
    assert.equal(await speed.getAttribute("data-token-count-source"), "estimated");
    await page.evaluate(() =>
      window.__details.render({
        generation: {
          requestId: "r1",
          phase: "generating",
          outputTokens: 60,
          generationDurationMs: 2000,
          tokenCountSource: "estimated",
        },
      }),
    );
    await page.waitForFunction(
      () => document.querySelector("[data-generation-tps]")?.textContent === "30 t/s",
    );
    await page.screenshot({ path: join(output, `tps-live-${theme}.png`), fullPage: true });
    await page.evaluate(() =>
      window.__details.render({
        generation: {
          requestId: "r1",
          phase: "completed",
          outputTokens: 120,
          generationDurationMs: 2000,
        },
      }),
    );
    await page.waitForFunction(
      () => document.querySelector("[data-generation-tps]")?.textContent === "60 t/s",
    );
    // 无模型流事件的普通重渲染不能继续累计耗时，完成后的平均值保持不变。
    await page.evaluate(() => window.__details.render({ modelFamily: "qwen" }));
    assert.equal(await speed.textContent(), "60 t/s");
    const positions = await page.locator("[data-composer-generation-metrics]").evaluate((node) => ({
      contextRight: node.firstElementChild.getBoundingClientRect().right,
      speedLeft: node.lastElementChild.getBoundingClientRect().left,
      overflow: document.documentElement.scrollWidth > innerWidth,
    }));
    assert.ok(positions.speedLeft >= positions.contextRight);
    assert.equal(positions.overflow, false);
    await page.screenshot({ path: join(output, `tps-${theme}.png`), fullPage: true });
    await page.evaluate(() =>
      window.__details.render({
        generation: {
          requestId: "r2",
          phase: "waiting",
          outputTokens: null,
          generationDurationMs: null,
        },
      }),
    );
    await page.waitForFunction(() => !document.querySelector("[data-generation-tps]"));
    await page.evaluate(() =>
      window.__details.render({
        generation: {
          requestId: "r2",
          phase: "failed",
          outputTokens: 24,
          generationDurationMs: 1000,
          tokenCountSource: "estimated",
        },
      }),
    );
    assert.equal(await speed.count(), 0);
  }
  await page.setViewportSize({ width: 1180, height: 940 });
  await page.evaluate(() => window.__details.render({ mode: "store" }));
  const avatars = page.locator("[data-avatar-atlas] > span");
  await avatars.first().waitFor();
  const dimensions = await avatars.evaluateAll((nodes) =>
    nodes.map((node) => ({
      box: node.getBoundingClientRect().width,
      art: node.querySelector("img, .computer-use-icon, .browser-use-icon").getBoundingClientRect()
        .width,
    })),
  );
  assert.equal(dimensions.length, 6);
  for (const item of dimensions) {
    assert.equal(item.box, dimensions[0].box);
    assert.ok(Math.abs(item.art - dimensions[0].art) < 1);
  }
  await page.screenshot({ path: join(output, "store-icons.png"), fullPage: true });
  await page.evaluate(() => window.__details.render({ mode: "local", locale: "zh-CN" }));
  const model = page.getByTestId("local-model-item");
  await model.waitFor();
  await model.getByTestId("local-model-size").waitFor();
  assert.equal(await model.locator("summary").getByText("视觉", { exact: true }).count(), 1);
  const positions = await model.evaluate((node) => {
    const path = node.querySelector('[data-testid="local-model-path"]');
    const size = node.querySelector('[data-testid="local-model-size"]');
    const p = path.getBoundingClientRect(),
      s = size.getBoundingClientRect();
    return {
      path: { y: p.y, right: p.right },
      size: { y: s.y, x: s.x },
      font: parseFloat(getComputedStyle(path).fontSize),
      summaryFont: parseFloat(getComputedStyle(node.querySelector("summary")).fontSize),
    };
  });
  assert.ok(Math.abs(positions.path.y - positions.size.y) < 2);
  assert.ok(positions.size.x >= positions.path.right);
  assert.ok(positions.font <= positions.summaryFont);
  await page.setViewportSize({ width: 480, height: 900 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await page.screenshot({ path: join(output, "local-model.png"), fullPage: true });
  assert.deepEqual(errors, []);
  console.log(
    "PASS: HMR without reload, accurate TPS availability and position, blue/white logos in Chat and Code, composer geometry, store artwork and GGUF metadata",
  );
} finally {
  if (app) await app.close();
  await server.close();
  await rm(temporary, { recursive: true, force: true });
}
