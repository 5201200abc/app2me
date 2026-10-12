import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "node:test";
import { promisify } from "node:util";
import {
  collectSeaOfficialPluginAssets,
  officialSeaPlugins,
} from "../apps/mycode-cli/packages/cli/scripts/sea-official-plugin-assets.mjs";

const root = resolve("apps/mycode-cli");
const documents = [
  ["documents", "docx"],
  ["pdf", "pdf"],
  ["spreadsheets", "xlsx"],
  ["presentations", "pptx"],
];
const run = promisify(execFile);

test("all document plugins have filesystem/SEA seeds and appear as installed store entries", async () => {
  const { resolveFilesystemSeedSource } =
    await import("../apps/mycode-cli/packages/bootstrap/src/app/bundled-plugins-candidate-base-dirs.ts");
  const { buildStoreItems } = await import("../packages/ui/src/settings/pluginStoreListing.ts");
  const temporary = await mkdtemp(join(tmpdir(), "document-plugins-"));
  const originalCwd = process.cwd();
  let source;
  try {
    process.chdir(root);
    source = resolveFilesystemSeedSource();
  } finally {
    process.chdir(originalCwd);
  }
  try {
    const selected = documents.map(([name]) =>
      source.plugins.find((plugin) => plugin.definition.name === name),
    );
    for (const plugin of selected) {
      assert.ok(plugin);
      assert.equal(plugin.definition.defaultEnabled, true);
      assert.deepEqual(plugin.missingSeedPaths, []);
      assert.equal(plugin.definition.version, "0.1.8");
      assert.ok(plugin.definition.listing);
    }
    const plugins = await Promise.all(
      selected.map(async (plugin) => {
        const manifest = JSON.parse(
          await readFile(join(plugin.rootPath, ".mycode-plugin/plugin.json"), "utf8"),
        );
        assert.equal(manifest.version, plugin.definition.version);
        return {
          id: `${manifest.name}@mycode-plugins-official`,
          name: manifest.name,
          marketplace: "mycode-plugins-official",
          source: "cache",
          packageStatus: "ready",
        };
      }),
    );
    const store = buildStoreItems({
      marketplaces: [{ id: "mycode-plugins-official" }],
      marketplaceAvailabilityKnown: true,
      availablePlugins: [],
      installedPlugins: [],
      plugins,
      restorableBuiltins: [],
    });
    assert.equal(store.length, 4);
    assert.ok(store.every((item) => item.installed && !item.orphaned));
    const { manifest } = await collectSeaOfficialPluginAssets({
      root,
      stagingDirectory: join(temporary, "sea"),
    });
    for (const [name, skill] of documents) {
      const entry = manifest.plugins.find((plugin) => plugin.name === name);
      assert.equal(entry.version, "0.1.8");
      for (const path of [
        `.mycode-plugin/plugin.json`,
        `skills/${skill}/SKILL.md`,
        "scripts/artifact.py",
        "scripts/requirements.txt",
      ])
        assert.ok(
          entry.files.some((file) => file.path === path),
          `${name}: ${path}`,
        );
    }
    const fixtureRoot = join(temporary, "fixture");
    for (const plugin of officialSeaPlugins) {
      const destination = join(fixtureRoot, plugin.rootPath);
      await mkdir(join(destination, ".mycode-plugin"), { recursive: true });
      await writeFile(join(destination, ".mycode-plugin/plugin.json"), "{}");
      for (const path of plugin.requiredSeedPaths ?? []) {
        await mkdir(join(destination, path, ".."), { recursive: true });
        await writeFile(join(destination, path), "fixture");
      }
    }
    await rm(join(fixtureRoot, "packages/documents-plugin/skills/docx/SKILL.md"));
    await assert.rejects(
      collectSeaOfficialPluginAssets({
        root: fixtureRoot,
        stagingDirectory: join(temporary, "invalid"),
      }),
      /Missing documents required seed asset/u,
    );
  } finally {
    await rm(temporary, { recursive: true, force: true });
  }
});

test(
  "document helpers create and reopen Unicode documents and spreadsheet formulas",
  { skip: !process.env.MYCODE_DOCUMENT_TEST_PYTHON },
  async () => {
    const temporary = await mkdtemp(join(tmpdir(), "document-helpers-"));
    const plans = {
      documents: { title: "测试文档", paragraphs: ["中文内容"] },
      pdf: { title: "测试文档", paragraphs: ["中文内容"] },
      spreadsheets: {
        sheets: [
          {
            name: "测试",
            rows: [
              ["中文内容", 2],
              ["合计", "=SUM(B1)"],
            ],
          },
        ],
      },
      presentations: { slides: [{ title: "测试文档", body: "中文内容" }] },
    };
    try {
      for (const [name, extension] of documents) {
        const plugin = join(temporary, `${name}-plugin`);
        await cp(join(root, "packages", `${name}-plugin`), plugin, { recursive: true });
        const script = join(plugin, "scripts/artifact.py");
        const plan = join(temporary, `${name}.json`);
        const output = join(temporary, `${name}.${extension}`);
        await writeFile(plan, JSON.stringify(plans[name]));
        await run(process.env.MYCODE_DOCUMENT_TEST_PYTHON, [script, "create", plan, output]);
        const { stdout } = await run(process.env.MYCODE_DOCUMENT_TEST_PYTHON, [
          script,
          "read",
          output,
        ]);
        const contents = JSON.stringify(JSON.parse(stdout));
        assert.match(contents, /中文内容/u);
        if (name === "spreadsheets") assert.match(contents, /=SUM\(B1\)/u);
        await assert.rejects(
          run(process.env.MYCODE_DOCUMENT_TEST_PYTHON, [script, "create", plan, output]),
          /FileExistsError/u,
        );
      }
    } finally {
      await rm(temporary, { recursive: true, force: true });
    }
  },
);
