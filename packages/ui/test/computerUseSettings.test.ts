import assert from "node:assert/strict";
import test from "node:test";
import {
  createSettingsPageConfig,
  resolveSettingsSectionForPlatform,
} from "../src/settings/settingsPageConfig.js";
import { matchesComputerUseSearch } from "../src/settings/computerUseAvailability.js";
import { resolveSettingsSection } from "../src/lib/settingsNavigation.js";

test("Desktop exposes Computer Use settings and accepts direct navigation", () => {
  for (const platform of [
    { isDesktop: true },
    { isMacDesktop: true },
    { isWindowsDesktop: true },
  ]) {
    const { settingsSections } = createSettingsPageConfig(platform);
    assert.ok(settingsSections.some(({ id }) => id === "computerUse"));
    assert.equal(resolveSettingsSection("computerUse"), "computerUse");
    assert.equal(resolveSettingsSectionForPlatform("computerUse", settingsSections), "computerUse");
  }
});

test("Web settings cannot navigate to local desktop control", () => {
  const { settingsSections } = createSettingsPageConfig();
  assert.ok(!settingsSections.some(({ id }) => id === "computerUse"));
  assert.equal(resolveSettingsSectionForPlatform("computerUse", settingsSections), "general");
});

test("Control content headings retain distinct capability navigation labels", () => {
  const { settingsSections } = createSettingsPageConfig({ isDesktop: true });
  const computer = settingsSections.find(({ id }) => id === "computerUse");
  const browser = settingsSections.find(({ id }) => id === "browser");
  assert.equal(computer?.titleId, "settings.computerUse.title");
  assert.equal(computer?.contentTitleId, "settings.control.title");
  assert.equal(browser?.titleId, "settings.browser.title");
  assert.equal(browser?.contentTitleId, "settings.control.title");
});

test("计算机使用按新名称搜索，旧名称继续兼容", () => {
  assert.equal(matchesComputerUseSearch("计算机使用"), true);
  assert.equal(matchesComputerUseSearch("电脑控制"), true);
  assert.equal(matchesComputerUseSearch("控制"), true);
  assert.equal(matchesComputerUseSearch("Control"), true);
  assert.equal(matchesComputerUseSearch("未知功能"), false);
});

test("Connections is first in Desktop Coding and is unavailable on Web", () => {
  const desktop = createSettingsPageConfig({ isDesktop: true });
  const coding = desktop.settingsSectionGroups.find(({ id }) => id === "coding");
  assert.equal(coding?.sections[0]?.id, "connections");
  assert.equal(resolveSettingsSection("connections"), "connections");
  const web = createSettingsPageConfig();
  assert.ok(!web.settingsSections.some(({ id }) => id === "connections"));
  assert.equal(resolveSettingsSectionForPlatform("connections", web.settingsSections), "general");
});
