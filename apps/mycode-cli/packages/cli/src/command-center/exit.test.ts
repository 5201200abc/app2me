import assert from "node:assert/strict";
import test from "node:test";
import { createCommandCenter } from "./create.js";
import { formatSlashCommandHelp, listSlashCommandSuggestions, parseSlashCommand } from "./slash-commands.js";
import type { CommandCenterDeps } from "./types.js";

test("/exit is available in parsing, help, and completion", () => {
  assert.deepEqual(parseSlashCommand("/exit"), { args: "", name: "exit", rawName: "exit", type: "known" });
  assert.match(formatSlashCommandHelp(), /\/exit/);
  assert.match(formatSlashCommandHelp("exit"), /\/exit/);
  assert.ok(listSlashCommandSuggestions().some((command) => command.name === "exit"));
});

test("/exit requires no session or configured model and rejects arguments", async () => {
  const submit = createCommandCenter({
    getApp: async () => { throw new Error("must not create a session"); },
    resumeApp: async () => { throw new Error("must not resume a session"); },
    hasSelectableModels: async () => false,
  } satisfies CommandCenterDeps);
  const options = { abortSignal: new AbortController().signal };
  assert.deepEqual(await submit("/exit", options), { exitCode: 0, response: "" });
  assert.deepEqual(await submit("/exit extra", options), { response: "Usage: /exit" });
});
