import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import { buildDesktopLocalNetworkUsageDescription } from "../packages/desktop/scripts/desktop-local-network-privacy.mjs";
import { desktopProductIdentities } from "../packages/desktop/scripts/desktop-product-identity.mjs";
import {
  patchDevElectronInfoPlist,
  prepareDevElectronAppBundle,
  signDevElectronAppBundle,
  DEV_ELECTRON_APP_BUNDLE_ID,
} from "../packages/desktop/scripts/devElectronAppBundle.mjs";

const sourcePlist = `<plist><dict><key>CFBundleDisplayName</key><string>Electron</string><key>CFBundleIdentifier</key><string>com.github.Electron</string><key>CFBundleName</key><string>Electron</string><key>CFBundleIconFile</key><string>electron.icns</string></dict></plist>`;
const purposePattern = /<key>NSLocalNetworkUsageDescription<\/key>\s*<string>([^<]+)<\/string>/u;

test("the development signer uses the application identity and keeps spaced paths as one argument", async () => {
  let invocation;
  const path = "/runtime with spaces/app2me Dev.app";
  await signDevElectronAppBundle(path, async (command, args) => {
    invocation = { command, args };
  });
  assert.equal(invocation.command, "/usr/bin/codesign");
  assert.equal(
    invocation.args[invocation.args.indexOf("--identifier") + 1],
    DEV_ELECTRON_APP_BUNDLE_ID,
  );
  assert.equal(invocation.args[invocation.args.indexOf("--sign") + 1], "-");
  assert.equal(invocation.args.at(-1), path);
  await assert.rejects(
    signDevElectronAppBundle(path, async () => {
      throw new Error("codesign unavailable");
    }),
    /codesign unavailable/u,
  );
});

function assertRemoteConnectionPurpose(plist) {
  const purpose = plist.match(purposePattern)?.[1];
  assert.ok(purpose, "macOS must be able to explain the local network request");
  assert.match(purpose, /SSH/u);
  assert.match(purpose, /Docker/u);
  assert.equal(plist.match(/<key>NSLocalNetworkUsageDescription<\/key>/gu)?.length, 1);
}

test("development purpose covers SSH and Docker and replaces stale declarations idempotently", () => {
  const fresh = patchDevElectronInfoPlist(sourcePlist);
  assertRemoteConnectionPurpose(fresh);
  const stale = fresh.replace(fresh.match(purposePattern)[1], "Old purpose");
  assert.equal(patchDevElectronInfoPlist(stale), fresh);
  assert.equal(patchDevElectronInfoPlist(fresh), fresh);
});

test("cached development copies acquire the purpose without replacing the runtime or source", async () => {
  const root = await mkdtemp(join(tmpdir(), "desktop-network-privacy-"));
  try {
    const electronAppPath = join(root, "Electron.app");
    await mkdir(join(electronAppPath, "Contents", "MacOS"), { recursive: true });
    await mkdir(join(electronAppPath, "Contents", "Resources"));
    const sourceInfoPath = join(electronAppPath, "Contents", "Info.plist");
    await writeFile(sourceInfoPath, sourcePlist);
    await writeFile(join(electronAppPath, "Contents", "MacOS", "Electron"), "source-runtime");
    const iconSourcePath = join(root, "icon.icns");
    await writeFile(iconSourcePath, "test-icon");
    const options = {
      electronAppPath,
      runtimeRoot: join(root, "runtime"),
      electronVersion: "test",
      arch: "arm64",
      iconSourcePath,
      signAppBundle: async () => {},
    };
    const bundle = await prepareDevElectronAppBundle(options);
    const copiedInfoPath = join(bundle.appPath, "Contents", "Info.plist");
    assertRemoteConnectionPurpose(await readFile(copiedInfoPath, "utf8"));
    await writeFile(
      copiedInfoPath,
      (await readFile(copiedInfoPath, "utf8")).replace(purposePattern, ""),
    );
    await writeFile(bundle.executablePath, "cached-runtime-sentinel");
    await prepareDevElectronAppBundle(options);
    assertRemoteConnectionPurpose(await readFile(copiedInfoPath, "utf8"));
    assert.equal(await readFile(bundle.executablePath, "utf8"), "cached-runtime-sentinel");
    assert.equal(await readFile(sourceInfoPath, "utf8"), sourcePlist);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("signing follows resource changes and a failed signature never becomes a cached success", async () => {
  const root = await mkdtemp(join(tmpdir(), "desktop-signing-"));
  try {
    const electronAppPath = join(root, "Electron.app");
    await mkdir(join(electronAppPath, "Contents", "MacOS"), { recursive: true });
    await mkdir(join(electronAppPath, "Contents", "Resources"));
    await writeFile(join(electronAppPath, "Contents", "Info.plist"), sourcePlist);
    await writeFile(join(electronAppPath, "Contents", "MacOS", "Electron"), "runtime");
    const iconSourcePath = join(root, "icon.icns");
    await writeFile(iconSourcePath, "first-icon");
    let calls = 0;
    let fail = false;
    const options = {
      electronAppPath,
      runtimeRoot: join(root, "runtime"),
      electronVersion: "test",
      arch: "arm64",
      iconSourcePath,
      signAppBundle: async (appPath) => {
        calls++;
        assertRemoteConnectionPurpose(
          await readFile(join(appPath, "Contents", "Info.plist"), "utf8"),
        );
        assert.equal(
          await readFile(join(appPath, "Contents", "Resources", "mycode.icns"), "utf8"),
          await readFile(iconSourcePath, "utf8"),
        );
        if (fail) throw new Error("signing failed");
      },
    };
    await prepareDevElectronAppBundle(options);
    assert.equal(calls, 1);
    await prepareDevElectronAppBundle(options);
    assert.equal(calls, 1);
    await writeFile(iconSourcePath, "second-icon");
    fail = true;
    await assert.rejects(prepareDevElectronAppBundle(options), /signing failed/u);
    assert.equal(calls, 2);
    await assert.rejects(
      readFile(join(root, "runtime", "test-arm64", ".mycode-dev-electron-source.json")),
      { code: "ENOENT" },
    );
    fail = false;
    await prepareDevElectronAppBundle(options);
    assert.equal(calls, 3);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("release builder declares the same purpose for SSH and Docker", async () => {
  // 只执行实际配置中的权限字段；导入整个 builder 会要求本地已准备四个平台的远程产物。
  const config = await readFile(
    new URL("../packages/desktop/electron-builder.config.js", import.meta.url),
    "utf8",
  );
  const expression = config.match(
    /NSLocalNetworkUsageDescription:\s*(buildDesktopLocalNetworkUsageDescription\([\s\S]*?\)),/u,
  )?.[1];
  assert.ok(expression, "release bundles must wire the shared purpose into Info.plist");
  for (const desktopProductIdentity of Object.values(desktopProductIdentities)) {
    const purpose = runInNewContext(expression, {
      buildDesktopLocalNetworkUsageDescription,
      desktopProductIdentity,
    });
    assert.match(purpose, /SSH/u);
    assert.match(purpose, /Docker/u);
    assert.ok(purpose.startsWith(desktopProductIdentity.productName));
  }
});
