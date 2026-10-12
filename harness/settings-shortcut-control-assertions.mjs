import assert from "node:assert/strict";
import { join } from "node:path";

export async function verifyShortcutAndControlSettings(page, output) {
  await page.setViewportSize({ width: 1180, height: 940 });
  for (const locale of ["zh-CN", "en-US"])
    for (const theme of ["mycode-dark", "mycode-light"]) {
      await page.evaluate((config) => window.__settingsPlugins.render(config), {
        mode: "shortcuts",
        locale,
        theme,
      });
      const row = page.locator('[data-testid^="settings-shortcut-row-"]').first();
      await row.waitFor();
      const sizes = await row.evaluate((node) => {
        const font = (el) => parseFloat(getComputedStyle(el).fontSize);
        const command = node.children[0].querySelector("span");
        const edit = node.querySelector('[data-testid^="settings-shortcut-edit-"] svg');
        const scope = node.querySelector('[data-testid^="settings-shortcut-scope-"]');
        const header = node.parentElement.children[0];
        const reference = document.createElement("span");
        reference.style.cssText =
          "display:block;font-size:var(--text-ui-caption);width:var(--ui-space)";
        node.append(reference);
        const expectedCommand = font(reference);
        const space = parseFloat(getComputedStyle(reference).width);
        reference.remove();
        return {
          command: font(command),
          expectedCommand,
          key: font(node.querySelector("kbd")),
          scope: font(scope),
          icon: edit.getBoundingClientRect().width,
          space,
          commandHeader: font(header.children[0]),
          bindingHeader: font(header.children[1]),
          search: font(document.querySelector('[data-testid="settings-shortcut-search-input"]')),
          reset: font(document.querySelector('[data-testid="settings-shortcut-reset-all"]')),
          pageTitle: font(document.querySelector("main h2")),
        };
      });
      assert.equal(sizes.command, sizes.expectedCommand);
      assert.ok(sizes.key > sizes.command);
      assert.ok(sizes.scope >= sizes.command);
      assert.ok(sizes.icon > sizes.space * 3);
      assert.ok(sizes.bindingHeader > sizes.commandHeader);
      assert.ok(sizes.search > sizes.command);
      assert.ok(sizes.reset > sizes.command);
      assert.ok(sizes.pageTitle > sizes.bindingHeader);
      await page.screenshot({
        path: join(output, `shortcuts-${locale}-${theme}.png`),
        fullPage: true,
      });
    }
  const search = page.getByTestId("settings-shortcut-search-input");
  const command = await page
    .locator('[data-testid^="settings-shortcut-row-"]')
    .first()
    .locator(":scope > span")
    .first()
    .innerText();
  await search.fill(command);
  assert.ok((await page.locator('[data-testid^="settings-shortcut-row-"]').count()) >= 1);
  await search.fill("");
  await page.locator('[data-testid^="settings-shortcut-edit-"]').first().click();
  await page.keyboard.press("Escape");
  await page.setViewportSize({ width: 480, height: 900 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await page.screenshot({ path: join(output, "shortcuts-narrow.png"), fullPage: true });
  const fixture = page.locator("[data-control-pages]");
  for (const locale of ["zh-CN", "en-US"]) {
    await page.evaluate(
      (locale) => window.__settingsPlugins.render({ mode: "control", locale }),
      locale,
    );
    const title = locale === "zh-CN" ? "控制" : "Control";
    assert.deepEqual(await fixture.locator("h2").allTextContents(), [title, title]);
    for (const kind of ["computer", "browser"]) {
      const card = fixture.locator(`[data-settings-capability="${kind}"]`);
      await card.waitFor();
      const cardTitle =
        locale === "zh-CN"
          ? kind === "computer"
            ? "计算机使用"
            : "浏览器"
          : kind === "computer"
            ? "Computer Use"
            : "Browser";
      assert.equal(await card.getByRole("switch").getAttribute("aria-label"), cardTitle);
      assert.equal(await card.getByText(cardTitle, { exact: true }).count(), 1);
    }
    await page.screenshot({ path: join(output, `control-${locale}.png`), fullPage: true });
  }
}
