import assert from "node:assert/strict";
import { join } from "node:path";

export async function verifyControlMenu(page, output) {
  await page.getByTestId("feature-plus").click();
  const menu = page.locator(".composer-action-menu");
  const browser = page.locator('[data-option-id="plugin:browser-use@mycode-plugins-official"]');
  const computer = page.locator('[data-option-id="plugin:computer-use@mycode-plugins-official"]');
  await browser.waitFor();
  const sectionIds = await menu
    .locator('[role="option"]')
    .evaluateAll((nodes) => nodes.map((node) => node.getAttribute("data-section-id")));
  assert.ok(sectionIds.indexOf("plugins") < sectionIds.indexOf("controls"));
  assert.equal(await browser.locator(".browser-use-icon .tabler-icon-browser").count(), 1);
  assert.equal(await computer.locator(".computer-use-icon").count(), 1);
  const logoGeometry = await computer.locator(".computer-use-icon").evaluate((node) => ({
    box: node.getBoundingClientRect().width,
    canvas: node.querySelector(":scope > svg").getBoundingClientRect().width,
    pointer: node.querySelector(".tabler-icon-pointer-2").getBoundingClientRect().width,
  }));
  assert.equal(logoGeometry.box, logoGeometry.canvas);
  assert.ok(logoGeometry.pointer / logoGeometry.canvas > 0.4, JSON.stringify(logoGeometry));
  assert.equal(await browser.getAttribute("aria-disabled"), "true");
  assert.equal(await browser.getByText("Browser", { exact: true }).count(), 1);
  await browser.click({ force: true });
  assert.equal(await menu.isVisible(), true);
  assert.deepEqual(await page.evaluate(() => window.__features.counts.mentions), [
    "documents@mycode-plugins-official",
  ]);
  await computer.click();
  await menu.waitFor({ state: "hidden" });
  assert.equal(
    await page.evaluate(() => window.__features.counts.mentions.at(-1)),
    "computer-use@mycode-plugins-official",
  );
  await page.evaluate(() => {
    window.__features.counts.browserEnabled = true;
  });
  await page.getByTestId("feature-plus").click();
  await page.waitForFunction(
    () =>
      document
        .querySelector('[data-option-id="plugin:browser-use@mycode-plugins-official"]')
        ?.getAttribute("aria-disabled") === "false",
  );
  await page.screenshot({ path: join(output, "control-menu.png"), fullPage: true });
  await browser.click();
  assert.equal(
    await page.evaluate(() => window.__features.counts.mentions.at(-1)),
    "browser-use@mycode-plugins-official",
  );
}

export async function verifyConnectionEntry(page, output) {
  assert.equal(await page.getByTestId("connections-add").count(), 1);
  assert.equal(await page.locator("[data-settings-resource-actions]").count(), 0);
  assert.equal(await page.getByTestId("ssh-dialog").count(), 0);
  assert.equal(await page.getByText("Use a bot channel", { exact: true }).count(), 0);
  assert.equal(await page.evaluate(() => window.__features.counts.requests.length), 0);
  await page.getByTestId("connections-add").click();
  await page.getByText("Use a bot channel", { exact: true }).waitFor();
  await page.getByTestId("connections-back").click();
  assert.equal(await page.getByText("Use a bot channel", { exact: true }).count(), 0);
  await page.getByRole("tab", { name: "Remote connection", exact: true }).click();
  assert.equal(await page.getByTestId("ssh-dialog").count(), 0);
  await page.screenshot({ path: join(output, "connection-entry.png"), fullPage: true });
  await page.getByTestId("connections-add").click();
  const wizard = page.getByTestId("ssh-dialog");
  await wizard.waitFor();
  assert.equal(await page.getByRole("dialog").count(), 0);
  await wizard.getByRole("button", { name: "Next", exact: true }).click();
  await page.getByTestId("ssh-host-input").fill("example.test");
  await page.getByTestId("ssh-username-input").fill("fixture");
  await page.getByTestId("ssh-password-input").fill("fixture");
  await page.getByRole("tab", { name: "Mobile remote control", exact: true }).click();
  await page.getByRole("tab", { name: "Remote connection", exact: true }).click();
  assert.equal(await wizard.count(), 0);
  await page.getByTestId("connections-add").click();
  assert.equal(await page.getByTestId("ssh-host-input").inputValue(), "example.test");
  await wizard.getByRole("button", { name: "Start connection", exact: true }).click();
  await page.getByText("Fixture connection rejection", { exact: true }).first().waitFor();
  assert.equal(await page.evaluate(() => window.__features.counts.requests.length), 1);
  await wizard.getByRole("button", { name: "Back", exact: true }).click();
  await wizard.getByRole("button", { name: "Back", exact: true }).click();
  await page.getByTestId("remote-kind-docker").click();
  await wizard.getByRole("button", { name: "Next", exact: true }).click();
  await page.getByTestId("docker-container-select").click();
  await page.getByRole("option", { name: /test-container/u }).click();
  await wizard.getByRole("button", { name: "Start connection", exact: true }).click();
  await page.getByText("Fixture connection rejection", { exact: true }).first().waitFor();
  const request = await page.evaluate(() => window.__features.counts.requests.at(-1));
  assert.equal(request.kind, "docker");
  assert.equal(request.container, "test-container");
  await page.getByTestId("connections-back").click();
  for (const locale of ["zh-CN", "en-US"])
    for (const theme of ["mycode-dark", "mycode-light"]) {
      await page.evaluate((config) => window.__features.render(config), {
        locale,
        theme,
        workspace: false,
        windows: true,
      });
      const label = locale === "zh-CN" ? "远程连接" : "Remote connection";
      await page.getByRole("tab", { name: label, exact: true }).click();
      assert.equal(await wizard.count(), 0);
      await page.screenshot({ path: join(output, `${locale}-${theme}-entry.png`), fullPage: true });
      await page.getByTestId("connections-add").click();
      await page.getByTestId("remote-kind-wsl").waitFor();
      assert.equal(await page.getByRole("dialog").count(), 0);
      await page.getByTestId("connections-back").click();
    }
}
