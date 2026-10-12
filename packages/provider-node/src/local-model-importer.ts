import { constants } from "node:fs";
import { copyFile, link, mkdir, mkdtemp, open, realpath, rm, stat } from "node:fs/promises";
import { basename, dirname, isAbsolute, join } from "node:path";
import type { LocalModelImportRequest, LocalModelScanResult } from "@mycode/provider";
import { discoverLocalModels, getDefaultLocalModelsDirectory } from "./local-model-scanner.js";

/** 所有文件先校验和暂存；只发布完整文件，使用排他 link 防止导入覆盖已存在的模型。 */
export async function importLocalModels(
  request: LocalModelImportRequest,
  modelsDir = getDefaultLocalModelsDirectory(),
): Promise<LocalModelScanResult> {
  if (!request || !Array.isArray(request.paths) || !request.paths.length)
    throw new Error("Select GGUF files");
  const paths = [...new Set(request.paths)];
  if (request.modelId && paths.length !== 1) throw new Error("Select one vision projector");
  const sources = await Promise.all(
    paths.map(async (path) => {
      if (typeof path !== "string" || !isAbsolute(path) || !/\.gguf$/i.test(path))
        throw new Error("Select absolute GGUF file paths");
      const source = await realpath(path);
      const info = await stat(source);
      if (!info.isFile() || info.size < 24) throw new Error(`Invalid GGUF: ${basename(path)}`);
      const file = await open(source, "r");
      try {
        const header = Buffer.alloc(24);
        await file.read(header, 0, header.length, 0);
        if (header.toString("ascii", 0, 4) !== "GGUF" || ![2, 3].includes(header.readUInt32LE(4)))
          throw new Error(`Invalid GGUF: ${basename(path)}`);
      } finally {
        await file.close();
      }
      return source;
    }),
  );
  let targetDirectory: string | undefined;
  if (request.modelId) {
    const model = (await discoverLocalModels(modelsDir)).models.find(
      (model) => model.id === request.modelId,
    );
    if (!model) throw new Error("Selected model no longer exists");
    if (model.mmprojPath) throw new Error("Selected model already has a vision projector");
    targetDirectory = dirname(model.path);
  }
  const destinations = new Map<string, string>();
  const directoryGroups = new Map<string, Set<string>>();
  if (!targetDirectory)
    for (const source of sources) {
      if (/mmproj/i.test(basename(source))) continue;
      // 同一下载目录可能混放多个模型。原先按来源目录归组会把一个视觉器赋给其他模型。
      // 只让同一模型的分片共享目录，视觉器必须对应唯一的模型目录。
      const stem = basename(source)
        .replace(/\.gguf$/i, "")
        .replace(/-\d{5}-of-\d{5}$/i, "");
      const destination = join(modelsDir, stem);
      destinations.set(source, destination);
      const groups = directoryGroups.get(dirname(source)) ?? new Set<string>();
      groups.add(destination);
      directoryGroups.set(dirname(source), groups);
    }
  const plan = sources.map((source) => {
    const groups = directoryGroups.get(dirname(source));
    const directory =
      targetDirectory ??
      destinations.get(source) ??
      (groups?.size === 1 ? [...groups][0] : undefined);
    if (!directory && groups && groups.size > 1)
      throw new Error("Select one model together with its projector");
    if (!directory) throw new Error("Select a model together with its projector");
    const name =
      request.modelId && !/mmproj/i.test(basename(source))
        ? `mmproj-${basename(source)}`
        : basename(source);
    return { source, destination: join(directory, name) };
  });
  if (new Set(plan.map((entry) => entry.destination)).size !== plan.length)
    throw new Error("Duplicate GGUF destination");
  await mkdir(modelsDir, { recursive: true });
  const staging = await mkdtemp(join(modelsDir, ".import-"));
  const published: string[] = [];
  try {
    for (let index = 0; index < plan.length; index++)
      await copyFile(plan[index]!.source, join(staging, `${index}.part`), constants.COPYFILE_EXCL);
    for (let index = 0; index < plan.length; index++) {
      const destination = plan[index]!.destination;
      await mkdir(dirname(destination), { recursive: true });
      await link(join(staging, `${index}.part`), destination);
      published.push(destination);
    }
  } catch (error) {
    await Promise.all(published.map((path) => rm(path, { force: true })));
    throw error;
  } finally {
    await rm(staging, { recursive: true, force: true });
  }
  return discoverLocalModels(modelsDir);
}
