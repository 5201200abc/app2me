import { MYCODE_CUA_OFFICIAL_PLUGIN_ID } from "@mycode/shared";

export const OFFICIAL_BROWSER_USE_PLUGIN_ID = "browser-use@mycode-plugins-official";

/** 只区分官方运行能力，第三方同名插件仍按普通插件展示。 */
export function isControlCapability(pluginId: string): boolean {
  return pluginId === MYCODE_CUA_OFFICIAL_PLUGIN_ID || pluginId === OFFICIAL_BROWSER_USE_PLUGIN_ID;
}
