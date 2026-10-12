import assert from "node:assert/strict";
import { join } from "node:path";
import { mountInventoryToolFixture } from "./mycode-inventory-tool-fixture.mjs";

export async function verifyMyChatComposerControls(page, output) {
  await page.evaluate(mountInventoryToolFixture, process.cwd());
  await page.evaluate(async () => {
    const f = window.__inventoryFixture;
    const { React } = window.__fixtureBootstrap;
    const { Composer } = await f.load("mychat/chat/components/Composer.tsx");
    const { MyChatApiContext } = await f.load("mychat/MyChatApiContext.tsx");
    await f.load("mychat/MyChatWorkspace.tsx");
    f.composerCounts = { send: 0, stop: 0 };
    function Frame() {
      const [model, setModel] = React.useState("Qwen3.8-27B");
      const [effort, setEffort] = React.useState("xhigh");
      const [value, setValue] = React.useState("");
      const [streaming, setStreaming] = React.useState(false);
      const [language, setLanguage] = React.useState("en");
      f.setComposerLanguage = setLanguage;
      f.setComposerModel = setModel;
      return f.h(
        "div",
        {
          className: "mychat-surface",
          style: { position: "fixed", inset: 0, padding: 12 },
          "data-mychat-composer-fixture": "",
        },
        f.h(Composer, {
          model,
          effort,
          value,
          streaming,
          language,
          attachments: [],
          webSearch: false,
          models: ["Qwen3.8-27B", "DeepSeek-V4-Pro"],
          reasoningControl: "effort",
          reasoningEfforts: ["low", "medium", "xhigh"],
          onModel: setModel,
          onEffort: setEffort,
          onChange: setValue,
          onSend: () => {
            f.composerCounts.send++;
            setStreaming(true);
          },
          onStop: () => {
            f.composerCounts.stop++;
            setStreaming(false);
          },
          onAttach() {},
          onRemove() {},
          onWebSearch() {},
        }),
      );
    }
    f.render({
      onlyExtra: true,
      extra: f.h(
        MyChatApiContext.Provider,
        { value: { attachments: { pickFilesAndFolders: async () => [] } } },
        f.h(Frame),
      ),
    });
  });
  const fixture = page.locator("[data-mychat-composer-fixture]");
  await fixture.getByPlaceholder("Ask MyChat", { exact: true }).waitFor();
  assert.equal(await fixture.locator(".left-tools .picker").count(), 0);
  assert.equal(await fixture.locator(".right-tools .picker").count(), 1);
  for (const theme of ["mycode-dark", "mycode-light"]) {
    await page.evaluate((theme) => window.__inventoryFixture.applyTheme(theme), theme);
    for (const width of [1100, 375]) {
      await page.setViewportSize({ width, height: 800 });
      for (const model of [
        "Qwen3.8-27B",
        "A very long model name to verify truncation without hiding the send button",
      ]) {
        await page.evaluate((model) => window.__inventoryFixture.setComposerModel(model), model);
        await page.waitForFunction(
          (model) => document.querySelector(".picker-model-name").textContent === model,
          model,
        );
        const layout = await fixture.evaluate((el) => {
          const box = (selector) => el.querySelector(selector).getBoundingClientRect();
          const composer = el.querySelector(".composer");
          return {
            plusRight: box(".attachment-trigger").right,
            modelLeft: box(".picker-trigger").left,
            modelRight: box(".picker-trigger").right,
            sendLeft: box(".send").left,
            sendRight: box(".send").right,
            composerRight: composer.getBoundingClientRect().right,
            overflow: composer.scrollWidth > composer.clientWidth,
          };
        });
        assert.ok(
          layout.modelLeft >= layout.plusRight && layout.sendLeft >= layout.modelRight,
          JSON.stringify(layout),
        );
        assert.ok(layout.sendLeft - layout.modelRight <= 9, JSON.stringify(layout));
        assert.ok(
          layout.sendRight <= layout.composerRight && !layout.overflow,
          JSON.stringify(layout),
        );
      }
      await fixture.screenshot({ path: join(output, `composer-${width}-${theme}.png`) });
    }
  }
  await page.evaluate(() => window.__inventoryFixture.setComposerModel("Qwen3.8-27B"));
  await fixture.locator(".picker-trigger").click();
  await fixture.getByRole("button", { name: "Models", exact: true }).click();
  await fixture.getByRole("button", { name: "DeepSeek-V4-Pro", exact: true }).click();
  await page.waitForFunction(
    () => document.querySelector(".picker-model-name").textContent === "DeepSeek-V4-Pro",
  );
  await fixture.getByRole("slider").press("ArrowLeft");
  await page.waitForFunction(
    () => document.querySelector(".picker-effort-tag").textContent === "medium",
  );
  await fixture.locator(".picker-trigger").click();
  await fixture.locator("textarea").fill("Hello");
  await fixture.getByRole("button", { name: "Send", exact: true }).click();
  await fixture.getByRole("button", { name: "Stop", exact: true }).click();
  assert.deepEqual(await page.evaluate(() => window.__inventoryFixture.composerCounts), {
    send: 1,
    stop: 1,
  });
  await page.evaluate(() => window.__inventoryFixture.setComposerLanguage("zh"));
  await fixture.getByPlaceholder("向 MyChat 提问", { exact: true }).waitFor();
  return {
    rightAligned: true,
    placeholders: true,
    modelSelection: true,
    effortSelection: true,
    sendStop: true,
    narrowLongModel: true,
  };
}
