import assert from "node:assert/strict";
import test from "node:test";
import { mkdtemp, mkdir, writeFile, readFile, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { importLocalModels } from "./local-model-importer.js";

function gguf(): Buffer {
  const header = Buffer.alloc(24);
  header.write("GGUF");
  header.writeUInt32LE(3, 4);
  return header;
}

test("manual model import discovers a projector, persists and never overwrites", async () => {
  const root = await mkdtemp(join(tmpdir(), "model-import-"));
  try {
    const source = join(root, "source");
    const modelsDir = join(root, "models");
    await mkdir(source);
    const model = join(source, "Fixture-27B.gguf");
    const projector = join(source, "mmproj-Fixture.gguf");
    await writeFile(model, gguf());
    await writeFile(projector, gguf());
    const scan = await importLocalModels({ paths: [model, projector] }, modelsDir);
    assert.equal(scan.models.length, 1);
    assert.equal(scan.models[0]?.vision, true);
    assert.ok(scan.models[0]?.mmprojPath);
    assert.deepEqual(await readFile(scan.models[0]!.path), gguf());
    await assert.rejects(
      importLocalModels({ paths: [model, projector] }, modelsDir),
      /exists|EEXIST/i,
    );
    assert.deepEqual(await readFile(scan.models[0]!.path), gguf());
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("invalid selections commit nothing; projector-only import requires a selected model", async () => {
  const root = await mkdtemp(join(tmpdir(), "model-import-"));
  try {
    const good = join(root, "Fixture.gguf");
    const bad = join(root, "Invalid.gguf");
    const projector = join(root, "projector.gguf");
    const modelsDir = join(root, "models");
    await writeFile(good, gguf());
    await writeFile(bad, "not a model");
    await writeFile(projector, gguf());
    await assert.rejects(importLocalModels({ paths: [good, bad] }, modelsDir), /GGUF/);
    await assert.rejects(
      importLocalModels({ paths: [projector], modelId: "unknown" }, modelsDir),
      /model/i,
    );
    const first = await importLocalModels({ paths: [good] }, modelsDir);
    const second = await importLocalModels(
      { paths: [projector], modelId: first.models[0]!.id },
      modelsDir,
    );
    assert.equal(second.models.length, 1);
    assert.equal(second.models[0]?.vision, true);
    assert.match(second.models[0]!.mmprojPath!, /mmproj-projector.gguf$/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("models selected from one folder do not inherit another model's projector", async () => {
  const root = await mkdtemp(join(tmpdir(), "model-import-"));
  try {
    const modelsDir = join(root, "models");
    const first = join(root, "Fixture-A.gguf");
    const second = join(root, "Fixture-B.gguf");
    const projector = join(root, "mmproj-Fixture.gguf");
    for (const file of [first, second, projector]) await writeFile(file, gguf());
    await assert.rejects(
      importLocalModels({ paths: [first, second, projector] }, modelsDir),
      /one model/i,
    );
    const scan = await importLocalModels({ paths: [first, second] }, modelsDir);
    const target = scan.models.find((model) => model.name === "Fixture-A")!;
    const updated = await importLocalModels({ paths: [projector], modelId: target.id }, modelsDir);
    assert.equal(updated.models.find((model) => model.name === "Fixture-A")?.vision, true);
    assert.equal(updated.models.find((model) => model.name === "Fixture-B")?.vision, false);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
