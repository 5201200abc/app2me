import assert from "node:assert/strict";
import test from "node:test";
import { handleEffortCommand } from "./handlers/effort.js";
import type { CommandCenterApp, CommandCenterDeps } from "./types.js";

test("bare effort opens a current-level slider without committing; list stays textual", async () => {
  let writes = 0;
  let current = "high";
  const app = {
    getThoughtLevel: () => current,
    listThoughtLevels: async () => ["disabled", "low", "high", "max"],
    setThoughtLevel: async (level: string) => {
      writes++;
      current = level;
      return { thoughtLevel: current };
    },
  } as unknown as CommandCenterApp;
  const deps = { getApp: async () => app, resumeApp: async () => app } satisfies CommandCenterDeps;
  const opened = await handleEffortCommand("", deps);
  assert.equal(opened.selection?.layout, "slider");
  assert.equal(opened.selection?.selectedIndex, 2);
  assert.deepEqual(opened.selection?.items.map((item) => item.command), [
    "/effort disabled", "/effort low", "/effort high", "/effort max",
  ]);
  assert.equal(writes, 0);
  const listed = await handleEffortCommand("list", deps);
  assert.equal(listed.selection, undefined);
  assert.match(listed.response, /high \(current\)/);
  const picked = opened.selection!.items[3].command.slice("/effort ".length);
  const committed = await handleEffortCommand(picked, deps);
  assert.equal(committed.thoughtLevel, "max");
  assert.equal(writes, 1);
});

test("models with no supported levels do not open a selector", async () => {
  const app = {
    getThoughtLevel: () => undefined,
    listThoughtLevels: async () => [],
    setThoughtLevel: async () => { throw new Error("must not change effort"); },
  } as unknown as CommandCenterApp;
  const result = await handleEffortCommand("", { getApp: async () => app, resumeApp: async () => app });
  assert.equal(result.selection, undefined);
  assert.match(result.response, /not available/);
});
